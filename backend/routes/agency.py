"""Agency & Client management routes."""
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.enterprise import Agency, AgencyClient

agency_bp = Blueprint("agency", __name__, url_prefix="/api/agency")


# ── Agency CRUD ──────────────────────────────
@agency_bp.route("", methods=["GET"])
@jwt_required()
def list_agencies():
    user_id = int(get_jwt_identity())
    agencies = Agency.query.filter_by(owner_id=user_id).all()
    return jsonify([a.to_dict() for a in agencies])


@agency_bp.route("", methods=["POST"])
@jwt_required()
def create_agency():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    if not data.get("name"):
        return jsonify({"error": "Agency name required"}), 400
    agency = Agency(
        owner_id=user_id,
        name=data["name"],
        description=data.get("description"),
        logo_url=data.get("logo_url"),
        website=data.get("website"),
        billing_plan=data.get("billing_plan", "agency"),
        max_clients=data.get("max_clients", 10),
        max_users=data.get("max_users", 50),
        billing_email=data.get("billing_email"),
        billing_address=data.get("billing_address"),
        monthly_fee=data.get("monthly_fee", 0.0),
        currency=data.get("currency", "USD"),
    )
    db.session.add(agency)
    db.session.commit()
    return jsonify(agency.to_dict()), 201


@agency_bp.route("/<int:agency_id>", methods=["GET"])
@jwt_required()
def get_agency(agency_id):
    user_id = int(get_jwt_identity())
    agency = Agency.query.filter_by(id=agency_id, owner_id=user_id).first_or_404()
    return jsonify(agency.to_dict())


@agency_bp.route("/<int:agency_id>", methods=["PUT"])
@jwt_required()
def update_agency(agency_id):
    user_id = int(get_jwt_identity())
    agency = Agency.query.filter_by(id=agency_id, owner_id=user_id).first_or_404()
    data = request.get_json() or {}
    for field in ["name", "description", "logo_url", "website", "billing_plan",
                  "max_clients", "max_users", "billing_email", "billing_address",
                  "monthly_fee", "currency", "is_active"]:
        if field in data:
            setattr(agency, field, data[field])
    db.session.commit()
    return jsonify(agency.to_dict())


@agency_bp.route("/<int:agency_id>", methods=["DELETE"])
@jwt_required()
def delete_agency(agency_id):
    user_id = int(get_jwt_identity())
    agency = Agency.query.filter_by(id=agency_id, owner_id=user_id).first_or_404()
    db.session.delete(agency)
    db.session.commit()
    return jsonify({"message": "Agency deleted"})


# ── Client CRUD ──────────────────────────────
@agency_bp.route("/<int:agency_id>/clients", methods=["GET"])
@jwt_required()
def list_clients(agency_id):
    user_id = int(get_jwt_identity())
    Agency.query.filter_by(id=agency_id, owner_id=user_id).first_or_404()
    status = request.args.get("status")
    q = AgencyClient.query.filter_by(agency_id=agency_id)
    if status:
        q = q.filter_by(status=status)
    clients = q.order_by(AgencyClient.created_at.desc()).all()
    return jsonify([c.to_dict() for c in clients])


@agency_bp.route("/<int:agency_id>/clients", methods=["POST"])
@jwt_required()
def create_client(agency_id):
    user_id = int(get_jwt_identity())
    Agency.query.filter_by(id=agency_id, owner_id=user_id).first_or_404()
    data = request.get_json() or {}
    if not data.get("name"):
        return jsonify({"error": "Client name required"}), 400
    client = AgencyClient(
        agency_id=agency_id,
        name=data["name"],
        email=data.get("email"),
        company=data.get("company"),
        industry=data.get("industry"),
        monthly_budget=data.get("monthly_budget", 0.0),
        status=data.get("status", "active"),
        notes=data.get("notes"),
        social_accounts=data.get("social_accounts", []),
        assigned_managers=data.get("assigned_managers", []),
    )
    db.session.add(client)
    db.session.commit()
    return jsonify(client.to_dict()), 201


@agency_bp.route("/<int:agency_id>/clients/<int:client_id>", methods=["PUT"])
@jwt_required()
def update_client(agency_id, client_id):
    user_id = int(get_jwt_identity())
    Agency.query.filter_by(id=agency_id, owner_id=user_id).first_or_404()
    client = AgencyClient.query.filter_by(id=client_id, agency_id=agency_id).first_or_404()
    data = request.get_json() or {}
    for field in ["name", "email", "company", "industry", "monthly_budget",
                  "status", "notes", "social_accounts", "assigned_managers"]:
        if field in data:
            setattr(client, field, data[field])
    db.session.commit()
    return jsonify(client.to_dict())


@agency_bp.route("/<int:agency_id>/clients/<int:client_id>", methods=["DELETE"])
@jwt_required()
def delete_client(agency_id, client_id):
    user_id = int(get_jwt_identity())
    Agency.query.filter_by(id=agency_id, owner_id=user_id).first_or_404()
    client = AgencyClient.query.filter_by(id=client_id, agency_id=agency_id).first_or_404()
    db.session.delete(client)
    db.session.commit()
    return jsonify({"message": "Client deleted"})


@agency_bp.route("/<int:agency_id>/stats", methods=["GET"])
@jwt_required()
def agency_stats(agency_id):
    user_id = int(get_jwt_identity())
    agency = Agency.query.filter_by(id=agency_id, owner_id=user_id).first_or_404()
    clients = AgencyClient.query.filter_by(agency_id=agency_id).all()
    active = sum(1 for c in clients if c.status == "active")
    total_budget = sum(c.monthly_budget or 0 for c in clients if c.status == "active")
    return jsonify({
        "agency_id": agency_id,
        "agency_name": agency.name,
        "total_clients": len(clients),
        "active_clients": active,
        "paused_clients": sum(1 for c in clients if c.status == "paused"),
        "churned_clients": sum(1 for c in clients if c.status == "churned"),
        "total_monthly_revenue": total_budget,
        "plan_utilization": f"{len(clients)}/{agency.max_clients}",
    })
