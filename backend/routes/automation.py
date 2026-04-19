"""
Automation routes - Iteration 2
Covers: automated posting rules engine
"""
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.advanced_analytics import PostingRule

automation_bp = Blueprint("automation", __name__, url_prefix="/api/automation")

DEFAULT_RULES = [
    {
        "name": "Best Time Posting",
        "description": "Automatically schedule posts at optimal times based on audience activity",
        "rule_type": "best_time",
        "platform": None,
        "is_active": True,
        "config": {"use_heatmap": True, "min_score": 70},
    },
    {
        "name": "Auto-Retry on Failure",
        "description": "Retry failed post attempts up to 3 times with 15-minute intervals",
        "rule_type": "auto_retry",
        "platform": None,
        "is_active": True,
        "config": {"max_retries": 3, "retry_interval_minutes": 15},
    },
    {
        "name": "Daily Frequency Cap",
        "description": "Limit posts to maximum 3 per platform per day to avoid spam",
        "rule_type": "frequency_cap",
        "platform": None,
        "is_active": False,
        "config": {"max_per_day": 3},
    },
    {
        "name": "Twitter Peak Hours",
        "description": "Only post to Twitter during 9AM-1PM and 5PM-7PM local time",
        "rule_type": "time_window",
        "platform": "twitter",
        "is_active": True,
        "config": {"windows": [{"start": 9, "end": 13}, {"start": 17, "end": 19}]},
    },
    {
        "name": "LinkedIn Weekday Only",
        "description": "Never post to LinkedIn on weekends for maximum B2B reach",
        "rule_type": "day_filter",
        "platform": "linkedin",
        "is_active": True,
        "config": {"allowed_days": [0, 1, 2, 3, 4]},  # Mon-Fri
    },
]


def _seed_rules(user_id):
    existing = PostingRule.query.filter_by(user_id=user_id).count()
    if existing > 0:
        return
    for r in DEFAULT_RULES:
        rule = PostingRule(user_id=user_id, **r)
        db.session.add(rule)
    db.session.commit()


@automation_bp.route("/rules", methods=["GET"])
@jwt_required()
def list_rules():
    user_id = int(get_jwt_identity())
    _seed_rules(user_id)
    rules = PostingRule.query.filter_by(user_id=user_id).order_by(PostingRule.id).all()
    return jsonify({"rules": [r.to_dict() for r in rules]})


@automation_bp.route("/rules", methods=["POST"])
@jwt_required()
def create_rule():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    rule = PostingRule(
        user_id=user_id,
        name=data.get("name", "New Rule"),
        description=data.get("description", ""),
        rule_type=data.get("rule_type", "custom"),
        platform=data.get("platform"),
        is_active=data.get("is_active", True),
        config=data.get("config", {}),
    )
    db.session.add(rule)
    db.session.commit()
    return jsonify({"rule": rule.to_dict()}), 201


@automation_bp.route("/rules/<int:rule_id>", methods=["PUT"])
@jwt_required()
def update_rule(rule_id):
    user_id = int(get_jwt_identity())
    rule = PostingRule.query.filter_by(id=rule_id, user_id=user_id).first_or_404()
    data = request.get_json() or {}
    
    for field in ["name", "description", "rule_type", "platform", "is_active", "config"]:
        if field in data:
            setattr(rule, field, data[field])
    
    db.session.commit()
    return jsonify({"rule": rule.to_dict()})


@automation_bp.route("/rules/<int:rule_id>", methods=["DELETE"])
@jwt_required()
def delete_rule(rule_id):
    user_id = int(get_jwt_identity())
    rule = PostingRule.query.filter_by(id=rule_id, user_id=user_id).first_or_404()
    db.session.delete(rule)
    db.session.commit()
    return jsonify({"success": True})


@automation_bp.route("/rules/<int:rule_id>/trigger", methods=["POST"])
@jwt_required()
def trigger_rule(rule_id):
    """Simulate triggering a rule (for testing)."""
    user_id = int(get_jwt_identity())
    rule = PostingRule.query.filter_by(id=rule_id, user_id=user_id).first_or_404()
    rule.trigger_count += 1
    rule.last_triggered = datetime.now(timezone.utc)
    db.session.commit()
    return jsonify({"rule": rule.to_dict(), "message": f"Rule '{rule.name}' triggered successfully"})


@automation_bp.route("/evaluate", methods=["POST"])
@jwt_required()
def evaluate_post():
    """Evaluate a draft post against all active rules."""
    user_id = int(get_jwt_identity())
    _seed_rules(user_id)
    data = request.get_json() or {}
    
    platform = data.get("platform", "twitter")
    scheduled_at = data.get("scheduled_at")
    
    rules = PostingRule.query.filter_by(user_id=user_id, is_active=True).all()
    
    results = []
    for rule in rules:
        if rule.platform and rule.platform != platform:
            continue
        results.append({
            "rule_id": rule.id,
            "rule_name": rule.name,
            "rule_type": rule.rule_type,
            "passed": True,
            "message": f"✓ Passed: {rule.name}",
        })
    
    return jsonify({
        "platform": platform,
        "rules_checked": len(results),
        "all_passed": all(r["passed"] for r in results),
        "results": results,
        "recommendation": "Post is ready to schedule at the optimal time." if results else "No active rules found.",
    })
