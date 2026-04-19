from datetime import datetime, timezone
from app_extensions import db


class Analytics(db.Model):
    __tablename__ = "analytics"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    post_id = db.Column(db.Integer, db.ForeignKey("posts.id"), nullable=True)
    platform = db.Column(db.String(50), nullable=False, index=True)
    metric_date = db.Column(db.Date, nullable=False, index=True)
    impressions = db.Column(db.Integer, default=0)
    reach = db.Column(db.Integer, default=0)
    likes = db.Column(db.Integer, default=0)
    comments = db.Column(db.Integer, default=0)
    shares = db.Column(db.Integer, default=0)
    clicks = db.Column(db.Integer, default=0)
    followers_gained = db.Column(db.Integer, default=0)
    engagement_rate = db.Column(db.Float, default=0.0)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    # Relationship
    post = db.relationship("Post", backref="analytics_data")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "post_id": self.post_id,
            "platform": self.platform,
            "metric_date": self.metric_date.isoformat() if self.metric_date else None,
            "impressions": self.impressions,
            "reach": self.reach,
            "likes": self.likes,
            "comments": self.comments,
            "shares": self.shares,
            "clicks": self.clicks,
            "followers_gained": self.followers_gained,
            "engagement_rate": self.engagement_rate,
        }

    def __repr__(self):
        return f"<Analytics {self.platform} {self.metric_date}>"
