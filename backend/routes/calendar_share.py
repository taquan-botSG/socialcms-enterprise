"""Calendar sharing & collaboration link routes."""
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.enterprise import CalendarShareLink

calendar_share_bp = Blueprint("calendar_share", __name__, url_prefix="/api/calendar-share")


@calendar_share_bp.route("", methods=["GET"])
@jwt_required()
def list_links():
    user_id = int(get_jwt_identity())
    links = CalendarShareLink.query.filter_by(user_id=user_id).all()
    return jsonify([l.to_dict() for l in links])


@calendar_share_bp.route("", methods=["POST"])
@jwt_required()
def create_link():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    link = CalendarShareLink(
        user_id=user_id,
        name=data.get("name", "Shared Calendar"),
        description=data.get("description"),
        permission_level=data.get("permission_level", "view"),
        platforms=data.get("platforms", []),
        expires_at=None,  # no expiry by default
        allow_suggestions=data.get("allow_suggestions", False),
        show_drafts=data.get("show_drafts", False),
    )
    if data.get("password"):
        import hashlib, os
        salt = os.urandom(16).hex()
        link.password_hash = salt + ":" + hashlib.sha256(
            (salt + data["password"]).encode()
        ).hexdigest()

    if data.get("expires_days"):
        from datetime import datetime, timezone, timedelta
        link.expires_at = datetime.now(timezone.utc) + timedelta(days=int(data["expires_days"]))

    db.session.add(link)
    db.session.commit()
    result = link.to_dict()
    result["share_url"] = f"/calendar/shared/{link.token}"
    return jsonify(result), 201


@calendar_share_bp.route("/<int:link_id>", methods=["PUT"])
@jwt_required()
def update_link(link_id):
    user_id = int(get_jwt_identity())
    link = CalendarShareLink.query.filter_by(id=link_id, user_id=user_id).first_or_404()
    data = request.get_json() or {}
    for field in ["name", "description", "permission_level", "platforms",
                  "is_active", "allow_suggestions", "show_drafts"]:
        if field in data:
            setattr(link, field, data[field])
    db.session.commit()
    return jsonify(link.to_dict())


@calendar_share_bp.route("/<int:link_id>", methods=["DELETE"])
@jwt_required()
def delete_link(link_id):
    user_id = int(get_jwt_identity())
    link = CalendarShareLink.query.filter_by(id=link_id, user_id=user_id).first_or_404()
    db.session.delete(link)
    db.session.commit()
    return jsonify({"message": "Share link deleted"})


@calendar_share_bp.route("/view/<token>", methods=["GET"])
def view_shared_calendar(token):
    """Public endpoint to view a shared calendar."""
    link = CalendarShareLink.query.filter_by(token=token, is_active=True).first()
    if not link:
        return jsonify({"error": "Share link not found or expired"}), 404

    from datetime import datetime, timezone
    if link.expires_at and link.expires_at < datetime.now(timezone.utc):
        return jsonify({"error": "Share link has expired"}), 410

    link.view_count += 1
    db.session.commit()

    # Return calendar data (simulated)
    return jsonify({
        "calendar": {
            "name": link.name,
            "description": link.description,
            "permission_level": link.permission_level,
            "platforms": link.platforms,
            "allow_suggestions": link.allow_suggestions,
        },
        "posts": [
            {
                "id": 1,
                "title": "Summer Campaign Launch",
                "platform": "twitter",
                "scheduled_at": "2026-03-28T10:00:00Z",
                "status": "scheduled",
            },
            {
                "id": 2,
                "title": "Product Announcement",
                "platform": "instagram",
                "scheduled_at": "2026-03-29T14:00:00Z",
                "status": "scheduled",
            },
        ],
        "view_count": link.view_count,
    })


@calendar_share_bp.route("/view/<token>/suggest", methods=["POST"])
def suggest_content(token):
    """Allow viewers to suggest content (if permission allows)."""
    link = CalendarShareLink.query.filter_by(token=token, is_active=True).first()
    if not link:
        return jsonify({"error": "Share link not found"}), 404
    if not link.allow_suggestions:
        return jsonify({"error": "Suggestions not allowed on this calendar"}), 403
    data = request.get_json() or {}
    return jsonify({
        "message": "Suggestion submitted for review",
        "suggestion": data.get("content"),
        "status": "pending_review",
    })
