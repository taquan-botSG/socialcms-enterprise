from datetime import datetime, timezone
from app_extensions import db


class Team(db.Model):
    __tablename__ = "teams"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text)
    owner_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(
        db.DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    # Relationships
    owner = db.relationship("User", foreign_keys=[owner_id], backref="owned_teams")
    members = db.relationship("TeamMember", backref="team", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "owner_id": self.owner_id,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "member_count": len(self.members),
        }


class TeamMember(db.Model):
    __tablename__ = "team_members"

    id = db.Column(db.Integer, primary_key=True)
    team_id = db.Column(db.Integer, db.ForeignKey("teams.id"), nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    role = db.Column(db.String(50), default="viewer")  # admin, editor, viewer
    joined_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    invited_by = db.Column(db.Integer, db.ForeignKey("users.id"))

    # Unique constraint: one user can only be a member once per team
    __table_args__ = (db.UniqueConstraint("team_id", "user_id", name="uq_team_user"),)

    user = db.relationship("User", foreign_keys=[user_id], backref="team_memberships")
    inviter = db.relationship("User", foreign_keys=[invited_by])

    def to_dict(self):
        return {
            "id": self.id,
            "team_id": self.team_id,
            "user_id": self.user_id,
            "role": self.role,
            "joined_at": self.joined_at.isoformat() if self.joined_at else None,
            "user": self.user.to_dict() if self.user else None,
        }
