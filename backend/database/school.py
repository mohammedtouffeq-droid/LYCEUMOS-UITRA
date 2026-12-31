"""Institution and section are separate boundaries. No demo records enter these tables."""
from sqlalchemy import Column, ForeignKey, Integer, String, Table, Text, CheckConstraint
from .core import metadata

sections = Table(
    "school_sections", metadata,
    Column("id", Integer, primary_key=True),
    Column("institution_id", ForeignKey("institutions.id"), nullable=False, index=True),
    Column("teacher", ForeignKey("users.user_id"), nullable=False),
    Column("name", String(90), nullable=False),
    Column("subject", String(80), nullable=False),
)
roster = Table(
    "school_roster", metadata,
    Column("section_id", ForeignKey("school_sections.id"), primary_key=True),
    Column("student", ForeignKey("users.user_id"), primary_key=True),
)
tasks = Table(
    "school_tasks", metadata,
    Column("id", Integer, primary_key=True),
    Column("section_id", ForeignKey("school_sections.id"), nullable=False, index=True),
    Column("title", String(140), nullable=False),
    Column("prompt", Text, nullable=False),
    Column("created", String, nullable=False),
)
work = Table(
    "school_work", metadata,
    Column("task_id", ForeignKey("school_tasks.id"), primary_key=True),
    Column("student", ForeignKey("users.user_id"), primary_key=True),
    Column("answer", Text, nullable=False),
    Column("submitted", String),
    Column("version", Integer, nullable=False, server_default="1"),
    Column("score", Integer),
    Column("feedback", Text),
    Column("graded", String),
    CheckConstraint("score IS NULL OR (score >= 0 AND score <= 100)", name="ck_school_score"),
)
questions = Table(
    "school_questions", metadata,
    Column("id", Integer, primary_key=True),
    Column("section_id", ForeignKey("school_sections.id"), nullable=False, index=True),
    Column("student", ForeignKey("users.user_id"), nullable=False),
    Column("question", Text, nullable=False),
    Column("reply", Text),
    Column("created", String, nullable=False),
)
learning_sync = Table(
    "user_learning_sync", metadata,
    Column("user_id", ForeignKey("users.user_id"), primary_key=True),
    Column("payload_json", Text, nullable=False),
    Column("version", Integer, nullable=False, server_default="1"),
    Column("updated_at", String, nullable=False),
)
onboarding_requests = Table(
    "institution_onboarding_requests", metadata,
    Column("id", Integer, primary_key=True),
    Column("requester_user_id", ForeignKey("users.user_id"), nullable=False, index=True),
    Column("institution_name", String(140), nullable=False),
    Column("board", String(100), nullable=False),
    Column("city", String(80), nullable=False),
    Column("status", String(20), nullable=False, server_default="pending"),
    Column("institution_id", Integer),
    Column("reviewed_by", String(150)),
    Column("created_at", String, nullable=False),
    Column("reviewed_at", String),
)
institution_invites = Table(
    "institution_invites", metadata,
    Column("code", String(32), primary_key=True),
    Column("institution_id", ForeignKey("institutions.id"), nullable=False, index=True),
    Column("role", String(20), nullable=False),
    Column("max_uses", Integer, nullable=False, server_default="50"),
    Column("uses", Integer, nullable=False, server_default="0"),
    Column("expires_at", String, nullable=False),
    Column("created_by", ForeignKey("users.user_id"), nullable=False),
    Column("revoked", Integer, nullable=False, server_default="0"),
    Column("created_at", String, nullable=False),
)
recovery_tokens = Table(
    "account_recovery_tokens", metadata,
    Column("id", Integer, primary_key=True),
    Column("user_id", ForeignKey("users.user_id"), nullable=False, index=True),
    Column("token_hash", String(64), nullable=False, unique=True, index=True),
    Column("expires_at", String, nullable=False),
    Column("used_at", String),
    Column("created_at", String, nullable=False),
)
email_otp_codes = Table(
    "email_otp_codes", metadata,
    Column("id", Integer, primary_key=True),
    Column("email", String(254), nullable=False, index=True),
    Column("code_hash", String(64), nullable=False),
    Column("expires_at", String, nullable=False),
    Column("used_at", String),
    Column("attempts", Integer, nullable=False, server_default="0"),
    Column("created_at", String, nullable=False),
)
privacy_audit_log = Table(
    "privacy_audit_log", metadata,
    Column("id", Integer, primary_key=True),
    Column("actor_hash", String(64), nullable=False, index=True),
    Column("action", String(40), nullable=False),
    Column("details_json", Text, nullable=False),
    Column("created_at", String, nullable=False),
)
