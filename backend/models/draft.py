from datetime import datetime, timezone
from app_extensions import db


class Draft(db.Model):
    __tablename__ = "drafts"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    platforms = db.Column(db.JSON, default=list)  # List of target platforms
    title = db.Column(db.String(500))
    content = db.Column(db.Text)
    media_urls = db.Column(db.JSON, default=list)
    hashtags = db.Column(db.JSON, default=list)
    ai_generated = db.Column(db.Boolean, default=False)
    prompt_used = db.Column(db.Text)
    # Collaboration fields
    assigned_to = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    team_id = db.Column(db.Integer, db.ForeignKey("teams.id"), nullable=True)
    approval_status = db.Column(db.String(50), default="draft")  # draft, pending_review, approved, rejected, scheduled
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(
        db.DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "platforms": self.platforms or [],
            "title": self.title,
            "content": self.content,
            "media_urls": self.media_urls or [],
            "hashtags": self.hashtags or [],
            "ai_generated": self.ai_generated,
            "prompt_used": self.prompt_used,
            "assigned_to": self.assigned_to,
            "team_id": self.team_id,
            "approval_status": self.approval_status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }

    def __repr__(self):
        return f"<Draft {self.id}>"
