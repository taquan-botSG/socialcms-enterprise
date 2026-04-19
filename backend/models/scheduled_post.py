from datetime import datetime, timezone
from app_extensions import db


class ScheduledPost(db.Model):
    __tablename__ = "scheduled_posts"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    draft_id = db.Column(db.Integer, db.ForeignKey("drafts.id"), nullable=True)
    platforms = db.Column(db.JSON, default=list)
    title = db.Column(db.String(500))
    content = db.Column(db.Text, nullable=False)
    media_urls = db.Column(db.JSON, default=list)
    hashtags = db.Column(db.JSON, default=list)
    scheduled_at = db.Column(db.DateTime, nullable=False, index=True)
    status = db.Column(db.String(50), default="pending")  # pending, published, failed, cancelled
    error_message = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(
        db.DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    # Relationship
    draft = db.relationship("Draft", backref="scheduled_posts")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "draft_id": self.draft_id,
            "platforms": self.platforms or [],
            "title": self.title,
            "content": self.content,
            "media_urls": self.media_urls or [],
            "hashtags": self.hashtags or [],
            "scheduled_at": self.scheduled_at.isoformat() if self.scheduled_at else None,
            "status": self.status,
            "error_message": self.error_message,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }

    def __repr__(self):
        return f"<ScheduledPost {self.id} at {self.scheduled_at}>"
