"""
Advanced Analytics routes - Iteration 2
Covers: heatmap, audience insights, engagement tracking, conversion metrics
"""
import random
import json
import io
import csv
from datetime import date, datetime, timedelta, timezone
from flask import Blueprint, request, jsonify, Response
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.advanced_analytics import AudienceInsight, EngagementEvent

adv_analytics_bp = Blueprint("adv_analytics", __name__, url_prefix="/api/advanced-analytics")

PLATFORMS = ["twitter", "facebook", "instagram", "linkedin", "rednote"]
HOURS = list(range(24))
DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

# Best posting time heat data per platform
PLATFORM_HEATMAPS = {
    "twitter": [
        # day 0=Mon..6=Sun, hour, score 0-100
        {"day": 0, "hour": 9, "score": 85}, {"day": 0, "hour": 12, "score": 90},
        {"day": 0, "hour": 17, "score": 78}, {"day": 1, "hour": 9, "score": 82},
        {"day": 1, "hour": 13, "score": 88}, {"day": 2, "hour": 12, "score": 92},
        {"day": 2, "hour": 17, "score": 80}, {"day": 3, "hour": 9, "score": 75},
        {"day": 3, "hour": 12, "score": 85}, {"day": 4, "hour": 9, "score": 70},
        {"day": 4, "hour": 12, "score": 82}, {"day": 5, "hour": 10, "score": 60},
        {"day": 5, "hour": 14, "score": 55}, {"day": 6, "hour": 10, "score": 58},
        {"day": 6, "hour": 15, "score": 52},
    ],
    "facebook": [
        {"day": 0, "hour": 9, "score": 80}, {"day": 0, "hour": 13, "score": 88},
        {"day": 1, "hour": 9, "score": 85}, {"day": 1, "hour": 14, "score": 90},
        {"day": 2, "hour": 9, "score": 82}, {"day": 2, "hour": 13, "score": 85},
        {"day": 3, "hour": 10, "score": 80}, {"day": 3, "hour": 14, "score": 82},
        {"day": 4, "hour": 9, "score": 75}, {"day": 4, "hour": 13, "score": 78},
        {"day": 5, "hour": 10, "score": 65}, {"day": 5, "hour": 14, "score": 70},
        {"day": 6, "hour": 11, "score": 62}, {"day": 6, "hour": 16, "score": 60},
    ],
    "instagram": [
        {"day": 0, "hour": 6, "score": 75}, {"day": 0, "hour": 11, "score": 92},
        {"day": 0, "hour": 19, "score": 88}, {"day": 1, "hour": 6, "score": 72},
        {"day": 1, "hour": 11, "score": 88}, {"day": 2, "hour": 11, "score": 90},
        {"day": 2, "hour": 19, "score": 85}, {"day": 3, "hour": 11, "score": 85},
        {"day": 3, "hour": 19, "score": 80}, {"day": 4, "hour": 11, "score": 88},
        {"day": 4, "hour": 19, "score": 90}, {"day": 5, "hour": 11, "score": 78},
        {"day": 5, "hour": 14, "score": 80}, {"day": 6, "hour": 11, "score": 82},
        {"day": 6, "hour": 14, "score": 85},
    ],
    "linkedin": [
        {"day": 0, "hour": 8, "score": 88}, {"day": 0, "hour": 12, "score": 85},
        {"day": 1, "hour": 8, "score": 92}, {"day": 1, "hour": 12, "score": 88},
        {"day": 2, "hour": 8, "score": 90}, {"day": 2, "hour": 12, "score": 92},
        {"day": 3, "hour": 8, "score": 88}, {"day": 3, "hour": 12, "score": 85},
        {"day": 4, "hour": 8, "score": 82}, {"day": 4, "hour": 12, "score": 80},
        {"day": 5, "hour": 9, "score": 45}, {"day": 5, "hour": 12, "score": 40},
        {"day": 6, "hour": 9, "score": 35}, {"day": 6, "hour": 12, "score": 30},
    ],
    "rednote": [
        {"day": 0, "hour": 12, "score": 88}, {"day": 0, "hour": 20, "score": 92},
        {"day": 1, "hour": 12, "score": 85}, {"day": 1, "hour": 20, "score": 90},
        {"day": 2, "hour": 12, "score": 82}, {"day": 2, "hour": 21, "score": 88},
        {"day": 3, "hour": 12, "score": 85}, {"day": 3, "hour": 20, "score": 90},
        {"day": 4, "hour": 12, "score": 88}, {"day": 4, "hour": 21, "score": 92},
        {"day": 5, "hour": 10, "score": 82}, {"day": 5, "hour": 15, "score": 88},
        {"day": 5, "hour": 20, "score": 90}, {"day": 6, "hour": 10, "score": 85},
        {"day": 6, "hour": 15, "score": 90}, {"day": 6, "hour": 20, "score": 92},
    ],
}


def _get_full_heatmap(platform):
    """Generate a full 7x24 heatmap, filling gaps with low scores."""
    base_data = PLATFORM_HEATMAPS.get(platform, PLATFORM_HEATMAPS["twitter"])
    base_map = {(d["day"], d["hour"]): d["score"] for d in base_data}
    full = []
    for day_idx in range(7):
        for hour in range(24):
            score = base_map.get((day_idx, hour), random.randint(5, 35))
            full.append({
                "day": day_idx,
                "day_name": DAYS[day_idx],
                "hour": hour,
                "score": score,
                "label": f"{hour:02d}:00",
            })
    return full


def _seed_audience_data(user_id):
    existing = AudienceInsight.query.filter_by(user_id=user_id).count()
    if existing > 0:
        return

    today = date.today()
    interests = [
        ["Technology", "AI/ML", "Startups", "Design", "Marketing"],
        ["Fashion", "Beauty", "Lifestyle", "Travel", "Food"],
        ["Finance", "Investing", "Business", "Leadership", "Strategy"],
    ]
    locations = [
        [{"country": "United States", "pct": 35}, {"country": "United Kingdom", "pct": 12},
         {"country": "Canada", "pct": 8}, {"country": "Australia", "pct": 6}, {"country": "Germany", "pct": 5}],
    ]
    
    for platform in PLATFORMS:
        for i in range(7):
            d = today - timedelta(days=i)
            insight_interests = random.choice(interests)
            record = AudienceInsight(
                user_id=user_id,
                platform=platform,
                insight_date=d,
                age_13_17=round(random.uniform(2, 8), 1),
                age_18_24=round(random.uniform(18, 32), 1),
                age_25_34=round(random.uniform(25, 38), 1),
                age_35_44=round(random.uniform(14, 22), 1),
                age_45_54=round(random.uniform(5, 12), 1),
                age_55_plus=round(random.uniform(2, 8), 1),
                gender_male=round(random.uniform(38, 58), 1),
                gender_female=round(random.uniform(38, 58), 1),
                gender_other=round(random.uniform(2, 8), 1),
                top_interests=[{"topic": t, "pct": round(random.uniform(10, 40), 1)} for t in insight_interests],
                top_locations=random.choice(locations),
                total_followers=random.randint(1500, 25000),
                new_followers=random.randint(5, 150),
            )
            db.session.add(record)
    db.session.commit()


def _seed_engagement_events(user_id):
    existing = EngagementEvent.query.filter_by(user_id=user_id).count()
    if existing > 0:
        return

    event_types = ["reply", "share", "save", "repost", "like", "click"]
    for platform in PLATFORMS:
        for event_type in event_types:
            for i in range(30):
                dt = datetime.now(timezone.utc) - timedelta(days=i)
                record = EngagementEvent(
                    user_id=user_id,
                    platform=platform,
                    event_type=event_type,
                    count=random.randint(1, 200),
                    event_date=dt,
                )
                db.session.add(record)
    db.session.commit()


@adv_analytics_bp.route("/heatmap", methods=["GET"])
@jwt_required()
def heatmap():
    """Return posting time heatmap data for a platform."""
    platform = request.args.get("platform", "twitter")
    data = _get_full_heatmap(platform)
    
    # Best times summary
    sorted_data = sorted(data, key=lambda x: x["score"], reverse=True)
    best_times = sorted_data[:5]
    
    return jsonify({
        "platform": platform,
        "heatmap": data,
        "best_times": best_times,
        "days": DAYS,
    })


@adv_analytics_bp.route("/heatmap/all", methods=["GET"])
@jwt_required()
def heatmap_all():
    """Return heatmap data for all platforms."""
    result = {}
    for platform in PLATFORMS:
        data = _get_full_heatmap(platform)
        sorted_data = sorted(data, key=lambda x: x["score"], reverse=True)
        result[platform] = {
            "heatmap": data,
            "best_time": sorted_data[0] if sorted_data else None,
        }
    return jsonify({"platforms": result, "days": DAYS})


@adv_analytics_bp.route("/audience", methods=["GET"])
@jwt_required()
def audience_insights():
    user_id = int(get_jwt_identity())
    _seed_audience_data(user_id)

    platform = request.args.get("platform", "twitter")
    
    insight = AudienceInsight.query.filter_by(
        user_id=user_id, platform=platform
    ).order_by(AudienceInsight.insight_date.desc()).first()

    if not insight:
        return jsonify({"error": "No data"}), 404

    # Top followers/influencers mock data
    top_followers = [
        {"name": f"@influencer_{i}", "followers": random.randint(5000, 500000),
         "engagement_rate": round(random.uniform(2, 8), 2), "platform": platform}
        for i in range(1, 6)
    ]
    top_followers.sort(key=lambda x: x["followers"], reverse=True)

    return jsonify({
        "insight": insight.to_dict(),
        "top_followers": top_followers,
        "platform": platform,
    })


@adv_analytics_bp.route("/audience/all-platforms", methods=["GET"])
@jwt_required()
def audience_all_platforms():
    user_id = int(get_jwt_identity())
    _seed_audience_data(user_id)

    result = {}
    for platform in PLATFORMS:
        insight = AudienceInsight.query.filter_by(
            user_id=user_id, platform=platform
        ).order_by(AudienceInsight.insight_date.desc()).first()
        if insight:
            result[platform] = insight.to_dict()

    return jsonify({"platforms": result})


@adv_analytics_bp.route("/engagement", methods=["GET"])
@jwt_required()
def engagement_tracking():
    user_id = int(get_jwt_identity())
    _seed_engagement_events(user_id)

    platform = request.args.get("platform")
    days = request.args.get("days", 30, type=int)
    start_date = datetime.now(timezone.utc) - timedelta(days=days)

    query = EngagementEvent.query.filter(
        EngagementEvent.user_id == user_id,
        EngagementEvent.event_date >= start_date,
    )
    if platform and platform != "all":
        query = query.filter_by(platform=platform)

    events = query.all()

    # Aggregate by event type
    by_type = {}
    for ev in events:
        if ev.event_type not in by_type:
            by_type[ev.event_type] = 0
        by_type[ev.event_type] += ev.count

    # Aggregate by platform
    by_platform = {}
    for ev in events:
        if ev.platform not in by_platform:
            by_platform[ev.platform] = {}
        if ev.event_type not in by_platform[ev.platform]:
            by_platform[ev.platform][ev.event_type] = 0
        by_platform[ev.platform][ev.event_type] += ev.count

    # Daily trend (last 7 days)
    daily_trend = []
    for i in range(7):
        day = datetime.now(timezone.utc) - timedelta(days=i)
        day_events = [e for e in events if e.event_date.date() == day.date()]
        daily_trend.append({
            "date": day.date().isoformat(),
            "replies": sum(e.count for e in day_events if e.event_type == "reply"),
            "shares": sum(e.count for e in day_events if e.event_type == "share"),
            "saves": sum(e.count for e in day_events if e.event_type == "save"),
            "reposts": sum(e.count for e in day_events if e.event_type == "repost"),
            "likes": sum(e.count for e in day_events if e.event_type == "like"),
        })
    daily_trend.reverse()

    return jsonify({
        "by_type": by_type,
        "by_platform": by_platform,
        "daily_trend": daily_trend,
        "total_events": sum(e.count for e in events),
    })


@adv_analytics_bp.route("/conversion", methods=["GET"])
@jwt_required()
def conversion_metrics():
    """Advanced conversion and funnel metrics."""
    platform = request.args.get("platform", "all")
    days = request.args.get("days", 30, type=int)
    
    # Mock conversion funnel data
    impressions = random.randint(50000, 200000)
    reach = int(impressions * random.uniform(0.4, 0.7))
    clicks = int(reach * random.uniform(0.02, 0.08))
    conversions = int(clicks * random.uniform(0.05, 0.25))
    
    funnel = [
        {"stage": "Impressions", "count": impressions, "rate": 100},
        {"stage": "Reach", "count": reach, "rate": round(reach / impressions * 100, 1)},
        {"stage": "Clicks", "count": clicks, "rate": round(clicks / reach * 100, 1) if reach else 0},
        {"stage": "Conversions", "count": conversions, "rate": round(conversions / clicks * 100, 1) if clicks else 0},
    ]

    # CTR by content type
    content_ctr = [
        {"content_type": "Image", "ctr": round(random.uniform(2, 6), 2), "avg_conversions": random.randint(5, 40)},
        {"content_type": "Video", "ctr": round(random.uniform(4, 10), 2), "avg_conversions": random.randint(10, 60)},
        {"content_type": "Text", "ctr": round(random.uniform(1, 4), 2), "avg_conversions": random.randint(2, 20)},
        {"content_type": "Carousel", "ctr": round(random.uniform(3, 8), 2), "avg_conversions": random.randint(8, 45)},
        {"content_type": "Story", "ctr": round(random.uniform(2, 7), 2), "avg_conversions": random.randint(5, 35)},
    ]

    return jsonify({
        "funnel": funnel,
        "content_ctr": content_ctr,
        "overall_ctr": round(clicks / impressions * 100, 2) if impressions else 0,
        "conversion_rate": round(conversions / clicks * 100, 2) if clicks else 0,
        "platform": platform,
        "days": days,
    })
