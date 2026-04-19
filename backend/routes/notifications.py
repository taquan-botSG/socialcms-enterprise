from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.notification import Notification
from models.user import User

notifications_bp = Blueprint("notifications", __name__, url_prefix="/api/notifications")


def get_current_user():
    return User.query.get(int(get_jwt_identity()))


@notifications_bp.route("", methods=["GET"])
@jwt_required()
def list_notifications():
    user = get_current_user()
    unread_only = request.args.get("unread") == "true"
    limit = min(int(request.args.get("limit", 50)), 100)
    
    query = Notification.query.filter_by(user_id=user.id)
    if unread_only:
        query = query.filter_by(is_read=False)
    
    notifications = query.order_by(Notification.created_at.desc()).limit(limit).all()
    unread_count = Notification.query.filter_by(user_id=user.id, is_read=False).count()
    
    return jsonify({
        "notifications": [n.to_dict() for n in notifications],
        "unread_count": unread_count,
    })


@notifications_bp.route("/mark-read", methods=["POST"])
@jwt_required()
def mark_read():
    user = get_current_user()
    data = request.get_json() or {}
    
    if data.get("all"):
        Notification.query.filter_by(user_id=user.id, is_read=False).update({"is_read": True})
    elif "ids" in data:
        Notification.query.filter(
            Notification.id.in_(data["ids"]),
            Notification.user_id == user.id
        ).update({"is_read": True}, synchronize_session=False)
    
    db.session.commit()
    return jsonify({"message": "Notifications marked as read"})


@notifications_bp.route("/<int:notif_id>", methods=["DELETE"])
@jwt_required()
def delete_notification(notif_id):
    user = get_current_user()
    notif = Notification.query.get_or_404(notif_id)
    
    if notif.user_id != user.id:
        return jsonify({"error": "Not authorized"}), 403
    
    db.session.delete(notif)
    db.session.commit()
    return jsonify({"message": "Notification deleted"})


@notifications_bp.route("/unread-count", methods=["GET"])
@jwt_required()
def unread_count():
    user = get_current_user()
    count = Notification.query.filter_by(user_id=user.id, is_read=False).count()
    return jsonify({"unread_count": count})
