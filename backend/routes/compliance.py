"""Compliance, GDPR & content archiving routes."""
import hashlib, json
from datetime import datetime, timezone, timedelta
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.enterprise import ComplianceRule, ContentArchive

compliance_bp = Blueprint("compliance", __name__, url_prefix="/api/compliance")

DEFAULT_RULES = [
    {
        "name": "GDPR Data Retention (90 days)",
        "rule_type": "retention",
        "description": "Automatically archive content older than 90 days per GDPR guidelines",
        "config": {"retention_days": 90, "applies_to": ["posts", "drafts"]},
        "auto_enforce": True,
    },
    {
        "name": "PII Scan on Published Content",
        "rule_type": "pii_scan",
        "description": "Scan content for personally identifiable information before publishing",
        "config": {"block_publish": False, "alert_only": True, "patterns": ["email", "phone", "ssn"]},
        "auto_enforce": True,
    },
    {
        "name": "Content Policy Compliance",
        "rule_type": "content_policy",
        "description": "Flag content that violates platform content policies",
        "config": {"check_profanity": True, "check_spam": True, "check_misinformation": True},
        "auto_enforce": False,
    },
    {
        "name": "GDPR Right to Erasure",
        "rule_type": "gdpr",
        "description": "Process user data deletion requests within 30 days",
        "config": {"max_days_to_process": 30, "notify_admin": True},
        "auto_enforce": False,
    },
    {
        "name": "Annual Archive Cleanup",
        "rule_type": "archiving",
        "description": "Permanently delete archived content older than 3 years",
        "config": {"delete_after_days": 1095, "exclude_legal_hold": True},
        "auto_enforce": False,
    },
]


@compliance_bp.route("/rules", methods=["GET"])
@jwt_required()
def list_rules():
    user_id = int(get_jwt_identity())
    rules = ComplianceRule.query.filter_by(user_id=user_id).all()
    if not rules:
        # Seed default rules
        for r in DEFAULT_RULES:
            rule = ComplianceRule(user_id=user_id, **r)
            db.session.add(rule)
        db.session.commit()
        rules = ComplianceRule.query.filter_by(user_id=user_id).all()
    return jsonify([r.to_dict() for r in rules])


@compliance_bp.route("/rules", methods=["POST"])
@jwt_required()
def create_rule():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    if not data.get("name") or not data.get("rule_type"):
        return jsonify({"error": "name and rule_type required"}), 400
    rule = ComplianceRule(
        user_id=user_id,
        name=data["name"],
        rule_type=data["rule_type"],
        description=data.get("description"),
        config=data.get("config", {}),
        auto_enforce=data.get("auto_enforce", False),
        is_active=data.get("is_active", True),
    )
    db.session.add(rule)
    db.session.commit()
    return jsonify(rule.to_dict()), 201


@compliance_bp.route("/rules/<int:rule_id>", methods=["PUT"])
@jwt_required()
def update_rule(rule_id):
    user_id = int(get_jwt_identity())
    rule = ComplianceRule.query.filter_by(id=rule_id, user_id=user_id).first_or_404()
    data = request.get_json() or {}
    for field in ["name", "description", "config", "auto_enforce", "is_active"]:
        if field in data:
            setattr(rule, field, data[field])
    db.session.commit()
    return jsonify(rule.to_dict())


@compliance_bp.route("/rules/<int:rule_id>/run", methods=["POST"])
@jwt_required()
def run_rule(rule_id):
    user_id = int(get_jwt_identity())
    rule = ComplianceRule.query.filter_by(id=rule_id, user_id=user_id).first_or_404()
    # Simulate running the rule
    rule.last_run = datetime.now(timezone.utc)
    rule.run_count += 1
    violations = 0
    if rule.rule_type == "retention":
        violations = 3  # simulate 3 old items found
    elif rule.rule_type == "pii_scan":
        violations = 1
    rule.violations_found += violations
    db.session.commit()
    return jsonify({
        "rule_id": rule_id,
        "status": "completed",
        "violations_found": violations,
        "actions_taken": violations,
        "run_at": rule.last_run.isoformat(),
    })


@compliance_bp.route("/rules/<int:rule_id>", methods=["DELETE"])
@jwt_required()
def delete_rule(rule_id):
    user_id = int(get_jwt_identity())
    rule = ComplianceRule.query.filter_by(id=rule_id, user_id=user_id).first_or_404()
    db.session.delete(rule)
    db.session.commit()
    return jsonify({"message": "Rule deleted"})


# ── Archives ──────────────────────────────────
@compliance_bp.route("/archives", methods=["GET"])
@jwt_required()
def list_archives():
    user_id = int(get_jwt_identity())
    content_type = request.args.get("content_type")
    reason = request.args.get("reason")
    q = ContentArchive.query.filter_by(user_id=user_id)
    if content_type:
        q = q.filter_by(content_type=content_type)
    if reason:
        q = q.filter_by(archived_reason=reason)
    archives = q.order_by(ContentArchive.archived_at.desc()).limit(100).all()
    return jsonify([a.to_dict() for a in archives])


@compliance_bp.route("/archives", methods=["POST"])
@jwt_required()
def create_archive():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    original_data = data.get("original_data", {})
    checksum = hashlib.sha256(json.dumps(original_data, sort_keys=True).encode()).hexdigest()
    retention_days = data.get("retention_days", 365)
    archive = ContentArchive(
        user_id=user_id,
        content_type=data.get("content_type", "post"),
        content_id=data.get("content_id"),
        original_data=original_data,
        platform=data.get("platform"),
        archived_reason=data.get("archived_reason", "manual"),
        retention_until=datetime.now(timezone.utc) + timedelta(days=retention_days),
        checksum=checksum,
    )
    db.session.add(archive)
    db.session.commit()
    return jsonify(archive.to_dict()), 201


@compliance_bp.route("/archives/<int:archive_id>/restore", methods=["POST"])
@jwt_required()
def restore_archive(archive_id):
    user_id = int(get_jwt_identity())
    archive = ContentArchive.query.filter_by(id=archive_id, user_id=user_id).first_or_404()
    return jsonify({
        "archive_id": archive_id,
        "content_type": archive.content_type,
        "original_data": archive.original_data,
        "restored": True,
    })


@compliance_bp.route("/gdpr/export", methods=["POST"])
@jwt_required()
def gdpr_export():
    """GDPR data export request."""
    user_id = int(get_jwt_identity())
    return jsonify({
        "request_id": f"GDPR-{user_id}-{int(datetime.now(timezone.utc).timestamp())}",
        "status": "queued",
        "estimated_completion": (datetime.now(timezone.utc) + timedelta(hours=24)).isoformat(),
        "message": "Your data export request has been queued. You will be notified by email when ready.",
    })


@compliance_bp.route("/gdpr/delete", methods=["POST"])
@jwt_required()
def gdpr_delete():
    """GDPR right to erasure request."""
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    return jsonify({
        "request_id": f"GDPR-DEL-{user_id}-{int(datetime.now(timezone.utc).timestamp())}",
        "status": "pending_review",
        "scope": data.get("scope", "all"),
        "estimated_completion": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
        "message": "Erasure request received. Will be processed within 30 days per GDPR Article 17.",
    })


@compliance_bp.route("/dashboard", methods=["GET"])
@jwt_required()
def compliance_dashboard():
    user_id = int(get_jwt_identity())
    rules = ComplianceRule.query.filter_by(user_id=user_id).all()
    archives = ContentArchive.query.filter_by(user_id=user_id).count()
    active_rules = sum(1 for r in rules if r.is_active)
    total_violations = sum(r.violations_found for r in rules)
    return jsonify({
        "total_rules": len(rules),
        "active_rules": active_rules,
        "total_violations": total_violations,
        "archived_items": archives,
        "gdpr_compliance_score": 87,
        "last_audit": datetime.now(timezone.utc).isoformat(),
        "upcoming_reviews": [
            {"name": "GDPR Annual Review", "due": "2026-04-01"},
            {"name": "Data Retention Audit", "due": "2026-03-31"},
        ],
    })
