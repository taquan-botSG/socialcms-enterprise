import random
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required

hashtags_bp = Blueprint("hashtags", __name__, url_prefix="/api/hashtags")


# Mock trending hashtags by platform
TRENDING_HASHTAGS = {
    "twitter": [
        {"tag": "#MondayMotivation", "posts": 245000, "trend": "up"},
        {"tag": "#TechNews", "posts": 180000, "trend": "up"},
        {"tag": "#Marketing", "posts": 320000, "trend": "stable"},
        {"tag": "#AI", "posts": 450000, "trend": "up"},
        {"tag": "#Startup", "posts": 89000, "trend": "up"},
        {"tag": "#ContentMarketing", "posts": 156000, "trend": "stable"},
        {"tag": "#SocialMedia", "posts": 278000, "trend": "up"},
        {"tag": "#DigitalMarketing", "posts": 195000, "trend": "stable"},
        {"tag": "#Business", "posts": 340000, "trend": "down"},
        {"tag": "#Innovation", "posts": 120000, "trend": "up"},
    ],
    "instagram": [
        {"tag": "#instagood", "posts": 1200000, "trend": "stable"},
        {"tag": "#lifestyle", "posts": 890000, "trend": "up"},
        {"tag": "#photography", "posts": 670000, "trend": "stable"},
        {"tag": "#travel", "posts": 540000, "trend": "up"},
        {"tag": "#food", "posts": 780000, "trend": "up"},
        {"tag": "#fashion", "posts": 920000, "trend": "stable"},
        {"tag": "#beauty", "posts": 430000, "trend": "up"},
        {"tag": "#fitness", "posts": 560000, "trend": "up"},
        {"tag": "#entrepreneur", "posts": 345000, "trend": "up"},
        {"tag": "#motivation", "posts": 290000, "trend": "stable"},
    ],
    "linkedin": [
        {"tag": "#Leadership", "posts": 78000, "trend": "up"},
        {"tag": "#CareerAdvice", "posts": 65000, "trend": "up"},
        {"tag": "#Innovation", "posts": 92000, "trend": "up"},
        {"tag": "#Technology", "posts": 145000, "trend": "up"},
        {"tag": "#WorkLifeBalance", "posts": 54000, "trend": "up"},
        {"tag": "#ProfessionalDevelopment", "posts": 43000, "trend": "stable"},
        {"tag": "#Networking", "posts": 67000, "trend": "stable"},
        {"tag": "#Entrepreneurship", "posts": 89000, "trend": "up"},
        {"tag": "#HR", "posts": 34000, "trend": "stable"},
        {"tag": "#FutureOfWork", "posts": 56000, "trend": "up"},
    ],
    "facebook": [
        {"tag": "#Community", "posts": 234000, "trend": "stable"},
        {"tag": "#LocalBusiness", "posts": 178000, "trend": "up"},
        {"tag": "#Events", "posts": 290000, "trend": "up"},
        {"tag": "#News", "posts": 450000, "trend": "stable"},
        {"tag": "#Tips", "posts": 167000, "trend": "up"},
        {"tag": "#HowTo", "posts": 145000, "trend": "up"},
        {"tag": "#Photography", "posts": 312000, "trend": "stable"},
        {"tag": "#Video", "posts": 398000, "trend": "up"},
        {"tag": "#Family", "posts": 267000, "trend": "stable"},
        {"tag": "#Weekend", "posts": 134000, "trend": "up"},
    ],
    "rednote": [
        {"tag": "#生活方式", "posts": 1560000, "trend": "up"},
        {"tag": "#美食探店", "posts": 890000, "trend": "up"},
        {"tag": "#穿搭分享", "posts": 2300000, "trend": "up"},
        {"tag": "#护肤", "posts": 1200000, "trend": "up"},
        {"tag": "#旅行", "posts": 980000, "trend": "stable"},
        {"tag": "#健身", "posts": 450000, "trend": "up"},
        {"tag": "#好物推荐", "posts": 670000, "trend": "up"},
        {"tag": "#日常", "posts": 1800000, "trend": "stable"},
        {"tag": "#分享", "posts": 920000, "trend": "stable"},
        {"tag": "#学习", "posts": 560000, "trend": "up"},
    ],
}

# Category-based suggestions
CATEGORY_HASHTAGS = {
    "marketing": ["#Marketing", "#DigitalMarketing", "#ContentMarketing", "#BrandStrategy", "#GrowthHacking", "#LeadGeneration", "#ROI", "#CustomerEngagement"],
    "tech": ["#Technology", "#AI", "#MachineLearning", "#SoftwareDevelopment", "#Innovation", "#Tech", "#DevOps", "#CloudComputing"],
    "business": ["#Business", "#Entrepreneur", "#Startup", "#CEO", "#Leadership", "#Strategy", "#Growth", "#Success"],
    "food": ["#Food", "#Foodie", "#Recipe", "#Cooking", "#Delicious", "#FoodPhotography", "#Yummy", "#ChefLife"],
    "travel": ["#Travel", "#Wanderlust", "#Adventure", "#Explore", "#TravelPhotography", "#Vacation", "#WorldTravel", "#NaturePhotography"],
    "fitness": ["#Fitness", "#Workout", "#GymLife", "#Healthy", "#FitLife", "#Exercise", "#Motivation", "#HealthAndWellness"],
    "fashion": ["#Fashion", "#Style", "#OOTD", "#Trendy", "#Fashionista", "#Outfit", "#Shopping", "#Luxury"],
}


@hashtags_bp.route("/trending", methods=["GET"])
@jwt_required()
def get_trending():
    platform = request.args.get("platform", "twitter").lower()
    limit = min(int(request.args.get("limit", 10)), 20)
    
    hashtags = TRENDING_HASHTAGS.get(platform, TRENDING_HASHTAGS["twitter"])
    # Add some randomness to simulate real-time
    result = []
    for tag in hashtags[:limit]:
        result.append({
            **tag,
            "posts": tag["posts"] + random.randint(-5000, 10000),
        })
    
    # Sort by posts descending
    result.sort(key=lambda x: x["posts"], reverse=True)
    return jsonify(result)


@hashtags_bp.route("/suggest", methods=["POST"])
@jwt_required()
def suggest_hashtags():
    data = request.get_json() or {}
    content = data.get("content", "").lower()
    platform = data.get("platform", "twitter").lower()
    limit = min(int(data.get("limit", 10)), 20)
    
    suggestions = set()
    
    # Content-based suggestions
    for category, tags in CATEGORY_HASHTAGS.items():
        category_keywords = {
            "marketing": ["marketing", "brand", "campaign", "advertise", "promote", "sales"],
            "tech": ["tech", "software", "code", "app", "digital", "ai", "data", "cloud"],
            "business": ["business", "company", "work", "startup", "career", "professional"],
            "food": ["food", "eat", "cook", "recipe", "restaurant", "meal", "delicious"],
            "travel": ["travel", "trip", "journey", "explore", "vacation", "destination"],
            "fitness": ["fitness", "workout", "gym", "exercise", "health", "training"],
            "fashion": ["fashion", "style", "outfit", "clothing", "wear", "dress"],
        }
        
        keywords = category_keywords.get(category, [])
        if any(kw in content for kw in keywords):
            suggestions.update(random.sample(tags, min(3, len(tags))))
    
    # Add some platform-specific trending
    platform_trending = TRENDING_HASHTAGS.get(platform, TRENDING_HASHTAGS["twitter"])
    trending_tags = [t["tag"] for t in platform_trending[:5]]
    suggestions.update(trending_tags[:3])
    
    # Fill with generic popular tags if needed
    generic = ["#Content", "#Social", "#Digital", "#Create", "#Share", "#Community", "#Engage"]
    while len(suggestions) < limit:
        tag = random.choice(generic)
        suggestions.add(tag)
    
    result_list = list(suggestions)[:limit]
    
    return jsonify({
        "suggestions": result_list,
        "platform": platform,
    })


@hashtags_bp.route("/analyze", methods=["POST"])
@jwt_required()
def analyze_hashtags():
    """Analyze performance potential of given hashtags"""
    data = request.get_json() or {}
    hashtags = data.get("hashtags", [])
    platform = data.get("platform", "twitter")
    
    results = []
    for tag in hashtags[:20]:
        # Mock analysis
        reach = random.randint(10000, 2000000)
        competition = random.choice(["low", "medium", "high"])
        results.append({
            "tag": tag,
            "estimated_reach": reach,
            "competition": competition,
            "recommendation": "trending" if reach > 500000 else ("good" if reach > 100000 else "niche"),
        })
    
    return jsonify({"analysis": results, "platform": platform})
