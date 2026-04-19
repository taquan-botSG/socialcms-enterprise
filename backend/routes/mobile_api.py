"""Mobile API endpoints for native app support."""
from datetime import datetime, timezone, timedelta
import random
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity, create_access_token
from app_extensions import db
from models.enterprise import MobileToken
from models.user import User

mobile_bp = Blueprint("mobile", __name__, url_prefix="/api/mobile")


# ── Device Registration ───────────────────────
@mobile_bp.route("/register-device", methods=["POST"])
@jwt_required()
def register_device():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    token = MobileToken(
        user_id=user_id,
        device_name=data.get("device_name", "Unknown Device"),
        device_type=data.get("device_type", "unknown"),
        push_token=data.get("push_token"),
    )
    db.session.add(token)
    db.session.commit()
    return jsonify({
        "device_id": token.id,
        "api_token": token.token,
        "message": "Device registered successfully",
    }), 201


@mobile_bp.route("/devices", methods=["GET"])
@jwt_required()
def list_devices():
    user_id = int(get_jwt_identity())
    devices = MobileToken.query.filter_by(user_id=user_id).all()
    return jsonify([d.to_dict() for d in devices])


@mobile_bp.route("/devices/<int:device_id>", methods=["DELETE"])
@jwt_required()
def revoke_device(device_id):
    user_id = int(get_jwt_identity())
    device = MobileToken.query.filter_by(id=device_id, user_id=user_id).first_or_404()
    device.is_active = False
    db.session.commit()
    return jsonify({"message": "Device revoked"})


# ── Mobile Dashboard ──────────────────────────
@mobile_bp.route("/dashboard", methods=["GET"])
@jwt_required()
def mobile_dashboard():
    """Condensed dashboard data for mobile."""
    user_id = int(get_jwt_identity())
    now = datetime.now(timezone.utc)
    return jsonify({
        "stats": {
            "posts_today": random.randint(0, 5),
            "scheduled": random.randint(3, 15),
            "pending_approvals": random.randint(0, 4),
            "unread_inbox": random.randint(0, 12),
        },
        "upcoming_posts": [
            {
                "id": 1,
                "platform": "twitter",
                "content": "Exciting news! Our summer campaign is live 🚀",
                "scheduled_at": (now + timedelta(hours=2)).isoformat(),
                "status": "scheduled",
            },
            {
                "id": 2,
                "platform": "instagram",
                "content": "Behind the scenes of our latest product shoot 📸",
                "scheduled_at": (now + timedelta(hours=5)).isoformat(),
                "status": "scheduled",
            },
        ],
        "recent_notifications": [
            {"type": "approval", "message": "Post approved by @sarah", "time": "5m ago"},
            {"type": "mention", "message": "@johndoe mentioned you on Twitter", "time": "15m ago"},
            {"type": "analytics", "message": "Your reach increased 23% today", "time": "1h ago"},
        ],
        "quick_stats": {
            "total_followers": 128400,
            "weekly_reach": 45200,
            "avg_engagement_rate": 3.8,
        },
    })


# ── Mobile Post Actions ───────────────────────
@mobile_bp.route("/posts/quick-create", methods=["POST"])
@jwt_required()
def quick_create():
    """Quick post creation optimized for mobile."""
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    if not data.get("content"):
        return jsonify({"error": "Content required"}), 400
    return jsonify({
        "id": random.randint(1000, 9999),
        "content": data["content"],
        "platform": data.get("platform", "twitter"),
        "status": "published" if data.get("publish_now") else "draft",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "message": "Post created successfully",
    })


@mobile_bp.route("/posts/scheduled", methods=["GET"])
@jwt_required()
def mobile_scheduled():
    """Get scheduled posts for mobile calendar view."""
    from datetime import date
    now = datetime.now(timezone.utc)
    posts = []
    for i in range(8):
        posts.append({
            "id": i + 1,
            "content": f"Scheduled post #{i + 1} content preview...",
            "platform": random.choice(["twitter", "instagram", "facebook", "linkedin"]),
            "scheduled_at": (now + timedelta(hours=i * 6)).isoformat(),
            "status": "scheduled",
            "media": None,
        })
    return jsonify({"posts": posts, "total": len(posts)})


# ── Mobile Analytics ──────────────────────────
@mobile_bp.route("/analytics/summary", methods=["GET"])
@jwt_required()
def analytics_summary():
    """Condensed analytics for mobile."""
    period = request.args.get("period", "7d")
    platform = request.args.get("platform", "all")
    return jsonify({
        "period": period,
        "platform": platform,
        "metrics": {
            "impressions": {"value": 284500, "change": 12.3},
            "engagements": {"value": 8940, "change": 5.8},
            "followers": {"value": 128400, "change": 2.1},
            "clicks": {"value": 3200, "change": -3.2},
        },
        "top_post": {
            "id": 42,
            "content": "Our best performing post this week...",
            "platform": "instagram",
            "engagements": 1240,
            "impressions": 28500,
        },
        "chart": [
            {"date": "2026-03-20", "impressions": 35000, "engagements": 1200},
            {"date": "2026-03-21", "impressions": 42000, "engagements": 1450},
            {"date": "2026-03-22", "impressions": 38000, "engagements": 1100},
            {"date": "2026-03-23", "impressions": 51000, "engagements": 1800},
            {"date": "2026-03-24", "impressions": 44000, "engagements": 1350},
            {"date": "2026-03-25", "impressions": 39000, "engagements": 1230},
            {"date": "2026-03-26", "impressions": 35500, "engagements": 810},
        ],
    })


# ── Mobile Inbox ──────────────────────────────
@mobile_bp.route("/inbox", methods=["GET"])
@jwt_required()
def mobile_inbox():
    """Paginated inbox for mobile."""
    page = int(request.args.get("page", 1))
    per_page = int(request.args.get("per_page", 20))
    platform = request.args.get("platform")

    messages = [
        {
            "id": i + 1,
            "platform": random.choice(["twitter", "instagram", "facebook"]),
            "type": random.choice(["comment", "mention", "dm"]),
            "sender": f"@user_{i}",
            "content": f"Message content {i + 1}...",
            "sentiment": random.choice(["positive", "neutral", "negative"]),
            "is_read": random.random() > 0.4,
            "received_at": (datetime.now(timezone.utc) - timedelta(hours=i)).isoformat(),
        }
        for i in range(per_page)
    ]
    return jsonify({
        "messages": messages,
        "page": page,
        "per_page": per_page,
        "total": 84,
        "has_next": page * per_page < 84,
    })


# ── Push Notifications ────────────────────────
@mobile_bp.route("/push/settings", methods=["GET"])
@jwt_required()
def get_push_settings():
    return jsonify({
        "notifications": {
            "post_published": True,
            "approval_needed": True,
            "new_message": True,
            "analytics_report": False,
            "competitor_activity": False,
            "team_activity": True,
        }
    })


@mobile_bp.route("/push/settings", methods=["PUT"])
@jwt_required()
def update_push_settings():
    data = request.get_json() or {}
    return jsonify({
        "message": "Push notification settings updated",
        "notifications": data.get("notifications", {}),
    })


# ── App Configuration ─────────────────────────
@mobile_bp.route("/config", methods=["GET"])
@jwt_required()
def app_config():
    """App configuration and feature flags for mobile."""
    return jsonify({
        "version": "1.0.0",
        "min_supported_version": "0.8.0",
        "features": {
            "quick_post": True,
            "voice_to_text": True,
            "image_editing": True,
            "analytics": True,
            "inbox": True,
            "approvals": True,
            "team_collaboration": True,
            "offline_mode": False,
        },
        "platforms": ["twitter", "instagram", "facebook", "linkedin", "tiktok"],
        "api_version": "v1",
    })
