"""WSGI entry point for gunicorn."""
from app import create_app, socketio, init_db

application = create_app("production")

# Initialize DB on first run
with application.app_context():
    from models import (
        User, Post, Draft, ScheduledPost, Analytics,
        Team, TeamMember, ContentApproval, ApprovalComment,
        ContentTemplate, SocialListener, ListenerMention,
        Notification, BulkUpload
    )
    from app_extensions import db
    db.create_all()

if __name__ == "__main__":
    socketio.run(application, host="0.0.0.0", port=5000)
