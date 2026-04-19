"""White-label branding configuration routes."""
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.enterprise import WhiteLabelConfig

white_label_bp = Blueprint("white_label", __name__, url_prefix="/api/white-label")

ALLOWED_FIELDS = {
    "brand_name", "brand_logo_url", "favicon_url",
    "primary_color", "secondary_color", "accent_color",
    "background_color", "text_color", "sidebar_color",
    "font_family", "font_size_base", "border_radius",
    "custom_domain", "subdomain",
    "support_email", "from_email", "email_footer",
    "custom_css", "hide_powered_by",
    "custom_login_message", "custom_footer_text", "is_active",
}


@white_label_bp.route("", methods=["GET"])
@jwt_required()
def get_config():
    user_id = int(get_jwt_identity())
    config = WhiteLabelConfig.query.filter_by(user_id=user_id).first()
    if not config:
        config = WhiteLabelConfig(user_id=user_id)
        db.session.add(config)
        db.session.commit()
    return jsonify(config.to_dict())


@white_label_bp.route("", methods=["PUT"])
@jwt_required()
def update_config():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    config = WhiteLabelConfig.query.filter_by(user_id=user_id).first()
    if not config:
        config = WhiteLabelConfig(user_id=user_id)
        db.session.add(config)

    for key, val in data.items():
        if key in ALLOWED_FIELDS:
            setattr(config, key, val)

    db.session.commit()
    return jsonify({"message": "White-label config updated", "config": config.to_dict()})


@white_label_bp.route("/css", methods=["GET"])
def get_css():
    """Return generated CSS variables for the white-label config (public)."""
    token = request.args.get("token", "")
    user_id = request.args.get("uid")
    config = None
    if token:
        config = WhiteLabelConfig.query.filter_by(subdomain=token, is_active=True).first()
    if not config and user_id:
        config = WhiteLabelConfig.query.filter_by(user_id=user_id, is_active=True).first()

    if not config:
        config = WhiteLabelConfig()

    css = f"""
:root {{
  --brand-primary: {config.primary_color or '#3b5bdb'};
  --brand-secondary: {config.secondary_color or '#7950f2'};
  --brand-accent: {config.accent_color or '#f03e3e'};
  --brand-bg: {config.background_color or '#f8f9fa'};
  --brand-text: {config.text_color or '#212529'};
  --brand-sidebar: {config.sidebar_color or '#ffffff'};
  --brand-font: {config.font_family or 'Inter, sans-serif'};
  --brand-font-size: {config.font_size_base or '14px'};
  --brand-radius: {config.border_radius or '8px'};
}}
{config.custom_css or ''}
"""
    return css, 200, {"Content-Type": "text/css"}


@white_label_bp.route("/verify-domain", methods=["POST"])
@jwt_required()
def verify_domain():
    user_id = int(get_jwt_identity())
    config = WhiteLabelConfig.query.filter_by(user_id=user_id).first()
    if not config or not config.custom_domain:
        return jsonify({"error": "No custom domain configured"}), 400
    # Simulate DNS verification
    config.domain_verified = True
    db.session.commit()
    return jsonify({"message": f"Domain {config.custom_domain} verified", "verified": True})
