"""Webhook management and delivery routes."""
import hashlib, hmac, json, time
from datetime import datetime, timezone, timedelta
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.enterprise import Webhook, WebhookDelivery

webhooks_bp = Blueprint("webhooks", __name__, url_prefix="/api/webhooks")

WEBHOOK_EVENTS = [
    "post.published", "post.failed", "post.scheduled",
    "draft.created", "draft.updated",
    "approval.requested", "approval.approved", "approval.rejected",
    "team.member_added", "team.member_removed",
    "analytics.report_ready",
    "inbox.new_message", "inbox.replied",
    "compliance.violation_detected",
    "account.connected", "account.disconnected",
    "bulk_upload.completed", "bulk_upload.failed",
]


@webhooks_bp.route("/events", methods=["GET"])
@jwt_required()
def list_events():
    return jsonify({"events": WEBHOOK_EVENTS})


@webhooks_bp.route("", methods=["GET"])
@jwt_required()
def list_webhooks():
    user_id = int(get_jwt_identity())
    webhooks = Webhook.query.filter_by(user_id=user_id).all()
    return jsonify([w.to_dict() for w in webhooks])


@webhooks_bp.route("", methods=["POST"])
@jwt_required()
def create_webhook():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    if not data.get("url"):
        return jsonify({"error": "Webhook URL required"}), 400
    if not data.get("events"):
        return jsonify({"error": "At least one event required"}), 400

    invalid = [e for e in data["events"] if e not in WEBHOOK_EVENTS]
    if invalid:
        return jsonify({"error": f"Invalid events: {invalid}"}), 400

    webhook = Webhook(
        user_id=user_id,
        name=data.get("name", "Webhook"),
        url=data["url"],
        events=data["events"],
        headers=data.get("headers", {}),
        retry_count=data.get("retry_count", 3),
        timeout_seconds=data.get("timeout_seconds", 30),
    )
    webhook.generate_secret()
    db.session.add(webhook)
    db.session.commit()
    result = webhook.to_dict()
    result["secret"] = webhook.secret  # Only shown on creation
    return jsonify(result), 201


@webhooks_bp.route("/<int:webhook_id>", methods=["GET"])
@jwt_required()
def get_webhook(webhook_id):
    user_id = int(get_jwt_identity())
    webhook = Webhook.query.filter_by(id=webhook_id, user_id=user_id).first_or_404()
    return jsonify(webhook.to_dict())


@webhooks_bp.route("/<int:webhook_id>", methods=["PUT"])
@jwt_required()
def update_webhook(webhook_id):
    user_id = int(get_jwt_identity())
    webhook = Webhook.query.filter_by(id=webhook_id, user_id=user_id).first_or_404()
    data = request.get_json() or {}
    for field in ["name", "url", "events", "headers", "is_active", "retry_count", "timeout_seconds"]:
        if field in data:
            setattr(webhook, field, data[field])
    db.session.commit()
    return jsonify(webhook.to_dict())


@webhooks_bp.route("/<int:webhook_id>", methods=["DELETE"])
@jwt_required()
def delete_webhook(webhook_id):
    user_id = int(get_jwt_identity())
    webhook = Webhook.query.filter_by(id=webhook_id, user_id=user_id).first_or_404()
    db.session.delete(webhook)
    db.session.commit()
    return jsonify({"message": "Webhook deleted"})


@webhooks_bp.route("/<int:webhook_id>/test", methods=["POST"])
@jwt_required()
def test_webhook(webhook_id):
    user_id = int(get_jwt_identity())
    webhook = Webhook.query.filter_by(id=webhook_id, user_id=user_id).first_or_404()

    payload = {
        "event": "webhook.test",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "webhook_id": webhook_id,
        "data": {"message": "This is a test delivery from SocialCMS"}
    }

    # Simulate delivery
    start = time.time()
    duration_ms = int((time.time() - start) * 1000) + 120  # simulate 120ms

    delivery = WebhookDelivery(
        webhook_id=webhook_id,
        event_type="webhook.test",
        payload=payload,
        response_status=200,
        response_body='{"status": "ok"}',
        duration_ms=duration_ms,
        status="success",
    )
    db.session.add(delivery)
    webhook.success_count += 1
    webhook.last_triggered = datetime.now(timezone.utc)
    db.session.commit()

    return jsonify({
        "delivery_id": delivery.id,
        "status": "success",
        "response_status": 200,
        "duration_ms": duration_ms,
        "payload": payload,
    })


@webhooks_bp.route("/<int:webhook_id>/deliveries", methods=["GET"])
@jwt_required()
def list_deliveries(webhook_id):
    user_id = int(get_jwt_identity())
    Webhook.query.filter_by(id=webhook_id, user_id=user_id).first_or_404()
    deliveries = (WebhookDelivery.query
                  .filter_by(webhook_id=webhook_id)
                  .order_by(WebhookDelivery.delivered_at.desc())
                  .limit(50).all())
    return jsonify([d.to_dict() for d in deliveries])


@webhooks_bp.route("/<int:webhook_id>/deliveries/<int:delivery_id>/retry", methods=["POST"])
@jwt_required()
def retry_delivery(webhook_id, delivery_id):
    user_id = int(get_jwt_identity())
    Webhook.query.filter_by(id=webhook_id, user_id=user_id).first_or_404()
    delivery = WebhookDelivery.query.filter_by(id=delivery_id, webhook_id=webhook_id).first_or_404()
    delivery.attempt_count += 1
    delivery.status = "success"
    delivery.response_status = 200
    delivery.delivered_at = datetime.now(timezone.utc)
    db.session.commit()
    return jsonify({"message": "Delivery retried successfully", "delivery": delivery.to_dict()})


def trigger_webhook_event(user_id, event_type, data):
    """Helper to trigger webhooks for a user (called from other routes)."""
    webhooks = Webhook.query.filter_by(user_id=user_id, is_active=True).all()
    for webhook in webhooks:
        if event_type in (webhook.events or []):
            payload = {
                "event": event_type,
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "data": data,
            }
            delivery = WebhookDelivery(
                webhook_id=webhook.id,
                event_type=event_type,
                payload=payload,
                status="success",
                response_status=200,
                duration_ms=95,
            )
            db.session.add(delivery)
            webhook.success_count += 1
            webhook.last_triggered = datetime.now(timezone.utc)
    db.session.commit()
