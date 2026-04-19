"""Advanced search & filtering routes with saved searches."""
from datetime import datetime, timezone
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.enterprise import SavedSearch
from models.post import Post
from models.draft import Draft

search_bp = Blueprint("search", __name__, url_prefix="/api/search")


@search_bp.route("", methods=["GET"])
@jwt_required()
def global_search():
    """Full-text search across all content types."""
    user_id = int(get_jwt_identity())
    query = request.args.get("q", "").strip()
    search_type = request.args.get("type", "all")  # all, posts, drafts, analytics, inbox
    platform = request.args.get("platform")
    status = request.args.get("status")
    date_from = request.args.get("date_from")
    date_to = request.args.get("date_to")
    sort_by = request.args.get("sort_by", "relevance")
    page = int(request.args.get("page", 1))
    per_page = int(request.args.get("per_page", 20))

    results = {"posts": [], "drafts": [], "templates": [], "total": 0}

    if not query and not platform and not status:
        return jsonify({**results, "message": "Provide search query or filters"})

    # Search posts
    if search_type in ("all", "posts"):
        q = Post.query.filter_by(user_id=user_id)
        if query:
            q = q.filter(Post.content.ilike(f"%{query}%"))
        if platform:
            q = q.filter_by(platform=platform)
        posts = q.order_by(Post.created_at.desc()).limit(per_page).all()
        results["posts"] = [p.to_dict() for p in posts]

    # Search drafts
    if search_type in ("all", "drafts"):
        q = Draft.query.filter_by(user_id=user_id)
        if query:
            q = q.filter(Draft.content.ilike(f"%{query}%"))
        if platform:
            q = q.filter_by(platform=platform)
        drafts = q.order_by(Draft.updated_at.desc()).limit(per_page).all()
        results["drafts"] = [d.to_dict() for d in drafts]

    results["total"] = len(results["posts"]) + len(results["drafts"])
    results["query"] = query
    results["filters"] = {
        "platform": platform,
        "status": status,
        "date_from": date_from,
        "date_to": date_to,
        "sort_by": sort_by,
    }
    results["page"] = page
    results["per_page"] = per_page

    # Smart suggestions
    if query and len(query) >= 3:
        results["suggestions"] = _get_suggestions(query)

    return jsonify(results)


def _get_suggestions(query):
    """Generate smart search suggestions."""
    return [
        {"type": "filter", "label": f'Posts containing "{query}"', "action": "filter_posts"},
        {"type": "filter", "label": f'Drafts with "{query}"', "action": "filter_drafts"},
        {"type": "insight", "label": f"See analytics for #{query}", "action": "hashtag_analytics"},
    ]


@search_bp.route("/saved", methods=["GET"])
@jwt_required()
def list_saved_searches():
    user_id = int(get_jwt_identity())
    searches = (SavedSearch.query
                .filter_by(user_id=user_id)
                .order_by(SavedSearch.pin_to_top.desc(), SavedSearch.created_at.desc())
                .all())
    return jsonify([s.to_dict() for s in searches])


@search_bp.route("/saved", methods=["POST"])
@jwt_required()
def save_search():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    if not data.get("name"):
        return jsonify({"error": "Search name required"}), 400
    search = SavedSearch(
        user_id=user_id,
        name=data["name"],
        query=data.get("query"),
        search_type=data.get("search_type", "content"),
        filters=data.get("filters", {}),
        sort_by=data.get("sort_by", "relevance"),
        is_smart=data.get("is_smart", False),
        smart_config=data.get("smart_config", {}),
        pin_to_top=data.get("pin_to_top", False),
    )
    db.session.add(search)
    db.session.commit()
    return jsonify(search.to_dict()), 201


@search_bp.route("/saved/<int:search_id>", methods=["PUT"])
@jwt_required()
def update_saved_search(search_id):
    user_id = int(get_jwt_identity())
    search = SavedSearch.query.filter_by(id=search_id, user_id=user_id).first_or_404()
    data = request.get_json() or {}
    for field in ["name", "query", "filters", "sort_by", "is_smart", "smart_config", "pin_to_top"]:
        if field in data:
            setattr(search, field, data[field])
    db.session.commit()
    return jsonify(search.to_dict())


@search_bp.route("/saved/<int:search_id>", methods=["DELETE"])
@jwt_required()
def delete_saved_search(search_id):
    user_id = int(get_jwt_identity())
    search = SavedSearch.query.filter_by(id=search_id, user_id=user_id).first_or_404()
    db.session.delete(search)
    db.session.commit()
    return jsonify({"message": "Saved search deleted"})


@search_bp.route("/saved/<int:search_id>/run", methods=["POST"])
@jwt_required()
def run_saved_search(search_id):
    user_id = int(get_jwt_identity())
    search = SavedSearch.query.filter_by(id=search_id, user_id=user_id).first_or_404()
    search.run_count += 1
    search.last_run = datetime.now(timezone.utc)
    db.session.commit()
    # Execute the search
    q = search.query or ""
    filters = search.filters or {}
    return global_search()  # delegate to main search


@search_bp.route("/filters", methods=["GET"])
@jwt_required()
def get_filter_options():
    """Return available filter options for the search UI."""
    return jsonify({
        "platforms": ["twitter", "instagram", "facebook", "linkedin", "tiktok"],
        "statuses": ["published", "scheduled", "draft", "pending_approval", "failed"],
        "content_types": ["image", "video", "text", "carousel", "story", "reel"],
        "date_ranges": ["today", "yesterday", "last_7_days", "last_30_days", "last_90_days", "custom"],
        "sort_options": ["relevance", "date_desc", "date_asc", "engagement_desc", "reach_desc"],
        "smart_filters": [
            {"id": "high_engagement", "label": "High Engagement Posts", "description": "Posts with above-average engagement"},
            {"id": "needs_response", "label": "Needs Response", "description": "Messages awaiting reply"},
            {"id": "expiring_soon", "label": "Expiring Soon", "description": "Scheduled posts in next 24h"},
            {"id": "trending_hashtags", "label": "Trending Hashtags", "description": "Content with trending tags"},
            {"id": "top_performers", "label": "Top Performers", "description": "Your best performing content"},
        ],
    })


@search_bp.route("/suggest", methods=["GET"])
@jwt_required()
def search_suggest():
    """Real-time search suggestions as user types."""
    query = request.args.get("q", "").strip()
    if len(query) < 2:
        return jsonify({"suggestions": []})

    user_id = int(get_jwt_identity())
    suggestions = []

    # Search posts
    posts = Post.query.filter(
        Post.user_id == user_id,
        Post.content.ilike(f"%{query}%")
    ).limit(3).all()
    for p in posts:
        suggestions.append({
            "type": "post",
            "id": p.id,
            "label": p.content[:60] + "..." if len(p.content) > 60 else p.content,
            "platform": p.platform,
        })

    # Search drafts
    drafts = Draft.query.filter(
        Draft.user_id == user_id,
        Draft.content.ilike(f"%{query}%")
    ).limit(3).all()
    for d in drafts:
        suggestions.append({
            "type": "draft",
            "id": d.id,
            "label": d.content[:60] + "..." if len(d.content) > 60 else d.content,
            "platform": d.platform,
        })

    return jsonify({"query": query, "suggestions": suggestions[:6]})
