from datetime import datetime, timezone
from app_extensions import db


class EngagementEvent(db.Model):
    """Track individual engagement events (replies, shares, saves, reposts)."""
    __tablename__ = "engagement_events"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    post_id = db.Column(db.Integer, db.ForeignKey("posts.id"), nullable=True)
    platform = db.Column(db.String(50), nullable=False)
    event_type = db.Column(db.String(50), nullable=False)  # reply, share, save, repost, like, click
    event_date = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    count = db.Column(db.Integer, default=1)
    metadata_ = db.Column("metadata", db.JSON, default=dict)

    def to_dict(self):
        return {
            "id": self.id,
            "post_id": self.post_id,
            "platform": self.platform,
            "event_type": self.event_type,
            "count": self.count,
            "event_date": self.event_date.isoformat() if self.event_date else None,
        }


class AudienceInsight(db.Model):
    """Store audience demographics and interest data."""
    __tablename__ = "audience_insights"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    platform = db.Column(db.String(50), nullable=False)
    insight_date = db.Column(db.Date, nullable=False)
    age_13_17 = db.Column(db.Float, default=0.0)
    age_18_24 = db.Column(db.Float, default=0.0)
    age_25_34 = db.Column(db.Float, default=0.0)
    age_35_44 = db.Column(db.Float, default=0.0)
    age_45_54 = db.Column(db.Float, default=0.0)
    age_55_plus = db.Column(db.Float, default=0.0)
    gender_male = db.Column(db.Float, default=0.0)
    gender_female = db.Column(db.Float, default=0.0)
    gender_other = db.Column(db.Float, default=0.0)
    top_interests = db.Column(db.JSON, default=list)  # list of {interest, pct}
    top_locations = db.Column(db.JSON, default=list)  # list of {country/city, pct}
    total_followers = db.Column(db.Integer, default=0)
    new_followers = db.Column(db.Integer, default=0)

    def to_dict(self):
        return {
            "id": self.id,
            "platform": self.platform,
            "insight_date": self.insight_date.isoformat() if self.insight_date else None,
            "age_distribution": {
                "13-17": self.age_13_17,
                "18-24": self.age_18_24,
                "25-34": self.age_25_34,
                "35-44": self.age_35_44,
                "45-54": self.age_45_54,
                "55+": self.age_55_plus,
            },
            "gender_distribution": {
                "male": self.gender_male,
                "female": self.gender_female,
                "other": self.gender_other,
            },
            "top_interests": self.top_interests or [],
            "top_locations": self.top_locations or [],
            "total_followers": self.total_followers,
            "new_followers": self.new_followers,
        }


class PostingRule(db.Model):
    """Automated content posting rules."""
    __tablename__ = "posting_rules"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    name = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    rule_type = db.Column(db.String(50), nullable=False)  # best_time, auto_retry, frequency_cap
    platform = db.Column(db.String(50))  # null means all platforms
    is_active = db.Column(db.Boolean, default=True)
    config = db.Column(db.JSON, default=dict)  # rule-specific configuration
    trigger_count = db.Column(db.Integer, default=0)
    last_triggered = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "rule_type": self.rule_type,
            "platform": self.platform,
            "is_active": self.is_active,
            "config": self.config or {},
            "trigger_count": self.trigger_count,
            "last_triggered": self.last_triggered.isoformat() if self.last_triggered else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class InboxMessage(db.Model):
    """Unified inbox messages from all platforms."""
    __tablename__ = "inbox_messages"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    platform = db.Column(db.String(50), nullable=False)
    message_type = db.Column(db.String(50), nullable=False)  # comment, dm, mention, reply
    sender_name = db.Column(db.String(200))
    sender_handle = db.Column(db.String(200))
    sender_avatar = db.Column(db.String(500))
    content = db.Column(db.Text)
    post_reference = db.Column(db.String(500))  # which post it's about
    is_read = db.Column(db.Boolean, default=False)
    is_replied = db.Column(db.Boolean, default=False)
    sentiment = db.Column(db.String(20))  # positive, neutral, negative
    received_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    replied_at = db.Column(db.DateTime)
    reply_content = db.Column(db.Text)

    def to_dict(self):
        return {
            "id": self.id,
            "platform": self.platform,
            "message_type": self.message_type,
            "sender_name": self.sender_name,
            "sender_handle": self.sender_handle,
            "sender_avatar": self.sender_avatar,
            "content": self.content,
            "post_reference": self.post_reference,
            "is_read": self.is_read,
            "is_replied": self.is_replied,
            "sentiment": self.sentiment,
            "received_at": self.received_at.isoformat() if self.received_at else None,
            "replied_at": self.replied_at.isoformat() if self.replied_at else None,
            "reply_content": self.reply_content,
        }


class CustomReport(db.Model):
    """Custom report configurations."""
    __tablename__ = "custom_reports"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    name = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    metrics = db.Column(db.JSON, default=list)  # list of metric names to include
    platforms = db.Column(db.JSON, default=list)  # platforms to include
    date_range = db.Column(db.String(50), default="30d")  # 7d, 30d, 90d, custom
    chart_types = db.Column(db.JSON, default=dict)  # metric -> chart type
    schedule = db.Column(db.String(50))  # daily, weekly, monthly, null
    last_generated = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "metrics": self.metrics or [],
            "platforms": self.platforms or [],
            "date_range": self.date_range,
            "chart_types": self.chart_types or {},
            "schedule": self.schedule,
            "last_generated": self.last_generated.isoformat() if self.last_generated else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Competitor(db.Model):
    """Competitor tracking for analysis dashboard."""
    __tablename__ = "competitors"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    name = db.Column(db.String(200), nullable=False)
    handle = db.Column(db.String(200))
    platform = db.Column(db.String(50), nullable=False)
    category = db.Column(db.String(100))
    followers = db.Column(db.Integer, default=0)
    following = db.Column(db.Integer, default=0)
    avg_engagement_rate = db.Column(db.Float, default=0.0)
    posts_per_week = db.Column(db.Float, default=0.0)
    top_content_types = db.Column(db.JSON, default=list)
    audience_overlap = db.Column(db.Float, default=0.0)  # percentage
    last_updated = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    weekly_data = db.Column(db.JSON, default=list)  # historical weekly metrics
    added_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "handle": self.handle,
            "platform": self.platform,
            "category": self.category,
            "followers": self.followers,
            "following": self.following,
            "avg_engagement_rate": self.avg_engagement_rate,
            "posts_per_week": self.posts_per_week,
            "top_content_types": self.top_content_types or [],
            "audience_overlap": self.audience_overlap,
            "last_updated": self.last_updated.isoformat() if self.last_updated else None,
            "weekly_data": self.weekly_data or [],
            "added_at": self.added_at.isoformat() if self.added_at else None,
        }


class Influencer(db.Model):
    """Influencer database for discovery and outreach tracking."""
    __tablename__ = "influencers"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    name = db.Column(db.String(200), nullable=False)
    handle = db.Column(db.String(200))
    platform = db.Column(db.String(50), nullable=False)
    category = db.Column(db.String(100))
    tier = db.Column(db.String(50))  # nano, micro, macro, mega
    followers = db.Column(db.Integer, default=0)
    avg_engagement_rate = db.Column(db.Float, default=0.0)
    avg_likes = db.Column(db.Integer, default=0)
    avg_comments = db.Column(db.Integer, default=0)
    location = db.Column(db.String(200))
    bio = db.Column(db.Text)
    topics = db.Column(db.JSON, default=list)
    contact_email = db.Column(db.String(300))
    outreach_status = db.Column(db.String(50), default="not_contacted")  # not_contacted, contacted, in_negotiation, partnered, declined
    outreach_notes = db.Column(db.Text)
    last_contacted = db.Column(db.DateTime)
    partnership_value = db.Column(db.Float, default=0.0)  # estimated value
    audience_match_score = db.Column(db.Float, default=0.0)  # 0-100
    is_saved = db.Column(db.Boolean, default=False)
    added_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "handle": self.handle,
            "platform": self.platform,
            "category": self.category,
            "tier": self.tier,
            "followers": self.followers,
            "avg_engagement_rate": self.avg_engagement_rate,
            "avg_likes": self.avg_likes,
            "avg_comments": self.avg_comments,
            "location": self.location,
            "bio": self.bio,
            "topics": self.topics or [],
            "contact_email": self.contact_email,
            "outreach_status": self.outreach_status,
            "outreach_notes": self.outreach_notes,
            "last_contacted": self.last_contacted.isoformat() if self.last_contacted else None,
            "partnership_value": self.partnership_value,
            "audience_match_score": self.audience_match_score,
            "is_saved": self.is_saved,
            "added_at": self.added_at.isoformat() if self.added_at else None,
        }
