"""
Iteration 3: Enterprise Features & White-Label Solutions
Models: WhiteLabel, Agency, Client, PermissionMatrix, ComplianceRule,
        ContentArchive, Webhook, WebhookDelivery, TwoFactorAuth, IPWhitelist,
        SAMLConfig, CalendarShareLink, PerformanceBenchmark, SavedSearch
"""
from datetime import datetime, timezone
import secrets
from app_extensions import db


# ─────────────────────────────────────────────
# 1. WHITE-LABEL BRANDING
# ─────────────────────────────────────────────
class WhiteLabelConfig(db.Model):
    __tablename__ = "white_label_configs"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    # Branding
    brand_name = db.Column(db.String(200), default="SocialCMS")
    brand_logo_url = db.Column(db.String(500))
    favicon_url = db.Column(db.String(500))
    # CSS Variables
    primary_color = db.Column(db.String(20), default="#3b5bdb")
    secondary_color = db.Column(db.String(20), default="#7950f2")
    accent_color = db.Column(db.String(20), default="#f03e3e")
    background_color = db.Column(db.String(20), default="#f8f9fa")
    text_color = db.Column(db.String(20), default="#212529")
    sidebar_color = db.Column(db.String(20), default="#ffffff")
    # Typography
    font_family = db.Column(db.String(100), default="Inter, sans-serif")
    font_size_base = db.Column(db.String(20), default="14px")
    border_radius = db.Column(db.String(20), default="8px")
    # Domain
    custom_domain = db.Column(db.String(255))
    subdomain = db.Column(db.String(100))
    domain_verified = db.Column(db.Boolean, default=False)
    # Email branding
    support_email = db.Column(db.String(255))
    from_email = db.Column(db.String(255))
    email_footer = db.Column(db.Text)
    # Custom CSS
    custom_css = db.Column(db.Text)
    # Feature flags
    hide_powered_by = db.Column(db.Boolean, default=False)
    custom_login_message = db.Column(db.Text)
    custom_footer_text = db.Column(db.String(500))
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc),
                           onupdate=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "brand_name": self.brand_name,
            "brand_logo_url": self.brand_logo_url,
            "favicon_url": self.favicon_url,
            "primary_color": self.primary_color,
            "secondary_color": self.secondary_color,
            "accent_color": self.accent_color,
            "background_color": self.background_color,
            "text_color": self.text_color,
            "sidebar_color": self.sidebar_color,
            "font_family": self.font_family,
            "font_size_base": self.font_size_base,
            "border_radius": self.border_radius,
            "custom_domain": self.custom_domain,
            "subdomain": self.subdomain,
            "domain_verified": self.domain_verified,
            "support_email": self.support_email,
            "from_email": self.from_email,
            "email_footer": self.email_footer,
            "custom_css": self.custom_css,
            "hide_powered_by": self.hide_powered_by,
            "custom_login_message": self.custom_login_message,
            "custom_footer_text": self.custom_footer_text,
            "is_active": self.is_active,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


# ─────────────────────────────────────────────
# 2. AGENCY / CLIENT MANAGEMENT
# ─────────────────────────────────────────────
class Agency(db.Model):
    __tablename__ = "agencies"

    id = db.Column(db.Integer, primary_key=True)
    owner_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    name = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    logo_url = db.Column(db.String(500))
    website = db.Column(db.String(255))
    billing_plan = db.Column(db.String(50), default="agency")  # starter, agency, enterprise
    max_clients = db.Column(db.Integer, default=10)
    max_users = db.Column(db.Integer, default=50)
    billing_email = db.Column(db.String(255))
    billing_address = db.Column(db.Text)
    monthly_fee = db.Column(db.Float, default=0.0)
    currency = db.Column(db.String(10), default="USD")
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    clients = db.relationship("AgencyClient", backref="agency", lazy="dynamic",
                              cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "owner_id": self.owner_id,
            "name": self.name,
            "description": self.description,
            "logo_url": self.logo_url,
            "website": self.website,
            "billing_plan": self.billing_plan,
            "max_clients": self.max_clients,
            "max_users": self.max_users,
            "billing_email": self.billing_email,
            "monthly_fee": self.monthly_fee,
            "currency": self.currency,
            "is_active": self.is_active,
            "client_count": self.clients.count(),
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class AgencyClient(db.Model):
    __tablename__ = "agency_clients"

    id = db.Column(db.Integer, primary_key=True)
    agency_id = db.Column(db.Integer, db.ForeignKey("agencies.id"), nullable=False, index=True)
    client_user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    name = db.Column(db.String(200), nullable=False)
    email = db.Column(db.String(255))
    company = db.Column(db.String(200))
    industry = db.Column(db.String(100))
    monthly_budget = db.Column(db.Float, default=0.0)
    contract_start = db.Column(db.Date)
    contract_end = db.Column(db.Date)
    status = db.Column(db.String(50), default="active")  # active, paused, churned
    notes = db.Column(db.Text)
    social_accounts = db.Column(db.JSON, default=list)
    assigned_managers = db.Column(db.JSON, default=list)  # list of user_ids
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "agency_id": self.agency_id,
            "client_user_id": self.client_user_id,
            "name": self.name,
            "email": self.email,
            "company": self.company,
            "industry": self.industry,
            "monthly_budget": self.monthly_budget,
            "contract_start": self.contract_start.isoformat() if self.contract_start else None,
            "contract_end": self.contract_end.isoformat() if self.contract_end else None,
            "status": self.status,
            "notes": self.notes,
            "social_accounts": self.social_accounts or [],
            "assigned_managers": self.assigned_managers or [],
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


# ─────────────────────────────────────────────
# 3. GRANULAR PERMISSION MATRIX
# ─────────────────────────────────────────────
class PermissionRole(db.Model):
    __tablename__ = "permission_roles"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text)
    color = db.Column(db.String(20), default="#3b5bdb")
    is_system = db.Column(db.Boolean, default=False)  # system roles cannot be deleted
    permissions = db.Column(db.JSON, default=dict)  # {permission_key: bool}
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "color": self.color,
            "is_system": self.is_system,
            "permissions": self.permissions or {},
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class UserPermissionOverride(db.Model):
    """Per-user permission overrides that take precedence over role."""
    __tablename__ = "user_permission_overrides"

    id = db.Column(db.Integer, primary_key=True)
    org_user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    target_user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    permission_key = db.Column(db.String(100), nullable=False)
    value = db.Column(db.Boolean, nullable=False)
    granted_by = db.Column(db.Integer, db.ForeignKey("users.id"))
    reason = db.Column(db.String(500))
    expires_at = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "target_user_id": self.target_user_id,
            "permission_key": self.permission_key,
            "value": self.value,
            "reason": self.reason,
            "expires_at": self.expires_at.isoformat() if self.expires_at else None,
        }


# ─────────────────────────────────────────────
# 4. COMPLIANCE & ARCHIVING
# ─────────────────────────────────────────────
class ComplianceRule(db.Model):
    __tablename__ = "compliance_rules"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    name = db.Column(db.String(200), nullable=False)
    rule_type = db.Column(db.String(50), nullable=False)  # gdpr, retention, archiving, pii_scan, content_policy
    description = db.Column(db.Text)
    is_active = db.Column(db.Boolean, default=True)
    config = db.Column(db.JSON, default=dict)  # rule config (retention_days, etc.)
    auto_enforce = db.Column(db.Boolean, default=False)
    last_run = db.Column(db.DateTime)
    next_run = db.Column(db.DateTime)
    run_count = db.Column(db.Integer, default=0)
    violations_found = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "rule_type": self.rule_type,
            "description": self.description,
            "is_active": self.is_active,
            "config": self.config or {},
            "auto_enforce": self.auto_enforce,
            "last_run": self.last_run.isoformat() if self.last_run else None,
            "next_run": self.next_run.isoformat() if self.next_run else None,
            "run_count": self.run_count,
            "violations_found": self.violations_found,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class ContentArchive(db.Model):
    __tablename__ = "content_archives"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    content_type = db.Column(db.String(50), nullable=False)  # post, draft, message, media
    content_id = db.Column(db.Integer)
    original_data = db.Column(db.JSON, default=dict)
    platform = db.Column(db.String(50))
    archived_reason = db.Column(db.String(100))  # retention_policy, gdpr_request, manual, compliance
    retention_until = db.Column(db.DateTime)
    is_deleted = db.Column(db.Boolean, default=False)
    deleted_at = db.Column(db.DateTime)
    checksum = db.Column(db.String(64))  # SHA256 for integrity
    archived_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "content_type": self.content_type,
            "content_id": self.content_id,
            "platform": self.platform,
            "archived_reason": self.archived_reason,
            "retention_until": self.retention_until.isoformat() if self.retention_until else None,
            "is_deleted": self.is_deleted,
            "checksum": self.checksum,
            "archived_at": self.archived_at.isoformat() if self.archived_at else None,
        }


# ─────────────────────────────────────────────
# 5. WEBHOOKS
# ─────────────────────────────────────────────
class Webhook(db.Model):
    __tablename__ = "webhooks"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    name = db.Column(db.String(200), nullable=False)
    url = db.Column(db.String(1000), nullable=False)
    secret = db.Column(db.String(100))  # HMAC signing secret
    events = db.Column(db.JSON, default=list)  # list of event types to subscribe to
    is_active = db.Column(db.Boolean, default=True)
    headers = db.Column(db.JSON, default=dict)  # custom headers
    retry_count = db.Column(db.Integer, default=3)
    timeout_seconds = db.Column(db.Integer, default=30)
    success_count = db.Column(db.Integer, default=0)
    failure_count = db.Column(db.Integer, default=0)
    last_triggered = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    deliveries = db.relationship("WebhookDelivery", backref="webhook", lazy="dynamic",
                                 cascade="all, delete-orphan")

    def generate_secret(self):
        self.secret = secrets.token_hex(32)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "url": self.url,
            "events": self.events or [],
            "is_active": self.is_active,
            "headers": self.headers or {},
            "retry_count": self.retry_count,
            "timeout_seconds": self.timeout_seconds,
            "success_count": self.success_count,
            "failure_count": self.failure_count,
            "last_triggered": self.last_triggered.isoformat() if self.last_triggered else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class WebhookDelivery(db.Model):
    __tablename__ = "webhook_deliveries"

    id = db.Column(db.Integer, primary_key=True)
    webhook_id = db.Column(db.Integer, db.ForeignKey("webhooks.id"), nullable=False, index=True)
    event_type = db.Column(db.String(100), nullable=False)
    payload = db.Column(db.JSON, default=dict)
    response_status = db.Column(db.Integer)
    response_body = db.Column(db.Text)
    duration_ms = db.Column(db.Integer)
    attempt_count = db.Column(db.Integer, default=1)
    status = db.Column(db.String(20), default="pending")  # pending, success, failed, retrying
    error_message = db.Column(db.Text)
    delivered_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    next_retry_at = db.Column(db.DateTime)

    def to_dict(self):
        return {
            "id": self.id,
            "webhook_id": self.webhook_id,
            "event_type": self.event_type,
            "response_status": self.response_status,
            "duration_ms": self.duration_ms,
            "attempt_count": self.attempt_count,
            "status": self.status,
            "error_message": self.error_message,
            "delivered_at": self.delivered_at.isoformat() if self.delivered_at else None,
        }


# ─────────────────────────────────────────────
# 6. ADVANCED SECURITY
# ─────────────────────────────────────────────
class TwoFactorAuth(db.Model):
    __tablename__ = "two_factor_auth"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, unique=True)
    method = db.Column(db.String(20), default="totp")  # totp, sms, email
    secret = db.Column(db.String(100))  # TOTP secret (base32)
    backup_codes = db.Column(db.JSON, default=list)  # hashed backup codes
    is_enabled = db.Column(db.Boolean, default=False)
    enrolled_at = db.Column(db.DateTime)
    last_used = db.Column(db.DateTime)
    phone_number = db.Column(db.String(30))  # for SMS method

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "method": self.method,
            "is_enabled": self.is_enabled,
            "enrolled_at": self.enrolled_at.isoformat() if self.enrolled_at else None,
            "last_used": self.last_used.isoformat() if self.last_used else None,
            "has_backup_codes": bool(self.backup_codes),
        }


class IPWhitelist(db.Model):
    __tablename__ = "ip_whitelist"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    ip_address = db.Column(db.String(50), nullable=False)
    cidr_notation = db.Column(db.String(20))  # e.g. /24 for range
    label = db.Column(db.String(200))  # e.g. "Office Network"
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    last_seen = db.Column(db.DateTime)

    def to_dict(self):
        return {
            "id": self.id,
            "ip_address": self.ip_address,
            "cidr_notation": self.cidr_notation,
            "label": self.label,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "last_seen": self.last_seen.isoformat() if self.last_seen else None,
        }


class SAMLConfig(db.Model):
    __tablename__ = "saml_configs"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, unique=True)
    idp_entity_id = db.Column(db.String(500))
    idp_sso_url = db.Column(db.String(500))
    idp_slo_url = db.Column(db.String(500))
    idp_certificate = db.Column(db.Text)
    sp_entity_id = db.Column(db.String(500))
    attribute_mapping = db.Column(db.JSON, default=dict)  # email, name, etc.
    is_active = db.Column(db.Boolean, default=False)
    force_sso = db.Column(db.Boolean, default=False)
    provisioning = db.Column(db.Boolean, default=True)  # auto-provision users
    domain_restriction = db.Column(db.String(255))  # only allow @company.com
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "idp_entity_id": self.idp_entity_id,
            "idp_sso_url": self.idp_sso_url,
            "idp_slo_url": self.idp_slo_url,
            "sp_entity_id": self.sp_entity_id,
            "attribute_mapping": self.attribute_mapping or {},
            "is_active": self.is_active,
            "force_sso": self.force_sso,
            "provisioning": self.provisioning,
            "domain_restriction": self.domain_restriction,
            "has_certificate": bool(self.idp_certificate),
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


# ─────────────────────────────────────────────
# 7. CALENDAR SHARE LINKS
# ─────────────────────────────────────────────
class CalendarShareLink(db.Model):
    __tablename__ = "calendar_share_links"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    token = db.Column(db.String(64), unique=True, nullable=False,
                      default=lambda: secrets.token_urlsafe(32))
    name = db.Column(db.String(200))
    description = db.Column(db.Text)
    permission_level = db.Column(db.String(20), default="view")  # view, comment, edit
    platforms = db.Column(db.JSON, default=list)  # which platforms to show
    password_hash = db.Column(db.String(255))  # optional password protection
    expires_at = db.Column(db.DateTime)
    is_active = db.Column(db.Boolean, default=True)
    view_count = db.Column(db.Integer, default=0)
    allow_suggestions = db.Column(db.Boolean, default=False)
    show_drafts = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "token": self.token,
            "name": self.name,
            "description": self.description,
            "permission_level": self.permission_level,
            "platforms": self.platforms or [],
            "expires_at": self.expires_at.isoformat() if self.expires_at else None,
            "is_active": self.is_active,
            "view_count": self.view_count,
            "allow_suggestions": self.allow_suggestions,
            "show_drafts": self.show_drafts,
            "has_password": bool(self.password_hash),
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


# ─────────────────────────────────────────────
# 8. PERFORMANCE BENCHMARKS
# ─────────────────────────────────────────────
class PerformanceBenchmark(db.Model):
    __tablename__ = "performance_benchmarks"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    industry = db.Column(db.String(100), nullable=False)
    platform = db.Column(db.String(50), nullable=False)
    metric_name = db.Column(db.String(100), nullable=False)
    # Industry benchmarks
    industry_avg = db.Column(db.Float)
    industry_top25 = db.Column(db.Float)
    industry_top10 = db.Column(db.Float)
    # User's current value
    user_value = db.Column(db.Float)
    # Score
    percentile = db.Column(db.Float)  # 0-100, where user sits
    trend = db.Column(db.String(20))  # up, down, stable
    period = db.Column(db.String(20), default="30d")
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "industry": self.industry,
            "platform": self.platform,
            "metric_name": self.metric_name,
            "industry_avg": self.industry_avg,
            "industry_top25": self.industry_top25,
            "industry_top10": self.industry_top10,
            "user_value": self.user_value,
            "percentile": self.percentile,
            "trend": self.trend,
            "period": self.period,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


# ─────────────────────────────────────────────
# 9. SAVED SEARCHES & SMART FILTERS
# ─────────────────────────────────────────────
class SavedSearch(db.Model):
    __tablename__ = "saved_searches"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    name = db.Column(db.String(200), nullable=False)
    query = db.Column(db.String(500))
    search_type = db.Column(db.String(50), default="content")  # content, posts, analytics, inbox
    filters = db.Column(db.JSON, default=dict)  # {platform, date_range, status, tags, etc.}
    sort_by = db.Column(db.String(50), default="relevance")
    is_smart = db.Column(db.Boolean, default=False)  # AI-enhanced smart filter
    smart_config = db.Column(db.JSON, default=dict)  # smart filter config
    pin_to_top = db.Column(db.Boolean, default=False)
    run_count = db.Column(db.Integer, default=0)
    last_run = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "query": self.query,
            "search_type": self.search_type,
            "filters": self.filters or {},
            "sort_by": self.sort_by,
            "is_smart": self.is_smart,
            "smart_config": self.smart_config or {},
            "pin_to_top": self.pin_to_top,
            "run_count": self.run_count,
            "last_run": self.last_run.isoformat() if self.last_run else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


# ─────────────────────────────────────────────
# 10. MOBILE API TOKENS
# ─────────────────────────────────────────────
class MobileToken(db.Model):
    __tablename__ = "mobile_tokens"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    token = db.Column(db.String(255), unique=True, nullable=False,
                      default=lambda: secrets.token_urlsafe(64))
    device_name = db.Column(db.String(200))
    device_type = db.Column(db.String(50))  # ios, android
    push_token = db.Column(db.String(500))  # FCM/APNS push token
    is_active = db.Column(db.Boolean, default=True)
    last_used = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "device_name": self.device_name,
            "device_type": self.device_type,
            "is_active": self.is_active,
            "last_used": self.last_used.isoformat() if self.last_used else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
