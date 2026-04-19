from datetime import datetime, timezone
from app_extensions import db


class Post(db.Model):
    __tablename__ = "posts"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    platform = db.Column(
        db.String(50),
        nullable=False,
        index=True,
    )  # facebook, rednote, reddit, twitter, linkedin
    title = db.Column(db.String(500))
    content = db.Column(db.Text, nullable=False)
    media_urls = db.Column(db.JSON, default=list)
    hashtags = db.Column(db.JSON, default=list)
    status = db.Column(db.String(50), default="published")  # published, failed
    platform_post_id = db.Column(db.String(255))  # External post ID
    engagement = db.Column(db.JSON, default=dict)  # likes, comments, shares
    published_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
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
            "platform": self.platform,
            "title": self.title,
            "content": self.content,
            "media_urls": self.media_urls or [],
            "hashtags": self.hashtags or [],
            "status": self.status,
            "platform_post_id": self.platform_post_id,
            "engagement": self.engagement or {},
            "published_at": self.published_at.isoformat() if self.published_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }

    def __repr__(self):
        return f"<Post {self.id} on {self.platform}>"
