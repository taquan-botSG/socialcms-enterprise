from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.template import ContentTemplate
from models.user import User
from models.team import TeamMember

templates_bp = Blueprint("templates", __name__, url_prefix="/api/templates")


def get_current_user():
    return User.query.get(int(get_jwt_identity()))


@templates_bp.route("", methods=["GET"])
@jwt_required()
def list_templates():
    user = get_current_user()
    
    # Get user's own templates
    my_templates = ContentTemplate.query.filter_by(user_id=user.id).all()
    
    # Get shared templates from teams user belongs to
    memberships = TeamMember.query.filter_by(user_id=user.id).all()
    team_ids = [m.team_id for m in memberships]
    
    shared_templates = []
    if team_ids:
        shared_templates = ContentTemplate.query.filter(
            ContentTemplate.team_id.in_(team_ids),
            ContentTemplate.is_shared == True,
            ContentTemplate.user_id != user.id,
        ).all()
    
    all_templates = my_templates + shared_templates
    
    category = request.args.get("category")
    if category:
        all_templates = [t for t in all_templates if t.category == category]
    
    platform = request.args.get("platform")
    if platform:
        all_templates = [t for t in all_templates if platform in (t.platforms or [])]
    
    return jsonify([t.to_dict() for t in all_templates])


@templates_bp.route("", methods=["POST"])
@jwt_required()
def create_template():
    user = get_current_user()
    data = request.get_json() or {}
    
    if not data.get("name") or not data.get("content"):
        return jsonify({"error": "Name and content required"}), 400
    
    template = ContentTemplate(
        user_id=user.id,
        team_id=data.get("team_id"),
        name=data["name"],
        description=data.get("description", ""),
        category=data.get("category", "general"),
        platforms=data.get("platforms", []),
        content=data["content"],
        hashtags=data.get("hashtags", []),
        variables=data.get("variables", []),
        is_shared=data.get("is_shared", False),
    )
    db.session.add(template)
    db.session.commit()
    return jsonify(template.to_dict()), 201


@templates_bp.route("/<int:template_id>", methods=["GET"])
@jwt_required()
def get_template(template_id):
    template = ContentTemplate.query.get_or_404(template_id)
    return jsonify(template.to_dict())


@templates_bp.route("/<int:template_id>", methods=["PUT"])
@jwt_required()
def update_template(template_id):
    user = get_current_user()
    template = ContentTemplate.query.get_or_404(template_id)
    
    if template.user_id != user.id:
        return jsonify({"error": "Not authorized"}), 403
    
    data = request.get_json() or {}
    for field in ["name", "description", "category", "platforms", "content", "hashtags", "variables", "is_shared", "team_id"]:
        if field in data:
            setattr(template, field, data[field])
    
    db.session.commit()
    return jsonify(template.to_dict())


@templates_bp.route("/<int:template_id>", methods=["DELETE"])
@jwt_required()
def delete_template(template_id):
    user = get_current_user()
    template = ContentTemplate.query.get_or_404(template_id)
    
    if template.user_id != user.id:
        return jsonify({"error": "Not authorized"}), 403
    
    db.session.delete(template)
    db.session.commit()
    return jsonify({"message": "Template deleted"})


@templates_bp.route("/<int:template_id>/use", methods=["POST"])
@jwt_required()
def use_template(template_id):
    """Increment use count and return template content with variables replaced"""
    template = ContentTemplate.query.get_or_404(template_id)
    data = request.get_json() or {}
    
    template.use_count += 1
    
    # Replace variables in content
    content = template.content
    variables = data.get("variables", {})
    for var_name, var_value in variables.items():
        content = content.replace(f"{{{var_name}}}", var_value)
    
    db.session.commit()
    
    return jsonify({
        "content": content,
        "hashtags": template.hashtags or [],
        "platforms": template.platforms or [],
    })


@templates_bp.route("/categories", methods=["GET"])
@jwt_required()
def list_categories():
    categories = [
        "general", "promotional", "educational", "engagement",
        "announcement", "product", "event", "seasonal", "thought_leadership"
    ]
    return jsonify(categories)
