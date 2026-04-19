from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.post import Post

posts_bp = Blueprint("posts", __name__, url_prefix="/api/posts")

VALID_PLATFORMS = {"facebook", "rednote", "reddit", "twitter", "linkedin"}


@posts_bp.route("/", methods=["GET"])
@jwt_required()
def list_posts():
    user_id = get_jwt_identity()
    platform = request.args.get("platform")
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)

    query = Post.query.filter_by(user_id=int(user_id))
    if platform:
        query = query.filter_by(platform=platform)

    paginated = query.order_by(Post.created_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )

    return jsonify(
        {
            "posts": [p.to_dict() for p in paginated.items],
            "total": paginated.total,
            "page": page,
            "per_page": per_page,
            "pages": paginated.pages,
        }
    )


@posts_bp.route("/<int:post_id>", methods=["GET"])
@jwt_required()
def get_post(post_id):
    user_id = get_jwt_identity()
    post = Post.query.filter_by(id=post_id, user_id=int(user_id)).first_or_404()
    return jsonify({"post": post.to_dict()})


@posts_bp.route("/", methods=["POST"])
@jwt_required()
def create_post():
    user_id = get_jwt_identity()
    data = request.get_json() or {}

    if not data.get("content"):
        return jsonify({"error": "Content is required"}), 400
    if not data.get("platform") or data["platform"] not in VALID_PLATFORMS:
        return jsonify({"error": f"Platform must be one of: {', '.join(VALID_PLATFORMS)}"}), 400

    post = Post(
        user_id=int(user_id),
        platform=data["platform"],
        title=data.get("title"),
        content=data["content"],
        media_urls=data.get("media_urls", []),
        hashtags=data.get("hashtags", []),
        status=data.get("status", "published"),
        platform_post_id=data.get("platform_post_id"),
        engagement=data.get("engagement", {}),
    )
    db.session.add(post)
    db.session.commit()
    return jsonify({"post": post.to_dict()}), 201


@posts_bp.route("/<int:post_id>", methods=["PUT"])
@jwt_required()
def update_post(post_id):
    user_id = get_jwt_identity()
    post = Post.query.filter_by(id=post_id, user_id=int(user_id)).first_or_404()
    data = request.get_json() or {}

    for field in ["title", "content", "hashtags", "media_urls", "engagement", "status"]:
        if field in data:
            setattr(post, field, data[field])

    db.session.commit()
    return jsonify({"post": post.to_dict()})


@posts_bp.route("/<int:post_id>", methods=["DELETE"])
@jwt_required()
def delete_post(post_id):
    user_id = get_jwt_identity()
    post = Post.query.filter_by(id=post_id, user_id=int(user_id)).first_or_404()
    db.session.delete(post)
    db.session.commit()
    return jsonify({"message": "Post deleted"})


@posts_bp.route("/stats", methods=["GET"])
@jwt_required()
def post_stats():
    user_id = get_jwt_identity()
    from sqlalchemy import func

    stats = (
        db.session.query(Post.platform, func.count(Post.id).label("count"))
        .filter_by(user_id=int(user_id))
        .group_by(Post.platform)
        .all()
    )
    return jsonify({"stats": {s.platform: s.count for s in stats}})
