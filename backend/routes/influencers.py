"""
Influencer Discovery & Outreach routes - Iteration 2
"""
import random
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.advanced_analytics import Influencer

influencers_bp = Blueprint("influencers", __name__, url_prefix="/api/influencers")

PLATFORMS = ["instagram", "twitter", "tiktok", "youtube", "facebook", "linkedin"]
CATEGORIES = ["Technology", "Fashion", "Beauty", "Fitness", "Food", "Travel", "Gaming",
               "Finance", "Education", "Lifestyle", "Marketing", "Business"]
TIERS = {
    "nano": (1000, 10000),
    "micro": (10000, 100000),
    "macro": (100000, 1000000),
    "mega": (1000000, 10000000),
}

MOCK_INFLUENCERS = [
    {"name": "Alex Tech Talks", "handle": "@alextechtalks", "platform": "twitter",
     "category": "Technology", "tier": "micro", "followers": 45000,
     "avg_engagement_rate": 5.2, "location": "San Francisco, CA",
     "bio": "Covering the latest in AI, SaaS, and startup culture. 🚀",
     "topics": ["AI", "SaaS", "Startups", "Product Hunt"], "contact_email": "alex@techtalks.io",
     "audience_match_score": 88.5, "partnership_value": 850},
    {"name": "Sarah Creates", "handle": "@sarahcreates", "platform": "instagram",
     "category": "Lifestyle", "tier": "micro", "followers": 82000,
     "avg_engagement_rate": 4.8, "location": "New York, NY",
     "bio": "Content creator | Lifestyle & productivity | Helping you live intentionally 🌿",
     "topics": ["Productivity", "Minimalism", "Self-care", "Business"], "contact_email": "sarah@sarahcreates.com",
     "audience_match_score": 72.3, "partnership_value": 1200},
    {"name": "Marketing Maven", "handle": "@marketingmaven", "platform": "linkedin",
     "category": "Marketing", "tier": "macro", "followers": 210000,
     "avg_engagement_rate": 3.9, "location": "London, UK",
     "bio": "CMO | Author of 'Growth Hacking 101' | Speaker | Helping brands grow organically",
     "topics": ["Content Marketing", "Growth", "Branding", "B2B"], "contact_email": "hello@marketingmaven.co",
     "audience_match_score": 91.2, "partnership_value": 5500},
    {"name": "DataDriven Diana", "handle": "@datadianaanalytics", "platform": "twitter",
     "category": "Business", "tier": "micro", "followers": 38500,
     "avg_engagement_rate": 6.1, "location": "Austin, TX",
     "bio": "Data analyst turned content creator. Making analytics accessible for everyone 📊",
     "topics": ["Data", "Analytics", "Business Intelligence", "Excel"], "contact_email": "diana@datadriven.io",
     "audience_match_score": 85.7, "partnership_value": 720},
    {"name": "GrowthHacker Mike", "handle": "@growthhackermike", "platform": "twitter",
     "category": "Marketing", "tier": "micro", "followers": 67200,
     "avg_engagement_rate": 4.5, "location": "Toronto, Canada",
     "bio": "Building startups & documenting the journey. Growth, SEO, social media tips daily.",
     "topics": ["Growth Hacking", "SEO", "Social Media", "Startups"], "contact_email": "mike@growthhacker.ca",
     "audience_match_score": 79.4, "partnership_value": 950},
    {"name": "Emma Content Queen", "handle": "@emmacontentqueen", "platform": "instagram",
     "category": "Marketing", "tier": "macro", "followers": 145000,
     "avg_engagement_rate": 5.8, "location": "Los Angeles, CA",
     "bio": "Social media strategist | Content consultant | Helping brands connect with audiences ✨",
     "topics": ["Social Media", "Content Strategy", "Instagram Tips", "Branding"], "contact_email": "emma@contentqueen.co",
     "audience_match_score": 93.1, "partnership_value": 3200},
    {"name": "The SaaS Report", "handle": "@saasreport", "platform": "linkedin",
     "category": "Technology", "tier": "micro", "followers": 55000,
     "avg_engagement_rate": 7.2, "location": "Remote",
     "bio": "Weekly SaaS industry insights. Covering funding rounds, product launches, and market trends.",
     "topics": ["SaaS", "B2B", "VC Funding", "Product"], "contact_email": "editor@saasreport.io",
     "audience_match_score": 87.6, "partnership_value": 1800},
    {"name": "Business Bytes", "handle": "@businessbytes", "platform": "facebook",
     "category": "Business", "tier": "macro", "followers": 178000,
     "avg_engagement_rate": 2.8, "location": "Singapore",
     "bio": "Daily business insights for entrepreneurs and professionals. EST 2019.",
     "topics": ["Entrepreneurship", "Leadership", "Finance", "Strategy"], "contact_email": "admin@businessbytes.sg",
     "audience_match_score": 68.9, "partnership_value": 2800},
]


def _seed_influencers(user_id):
    existing = Influencer.query.filter_by(user_id=user_id).count()
    if existing > 0:
        return
    for inf_data in MOCK_INFLUENCERS:
        tier_range = TIERS.get(inf_data["tier"], (10000, 100000))
        inf = Influencer(
            user_id=user_id,
            name=inf_data["name"],
            handle=inf_data["handle"],
            platform=inf_data["platform"],
            category=inf_data["category"],
            tier=inf_data["tier"],
            followers=inf_data["followers"],
            avg_engagement_rate=inf_data["avg_engagement_rate"],
            avg_likes=int(inf_data["followers"] * inf_data["avg_engagement_rate"] / 100 * 0.7),
            avg_comments=int(inf_data["followers"] * inf_data["avg_engagement_rate"] / 100 * 0.1),
            location=inf_data["location"],
            bio=inf_data["bio"],
            topics=inf_data["topics"],
            contact_email=inf_data["contact_email"],
            audience_match_score=inf_data["audience_match_score"],
            partnership_value=inf_data["partnership_value"],
            outreach_status="not_contacted",
        )
        db.session.add(inf)
    db.session.commit()


@influencers_bp.route("", methods=["GET"])
@jwt_required()
def list_influencers():
    user_id = int(get_jwt_identity())
    _seed_influencers(user_id)

    platform = request.args.get("platform")
    category = request.args.get("category")
    tier = request.args.get("tier")
    status = request.args.get("status")
    saved_only = request.args.get("saved") == "true"
    search = request.args.get("search", "").lower()
    sort_by = request.args.get("sort_by", "audience_match_score")
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)

    query = Influencer.query.filter_by(user_id=user_id)
    if platform and platform != "all":
        query = query.filter_by(platform=platform)
    if category:
        query = query.filter_by(category=category)
    if tier:
        query = query.filter_by(tier=tier)
    if status:
        query = query.filter_by(outreach_status=status)
    if saved_only:
        query = query.filter_by(is_saved=True)

    all_infs = query.all()
    if search:
        all_infs = [i for i in all_infs if search in i.name.lower() or search in (i.handle or "").lower()]

    # Sort
    sort_map = {
        "audience_match_score": lambda x: x.audience_match_score or 0,
        "followers": lambda x: x.followers or 0,
        "engagement_rate": lambda x: x.avg_engagement_rate or 0,
        "partnership_value": lambda x: x.partnership_value or 0,
    }
    sorter = sort_map.get(sort_by, sort_map["audience_match_score"])
    all_infs.sort(key=sorter, reverse=True)

    total = len(all_infs)
    paged = all_infs[(page - 1) * per_page: page * per_page]

    # Stats
    stats = {
        "total": total,
        "by_tier": {tier: sum(1 for i in all_infs if i.tier == tier) for tier in ["nano", "micro", "macro", "mega"]},
        "by_status": {},
        "saved": sum(1 for i in all_infs if i.is_saved),
    }
    for s in ["not_contacted", "contacted", "in_negotiation", "partnered", "declined"]:
        stats["by_status"][s] = sum(1 for i in all_infs if i.outreach_status == s)

    return jsonify({
        "influencers": [i.to_dict() for i in paged],
        "total": total,
        "page": page,
        "per_page": per_page,
        "stats": stats,
        "categories": CATEGORIES,
        "platforms": PLATFORMS,
    })


@influencers_bp.route("/<int:inf_id>", methods=["GET"])
@jwt_required()
def get_influencer(inf_id):
    user_id = int(get_jwt_identity())
    inf = Influencer.query.filter_by(id=inf_id, user_id=user_id).first_or_404()
    return jsonify({"influencer": inf.to_dict()})


@influencers_bp.route("/<int:inf_id>/outreach", methods=["PUT"])
@jwt_required()
def update_outreach(inf_id):
    user_id = int(get_jwt_identity())
    inf = Influencer.query.filter_by(id=inf_id, user_id=user_id).first_or_404()
    data = request.get_json() or {}

    if "outreach_status" in data:
        inf.outreach_status = data["outreach_status"]
        if data["outreach_status"] != "not_contacted":
            inf.last_contacted = datetime.now(timezone.utc)
    if "outreach_notes" in data:
        inf.outreach_notes = data["outreach_notes"]
    if "partnership_value" in data:
        inf.partnership_value = data["partnership_value"]

    db.session.commit()
    return jsonify({"influencer": inf.to_dict()})


@influencers_bp.route("/<int:inf_id>/save", methods=["PUT"])
@jwt_required()
def toggle_save(inf_id):
    user_id = int(get_jwt_identity())
    inf = Influencer.query.filter_by(id=inf_id, user_id=user_id).first_or_404()
    inf.is_saved = not inf.is_saved
    db.session.commit()
    return jsonify({"influencer": inf.to_dict(), "saved": inf.is_saved})


@influencers_bp.route("/discover", methods=["GET"])
@jwt_required()
def discover():
    """AI-ranked influencer discovery based on audience match."""
    user_id = int(get_jwt_identity())
    _seed_influencers(user_id)
    
    category = request.args.get("category")
    platform = request.args.get("platform")

    query = Influencer.query.filter_by(user_id=user_id, outreach_status="not_contacted")
    if category:
        query = query.filter_by(category=category)
    if platform and platform != "all":
        query = query.filter_by(platform=platform)

    infs = query.all()
    infs.sort(key=lambda x: x.audience_match_score or 0, reverse=True)
    top = infs[:10]

    return jsonify({
        "recommended": [i.to_dict() for i in top],
        "discovery_criteria": {
            "category": category or "all",
            "platform": platform or "all",
            "ranked_by": "audience_match_score",
        },
    })
