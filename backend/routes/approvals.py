from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app_extensions import db
from models.approval import ContentApproval, ApprovalComment
from models.user import User
from models.notification import Notification

approvals_bp = Blueprint("approvals", __name__, url_prefix="/api/approvals")


def get_current_user():
    return User.query.get(int(get_jwt_identity()))


def create_notification(user_id, notif_type, title, message, data=None):
    notif = Notification(
        user_id=user_id,
        type=notif_type,
        title=title,
        message=message,
        data=data or {},
    )
    db.session.add(notif)


@approvals_bp.route("", methods=["GET"])
@jwt_required()
def list_approvals():
    user = get_current_user()
    status = request.args.get("status")
    
    query = ContentApproval.query.filter(
        (ContentApproval.created_by == user.id) |
        (ContentApproval.assigned_to == user.id)
    )
    
    if status:
        query = query.filter_by(status=status)
    
    approvals = query.order_by(ContentApproval.created_at.desc()).all()
    return jsonify([a.to_dict() for a in approvals])


@approvals_bp.route("", methods=["POST"])
@jwt_required()
def create_approval():
    user = get_current_user()
    data = request.get_json() or {}
    
    if not data.get("title"):
        return jsonify({"error": "Title required"}), 400
    
    approval = ContentApproval(
        draft_id=data.get("draft_id"),
        created_by=user.id,
        assigned_to=data.get("assigned_to"),
        team_id=data.get("team_id"),
        status=data.get("status", "draft"),
        title=data["title"],
        content_preview=data.get("content_preview", ""),
        platforms=data.get("platforms", []),
    )
    db.session.add(approval)
    db.session.flush()
    
    # Notify assignee
    if approval.assigned_to and approval.assigned_to != user.id:
        create_notification(
            approval.assigned_to,
            "approval_request",
            f"New content assigned for review: {approval.title}",
            f"{user.username} assigned you content for review",
            {"approval_id": approval.id},
        )
    
    db.session.commit()
    return jsonify(approval.to_dict(include_comments=True)), 201


@approvals_bp.route("/<int:approval_id>", methods=["GET"])
@jwt_required()
def get_approval(approval_id):
    approval = ContentApproval.query.get_or_404(approval_id)
    return jsonify(approval.to_dict(include_comments=True))


@approvals_bp.route("/<int:approval_id>", methods=["PUT"])
@jwt_required()
def update_approval(approval_id):
    user = get_current_user()
    approval = ContentApproval.query.get_or_404(approval_id)
    data = request.get_json() or {}
    
    old_status = approval.status
    
    if "title" in data:
        approval.title = data["title"]
    if "content_preview" in data:
        approval.content_preview = data["content_preview"]
    if "assigned_to" in data:
        approval.assigned_to = data["assigned_to"]
    if "platforms" in data:
        approval.platforms = data["platforms"]
    if "status" in data:
        new_status = data["status"]
        valid_statuses = ["draft", "pending_review", "approved", "rejected", "scheduled"]
        if new_status not in valid_statuses:
            return jsonify({"error": "Invalid status"}), 400
        approval.status = new_status
        
        if new_status == "approved":
            approval.approved_at = datetime.now(timezone.utc)
            # Notify creator
            if approval.created_by != user.id:
                create_notification(
                    approval.created_by,
                    "approval_approved",
                    f"Content approved: {approval.title}",
                    f"{user.username} approved your content",
                    {"approval_id": approval.id},
                )
        elif new_status == "rejected":
            approval.rejected_at = datetime.now(timezone.utc)
            approval.rejection_reason = data.get("rejection_reason", "")
            # Notify creator
            if approval.created_by != user.id:
                create_notification(
                    approval.created_by,
                    "approval_rejected",
                    f"Content rejected: {approval.title}",
                    f"{user.username} rejected your content: {approval.rejection_reason}",
                    {"approval_id": approval.id},
                )
        elif new_status == "pending_review" and old_status == "draft":
            # Notify assignee
            if approval.assigned_to and approval.assigned_to != user.id:
                create_notification(
                    approval.assigned_to,
                    "approval_request",
                    f"Content ready for review: {approval.title}",
                    f"{user.username} submitted content for your review",
                    {"approval_id": approval.id},
                )
    
    db.session.commit()
    return jsonify(approval.to_dict(include_comments=True))


@approvals_bp.route("/<int:approval_id>", methods=["DELETE"])
@jwt_required()
def delete_approval(approval_id):
    user = get_current_user()
    approval = ContentApproval.query.get_or_404(approval_id)
    
    if approval.created_by != user.id:
        return jsonify({"error": "Not authorized"}), 403
    
    db.session.delete(approval)
    db.session.commit()
    return jsonify({"message": "Approval workflow deleted"})


@approvals_bp.route("/<int:approval_id>/comments", methods=["POST"])
@jwt_required()
def add_comment(approval_id):
    user = get_current_user()
    approval = ContentApproval.query.get_or_404(approval_id)
    data = request.get_json() or {}
    
    if not data.get("content"):
        return jsonify({"error": "Comment content required"}), 400
    
    # Parse @mentions from content
    import re
    mentions_raw = re.findall(r"@(\w+)", data["content"])
    mention_ids = []
    for username in mentions_raw:
        mentioned_user = User.query.filter_by(username=username).first()
        if mentioned_user:
            mention_ids.append(mentioned_user.id)
            # Notify mentioned user
            if mentioned_user.id != user.id:
                create_notification(
                    mentioned_user.id,
                    "mention",
                    f"{user.username} mentioned you in a comment",
                    data["content"][:200],
                    {"approval_id": approval_id},
                )
    
    comment = ApprovalComment(
        approval_id=approval_id,
        user_id=user.id,
        content=data["content"],
        mentions=mention_ids,
    )
    db.session.add(comment)
    
    # Notify other parties
    notify_ids = set()
    if approval.created_by != user.id:
        notify_ids.add(approval.created_by)
    if approval.assigned_to and approval.assigned_to != user.id:
        notify_ids.add(approval.assigned_to)
    
    for notify_id in notify_ids:
        if notify_id not in mention_ids:
            create_notification(
                notify_id,
                "comment",
                f"New comment on: {approval.title}",
                f"{user.username}: {data['content'][:100]}",
                {"approval_id": approval_id},
            )
    
    db.session.commit()
    return jsonify(comment.to_dict()), 201


@approvals_bp.route("/<int:approval_id>/comments/<int:comment_id>", methods=["DELETE"])
@jwt_required()
def delete_comment(approval_id, comment_id):
    user = get_current_user()
    comment = ApprovalComment.query.get_or_404(comment_id)
    
    if comment.user_id != user.id:
        return jsonify({"error": "Not authorized"}), 403
    
    db.session.delete(comment)
    db.session.commit()
    return jsonify({"message": "Comment deleted"})
