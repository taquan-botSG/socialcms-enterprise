from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.scheduled_post import ScheduledPost

scheduled_bp = Blueprint("scheduled", __name__, url_prefix="/api/scheduled")


@scheduled_bp.route("/", methods=["GET"])
@jwt_required()
def list_scheduled():
    user_id = get_jwt_identity()
    status = request.args.get("status")
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)

    query = ScheduledPost.query.filter_by(user_id=int(user_id))
    if status:
        query = query.filter_by(status=status)

    paginated = query.order_by(ScheduledPost.scheduled_at.asc()).paginate(
        page=page, per_page=per_page, error_out=False
    )

    return jsonify(
        {
            "scheduled_posts": [s.to_dict() for s in paginated.items],
            "total": paginated.total,
            "page": page,
            "pages": paginated.pages,
        }
    )


@scheduled_bp.route("/<int:post_id>", methods=["GET"])
@jwt_required()
def get_scheduled(post_id):
    user_id = get_jwt_identity()
    post = ScheduledPost.query.filter_by(id=post_id, user_id=int(user_id)).first_or_404()
    return jsonify({"scheduled_post": post.to_dict()})


@scheduled_bp.route("/", methods=["POST"])
@jwt_required()
def create_scheduled():
    user_id = get_jwt_identity()
    data = request.get_json() or {}

    if not data.get("content"):
        return jsonify({"error": "Content is required"}), 400
    if not data.get("scheduled_at"):
        return jsonify({"error": "scheduled_at is required"}), 400
    if not data.get("platforms"):
        return jsonify({"error": "At least one platform is required"}), 400

    try:
        scheduled_at = datetime.fromisoformat(data["scheduled_at"].replace("Z", "+00:00"))
    except ValueError:
        return jsonify({"error": "Invalid scheduled_at format. Use ISO 8601"}), 400

    if scheduled_at <= datetime.now(timezone.utc):
        return jsonify({"error": "Scheduled time must be in the future"}), 400

    post = ScheduledPost(
        user_id=int(user_id),
        draft_id=data.get("draft_id"),
        platforms=data["platforms"],
        title=data.get("title"),
        content=data["content"],
        media_urls=data.get("media_urls", []),
        hashtags=data.get("hashtags", []),
        scheduled_at=scheduled_at,
        status="pending",
    )
    db.session.add(post)
    db.session.commit()
    return jsonify({"scheduled_post": post.to_dict()}), 201


@scheduled_bp.route("/<int:post_id>", methods=["PUT"])
@jwt_required()
def update_scheduled(post_id):
    user_id = get_jwt_identity()
    post = ScheduledPost.query.filter_by(id=post_id, user_id=int(user_id)).first_or_404()

    if post.status != "pending":
        return jsonify({"error": "Only pending posts can be updated"}), 400

    data = request.get_json() or {}
    for field in ["title", "content", "platforms", "hashtags", "media_urls"]:
        if field in data:
            setattr(post, field, data[field])

    if "scheduled_at" in data:
        try:
            post.scheduled_at = datetime.fromisoformat(data["scheduled_at"].replace("Z", "+00:00"))
        except ValueError:
            return jsonify({"error": "Invalid scheduled_at format"}), 400

    db.session.commit()
    return jsonify({"scheduled_post": post.to_dict()})


@scheduled_bp.route("/<int:post_id>", methods=["DELETE"])
@jwt_required()
def delete_scheduled(post_id):
    user_id = get_jwt_identity()
    post = ScheduledPost.query.filter_by(id=post_id, user_id=int(user_id)).first_or_404()
    post.status = "cancelled"
    db.session.commit()
    return jsonify({"message": "Scheduled post cancelled"})


@scheduled_bp.route("/calendar", methods=["GET"])
@jwt_required()
def calendar_view():
    """Return scheduled posts for a date range (for calendar view)."""
    user_id = get_jwt_identity()
    start = request.args.get("start")
    end = request.args.get("end")

    query = ScheduledPost.query.filter_by(user_id=int(user_id))
    if start:
        try:
            start_dt = datetime.fromisoformat(start.replace("Z", "+00:00"))
            query = query.filter(ScheduledPost.scheduled_at >= start_dt)
        except ValueError:
            pass
    if end:
        try:
            end_dt = datetime.fromisoformat(end.replace("Z", "+00:00"))
            query = query.filter(ScheduledPost.scheduled_at <= end_dt)
        except ValueError:
            pass

    posts = query.order_by(ScheduledPost.scheduled_at.asc()).all()
    return jsonify({"events": [p.to_dict() for p in posts]})
