"""
Competitor Analysis routes - Iteration 2
"""
import random
from datetime import datetime, date, timedelta, timezone
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.advanced_analytics import Competitor

competitors_bp = Blueprint("competitors", __name__, url_prefix="/api/competitors")

MOCK_COMPETITORS = [
    {
        "name": "BrandBoost Pro",
        "handle": "@brandboostpro",
        "platform": "twitter",
        "category": "SaaS / Marketing Tools",
        "followers": 142500,
        "following": 3200,
        "avg_engagement_rate": 4.2,
        "posts_per_week": 14,
        "top_content_types": ["Educational threads", "Product tips", "Case studies"],
        "audience_overlap": 38.5,
    },
    {
        "name": "ContentFlow",
        "handle": "@contentflow",
        "platform": "twitter",
        "category": "Content Management",
        "followers": 89300,
        "following": 1800,
        "avg_engagement_rate": 3.8,
        "posts_per_week": 10,
        "top_content_types": ["How-to guides", "Product demos", "Customer stories"],
        "audience_overlap": 42.1,
    },
    {
        "name": "SocialPilot HQ",
        "handle": "@socialpilothq",
        "platform": "linkedin",
        "category": "Social Media Management",
        "followers": 225000,
        "following": 5600,
        "avg_engagement_rate": 5.1,
        "posts_per_week": 7,
        "top_content_types": ["Industry insights", "Expert interviews", "Reports"],
        "audience_overlap": 55.3,
    },
    {
        "name": "ViralReach",
        "handle": "@viralreach",
        "platform": "instagram",
        "category": "Growth Hacking",
        "followers": 315000,
        "following": 8900,
        "avg_engagement_rate": 6.7,
        "posts_per_week": 21,
        "top_content_types": ["Reels", "Carousels", "UGC reposts"],
        "audience_overlap": 28.9,
    },
    {
        "name": "MetricsMaster",
        "handle": "@metricsmaster",
        "platform": "facebook",
        "category": "Analytics & Insights",
        "followers": 78600,
        "following": 2100,
        "avg_engagement_rate": 2.9,
        "posts_per_week": 5,
        "top_content_types": ["Data visualizations", "Research posts", "Polls"],
        "audience_overlap": 31.4,
    },
]


def _gen_weekly_data(base_engagement, weeks=12):
    """Generate historical weekly metrics."""
    data = []
    for i in range(weeks):
        week_date = date.today() - timedelta(weeks=i)
        data.append({
            "week": week_date.isoformat(),
            "engagement_rate": round(base_engagement + random.uniform(-1.5, 1.5), 2),
            "posts": random.randint(3, 25),
            "likes": random.randint(500, 8000),
            "comments": random.randint(50, 800),
            "shares": random.randint(20, 300),
        })
    data.reverse()
    return data


def _seed_competitors(user_id):
    existing = Competitor.query.filter_by(user_id=user_id).count()
    if existing > 0:
        return
    for c in MOCK_COMPETITORS:
        comp = Competitor(
            user_id=user_id,
            name=c["name"],
            handle=c["handle"],
            platform=c["platform"],
            category=c["category"],
            followers=c["followers"],
            following=c["following"],
            avg_engagement_rate=c["avg_engagement_rate"],
            posts_per_week=c["posts_per_week"],
            top_content_types=c["top_content_types"],
            audience_overlap=c["audience_overlap"],
            weekly_data=_gen_weekly_data(c["avg_engagement_rate"]),
        )
        db.session.add(comp)
    db.session.commit()


@competitors_bp.route("", methods=["GET"])
@jwt_required()
def list_competitors():
    user_id = int(get_jwt_identity())
    _seed_competitors(user_id)
    
    platform = request.args.get("platform")
    query = Competitor.query.filter_by(user_id=user_id)
    if platform and platform != "all":
        query = query.filter_by(platform=platform)
    
    competitors = query.order_by(Competitor.followers.desc()).all()
    return jsonify({"competitors": [c.to_dict() for c in competitors]})


@competitors_bp.route("/<int:comp_id>", methods=["GET"])
@jwt_required()
def get_competitor(comp_id):
    user_id = int(get_jwt_identity())
    comp = Competitor.query.filter_by(id=comp_id, user_id=user_id).first_or_404()
    return jsonify({"competitor": comp.to_dict()})


@competitors_bp.route("", methods=["POST"])
@jwt_required()
def add_competitor():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    comp = Competitor(
        user_id=user_id,
        name=data.get("name", "New Competitor"),
        handle=data.get("handle", ""),
        platform=data.get("platform", "twitter"),
        category=data.get("category", ""),
        followers=data.get("followers", 0),
        following=data.get("following", 0),
        avg_engagement_rate=data.get("avg_engagement_rate", 0.0),
        posts_per_week=data.get("posts_per_week", 0.0),
        top_content_types=data.get("top_content_types", []),
        audience_overlap=data.get("audience_overlap", 0.0),
        weekly_data=_gen_weekly_data(data.get("avg_engagement_rate", 3.0)),
    )
    db.session.add(comp)
    db.session.commit()
    return jsonify({"competitor": comp.to_dict()}), 201


@competitors_bp.route("/<int:comp_id>", methods=["DELETE"])
@jwt_required()
def remove_competitor(comp_id):
    user_id = int(get_jwt_identity())
    comp = Competitor.query.filter_by(id=comp_id, user_id=user_id).first_or_404()
    db.session.delete(comp)
    db.session.commit()
    return jsonify({"success": True})


@competitors_bp.route("/comparison", methods=["GET"])
@jwt_required()
def comparison():
    """Side-by-side comparison of self vs competitors."""
    user_id = int(get_jwt_identity())
    _seed_competitors(user_id)
    
    from models.analytics import Analytics
    from datetime import date as d
    
    # Self metrics (last 30 days)
    start = d.today() - timedelta(days=30)
    own_records = Analytics.query.filter(
        Analytics.user_id == user_id,
        Analytics.metric_date >= start,
    ).all()
    
    own_data = {
        "name": "Your Account",
        "handle": "@your_account",
        "followers": random.randint(5000, 50000),
        "avg_engagement_rate": round(sum(r.engagement_rate for r in own_records) / len(own_records), 2) if own_records else round(random.uniform(2, 5), 2),
        "posts_per_week": round(random.uniform(5, 15), 1),
        "impressions": sum(r.impressions for r in own_records) if own_records else random.randint(10000, 100000),
        "reach": sum(r.reach for r in own_records) if own_records else random.randint(5000, 50000),
    }
    
    competitors = Competitor.query.filter_by(user_id=user_id).all()
    comp_data = [c.to_dict() for c in competitors[:5]]
    
    return jsonify({
        "own_data": own_data,
        "competitors": comp_data,
        "metrics_compared": ["followers", "avg_engagement_rate", "posts_per_week"],
    })
