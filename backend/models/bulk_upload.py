from datetime import datetime, timezone
from app_extensions import db


class BulkUpload(db.Model):
    """Track bulk content upload jobs"""
    __tablename__ = "bulk_uploads"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    filename = db.Column(db.String(255))
    status = db.Column(db.String(50), default="processing")  # processing, completed, failed
    total_rows = db.Column(db.Integer, default=0)
    processed_rows = db.Column(db.Integer, default=0)
    failed_rows = db.Column(db.Integer, default=0)
    errors = db.Column(db.JSON, default=list)
    created_posts = db.Column(db.JSON, default=list)  # IDs of created posts
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    completed_at = db.Column(db.DateTime)

    uploader = db.relationship("User", foreign_keys=[user_id], backref="bulk_uploads")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "filename": self.filename,
            "status": self.status,
            "total_rows": self.total_rows,
            "processed_rows": self.processed_rows,
            "failed_rows": self.failed_rows,
            "errors": self.errors or [],
            "created_posts": self.created_posts or [],
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
        }
