"""
Unified Inbox routes - Iteration 2
Covers: social message routing across all platforms
"""
import random
from datetime import datetime, timedelta, timezone
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.advanced_analytics import InboxMessage

inbox_bp = Blueprint("inbox", __name__, url_prefix="/api/inbox")

PLATFORMS = ["twitter", "facebook", "instagram", "linkedin", "rednote"]

SAMPLE_MESSAGES = [
    # Twitter
    {"platform": "twitter", "type": "mention", "sender": "TechEnthusiast", "handle": "@techfan2024",
     "content": "Just saw your latest post about AI trends! Really insightful 🔥 Would love to collaborate!", "sentiment": "positive"},
    {"platform": "twitter", "type": "reply", "sender": "MarketingPro", "handle": "@mkpro",
     "content": "Disagree with your take on influencer marketing. Here's why...", "sentiment": "negative"},
    {"platform": "twitter", "type": "dm", "sender": "StartupFounder", "handle": "@startupfnd",
     "content": "Hi! I saw your content strategy posts. Would you be open to a quick call?", "sentiment": "positive"},
    # Facebook
    {"platform": "facebook", "type": "comment", "sender": "Sarah Johnson", "handle": "sarah.johnson",
     "content": "This is exactly what I needed! Can you share more resources on this topic?", "sentiment": "positive"},
    {"platform": "facebook", "type": "comment", "sender": "Mike Thompson", "handle": "mike.t",
     "content": "I've been following your page for 2 years. Best content out there!", "sentiment": "positive"},
    # Instagram
    {"platform": "instagram", "type": "comment", "sender": "lifestyle_blog", "handle": "@lifestyle_blog",
     "content": "Love this aesthetic! Which camera do you use? 📸", "sentiment": "positive"},
    {"platform": "instagram", "type": "dm", "sender": "Brand Partnership", "handle": "@brandcollab",
     "content": "We'd love to discuss a potential collaboration for our new product launch!", "sentiment": "positive"},
    {"platform": "instagram", "type": "comment", "sender": "hater_anon", "handle": "@hater_anon",
     "content": "This is so overrated. Nothing special here.", "sentiment": "negative"},
    # LinkedIn
    {"platform": "linkedin", "type": "comment", "sender": "Dr. Emily Chen", "handle": "emily-chen-phd",
     "content": "Excellent insights on B2B marketing! Adding to my reading list.", "sentiment": "positive"},
    {"platform": "linkedin", "type": "dm", "sender": "Robert Williams", "handle": "robert-williams-cmo",
     "content": "Your post on content strategy resonated with our team. Would you consider speaking at our event?", "sentiment": "positive"},
    {"platform": "linkedin", "type": "mention", "sender": "Industry Weekly", "handle": "@industryweekly",
     "content": "Featured in our top 10 marketing accounts to follow this week!", "sentiment": "positive"},
    # Rednote
    {"platform": "rednote", "type": "comment", "sender": "小红书用户", "handle": "@xiaohongshu_user",
     "content": "哇这个内容太好了！能分享更多吗？💕", "sentiment": "positive"},
    {"platform": "rednote", "type": "comment", "sender": "美妆博主", "handle": "@beauty_blogger",
     "content": "互关一下？你的内容质量很高！", "sentiment": "positive"},
]


def _seed_inbox(user_id):
    existing = InboxMessage.query.filter_by(user_id=user_id).count()
    if existing > 0:
        return

    now = datetime.now(timezone.utc)
    for i, msg in enumerate(SAMPLE_MESSAGES):
        received = now - timedelta(hours=random.randint(1, 72))
        record = InboxMessage(
            user_id=user_id,
            platform=msg["platform"],
            message_type=msg["type"],
            sender_name=msg["sender"],
            sender_handle=msg["handle"],
            content=msg["content"],
            is_read=random.choice([True, False, False]),  # mostly unread
            is_replied=random.choice([True, False, False, False]),  # mostly not replied
            sentiment=msg["sentiment"],
            received_at=received,
        )
        db.session.add(record)
    db.session.commit()


@inbox_bp.route("", methods=["GET"])
@jwt_required()
def list_messages():
    user_id = int(get_jwt_identity())
    _seed_inbox(user_id)

    platform = request.args.get("platform")
    message_type = request.args.get("type")
    is_read = request.args.get("is_read")
    sentiment = request.args.get("sentiment")
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)

    query = InboxMessage.query.filter_by(user_id=user_id)
    if platform and platform != "all":
        query = query.filter_by(platform=platform)
    if message_type:
        query = query.filter_by(message_type=message_type)
    if is_read is not None:
        query = query.filter_by(is_read=is_read == "true")
    if sentiment:
        query = query.filter_by(sentiment=sentiment)

    query = query.order_by(InboxMessage.received_at.desc())
    total = query.count()
    messages = query.offset((page - 1) * per_page).limit(per_page).all()

    # Summary stats
    all_msgs = InboxMessage.query.filter_by(user_id=user_id).all()
    stats = {
        "total": len(all_msgs),
        "unread": sum(1 for m in all_msgs if not m.is_read),
        "unreplied": sum(1 for m in all_msgs if not m.is_replied),
        "by_platform": {},
        "by_sentiment": {
            "positive": sum(1 for m in all_msgs if m.sentiment == "positive"),
            "neutral": sum(1 for m in all_msgs if m.sentiment == "neutral"),
            "negative": sum(1 for m in all_msgs if m.sentiment == "negative"),
        },
    }
    for p in PLATFORMS:
        stats["by_platform"][p] = sum(1 for m in all_msgs if m.platform == p)

    return jsonify({
        "messages": [m.to_dict() for m in messages],
        "total": total,
        "page": page,
        "per_page": per_page,
        "stats": stats,
    })


@inbox_bp.route("/<int:message_id>/read", methods=["PUT"])
@jwt_required()
def mark_read(message_id):
    user_id = int(get_jwt_identity())
    msg = InboxMessage.query.filter_by(id=message_id, user_id=user_id).first_or_404()
    msg.is_read = True
    db.session.commit()
    return jsonify({"message": msg.to_dict()})


@inbox_bp.route("/<int:message_id>/reply", methods=["POST"])
@jwt_required()
def reply_message(message_id):
    user_id = int(get_jwt_identity())
    msg = InboxMessage.query.filter_by(id=message_id, user_id=user_id).first_or_404()
    data = request.get_json() or {}
    
    msg.is_replied = True
    msg.is_read = True
    msg.replied_at = datetime.now(timezone.utc)
    msg.reply_content = data.get("content", "")
    db.session.commit()
    
    return jsonify({"message": msg.to_dict(), "success": True})


@inbox_bp.route("/mark-all-read", methods=["PUT"])
@jwt_required()
def mark_all_read():
    user_id = int(get_jwt_identity())
    platform = request.args.get("platform")
    
    query = InboxMessage.query.filter_by(user_id=user_id, is_read=False)
    if platform and platform != "all":
        query = query.filter_by(platform=platform)
    
    count = query.count()
    query.update({"is_read": True})
    db.session.commit()
    
    return jsonify({"marked_read": count})
