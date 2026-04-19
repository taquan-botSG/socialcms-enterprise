import os
from flask import Flask, jsonify, send_from_directory
from flask_socketio import SocketIO, emit, join_room, leave_room
from dotenv import load_dotenv

# Load env before anything else
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

from app_extensions import db, jwt, migrate, cors
from config import config

socketio = SocketIO()


def create_app(config_name=None):
    config_name = config_name or os.getenv("FLASK_ENV", "production")

    app = Flask(__name__, static_folder="../frontend/build", static_url_path="")

    # Load config
    app.config.from_object(config.get(config_name, config["default"]))
    app.config["SECRET_KEY"] = os.getenv("SECRET_KEY", "dev-secret-key")

    # Initialize extensions
    db.init_app(app)
    jwt.init_app(app)
    migrate.init_app(app, db)
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": app.config.get("CORS_ORIGINS", "*")}},
        supports_credentials=True,
    )
    socketio.init_app(
        app,
        cors_allowed_origins="*",
        async_mode="threading",
        logger=False,
        engineio_logger=False,
    )

    # Register blueprints
    from routes.auth import auth_bp
    from routes.posts import posts_bp
    from routes.drafts import drafts_bp
    from routes.scheduled import scheduled_bp
    from routes.analytics import analytics_bp
    from routes.generate import generate_bp
    from routes.teams import teams_bp
    from routes.approvals import approvals_bp
    from routes.templates import templates_bp
    from routes.listeners import listeners_bp
    from routes.notifications import notifications_bp
    from routes.hashtags import hashtags_bp
    from routes.bulk_upload import bulk_bp
    from routes.comparison import comparison_bp
    # Iteration 2 blueprints
    from routes.advanced_analytics import adv_analytics_bp
    from routes.automation import automation_bp
    from routes.inbox import inbox_bp
    from routes.reports import reports_bp
    from routes.competitors import competitors_bp
    from routes.influencers import influencers_bp
    from routes.ai_recommendations import ai_recs_bp
    # Iteration 3 blueprints
    from routes.white_label import white_label_bp
    from routes.agency import agency_bp
    from routes.permissions import permissions_bp
    from routes.compliance import compliance_bp
    from routes.webhooks import webhooks_bp
    from routes.security import security_bp
    from routes.calendar_share import calendar_share_bp
    from routes.benchmarks import benchmarks_bp
    from routes.mobile_api import mobile_bp
    from routes.search import search_bp
    from routes.api_docs import api_docs_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(posts_bp)
    app.register_blueprint(drafts_bp)
    app.register_blueprint(scheduled_bp)
    app.register_blueprint(analytics_bp)
    app.register_blueprint(generate_bp)
    app.register_blueprint(teams_bp)
    app.register_blueprint(approvals_bp)
    app.register_blueprint(templates_bp)
    app.register_blueprint(listeners_bp)
    app.register_blueprint(notifications_bp)
    app.register_blueprint(hashtags_bp)
    app.register_blueprint(bulk_bp)
    app.register_blueprint(comparison_bp)
    # Iteration 2
    app.register_blueprint(adv_analytics_bp)
    app.register_blueprint(automation_bp)
    app.register_blueprint(inbox_bp)
    app.register_blueprint(reports_bp)
    app.register_blueprint(competitors_bp)
    app.register_blueprint(influencers_bp)
    app.register_blueprint(ai_recs_bp)
    # Iteration 3
    app.register_blueprint(white_label_bp)
    app.register_blueprint(agency_bp)
    app.register_blueprint(permissions_bp)
    app.register_blueprint(compliance_bp)
    app.register_blueprint(webhooks_bp)
    app.register_blueprint(security_bp)
    app.register_blueprint(calendar_share_bp)
    app.register_blueprint(benchmarks_bp)
    app.register_blueprint(mobile_bp)
    app.register_blueprint(search_bp)
    app.register_blueprint(api_docs_bp)

    # Health check
    @app.route("/api/health")
    def health():
        return jsonify({"status": "ok", "version": "4.0.0", "iteration": 3})

    # JWT error handlers
    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        return jsonify({"error": "Token has expired", "code": "token_expired"}), 401

    @jwt.invalid_token_loader
    def invalid_token_callback(error):
        return jsonify({"error": "Invalid token", "code": "invalid_token"}), 401

    @jwt.unauthorized_loader
    def missing_token_callback(error):
        return jsonify({"error": "Authorization token required", "code": "missing_token"}), 401

    # Global error handlers
    @app.errorhandler(404)
    def not_found(e):
        if "/api/" in str(e):
            return jsonify({"error": "Not found"}), 404
        try:
            return send_from_directory(app.static_folder, "index.html")
        except Exception:
            return jsonify({"error": "Not found"}), 404

    @app.errorhandler(500)
    def server_error(e):
        return jsonify({"error": "Internal server error"}), 500

    # Catch-all for React routing
    @app.route("/", defaults={"path": ""})
    @app.route("/<path:path>")
    def serve_react(path):
        if path.startswith("api/"):
            return jsonify({"error": "Not found"}), 404
        try:
            if path and os.path.exists(os.path.join(app.static_folder, path)):
                return send_from_directory(app.static_folder, path)
            return send_from_directory(app.static_folder, "index.html")
        except Exception:
            return jsonify({"error": "Not found"}), 404

    # WebSocket event handlers
    @socketio.on("connect")
    def handle_connect():
        pass

    @socketio.on("join_user_room")
    def handle_join(data):
        user_id = data.get("user_id")
        if user_id:
            join_room(f"user_{user_id}")

    @socketio.on("leave_user_room")
    def handle_leave(data):
        user_id = data.get("user_id")
        if user_id:
            leave_room(f"user_{user_id}")

    @socketio.on("disconnect")
    def handle_disconnect():
        pass

    return app


def init_db(app):
    """Create all tables."""
    with app.app_context():
        from models import (
            User, Post, Draft, ScheduledPost, Analytics,
            Team, TeamMember, ContentApproval, ApprovalComment,
            ContentTemplate, SocialListener, ListenerMention,
            Notification, BulkUpload
        )
        from models.advanced_analytics import (
            EngagementEvent, AudienceInsight, PostingRule,
            InboxMessage, CustomReport, Competitor, Influencer,
        )
        from models.enterprise import (
            WhiteLabelConfig, Agency, AgencyClient,
            PermissionRole, UserPermissionOverride,
            ComplianceRule, ContentArchive,
            Webhook, WebhookDelivery,
            TwoFactorAuth, IPWhitelist, SAMLConfig,
            CalendarShareLink, PerformanceBenchmark,
            SavedSearch, MobileToken,
        )
        db.create_all()
        print("✅ Database tables created (including Iteration 3 enterprise tables)")


if __name__ == "__main__":
    app = create_app()
    init_db(app)
    socketio.run(app, host="0.0.0.0", port=5000, debug=False)
