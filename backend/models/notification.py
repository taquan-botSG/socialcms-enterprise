from datetime import datetime, timezone
from app_extensions import db


class Notification(db.Model):
    """Real-time notifications for team events"""
    __tablename__ = "notifications"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    type = db.Column(db.String(100), nullable=False)
    # Types: approval_request, approval_approved, approval_rejected, mention, 
    #        team_invite, post_published, post_failed, comment
    title = db.Column(db.String(500), nullable=False)
    message = db.Column(db.Text)
    data = db.Column(db.JSON, default=dict)  # Extra context data
    is_read = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    recipient = db.relationship("User", foreign_keys=[user_id], backref="notifications")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "type": self.type,
            "title": self.title,
            "message": self.message,
            "data": self.data or {},
            "is_read": self.is_read,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
