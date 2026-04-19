from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.team import Team, TeamMember
from models.user import User
from models.notification import Notification

teams_bp = Blueprint("teams", __name__, url_prefix="/api/teams")


def get_current_user():
    return User.query.get(int(get_jwt_identity()))


@teams_bp.route("", methods=["GET"])
@jwt_required()
def list_teams():
    user = get_current_user()
    # Teams where user is owner or member
    owned = Team.query.filter_by(owner_id=user.id).all()
    memberships = TeamMember.query.filter_by(user_id=user.id).all()
    member_team_ids = [m.team_id for m in memberships]
    member_teams = Team.query.filter(Team.id.in_(member_team_ids)).all()
    
    all_teams = {t.id: t for t in owned + member_teams}
    return jsonify([t.to_dict() for t in all_teams.values()])


@teams_bp.route("", methods=["POST"])
@jwt_required()
def create_team():
    user = get_current_user()
    data = request.get_json() or {}
    
    if not data.get("name"):
        return jsonify({"error": "Team name required"}), 400
    
    team = Team(
        name=data["name"],
        description=data.get("description", ""),
        owner_id=user.id,
    )
    db.session.add(team)
    db.session.flush()
    
    # Add owner as admin member
    member = TeamMember(team_id=team.id, user_id=user.id, role="admin")
    db.session.add(member)
    db.session.commit()
    
    return jsonify(team.to_dict()), 201


@teams_bp.route("/<int:team_id>", methods=["GET"])
@jwt_required()
def get_team(team_id):
    user = get_current_user()
    team = Team.query.get_or_404(team_id)
    
    # Check access
    membership = TeamMember.query.filter_by(team_id=team_id, user_id=user.id).first()
    if not membership and team.owner_id != user.id:
        return jsonify({"error": "Not a team member"}), 403
    
    result = team.to_dict()
    result["members"] = [m.to_dict() for m in team.members]
    return jsonify(result)


@teams_bp.route("/<int:team_id>", methods=["PUT"])
@jwt_required()
def update_team(team_id):
    user = get_current_user()
    team = Team.query.get_or_404(team_id)
    
    # Only admin/owner can update
    membership = TeamMember.query.filter_by(team_id=team_id, user_id=user.id).first()
    if team.owner_id != user.id and (not membership or membership.role != "admin"):
        return jsonify({"error": "Insufficient permissions"}), 403
    
    data = request.get_json() or {}
    if "name" in data:
        team.name = data["name"]
    if "description" in data:
        team.description = data["description"]
    db.session.commit()
    return jsonify(team.to_dict())


@teams_bp.route("/<int:team_id>", methods=["DELETE"])
@jwt_required()
def delete_team(team_id):
    user = get_current_user()
    team = Team.query.get_or_404(team_id)
    
    if team.owner_id != user.id:
        return jsonify({"error": "Only owner can delete team"}), 403
    
    db.session.delete(team)
    db.session.commit()
    return jsonify({"message": "Team deleted"})


@teams_bp.route("/<int:team_id>/members", methods=["POST"])
@jwt_required()
def add_member(team_id):
    user = get_current_user()
    team = Team.query.get_or_404(team_id)
    
    # Check if requester is admin/owner
    membership = TeamMember.query.filter_by(team_id=team_id, user_id=user.id).first()
    if team.owner_id != user.id and (not membership or membership.role not in ["admin"]):
        return jsonify({"error": "Insufficient permissions"}), 403
    
    data = request.get_json() or {}
    email_or_username = data.get("email") or data.get("username")
    if not email_or_username:
        return jsonify({"error": "Email or username required"}), 400
    
    # Find user
    target_user = User.query.filter(
        (User.email == email_or_username) | (User.username == email_or_username)
    ).first()
    if not target_user:
        return jsonify({"error": "User not found"}), 404
    
    # Check if already a member
    existing = TeamMember.query.filter_by(team_id=team_id, user_id=target_user.id).first()
    if existing:
        return jsonify({"error": "User is already a team member"}), 409
    
    role = data.get("role", "viewer")
    if role not in ["admin", "editor", "viewer"]:
        role = "viewer"
    
    new_member = TeamMember(
        team_id=team_id,
        user_id=target_user.id,
        role=role,
        invited_by=user.id,
    )
    db.session.add(new_member)
    
    # Notification
    notif = Notification(
        user_id=target_user.id,
        type="team_invite",
        title=f"You've been added to team '{team.name}'",
        message=f"{user.username} added you as {role}",
        data={"team_id": team_id, "role": role},
    )
    db.session.add(notif)
    db.session.commit()
    
    return jsonify(new_member.to_dict()), 201


@teams_bp.route("/<int:team_id>/members/<int:member_id>", methods=["PUT"])
@jwt_required()
def update_member_role(team_id, member_id):
    user = get_current_user()
    team = Team.query.get_or_404(team_id)
    member = TeamMember.query.get_or_404(member_id)
    
    if member.team_id != team_id:
        return jsonify({"error": "Member not in this team"}), 400
    
    # Only admin/owner can change roles
    my_membership = TeamMember.query.filter_by(team_id=team_id, user_id=user.id).first()
    if team.owner_id != user.id and (not my_membership or my_membership.role != "admin"):
        return jsonify({"error": "Insufficient permissions"}), 403
    
    data = request.get_json() or {}
    role = data.get("role", member.role)
    if role not in ["admin", "editor", "viewer"]:
        return jsonify({"error": "Invalid role"}), 400
    
    member.role = role
    db.session.commit()
    return jsonify(member.to_dict())


@teams_bp.route("/<int:team_id>/members/<int:member_id>", methods=["DELETE"])
@jwt_required()
def remove_member(team_id, member_id):
    user = get_current_user()
    team = Team.query.get_or_404(team_id)
    member = TeamMember.query.get_or_404(member_id)
    
    if member.team_id != team_id:
        return jsonify({"error": "Member not in this team"}), 400
    
    # Can remove self, or admin can remove others
    my_membership = TeamMember.query.filter_by(team_id=team_id, user_id=user.id).first()
    is_self = member.user_id == user.id
    is_admin_or_owner = team.owner_id == user.id or (my_membership and my_membership.role == "admin")
    
    if not is_self and not is_admin_or_owner:
        return jsonify({"error": "Insufficient permissions"}), 403
    
    db.session.delete(member)
    db.session.commit()
    return jsonify({"message": "Member removed"})
