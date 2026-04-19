from datetime import date, timedelta, datetime
import random
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.analytics import Analytics
from models.post import Post

analytics_bp = Blueprint("analytics", __name__, url_prefix="/api/analytics")


def seed_demo_data(user_id):
    """Seed demo analytics data if none exists."""
    existing = Analytics.query.filter_by(user_id=user_id).count()
    if existing > 0:
        return

    platforms = ["facebook", "rednote", "reddit", "twitter", "linkedin"]
    today = date.today()

    for i in range(30):
        d = today - timedelta(days=i)
        for platform in platforms:
            record = Analytics(
                user_id=user_id,
                platform=platform,
                metric_date=d,
                impressions=random.randint(500, 5000),
                reach=random.randint(300, 3000),
                likes=random.randint(10, 200),
                comments=random.randint(2, 50),
                shares=random.randint(1, 30),
                clicks=random.randint(20, 500),
                followers_gained=random.randint(0, 15),
                engagement_rate=round(random.uniform(1.5, 8.0), 2),
            )
            db.session.add(record)
    db.session.commit()


@analytics_bp.route("/overview", methods=["GET"])
@jwt_required()
def overview():
    user_id = int(get_jwt_identity())
    seed_demo_data(user_id)

    days = request.args.get("days", 30, type=int)
    platform = request.args.get("platform")
    start_date = date.today() - timedelta(days=days)

    query = Analytics.query.filter(
        Analytics.user_id == user_id,
        Analytics.metric_date >= start_date,
    )
    if platform and platform != "all":
        query = query.filter_by(platform=platform)

    records = query.order_by(Analytics.metric_date.asc()).all()

    # Aggregate totals
    totals = {
        "impressions": sum(r.impressions for r in records),
        "reach": sum(r.reach for r in records),
        "likes": sum(r.likes for r in records),
        "comments": sum(r.comments for r in records),
        "shares": sum(r.shares for r in records),
        "clicks": sum(r.clicks for r in records),
        "followers_gained": sum(r.followers_gained for r in records),
        "avg_engagement_rate": round(
            sum(r.engagement_rate for r in records) / len(records) if records else 0, 2
        ),
    }

    # Daily series
    series = [r.to_dict() for r in records]

    return jsonify({"totals": totals, "series": series})


@analytics_bp.route("/by-platform", methods=["GET"])
@jwt_required()
def by_platform():
    user_id = int(get_jwt_identity())
    seed_demo_data(user_id)

    days = request.args.get("days", 30, type=int)
    start_date = date.today() - timedelta(days=days)

    from sqlalchemy import func

    results = (
        db.session.query(
            Analytics.platform,
            func.sum(Analytics.impressions).label("impressions"),
            func.sum(Analytics.reach).label("reach"),
            func.sum(Analytics.likes).label("likes"),
            func.sum(Analytics.comments).label("comments"),
            func.sum(Analytics.shares).label("shares"),
            func.avg(Analytics.engagement_rate).label("avg_engagement_rate"),
        )
        .filter(Analytics.user_id == user_id, Analytics.metric_date >= start_date)
        .group_by(Analytics.platform)
        .all()
    )

    data = [
        {
            "platform": r.platform,
            "impressions": int(r.impressions or 0),
            "reach": int(r.reach or 0),
            "likes": int(r.likes or 0),
            "comments": int(r.comments or 0),
            "shares": int(r.shares or 0),
            "avg_engagement_rate": round(float(r.avg_engagement_rate or 0), 2),
        }
        for r in results
    ]

    return jsonify({"platforms": data})


@analytics_bp.route("/top-posts", methods=["GET"])
@jwt_required()
def top_posts():
    user_id = int(get_jwt_identity())
    limit = request.args.get("limit", 5, type=int)
    platform = request.args.get("platform")

    query = Post.query.filter_by(user_id=user_id)
    if platform and platform != "all":
        query = query.filter_by(platform=platform)

    posts = query.order_by(Post.created_at.desc()).limit(limit).all()

    result = []
    for p in posts:
        d = p.to_dict()
        # Add mock engagement metrics
        d["engagement_summary"] = {
            "likes": random.randint(10, 500),
            "comments": random.randint(2, 80),
            "shares": random.randint(1, 60),
            "impressions": random.randint(500, 10000),
        }
        result.append(d)

    return jsonify({"top_posts": result})
