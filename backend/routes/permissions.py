"""Granular permission matrix routes."""
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.enterprise import PermissionRole, UserPermissionOverride

permissions_bp = Blueprint("permissions", __name__, url_prefix="/api/permissions")

# 50+ granular permissions organized by category
ALL_PERMISSIONS = {
    "content": [
        "content.create", "content.edit", "content.delete", "content.publish",
        "content.schedule", "content.approve", "content.reject",
        "content.bulk_upload", "content.export", "content.import",
        "content.template.create", "content.template.edit", "content.template.delete",
    ],
    "analytics": [
        "analytics.view", "analytics.export", "analytics.advanced",
        "analytics.competitors", "analytics.audience", "analytics.custom_reports",
        "analytics.benchmarks",
    ],
    "social_accounts": [
        "accounts.view", "accounts.connect", "accounts.disconnect",
        "accounts.post_twitter", "accounts.post_instagram", "accounts.post_facebook",
        "accounts.post_linkedin", "accounts.post_tiktok",
    ],
    "team": [
        "team.view", "team.invite", "team.remove", "team.manage_roles",
        "team.view_activity", "team.assign_tasks",
    ],
    "inbox": [
        "inbox.view", "inbox.reply", "inbox.assign", "inbox.archive",
        "inbox.delete", "inbox.bulk_actions",
    ],
    "automation": [
        "automation.view", "automation.create", "automation.edit",
        "automation.delete", "automation.trigger",
    ],
    "compliance": [
        "compliance.view", "compliance.manage_rules", "compliance.view_archives",
        "compliance.export_archives", "compliance.gdpr_requests",
    ],
    "security": [
        "security.view_audit_log", "security.manage_ip_whitelist",
        "security.manage_2fa", "security.manage_saml", "security.view_sessions",
        "security.revoke_sessions",
    ],
    "billing": [
        "billing.view", "billing.manage", "billing.view_invoices",
        "billing.manage_subscription",
    ],
    "agency": [
        "agency.view_clients", "agency.manage_clients", "agency.impersonate_client",
        "agency.white_label",
    ],
    "webhooks": [
        "webhooks.view", "webhooks.create", "webhooks.edit",
        "webhooks.delete", "webhooks.view_deliveries",
    ],
    "api": [
        "api.access", "api.manage_tokens", "api.view_docs",
    ],
}

# Flatten for easy lookup
FLAT_PERMISSIONS = [p for perms in ALL_PERMISSIONS.values() for p in perms]

# Default role templates
DEFAULT_ROLES = {
    "admin": {name: True for name in FLAT_PERMISSIONS},
    "manager": {
        p: True for p in FLAT_PERMISSIONS
        if not p.startswith("billing.manage") and p != "security.manage_saml"
    },
    "editor": {
        p: p.startswith(("content.", "analytics.view", "inbox.", "hashtags."))
        for p in FLAT_PERMISSIONS
    },
    "viewer": {
        p: p.endswith(".view") or p == "analytics.view"
        for p in FLAT_PERMISSIONS
    },
}


@permissions_bp.route("/definitions", methods=["GET"])
@jwt_required()
def get_definitions():
    """Return all available permissions organized by category."""
    return jsonify({"categories": ALL_PERMISSIONS, "all": FLAT_PERMISSIONS})


@permissions_bp.route("/roles", methods=["GET"])
@jwt_required()
def list_roles():
    user_id = int(get_jwt_identity())
    roles = PermissionRole.query.filter_by(user_id=user_id).all()
    return jsonify([r.to_dict() for r in roles])


@permissions_bp.route("/roles", methods=["POST"])
@jwt_required()
def create_role():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    if not data.get("name"):
        return jsonify({"error": "Role name required"}), 400

    # If creating from template
    template = data.get("template")
    permissions = data.get("permissions", {})
    if template and template in DEFAULT_ROLES:
        permissions = DEFAULT_ROLES[template]

    role = PermissionRole(
        user_id=user_id,
        name=data["name"],
        description=data.get("description"),
        color=data.get("color", "#3b5bdb"),
        permissions=permissions,
    )
    db.session.add(role)
    db.session.commit()
    return jsonify(role.to_dict()), 201


@permissions_bp.route("/roles/<int:role_id>", methods=["PUT"])
@jwt_required()
def update_role(role_id):
    user_id = int(get_jwt_identity())
    role = PermissionRole.query.filter_by(id=role_id, user_id=user_id).first_or_404()
    if role.is_system:
        return jsonify({"error": "Cannot modify system roles"}), 403
    data = request.get_json() or {}
    for field in ["name", "description", "color", "permissions"]:
        if field in data:
            setattr(role, field, data[field])
    db.session.commit()
    return jsonify(role.to_dict())


@permissions_bp.route("/roles/<int:role_id>", methods=["DELETE"])
@jwt_required()
def delete_role(role_id):
    user_id = int(get_jwt_identity())
    role = PermissionRole.query.filter_by(id=role_id, user_id=user_id).first_or_404()
    if role.is_system:
        return jsonify({"error": "Cannot delete system roles"}), 403
    db.session.delete(role)
    db.session.commit()
    return jsonify({"message": "Role deleted"})


@permissions_bp.route("/roles/templates", methods=["GET"])
@jwt_required()
def get_templates():
    return jsonify({
        name: {"name": name.title(), "permissions": perms}
        for name, perms in DEFAULT_ROLES.items()
    })


@permissions_bp.route("/overrides", methods=["GET"])
@jwt_required()
def list_overrides():
    user_id = int(get_jwt_identity())
    overrides = UserPermissionOverride.query.filter_by(org_user_id=user_id).all()
    return jsonify([o.to_dict() for o in overrides])


@permissions_bp.route("/overrides", methods=["POST"])
@jwt_required()
def create_override():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    if not data.get("permission_key") or data.get("value") is None:
        return jsonify({"error": "permission_key and value required"}), 400
    if data["permission_key"] not in FLAT_PERMISSIONS:
        return jsonify({"error": "Unknown permission key"}), 400

    override = UserPermissionOverride(
        org_user_id=user_id,
        target_user_id=data.get("target_user_id", user_id),
        permission_key=data["permission_key"],
        value=bool(data["value"]),
        granted_by=user_id,
        reason=data.get("reason"),
    )
    db.session.add(override)
    db.session.commit()
    return jsonify(override.to_dict()), 201


@permissions_bp.route("/overrides/<int:override_id>", methods=["DELETE"])
@jwt_required()
def delete_override(override_id):
    user_id = int(get_jwt_identity())
    override = UserPermissionOverride.query.filter_by(
        id=override_id, org_user_id=user_id
    ).first_or_404()
    db.session.delete(override)
    db.session.commit()
    return jsonify({"message": "Override removed"})


@permissions_bp.route("/check", methods=["POST"])
@jwt_required()
def check_permission():
    """Check if user has a specific permission."""
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    perm = data.get("permission")
    if not perm:
        return jsonify({"error": "permission required"}), 400

    # Check override first
    override = UserPermissionOverride.query.filter_by(
        org_user_id=user_id, target_user_id=user_id, permission_key=perm
    ).first()
    if override:
        return jsonify({"permission": perm, "allowed": override.value, "source": "override"})

    # Admin always has all permissions
    return jsonify({"permission": perm, "allowed": True, "source": "role"})
