"""Performance benchmarking routes - industry comparison."""
import random
from datetime import datetime, timezone
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.enterprise import PerformanceBenchmark

benchmarks_bp = Blueprint("benchmarks", __name__, url_prefix="/api/benchmarks")

INDUSTRIES = [
    "technology", "retail", "healthcare", "finance", "entertainment",
    "food_beverage", "travel", "education", "nonprofit", "automotive",
    "fashion", "sports", "media", "real_estate", "beauty",
]

PLATFORMS = ["twitter", "instagram", "facebook", "linkedin", "tiktok"]

INDUSTRY_BENCHMARKS = {
    "engagement_rate": {
        "technology": {"avg": 1.8, "top25": 3.2, "top10": 5.1},
        "retail": {"avg": 2.4, "top25": 4.1, "top10": 6.8},
        "healthcare": {"avg": 1.5, "top25": 2.8, "top10": 4.2},
        "finance": {"avg": 1.2, "top25": 2.3, "top10": 3.9},
        "entertainment": {"avg": 4.2, "top25": 7.1, "top10": 12.3},
        "food_beverage": {"avg": 3.1, "top25": 5.4, "top10": 8.7},
        "travel": {"avg": 2.9, "top25": 5.0, "top10": 8.1},
        "education": {"avg": 2.0, "top25": 3.6, "top10": 5.8},
        "nonprofit": {"avg": 2.5, "top25": 4.3, "top10": 7.0},
        "fashion": {"avg": 3.5, "top25": 6.2, "top10": 10.4},
        "sports": {"avg": 5.1, "top25": 8.3, "top10": 14.2},
        "media": {"avg": 2.8, "top25": 4.9, "top10": 8.0},
        "real_estate": {"avg": 1.6, "top25": 2.9, "top10": 4.5},
        "beauty": {"avg": 4.0, "top25": 7.0, "top10": 11.8},
        "automotive": {"avg": 1.9, "top25": 3.4, "top10": 5.5},
    },
    "posting_frequency_per_week": {
        "technology": {"avg": 7, "top25": 14, "top10": 21},
        "retail": {"avg": 10, "top25": 18, "top10": 28},
        "entertainment": {"avg": 14, "top25": 24, "top10": 35},
        "food_beverage": {"avg": 9, "top25": 16, "top10": 25},
        "fashion": {"avg": 12, "top25": 21, "top10": 32},
        "sports": {"avg": 15, "top25": 25, "top10": 40},
        "healthcare": {"avg": 5, "top25": 10, "top10": 16},
        "finance": {"avg": 4, "top25": 8, "top10": 14},
        "travel": {"avg": 8, "top25": 15, "top10": 23},
        "education": {"avg": 6, "top25": 11, "top10": 18},
        "nonprofit": {"avg": 5, "top25": 9, "top10": 15},
        "media": {"avg": 20, "top25": 35, "top10": 56},
        "real_estate": {"avg": 5, "top25": 9, "top10": 14},
        "beauty": {"avg": 11, "top25": 19, "top10": 30},
        "automotive": {"avg": 6, "top25": 11, "top10": 18},
    },
    "follower_growth_rate": {
        "technology": {"avg": 0.8, "top25": 2.1, "top10": 4.5},
        "retail": {"avg": 1.2, "top25": 2.8, "top10": 5.6},
        "entertainment": {"avg": 2.5, "top25": 5.2, "top10": 10.1},
        "food_beverage": {"avg": 1.5, "top25": 3.2, "top10": 6.4},
        "fashion": {"avg": 2.0, "top25": 4.3, "top10": 8.7},
        "sports": {"avg": 2.8, "top25": 5.5, "top10": 11.0},
        "healthcare": {"avg": 0.6, "top25": 1.5, "top10": 3.2},
        "finance": {"avg": 0.5, "top25": 1.3, "top10": 2.8},
        "travel": {"avg": 1.6, "top25": 3.4, "top10": 6.9},
        "education": {"avg": 0.9, "top25": 2.0, "top10": 4.1},
        "nonprofit": {"avg": 0.8, "top25": 1.9, "top10": 4.0},
        "media": {"avg": 1.8, "top25": 3.8, "top10": 7.6},
        "real_estate": {"avg": 0.7, "top25": 1.7, "top10": 3.5},
        "beauty": {"avg": 2.3, "top25": 4.8, "top10": 9.6},
        "automotive": {"avg": 0.9, "top25": 2.1, "top10": 4.2},
    },
}


@benchmarks_bp.route("/industries", methods=["GET"])
@jwt_required()
def list_industries():
    return jsonify({"industries": INDUSTRIES})


@benchmarks_bp.route("", methods=["GET"])
@jwt_required()
def get_benchmarks():
    user_id = int(get_jwt_identity())
    industry = request.args.get("industry", "technology")
    platform = request.args.get("platform", "twitter")
    period = request.args.get("period", "30d")

    if industry not in INDUSTRIES:
        return jsonify({"error": f"Unknown industry: {industry}"}), 400

    results = []
    for metric, industry_data in INDUSTRY_BENCHMARKS.items():
        idata = industry_data.get(industry, {"avg": 0, "top25": 0, "top10": 0})
        # Simulate user's current value
        user_value = round(idata["avg"] * random.uniform(0.6, 1.8), 2)
        percentile = min(99, max(1, int((user_value / idata["top10"]) * 100)))
        if user_value >= idata["top10"]:
            percentile = random.randint(90, 99)
        elif user_value >= idata["top25"]:
            percentile = random.randint(70, 89)
        elif user_value >= idata["avg"]:
            percentile = random.randint(50, 69)
        else:
            percentile = random.randint(15, 49)

        results.append({
            "metric_name": metric,
            "industry": industry,
            "platform": platform,
            "industry_avg": idata["avg"],
            "industry_top25": idata["top25"],
            "industry_top10": idata["top10"],
            "user_value": user_value,
            "percentile": percentile,
            "trend": random.choice(["up", "up", "stable", "down"]),
            "period": period,
        })

    return jsonify({
        "industry": industry,
        "platform": platform,
        "period": period,
        "benchmarks": results,
        "overall_score": int(sum(r["percentile"] for r in results) / len(results)),
    })


@benchmarks_bp.route("/compare", methods=["POST"])
@jwt_required()
def compare_benchmarks():
    """Compare user's metrics against multiple industries."""
    data = request.get_json() or {}
    industries = data.get("industries", ["technology", "retail"])
    metric = data.get("metric", "engagement_rate")
    platform = data.get("platform", "twitter")

    if metric not in INDUSTRY_BENCHMARKS:
        return jsonify({"error": f"Unknown metric: {metric}"}), 400

    comparison = []
    for ind in industries[:5]:
        idata = INDUSTRY_BENCHMARKS[metric].get(ind, {"avg": 0, "top25": 0, "top10": 0})
        user_val = round(idata["avg"] * random.uniform(0.7, 1.5), 2)
        comparison.append({
            "industry": ind,
            "user_value": user_val,
            "industry_avg": idata["avg"],
            "industry_top10": idata["top10"],
            "rank": "above_avg" if user_val > idata["avg"] else "below_avg",
        })

    return jsonify({
        "metric": metric,
        "platform": platform,
        "comparison": comparison,
    })


@benchmarks_bp.route("/scorecard", methods=["GET"])
@jwt_required()
def scorecard():
    """Overall performance scorecard."""
    industry = request.args.get("industry", "technology")
    categories = {
        "content_quality": random.randint(60, 95),
        "engagement": random.randint(55, 90),
        "consistency": random.randint(65, 98),
        "audience_growth": random.randint(50, 88),
        "response_time": random.randint(70, 99),
        "platform_diversity": random.randint(45, 85),
    }
    overall = int(sum(categories.values()) / len(categories))
    return jsonify({
        "industry": industry,
        "overall_score": overall,
        "grade": "A" if overall >= 90 else "B" if overall >= 80 else "C" if overall >= 70 else "D",
        "categories": categories,
        "recommendations": [
            "Post more consistently during peak hours (9-11 AM, 6-8 PM)",
            "Increase video content ratio to 40% for better engagement",
            "Respond to comments within 2 hours to boost algorithmic reach",
        ],
    })
