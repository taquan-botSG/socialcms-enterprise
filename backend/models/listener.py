from datetime import datetime, timezone
from app_extensions import db


class SocialListener(db.Model):
    """Social listening configuration - keyword/mention tracking"""
    __tablename__ = "social_listeners"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    team_id = db.Column(db.Integer, db.ForeignKey("teams.id"), nullable=True)
    keyword = db.Column(db.String(255), nullable=False)
    platforms = db.Column(db.JSON, default=list)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    creator = db.relationship("User", foreign_keys=[user_id], backref="listeners")
    mentions = db.relationship("ListenerMention", backref="listener", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "team_id": self.team_id,
            "keyword": self.keyword,
            "platforms": self.platforms or [],
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "mention_count": len(self.mentions),
        }


class ListenerMention(db.Model):
    """Individual mentions captured by social listeners"""
    __tablename__ = "listener_mentions"

    id = db.Column(db.Integer, primary_key=True)
    listener_id = db.Column(db.Integer, db.ForeignKey("social_listeners.id"), nullable=False, index=True)
    platform = db.Column(db.String(50), nullable=False)
    author_username = db.Column(db.String(255))
    author_avatar = db.Column(db.String(500))
    content = db.Column(db.Text, nullable=False)
    url = db.Column(db.String(500))
    sentiment = db.Column(db.String(20), default="neutral")  # positive, negative, neutral
    sentiment_score = db.Column(db.Float, default=0.0)  # -1.0 to 1.0
    engagement = db.Column(db.JSON, default=dict)  # likes, shares, comments
    mentioned_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    is_read = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "listener_id": self.listener_id,
            "platform": self.platform,
            "author_username": self.author_username,
            "author_avatar": self.author_avatar,
            "content": self.content,
            "url": self.url,
            "sentiment": self.sentiment,
            "sentiment_score": self.sentiment_score,
            "engagement": self.engagement or {},
            "mentioned_at": self.mentioned_at.isoformat() if self.mentioned_at else None,
            "is_read": self.is_read,
        }
