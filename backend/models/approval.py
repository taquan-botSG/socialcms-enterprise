from datetime import datetime, timezone
from app_extensions import db


class ContentApproval(db.Model):
    """Content approval workflow: draft -> pending_review -> approved/rejected -> scheduled/published"""
    __tablename__ = "content_approvals"

    id = db.Column(db.Integer, primary_key=True)
    draft_id = db.Column(db.Integer, db.ForeignKey("drafts.id"), nullable=True)
    scheduled_post_id = db.Column(db.Integer, db.ForeignKey("scheduled_posts.id"), nullable=True)
    created_by = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    assigned_to = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    team_id = db.Column(db.Integer, db.ForeignKey("teams.id"), nullable=True)

    status = db.Column(db.String(50), default="draft")  # draft, pending_review, approved, rejected, scheduled
    title = db.Column(db.String(500))
    content_preview = db.Column(db.Text)
    platforms = db.Column(db.JSON, default=list)

    rejection_reason = db.Column(db.Text)
    approved_at = db.Column(db.DateTime)
    rejected_at = db.Column(db.DateTime)

    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(
        db.DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    # Relationships
    creator = db.relationship("User", foreign_keys=[created_by], backref="created_approvals")
    assignee = db.relationship("User", foreign_keys=[assigned_to], backref="assigned_approvals")
    comments = db.relationship("ApprovalComment", backref="approval", cascade="all, delete-orphan", order_by="ApprovalComment.created_at")

    def to_dict(self, include_comments=False):
        d = {
            "id": self.id,
            "draft_id": self.draft_id,
            "scheduled_post_id": self.scheduled_post_id,
            "created_by": self.created_by,
            "assigned_to": self.assigned_to,
            "team_id": self.team_id,
            "status": self.status,
            "title": self.title,
            "content_preview": self.content_preview,
            "platforms": self.platforms or [],
            "rejection_reason": self.rejection_reason,
            "approved_at": self.approved_at.isoformat() if self.approved_at else None,
            "rejected_at": self.rejected_at.isoformat() if self.rejected_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
            "creator": self.creator.to_dict() if self.creator else None,
            "assignee": self.assignee.to_dict() if self.assignee else None,
        }
        if include_comments:
            d["comments"] = [c.to_dict() for c in self.comments]
        return d


class ApprovalComment(db.Model):
    """Comments on content approval workflows with @mention support"""
    __tablename__ = "approval_comments"

    id = db.Column(db.Integer, primary_key=True)
    approval_id = db.Column(db.Integer, db.ForeignKey("content_approvals.id"), nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    content = db.Column(db.Text, nullable=False)
    mentions = db.Column(db.JSON, default=list)  # List of mentioned user IDs
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(
        db.DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    author = db.relationship("User", foreign_keys=[user_id], backref="approval_comments")

    def to_dict(self):
        return {
            "id": self.id,
            "approval_id": self.approval_id,
            "user_id": self.user_id,
            "content": self.content,
            "mentions": self.mentions or [],
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "author": self.author.to_dict() if self.author else None,
        }
