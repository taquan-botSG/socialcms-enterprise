import random
from datetime import datetime, timezone, timedelta
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.listener import SocialListener, ListenerMention
from models.user import User

listeners_bp = Blueprint("listeners", __name__, url_prefix="/api/listeners")


def get_current_user():
    return User.query.get(int(get_jwt_identity()))


def analyze_sentiment(text):
    """Mock sentiment analysis"""
    positive_words = ["love", "great", "awesome", "amazing", "excellent", "good", "fantastic", "happy", "best", "wonderful"]
    negative_words = ["hate", "terrible", "awful", "bad", "horrible", "worst", "disappointing", "poor", "wrong", "fail"]
    
    text_lower = text.lower()
    positive_count = sum(1 for w in positive_words if w in text_lower)
    negative_count = sum(1 for w in negative_words if w in text_lower)
    
    if positive_count > negative_count:
        score = min(0.9, 0.3 + positive_count * 0.2)
        return "positive", score
    elif negative_count > positive_count:
        score = max(-0.9, -0.3 - negative_count * 0.2)
        return "negative", score
    else:
        return "neutral", round(random.uniform(-0.1, 0.1), 2)


def generate_mock_mentions(keyword, platform, count=5):
    """Generate mock social media mentions for demo purposes"""
    usernames = ["sarah_j", "tech_mike", "brand_watcher", "social_guru", "digital_dave", 
                 "marketing_pro", "content_queen", "trend_setter", "influencer_xyz", "media_hawk"]
    
    templates_positive = [
        f"Just tried {keyword} and it's absolutely amazing! Highly recommend 🌟",
        f"Can't get enough of {keyword}! Best thing this week 💯",
        f"Everyone should check out {keyword} - game changer!",
        f"Loving the updates to {keyword}! Great work team 👏",
    ]
    templates_negative = [
        f"Disappointed with {keyword} today. Expected better performance.",
        f"Having issues with {keyword}, anyone else experiencing problems?",
        f"{keyword} needs to improve their customer service ASAP",
    ]
    templates_neutral = [
        f"Anyone using {keyword}? Looking for reviews",
        f"Just saw {keyword} trending, what do you think?",
        f"Checking out {keyword} for the first time",
        f"Comparing {keyword} with other options",
    ]
    
    mentions = []
    for i in range(count):
        sentiment_type = random.choices(["positive", "negative", "neutral"], weights=[50, 20, 30])[0]
        if sentiment_type == "positive":
            content = random.choice(templates_positive)
        elif sentiment_type == "negative":
            content = random.choice(templates_negative)
        else:
            content = random.choice(templates_neutral)
        
        sentiment, score = analyze_sentiment(content)
        
        mentions.append({
            "platform": platform,
            "author_username": random.choice(usernames) + str(random.randint(1, 999)),
            "content": content,
            "url": f"https://{platform}.com/post/{random.randint(100000, 999999)}",
            "sentiment": sentiment,
            "sentiment_score": score,
            "engagement": {
                "likes": random.randint(0, 500),
                "shares": random.randint(0, 100),
                "comments": random.randint(0, 50),
            },
            "mentioned_at": (datetime.now(timezone.utc) - timedelta(hours=random.randint(0, 48))).isoformat(),
        })
    
    return mentions


@listeners_bp.route("", methods=["GET"])
@jwt_required()
def list_listeners():
    user = get_current_user()
    listeners = SocialListener.query.filter_by(user_id=user.id).all()
    return jsonify([l.to_dict() for l in listeners])


@listeners_bp.route("", methods=["POST"])
@jwt_required()
def create_listener():
    user = get_current_user()
    data = request.get_json() or {}
    
    if not data.get("keyword"):
        return jsonify({"error": "Keyword required"}), 400
    
    listener = SocialListener(
        user_id=user.id,
        team_id=data.get("team_id"),
        keyword=data["keyword"],
        platforms=data.get("platforms", ["twitter", "facebook", "linkedin"]),
        is_active=True,
    )
    db.session.add(listener)
    db.session.flush()
    
    # Generate initial mock mentions
    for platform in (listener.platforms or ["twitter"]):
        mock_mentions = generate_mock_mentions(listener.keyword, platform, count=random.randint(3, 8))
        for m_data in mock_mentions:
            mention = ListenerMention(
                listener_id=listener.id,
                platform=m_data["platform"],
                author_username=m_data["author_username"],
                content=m_data["content"],
                url=m_data["url"],
                sentiment=m_data["sentiment"],
                sentiment_score=m_data["sentiment_score"],
                engagement=m_data["engagement"],
                mentioned_at=datetime.fromisoformat(m_data["mentioned_at"]),
            )
            db.session.add(mention)
    
    db.session.commit()
    result = listener.to_dict()
    return jsonify(result), 201


@listeners_bp.route("/<int:listener_id>", methods=["GET"])
@jwt_required()
def get_listener(listener_id):
    user = get_current_user()
    listener = SocialListener.query.get_or_404(listener_id)
    
    if listener.user_id != user.id:
        return jsonify({"error": "Not authorized"}), 403
    
    result = listener.to_dict()
    mentions = ListenerMention.query.filter_by(listener_id=listener_id).order_by(
        ListenerMention.mentioned_at.desc()
    ).limit(50).all()
    result["mentions"] = [m.to_dict() for m in mentions]
    return jsonify(result)


@listeners_bp.route("/<int:listener_id>/refresh", methods=["POST"])
@jwt_required()
def refresh_listener(listener_id):
    """Simulate fetching new mentions"""
    user = get_current_user()
    listener = SocialListener.query.get_or_404(listener_id)
    
    if listener.user_id != user.id:
        return jsonify({"error": "Not authorized"}), 403
    
    new_count = 0
    for platform in (listener.platforms or ["twitter"]):
        new_mentions = generate_mock_mentions(listener.keyword, platform, count=random.randint(1, 3))
        for m_data in new_mentions:
            mention = ListenerMention(
                listener_id=listener.id,
                platform=m_data["platform"],
                author_username=m_data["author_username"],
                content=m_data["content"],
                url=m_data["url"],
                sentiment=m_data["sentiment"],
                sentiment_score=m_data["sentiment_score"],
                engagement=m_data["engagement"],
                mentioned_at=datetime.now(timezone.utc),
            )
            db.session.add(mention)
            new_count += 1
    
    db.session.commit()
    return jsonify({"message": f"Found {new_count} new mentions", "new_count": new_count})


@listeners_bp.route("/<int:listener_id>", methods=["DELETE"])
@jwt_required()
def delete_listener(listener_id):
    user = get_current_user()
    listener = SocialListener.query.get_or_404(listener_id)
    
    if listener.user_id != user.id:
        return jsonify({"error": "Not authorized"}), 403
    
    db.session.delete(listener)
    db.session.commit()
    return jsonify({"message": "Listener deleted"})


@listeners_bp.route("/dashboard", methods=["GET"])
@jwt_required()
def get_dashboard():
    """Aggregated social listening dashboard data"""
    user = get_current_user()
    listeners = SocialListener.query.filter_by(user_id=user.id, is_active=True).all()
    
    total_mentions = 0
    positive_count = 0
    negative_count = 0
    neutral_count = 0
    platform_breakdown = {}
    
    for listener in listeners:
        for mention in listener.mentions:
            total_mentions += 1
            if mention.sentiment == "positive":
                positive_count += 1
            elif mention.sentiment == "negative":
                negative_count += 1
            else:
                neutral_count += 1
            
            plat = mention.platform
            platform_breakdown[plat] = platform_breakdown.get(plat, 0) + 1
    
    sentiment_score = 0
    if total_mentions > 0:
        sentiment_score = round((positive_count - negative_count) / total_mentions * 100, 1)
    
    return jsonify({
        "total_mentions": total_mentions,
        "sentiment_breakdown": {
            "positive": positive_count,
            "negative": negative_count,
            "neutral": neutral_count,
        },
        "sentiment_score": sentiment_score,
        "platform_breakdown": platform_breakdown,
        "active_listeners": len(listeners),
        "keywords": [l.keyword for l in listeners],
    })
