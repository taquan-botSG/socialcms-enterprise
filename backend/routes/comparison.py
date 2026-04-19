from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.post import Post
from models.user import User

comparison_bp = Blueprint("comparison", __name__, url_prefix="/api/comparison")


def get_current_user():
    return User.query.get(int(get_jwt_identity()))


@comparison_bp.route("/posts", methods=["POST"])
@jwt_required()
def compare_posts():
    """Side-by-side comparison of posts performance"""
    user = get_current_user()
    data = request.get_json() or {}
    post_ids = data.get("post_ids", [])
    
    if len(post_ids) < 2:
        return jsonify({"error": "At least 2 post IDs required"}), 400
    if len(post_ids) > 5:
        return jsonify({"error": "Maximum 5 posts for comparison"}), 400
    
    posts = Post.query.filter(Post.id.in_(post_ids), Post.user_id == user.id).all()
    
    if len(posts) < 2:
        return jsonify({"error": "Posts not found or not accessible"}), 404
    
    # Build comparison data
    comparison = []
    metrics = ["likes", "comments", "shares", "views", "clicks", "reach"]
    
    for post in posts:
        engagement = post.engagement or {}
        post_data = post.to_dict()
        post_data["metrics"] = {}
        
        for metric in metrics:
            post_data["metrics"][metric] = engagement.get(metric, 0)
        
        # Engagement rate calculation
        total_engagement = sum(engagement.get(m, 0) for m in ["likes", "comments", "shares"])
        reach = engagement.get("reach", 1) or 1
        post_data["engagement_rate"] = round((total_engagement / reach) * 100, 2)
        
        comparison.append(post_data)
    
    # Find winners per metric
    winners = {}
    for metric in metrics + ["engagement_rate"]:
        values = [(p["id"], p["metrics"].get(metric, p.get("engagement_rate", 0))) for p in comparison]
        if metric == "engagement_rate":
            values = [(p["id"], p["engagement_rate"]) for p in comparison]
        max_val = max(v[1] for v in values)
        if max_val > 0:
            winners[metric] = [v[0] for v in values if v[1] == max_val]
    
    return jsonify({
        "posts": comparison,
        "winners": winners,
        "metrics": metrics,
    })
