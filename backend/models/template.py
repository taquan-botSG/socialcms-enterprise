from datetime import datetime, timezone
from app_extensions import db


class ContentTemplate(db.Model):
    """Reusable content templates library"""
    __tablename__ = "content_templates"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    team_id = db.Column(db.Integer, db.ForeignKey("teams.id"), nullable=True)
    name = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text)
    category = db.Column(db.String(100))  # promotional, educational, engagement, etc.
    platforms = db.Column(db.JSON, default=list)
    content = db.Column(db.Text, nullable=False)
    hashtags = db.Column(db.JSON, default=list)
    variables = db.Column(db.JSON, default=list)  # Template variables like {brand_name}
    is_shared = db.Column(db.Boolean, default=False)  # Shared with team
    use_count = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(
        db.DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    creator = db.relationship("User", foreign_keys=[user_id], backref="templates")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "team_id": self.team_id,
            "name": self.name,
            "description": self.description,
            "category": self.category,
            "platforms": self.platforms or [],
            "content": self.content,
            "hashtags": self.hashtags or [],
            "variables": self.variables or [],
            "is_shared": self.is_shared,
            "use_count": self.use_count,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
            "creator": self.creator.to_dict() if self.creator else None,
        }
