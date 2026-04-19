from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.draft import Draft

drafts_bp = Blueprint("drafts", __name__, url_prefix="/api/drafts")


@drafts_bp.route("/", methods=["GET"])
@jwt_required()
def list_drafts():
    user_id = get_jwt_identity()
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)

    paginated = (
        Draft.query.filter_by(user_id=int(user_id))
        .order_by(Draft.updated_at.desc())
        .paginate(page=page, per_page=per_page, error_out=False)
    )

    return jsonify(
        {
            "drafts": [d.to_dict() for d in paginated.items],
            "total": paginated.total,
            "page": page,
            "pages": paginated.pages,
        }
    )


@drafts_bp.route("/<int:draft_id>", methods=["GET"])
@jwt_required()
def get_draft(draft_id):
    user_id = get_jwt_identity()
    draft = Draft.query.filter_by(id=draft_id, user_id=int(user_id)).first_or_404()
    return jsonify({"draft": draft.to_dict()})


@drafts_bp.route("/", methods=["POST"])
@jwt_required()
def create_draft():
    user_id = get_jwt_identity()
    data = request.get_json() or {}

    draft = Draft(
        user_id=int(user_id),
        platforms=data.get("platforms", []),
        title=data.get("title"),
        content=data.get("content", ""),
        media_urls=data.get("media_urls", []),
        hashtags=data.get("hashtags", []),
        ai_generated=data.get("ai_generated", False),
        prompt_used=data.get("prompt_used"),
    )
    db.session.add(draft)
    db.session.commit()
    return jsonify({"draft": draft.to_dict()}), 201


@drafts_bp.route("/<int:draft_id>", methods=["PUT"])
@jwt_required()
def update_draft(draft_id):
    user_id = get_jwt_identity()
    draft = Draft.query.filter_by(id=draft_id, user_id=int(user_id)).first_or_404()
    data = request.get_json() or {}

    for field in ["title", "content", "platforms", "hashtags", "media_urls"]:
        if field in data:
            setattr(draft, field, data[field])

    db.session.commit()
    return jsonify({"draft": draft.to_dict()})


@drafts_bp.route("/<int:draft_id>", methods=["DELETE"])
@jwt_required()
def delete_draft(draft_id):
    user_id = get_jwt_identity()
    draft = Draft.query.filter_by(id=draft_id, user_id=int(user_id)).first_or_404()
    db.session.delete(draft)
    db.session.commit()
    return jsonify({"message": "Draft deleted"})
