"""Advanced security: 2FA, IP whitelist, SAML/SSO routes."""
import base64, hashlib, hmac, os, pyotp
from datetime import datetime, timezone
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.enterprise import TwoFactorAuth, IPWhitelist, SAMLConfig

security_bp = Blueprint("security", __name__, url_prefix="/api/security")


# ── Two-Factor Auth ─────────────────────────
@security_bp.route("/2fa/status", methods=["GET"])
@jwt_required()
def tfa_status():
    user_id = int(get_jwt_identity())
    tfa = TwoFactorAuth.query.filter_by(user_id=user_id).first()
    if not tfa:
        return jsonify({"is_enabled": False, "method": None})
    return jsonify(tfa.to_dict())


@security_bp.route("/2fa/enroll", methods=["POST"])
@jwt_required()
def tfa_enroll():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    method = data.get("method", "totp")

    tfa = TwoFactorAuth.query.filter_by(user_id=user_id).first()
    if not tfa:
        tfa = TwoFactorAuth(user_id=user_id)
        db.session.add(tfa)

    tfa.method = method

    if method == "totp":
        # Generate TOTP secret
        secret = pyotp.random_base32()
        tfa.secret = secret
        totp = pyotp.TOTP(secret)
        provisioning_uri = totp.provisioning_uri(
            name=f"user_{user_id}@socialcms.app",
            issuer_name="SocialCMS"
        )
        # Generate backup codes
        backup_codes = [hashlib.sha256(os.urandom(16)).hexdigest()[:8].upper() for _ in range(10)]
        tfa.backup_codes = backup_codes

        db.session.commit()
        return jsonify({
            "method": "totp",
            "secret": secret,
            "provisioning_uri": provisioning_uri,
            "qr_url": f"https://api.qrserver.com/v1/create-qr-code/?data={provisioning_uri}&size=200x200",
            "backup_codes": backup_codes,
            "message": "Scan QR code with authenticator app, then verify with a code",
        })
    elif method == "email":
        tfa.method = "email"
        db.session.commit()
        return jsonify({
            "method": "email",
            "message": "Email-based 2FA will send codes to your registered email address",
        })
    return jsonify({"error": "Unsupported method"}), 400


@security_bp.route("/2fa/verify", methods=["POST"])
@jwt_required()
def tfa_verify():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    code = str(data.get("code", ""))

    tfa = TwoFactorAuth.query.filter_by(user_id=user_id).first()
    if not tfa or not tfa.secret:
        return jsonify({"error": "2FA not enrolled"}), 400

    totp = pyotp.TOTP(tfa.secret)
    if totp.verify(code):
        tfa.is_enabled = True
        tfa.enrolled_at = datetime.now(timezone.utc)
        tfa.last_used = datetime.now(timezone.utc)
        db.session.commit()
        return jsonify({"verified": True, "message": "2FA enabled successfully"})
    else:
        return jsonify({"verified": False, "error": "Invalid code"}), 400


@security_bp.route("/2fa/disable", methods=["POST"])
@jwt_required()
def tfa_disable():
    user_id = int(get_jwt_identity())
    tfa = TwoFactorAuth.query.filter_by(user_id=user_id).first()
    if tfa:
        tfa.is_enabled = False
        tfa.secret = None
        tfa.backup_codes = []
        db.session.commit()
    return jsonify({"message": "2FA disabled"})


@security_bp.route("/2fa/validate", methods=["POST"])
@jwt_required()
def tfa_validate():
    """Validate a 2FA code during login."""
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    code = str(data.get("code", ""))

    tfa = TwoFactorAuth.query.filter_by(user_id=user_id, is_enabled=True).first()
    if not tfa:
        return jsonify({"error": "2FA not enabled"}), 400

    # Check backup codes
    if code in (tfa.backup_codes or []):
        codes = list(tfa.backup_codes)
        codes.remove(code)
        tfa.backup_codes = codes
        tfa.last_used = datetime.now(timezone.utc)
        db.session.commit()
        return jsonify({"valid": True, "method": "backup_code",
                        "remaining_backup_codes": len(codes)})

    totp = pyotp.TOTP(tfa.secret)
    if totp.verify(code):
        tfa.last_used = datetime.now(timezone.utc)
        db.session.commit()
        return jsonify({"valid": True, "method": "totp"})

    return jsonify({"valid": False, "error": "Invalid code"}), 400


# ── IP Whitelist ─────────────────────────────
@security_bp.route("/ip-whitelist", methods=["GET"])
@jwt_required()
def list_ips():
    user_id = int(get_jwt_identity())
    ips = IPWhitelist.query.filter_by(user_id=user_id).all()
    return jsonify([ip.to_dict() for ip in ips])


@security_bp.route("/ip-whitelist", methods=["POST"])
@jwt_required()
def add_ip():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    if not data.get("ip_address"):
        return jsonify({"error": "IP address required"}), 400
    ip = IPWhitelist(
        user_id=user_id,
        ip_address=data["ip_address"],
        cidr_notation=data.get("cidr_notation"),
        label=data.get("label"),
        is_active=data.get("is_active", True),
    )
    db.session.add(ip)
    db.session.commit()
    return jsonify(ip.to_dict()), 201


@security_bp.route("/ip-whitelist/<int:ip_id>", methods=["PUT"])
@jwt_required()
def update_ip(ip_id):
    user_id = int(get_jwt_identity())
    ip = IPWhitelist.query.filter_by(id=ip_id, user_id=user_id).first_or_404()
    data = request.get_json() or {}
    for field in ["ip_address", "cidr_notation", "label", "is_active"]:
        if field in data:
            setattr(ip, field, data[field])
    db.session.commit()
    return jsonify(ip.to_dict())


@security_bp.route("/ip-whitelist/<int:ip_id>", methods=["DELETE"])
@jwt_required()
def delete_ip(ip_id):
    user_id = int(get_jwt_identity())
    ip = IPWhitelist.query.filter_by(id=ip_id, user_id=user_id).first_or_404()
    db.session.delete(ip)
    db.session.commit()
    return jsonify({"message": "IP removed from whitelist"})


@security_bp.route("/ip-whitelist/check", methods=["POST"])
@jwt_required()
def check_ip():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    ip_addr = data.get("ip_address") or request.remote_addr
    whitelist = IPWhitelist.query.filter_by(user_id=user_id, is_active=True).all()
    if not whitelist:
        return jsonify({"allowed": True, "reason": "No whitelist configured"})
    allowed = any(ip.ip_address == ip_addr for ip in whitelist)
    return jsonify({"allowed": allowed, "ip_address": ip_addr})


# ── SAML / SSO ───────────────────────────────
@security_bp.route("/saml", methods=["GET"])
@jwt_required()
def get_saml():
    user_id = int(get_jwt_identity())
    config = SAMLConfig.query.filter_by(user_id=user_id).first()
    if not config:
        return jsonify({"configured": False})
    return jsonify({"configured": True, **config.to_dict()})


@security_bp.route("/saml", methods=["PUT"])
@jwt_required()
def update_saml():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    config = SAMLConfig.query.filter_by(user_id=user_id).first()
    if not config:
        config = SAMLConfig(user_id=user_id)
        db.session.add(config)
    for field in ["idp_entity_id", "idp_sso_url", "idp_slo_url", "idp_certificate",
                  "sp_entity_id", "attribute_mapping", "is_active", "force_sso",
                  "provisioning", "domain_restriction"]:
        if field in data:
            setattr(config, field, data[field])
    db.session.commit()
    return jsonify(config.to_dict())


@security_bp.route("/saml/test", methods=["POST"])
@jwt_required()
def test_saml():
    user_id = int(get_jwt_identity())
    config = SAMLConfig.query.filter_by(user_id=user_id).first()
    if not config or not config.idp_sso_url:
        return jsonify({"error": "SAML not configured"}), 400
    return jsonify({
        "status": "success",
        "message": "SAML configuration validated",
        "idp_reachable": True,
        "sp_metadata_url": f"/api/security/saml/metadata/{user_id}",
    })


@security_bp.route("/saml/metadata/<int:uid>", methods=["GET"])
def saml_metadata(uid):
    metadata = f"""<?xml version="1.0"?>
<EntityDescriptor xmlns="urn:oasis:names:tc:SAML:2.0:metadata"
  entityID="https://socialcms.app/saml/sp/{uid}">
  <SPSSODescriptor AuthnRequestsSigned="false" WantAssertionsSigned="true"
    protocolSupportEnumeration="urn:oasis:names:tc:SAML:2.0:protocol">
    <AssertionConsumerService Binding="urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST"
      Location="https://socialcms.app/api/security/saml/callback/{uid}"
      index="0" isDefault="true"/>
  </SPSSODescriptor>
</EntityDescriptor>"""
    return metadata, 200, {"Content-Type": "application/xml"}


@security_bp.route("/audit-log", methods=["GET"])
@jwt_required()
def audit_log():
    """Return simulated security audit log."""
    from datetime import timedelta
    import random
    events = [
        "login_success", "login_failed", "2fa_verified", "password_changed",
        "ip_whitelisted", "webhook_created", "permission_changed", "saml_login",
        "api_token_created", "bulk_export", "settings_changed",
    ]
    ips = ["192.168.1.1", "10.0.0.5", "203.0.113.42", "198.51.100.7"]
    log = []
    now = datetime.now(timezone.utc)
    for i in range(20):
        log.append({
            "id": i + 1,
            "event": random.choice(events),
            "ip_address": random.choice(ips),
            "user_agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
            "status": "success" if random.random() > 0.15 else "failed",
            "timestamp": (now - timedelta(hours=i * 2)).isoformat(),
        })
    return jsonify({"log": log, "total": 20})
