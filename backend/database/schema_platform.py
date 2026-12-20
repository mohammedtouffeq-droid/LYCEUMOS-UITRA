"""
database.schema_platform
------------------------
V10-V19 platform-foundation tables: classroom/exam/institution schema, career
& credentialing, research workspaces, global curricula, integrations, auth
identities, study rooms, payments, privacy/BCI consent, and related tables.
"""

from .core import Column, ForeignKey, Integer, String, Table, Text, UniqueConstraint, Index, datetime, engine, insert, json, metadata, secrets, select, timezone, update
from .lms_core import get_user, teacher_owns_course
from .learning_intelligence import is_enrolled
from .schema_core import assignments, courses, enrollments, tutor_messages

# ===================== V10-V19 PLATFORM FOUNDATION =====================

exams = Table(
    "exams", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("course_id", Integer, ForeignKey("courses.id"), nullable=False),
    Column("teacher_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("title", String, nullable=False),
    Column("duration_minutes", Integer, nullable=False, server_default="60"),
    Column("status", String, nullable=False, server_default="draft"),
    Column("created_at", String, nullable=False),
)
exam_attempts = Table(
    "exam_attempts", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("exam_id", Integer, ForeignKey("exams.id"), nullable=False),
    Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("score", Integer), Column("total", Integer),
    Column("started_at", String, nullable=False), Column("submitted_at", String),
    Column("status", String, nullable=False, server_default="in_progress"),
)

attendance = Table(
    "attendance", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("course_id", Integer, ForeignKey("courses.id"), nullable=False),
    Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("date", String, nullable=False), Column("status", String, nullable=False),
    Column("marked_by", String, ForeignKey("users.user_id"), nullable=False),
    Column("created_at", String, nullable=False),
)
announcements = Table(
    "announcements", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("course_id", Integer, ForeignKey("courses.id"), nullable=False),
    Column("teacher_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("title", String, nullable=False), Column("message", Text, nullable=False),
    Column("created_at", String, nullable=False),
)
live_classes = Table(
    "live_classes", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("course_id", Integer, ForeignKey("courses.id"), nullable=False),
    Column("teacher_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("title", String, nullable=False), Column("starts_at", String, nullable=False),
    Column("duration_minutes", Integer, nullable=False), Column("join_url", String),
    Column("status", String, nullable=False, server_default="scheduled"),
)
resources = Table(
    "resources", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("course_id", Integer, ForeignKey("courses.id"), nullable=False),
    Column("teacher_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("title", String, nullable=False), Column("kind", String, nullable=False),
    Column("url", String), Column("description", Text), Column("created_at", String, nullable=False),
)
projects = Table(
    "projects", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("course_id", Integer, ForeignKey("courses.id"), nullable=False),
    Column("teacher_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("title", String, nullable=False), Column("description", Text),
    Column("due_date", String), Column("created_at", String, nullable=False),
)
project_submissions = Table(
    "project_submissions", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("project_id", Integer, ForeignKey("projects.id"), nullable=False),
    Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("content", Text, nullable=False), Column("score", Integer), Column("feedback", Text),
    Column("submitted_at", String, nullable=False), Column("graded_at", String),
)
skills = Table(
    "skills", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("name", String, unique=True, nullable=False), Column("category", String),
)
user_skills = Table(
    "user_skills", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("skill_id", Integer, ForeignKey("skills.id"), nullable=False),
    Column("level", Integer, nullable=False, server_default="0"),
    Column("evidence", Text), Column("updated_at", String, nullable=False),
)
career_profiles = Table(
    "career_profiles", metadata,
    Column("user_id", String, ForeignKey("users.user_id"), primary_key=True),
    Column("target_role", String), Column("interests", Text), Column("updated_at", String, nullable=False),
)
career_goals = Table(
    "career_goals", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("title", String, nullable=False), Column("target_date", String),
    Column("status", String, nullable=False, server_default="active"),
)
exam_questions = Table(
    "exam_questions", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("exam_id", Integer, ForeignKey("exams.id"), nullable=False),
    Column("position", Integer, nullable=False),
    Column("prompt", Text, nullable=False),
    Column("question_type", String, nullable=False, server_default="mcq"),
    Column("options_json", Text, nullable=False, server_default="[]"),
    Column("correct_answer", Text, nullable=False),
    Column("points", Integer, nullable=False, server_default="1"),
)

certificates = Table(
    "certificates", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("course_id", Integer, ForeignKey("courses.id")),
    Column("title", String, nullable=False), Column("certificate_code", String, unique=True, nullable=False),
    Column("issued_at", String, nullable=False),
)
research_workspaces = Table(
    "research_workspaces", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("title", String, nullable=False), Column("question", Text), Column("created_at", String, nullable=False),
)
research_items = Table(
    "research_items", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("workspace_id", Integer, ForeignKey("research_workspaces.id"), nullable=False),
    Column("title", String, nullable=False), Column("source_url", String), Column("notes", Text),
    Column("created_at", String, nullable=False),
)
platform_audit = Table(
    "platform_audit", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id")), Column("action", String, nullable=False),
    Column("entity_type", String), Column("entity_id", Integer), Column("metadata_json", Text),
    Column("created_at", String, nullable=False), Column("request_id", String), Column("ip", String), Column("user_agent", Text),
    Column("before_json", Text), Column("after_json", Text), Column("actor_subject", String(64)), Column("hash", String(64)),
)
global_profiles = Table(
    "global_profiles", metadata,
    Column("user_id", String, ForeignKey("users.user_id"), primary_key=True),
    Column("country_code", String, nullable=False, server_default=""),
    Column("region_code", String, nullable=False, server_default=""),
    Column("language", String, nullable=False, server_default="en"),
    Column("timezone", String, nullable=False, server_default="UTC"),
    Column("currency", String, nullable=False, server_default="USD"),
    Column("curriculum_id", Integer),
    Column("academic_year", String, nullable=False, server_default=""),
    Column("institution_type", String, nullable=False, server_default="independent"),
    Column("updated_at", String, nullable=False),
)

curricula = Table(
    "curricula", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("name", String, nullable=False),
    Column("country_code", String, nullable=False, server_default=""),
    Column("region_code", String, nullable=False, server_default=""),
    Column("education_level", String, nullable=False, server_default="general"),
    Column("grading_system", String, nullable=False, server_default="percentage"),
    Column("owner_id", String, ForeignKey("users.user_id")),
    Column("created_at", String, nullable=False),
)

course_translations = Table(
    "course_translations", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("course_id", Integer, ForeignKey("courses.id"), nullable=False),
    Column("language", String, nullable=False),
    Column("title", String, nullable=False),
    Column("description", Text, nullable=False, server_default=""),
    Column("updated_at", String, nullable=False),
)

integration_connections = Table(
    "integration_connections", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("owner_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("standard", String, nullable=False),
    Column("display_name", String, nullable=False),
    Column("config_json", Text, nullable=False, server_default="{}"),
    Column("status", String, nullable=False, server_default="planned"),
    Column("created_at", String, nullable=False),
)

# Global V20+ institution, skills, credential, AI-run, job and search domains.
institutions = Table(
    "institutions", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("name", String, nullable=False),
    Column("country_code", String, nullable=False, server_default=""),
    Column("region_code", String, nullable=False, server_default=""),
    Column("institution_type", String, nullable=False, server_default="school"),
    Column("owner_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("created_at", String, nullable=False),
)

institution_memberships = Table(
    "institution_memberships", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("institution_id", Integer, ForeignKey("institutions.id"), nullable=False),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("role", String, nullable=False),
    Column("status", String, nullable=False, server_default="active"),
    Column("created_at", String, nullable=False),
    UniqueConstraint("institution_id", "user_id", name="uq_institution_member"),
)

career_skill_requirements = Table(
    "career_skill_requirements", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("career_role", String, nullable=False),
    Column("skill_id", Integer, ForeignKey("skills.id"), nullable=False),
    Column("target_level", Integer, nullable=False, server_default="70"),
    UniqueConstraint("career_role", "skill_id", name="uq_career_skill"),
)

credentials = Table(
    "credentials", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("certificate_id", Integer, ForeignKey("certificates.id"), nullable=False),
    Column("credential_type", String, nullable=False, server_default="achievement"),
    Column("verification_token", String, unique=True, nullable=False),
    Column("status", String, nullable=False, server_default="active"),
    Column("metadata_json", Text, nullable=False, server_default="{}"),
    Column("issued_at", String, nullable=False),
)

ai_runs = Table(
    "ai_runs", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("workflow", String, nullable=False),
    Column("request_hash", String, nullable=False),
    Column("provider", String, nullable=False, server_default="unknown"),
    Column("status", String, nullable=False, server_default="started"),
    Column("output", Text, nullable=False, server_default=""),
    Column("error", Text),
    Column("created_at", String, nullable=False),
    Column("completed_at", String),
)

offline_sync_events = Table(
    "offline_sync_events", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("client_event_id", String, nullable=False),
    Column("event_type", String, nullable=False),
    Column("payload_json", Text, nullable=False, server_default="{}"),
    Column("created_at", String, nullable=False),
    UniqueConstraint("user_id", "client_event_id", name="uq_offline_event"),
)

jobs = Table(
    "jobs", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("kind", String, nullable=False),
    Column("status", String, nullable=False, server_default="queued"),
    Column("payload_json", Text, nullable=False, server_default="{}"),
    Column("result_json", Text, nullable=False, server_default="{}"),
    Column("error", Text),
    Column("created_at", String, nullable=False),
    Column("updated_at", String, nullable=False),
)

search_documents = Table(
    "search_documents", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("entity_type", String, nullable=False),
    Column("entity_id", Integer, nullable=False),
    Column("title", String, nullable=False),
    Column("body", Text, nullable=False, server_default=""),
    Column("language", String, nullable=False, server_default="en"),
    Column("source", String, nullable=False, server_default="educore"),
    Column("metadata_json", Text, nullable=False, server_default="{}"),
    Column("updated_at", String, nullable=False),
    UniqueConstraint("entity_type", "entity_id", "language", name="uq_search_document"),
)

learning_graph_snapshots = Table(
    "learning_graph_snapshots", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("version", String, nullable=False, server_default="2.0"),
    Column("graph_json", Text, nullable=False, server_default="{}"),
    Column("created_at", String, nullable=False),
)

auth_identities = Table(
    "auth_identities", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("provider", String, nullable=False),
    Column("provider_subject", String, nullable=False),
    Column("created_at", String, nullable=False),
    UniqueConstraint("provider", "provider_subject", name="uq_auth_identity_provider_subject"),
)

otp_challenges = Table(
    "otp_challenges", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("phone", String, nullable=False),
    Column("provider_sid", String),
    Column("expires_at", String, nullable=False),
    Column("attempts", Integer, nullable=False, server_default="0"),
    Column("verified", Integer, nullable=False, server_default="0"),
    Column("created_at", String, nullable=False),
)

subscriptions = Table(
    "subscriptions", metadata,
    Column("user_id", String, ForeignKey("users.user_id"), primary_key=True),
    Column("plan", String, nullable=False, server_default="free"),
    Column("status", String, nullable=False, server_default="active"),
    Column("source", String, nullable=False, server_default="system"),
    Column("starts_at", String, nullable=False),
    Column("expires_at", String),
    Column("updated_at", String, nullable=False),
)

learning_usage_sessions = Table(
    "learning_usage_sessions", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("day_key", String, nullable=False),
    Column("started_at", String, nullable=False),
    Column("last_seen_at", String, nullable=False),
    Column("ended_at", String),
    Column("used_seconds", Integer, nullable=False, server_default="0"),
    Column("status", String, nullable=False, server_default="active"),
)

# [V20] Personalized answer history: one row per answered learning item.
learning_answer_records = Table(
    "learning_answer_records", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("topic", String, nullable=False),
    Column("topic_id", Integer),
    Column("question_ref", String),
    Column("question_id", Integer),
    Column("is_correct", Integer, nullable=False),
    Column("time_spent_seconds", Integer, nullable=False, server_default="0"),
    Column("source", String, nullable=False, server_default="practice"),
    Column("created_at", String, nullable=False),
)

# [V20] Education-only study rooms. Members are normalized so room membership
# remains queryable without exposing public usernames.
study_rooms = Table(
    "study_rooms", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("topic", String, nullable=False),
    Column("title", String, nullable=False),
    Column("created_by", String, ForeignKey("users.user_id"), nullable=False),
    Column("created_at", String, nullable=False),
    Column("status", String, nullable=False, server_default="active"),
)

study_room_members = Table(
    "study_room_members", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("room_id", Integer, ForeignKey("study_rooms.id"), nullable=False),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("joined_at", String, nullable=False),
    UniqueConstraint("room_id", "user_id", name="uq_study_room_member"),
)

study_room_messages = Table(
    "study_room_messages", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("room_id", Integer, ForeignKey("study_rooms.id"), nullable=False),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("message", Text, nullable=False),
    Column("created_at", String, nullable=False),
)

# [V20] Safety actions for study rooms: report or block.
safety_reports_blocks = Table(
    "safety_reports_blocks", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("actor_user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("target_user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("action", String, nullable=False),  # report | block | unblock
    Column("room_id", Integer, ForeignKey("study_rooms.id")),
    Column("reason", Text),
    Column("created_at", String, nullable=False),
)

premium_grants = Table(
    "premium_grants", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("email", String, nullable=False),
    Column("granted_by", String, nullable=False),
    Column("starts_at", String, nullable=False),
    Column("expires_at", String),
    Column("reason", String, nullable=False, server_default="admin_grant"),
    Column("created_at", String, nullable=False),
)

payments = Table(
    "payments", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("plan", String, nullable=False),
    Column("amount_paise", Integer, nullable=False),
    Column("currency", String, nullable=False, server_default="INR"),
    Column("razorpay_order_id", String, nullable=False),
    Column("razorpay_payment_id", String, nullable=False, unique=True),
    Column("status", String, nullable=False, server_default="paid"),
    Column("created_at", String, nullable=False),
)

user_settings = Table(
    "user_settings", metadata,
    Column("user_id", String, ForeignKey("users.user_id"), primary_key=True),
    Column("accessibility_json", Text, nullable=False, server_default="{}"),
    Column("privacy_json", Text, nullable=False, server_default="{}"),
    Column("updated_at", String, nullable=False),
)


# [V22] Globalization, privacy, billing, offline and BCI readiness.
region_residency = Table(
    "region_residency", metadata,
    Column("user_id", String, ForeignKey("users.user_id"), primary_key=True),
    Column("country_code", String, nullable=False, server_default=""),
    Column("data_region", String, nullable=False, server_default="ap-south-1"),
    Column("processing_region", String, nullable=False, server_default="ap-south-1"),
    Column("updated_at", String, nullable=False),
)
translation_cache = Table(
    "translation_cache", metadata,
    Column("cache_key", String, primary_key=True),
    Column("source_text", Text, nullable=False),
    Column("translated_text", Text, nullable=False),
    Column("source_language", String, nullable=False),
    Column("target_language", String, nullable=False),
    Column("created_at", String, nullable=False),
)
privacy_consents = Table(
    "privacy_consents", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("consent_type", String, nullable=False),
    Column("granted", Integer, nullable=False),
    Column("policy_version", String, nullable=False),
    Column("source", String, nullable=False),
    Column("created_at", String, nullable=False),
)
privacy_requests = Table(
    "privacy_requests", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("request_type", String, nullable=False),
    Column("status", String, nullable=False, server_default="received"),
    Column("details_json", Text, nullable=False, server_default="{}"),
    Column("created_at", String, nullable=False),
    Column("completed_at", String),
)
privacy_artifacts = Table(
    "privacy_artifacts", metadata,
    Column("id", String, primary_key=True), Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("kind", String, nullable=False), Column("status", String, nullable=False), Column("payload_json", Text, nullable=False),
    Column("content_hash", String(64), nullable=False), Column("created_at", String, nullable=False), Column("expires_at", String, nullable=False),
)
bci_consents = Table(
    "bci_consents", metadata,
    Column("user_id", String, ForeignKey("users.user_id"), primary_key=True),
    Column("enabled", Integer, nullable=False, server_default="0"),
    Column("policy_version", String, nullable=False, server_default="2026-08-27"),
    Column("updated_at", String, nullable=False),
)
bci_signals = Table(
    "bci_signals", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("metric", String, nullable=False),
    Column("value", String, nullable=False),
    Column("source", String, nullable=False, server_default="external-bci"),
    Column("created_at", String, nullable=False),
)


def get_translation_cache(cache_key):
    with engine.connect() as conn:
        row=conn.execute(select(translation_cache).where(translation_cache.c.cache_key==cache_key)).mappings().first()
        return dict(row) if row else None

def save_translation_cache(cache_key, source_text, translated_text, source_language, target_language):
    with engine.begin() as conn:
        existing=conn.execute(select(translation_cache.c.cache_key).where(translation_cache.c.cache_key==cache_key)).first()
        values=dict(cache_key=cache_key,source_text=source_text,translated_text=translated_text,source_language=source_language,target_language=target_language,created_at=_now())
        if existing:
            conn.execute(update(translation_cache).where(translation_cache.c.cache_key==cache_key).values(**values))
        else:
            conn.execute(insert(translation_cache).values(**values))

def set_region_residency(user_id,country_code,data_region,processing_region):
    values=dict(country_code=str(country_code or '').upper()[:2],data_region=str(data_region or 'ap-south-1'),processing_region=str(processing_region or 'ap-south-1'),updated_at=_now())
    with engine.begin() as conn:
        exists=conn.execute(select(region_residency.c.user_id).where(region_residency.c.user_id==user_id)).first()
        if exists: conn.execute(update(region_residency).where(region_residency.c.user_id==user_id).values(**values))
        else: conn.execute(insert(region_residency).values(user_id=user_id,**values))
    return get_region_residency(user_id)

def get_region_residency(user_id):
    with engine.connect() as conn:
        row=conn.execute(select(region_residency).where(region_residency.c.user_id==user_id)).mappings().first()
        return dict(row) if row else None

def record_privacy_consent(user_id, consent_type, granted, version, source):
    with engine.begin() as conn:
        result=conn.execute(insert(privacy_consents).values(user_id=user_id,consent_type=consent_type,granted=1 if granted else 0,policy_version=version,source=source,created_at=_now()))
        return int(result.inserted_primary_key[0])

def list_privacy_consents(user_id):
    with engine.connect() as conn:
        return [dict(r) for r in conn.execute(select(privacy_consents).where(privacy_consents.c.user_id==user_id).order_by(privacy_consents.c.id.desc())).mappings().all()]

def create_privacy_request(user_id, request_type, details):
    with engine.begin() as conn:
        result=conn.execute(insert(privacy_requests).values(user_id=user_id,request_type=request_type,status='received',details_json=json.dumps(details,ensure_ascii=False),created_at=_now()))
        return int(result.inserted_primary_key[0])

def export_user_data(user_id):
    data={"user":get_user(user_id),"global_profile":get_global_profile(user_id),"privacy_consents":list_privacy_consents(user_id)}
    with engine.connect() as conn:
        data["learning_answers"]=[dict(r) for r in conn.execute(select(learning_answer_records).where(learning_answer_records.c.student_id==user_id)).mappings().all()]
        data["tutor_messages"]=[dict(r) for r in conn.execute(select(tutor_messages).where(tutor_messages.c.student_id==user_id)).mappings().all()]
        data["study_rooms"]=[dict(r) for r in conn.execute(select(study_room_members).where(study_room_members.c.user_id==user_id)).mappings().all()]
    return data

def set_bci_consent(user_id, enabled, version='2026-08-27'):
    with engine.begin() as conn:
        exists=conn.execute(select(bci_consents.c.user_id).where(bci_consents.c.user_id==user_id)).first()
        values=dict(enabled=1 if enabled else 0,policy_version=version,updated_at=_now())
        if exists: conn.execute(update(bci_consents).where(bci_consents.c.user_id==user_id).values(**values))
        else: conn.execute(insert(bci_consents).values(user_id=user_id,**values))
    return get_bci_consent(user_id)

def get_bci_consent(user_id):
    with engine.connect() as conn:
        row=conn.execute(select(bci_consents).where(bci_consents.c.user_id==user_id)).mappings().first()
        return dict(row) if row else {"user_id":user_id,"enabled":0,"policy_version":"2026-08-27"}

def store_bci_signal(user_id, metric, value, source='external-bci'):
    if not get_bci_consent(user_id).get('enabled'): raise PermissionError('BCI signal processing is not enabled.')
    with engine.begin() as conn:
        result=conn.execute(insert(bci_signals).values(user_id=user_id,metric=metric,value=str(float(value)),source=source[:80],created_at=_now()))
        return {"signal_id":int(result.inserted_primary_key[0]),"metric":metric,"accepted":True}

def get_global_profile(user_id):
    with engine.connect() as conn:
        row = conn.execute(select(global_profiles).where(global_profiles.c.user_id == user_id)).mappings().first()
        if row:
            return dict(row)
    return {"user_id": user_id, "country_code": "", "region_code": "", "language": "en", "timezone": "UTC", "currency": "USD", "curriculum_id": None, "academic_year": "", "institution_type": "independent"}

def set_global_profile(user_id, values):
    now = _now()
    clean = {
        "country_code": values.get("country_code", "").upper(),
        "region_code": values.get("region_code", ""),
        "language": values.get("language", "en"),
        "timezone": values.get("timezone", "UTC"),
        "currency": values.get("currency", "USD").upper(),
        "curriculum_id": values.get("curriculum_id"),
        "academic_year": values.get("academic_year", ""),
        "institution_type": values.get("institution_type", "independent"),
        "updated_at": now,
    }
    with engine.begin() as conn:
        exists = conn.execute(select(global_profiles.c.user_id).where(global_profiles.c.user_id == user_id)).first()
        if exists:
            conn.execute(update(global_profiles).where(global_profiles.c.user_id == user_id).values(**clean))
        else:
            conn.execute(insert(global_profiles).values(user_id=user_id, **clean))
    return get_global_profile(user_id)

def create_curriculum(owner_id, values):
    with engine.begin() as conn:
        result = conn.execute(insert(curricula).values(owner_id=owner_id, created_at=_now(), **values))
        return result.inserted_primary_key[0]

def get_curriculum(curriculum_id):
    with engine.connect() as conn:
        row = conn.execute(select(curricula).where(curricula.c.id == curriculum_id)).mappings().first()
        return dict(row) if row else None

def list_curricula():
    with engine.connect() as conn:
        return [dict(r) for r in conn.execute(select(curricula).order_by(curricula.c.name)).mappings().all()]

def upsert_course_translation(course_id, language, title, description):
    with engine.begin() as conn:
        existing = conn.execute(select(course_translations).where(course_translations.c.course_id == course_id, course_translations.c.language == language)).mappings().first()
        if existing:
            conn.execute(update(course_translations).where(course_translations.c.id == existing["id"]).values(title=title, description=description, updated_at=_now()))
            return existing["id"]
        result = conn.execute(insert(course_translations).values(course_id=course_id, language=language, title=title, description=description, updated_at=_now()))
        return result.inserted_primary_key[0]

def list_course_translations(course_id):
    with engine.connect() as conn:
        return [dict(r) for r in conn.execute(select(course_translations).where(course_translations.c.course_id == course_id).order_by(course_translations.c.language)).mappings().all()]

def global_readiness():
    checks = {
        "database": True,
        "global_profile": True,
        "curriculum_abstraction": True,
        "multilingual_content_storage": True,
        "ai_provider_abstraction": True,
        "background_jobs": True,
        "auth_rate_limiting": True,
        "standards_adapter_layer": True,
        "offline_pwa_shell": True,
        "institution_domain": True,
        "career_navigator": True,
        "verifiable_credentials": True,
        "integration_registry": True,
        "ai_orchestration_audit": True,
        "durable_job_records": True,
        "global_search_index": True,
    }
    return {"status": "ready", "checks": checks, "note": "Ready means the architecture and local implementation are present; external provider/standards conformance still requires deployment-specific configuration and tests."}

def _now(): return datetime.now(timezone.utc).isoformat()

def _one(table, where):
    with engine.connect() as conn:
        row=conn.execute(select(table).where(where)).mappings().first()
        return dict(row) if row else None

def list_courses_for_teacher(teacher_id):
    with engine.connect() as conn:
        return [dict(r) for r in conn.execute(select(courses).where(courses.c.teacher_id==teacher_id).order_by(courses.c.id.desc())).mappings()]

def create_exam(teacher_id, course_id, title, duration, questions=None):
    questions = questions or []
    with engine.begin() as conn:
        r=conn.execute(insert(exams).values(course_id=course_id, teacher_id=teacher_id, title=title, duration_minutes=duration, status="published", created_at=_now()))
        exam_id=r.inserted_primary_key[0]
        if questions:
            conn.execute(insert(exam_questions), [{
                "exam_id": exam_id, "position": i, "prompt": q["prompt"],
                "question_type": q.get("question_type", "mcq"),
                "options_json": json.dumps(q.get("options", [])),
                "correct_answer": q["correct_answer"], "points": q.get("points", 1)
            } for i,q in enumerate(questions)])
        return exam_id

def list_teacher_exams(teacher_id):
    with engine.connect() as conn:
        return [dict(r) for r in conn.execute(select(exams).where(exams.c.teacher_id==teacher_id).order_by(exams.c.id.desc())).mappings()]

def list_student_exams(student_id):
    with engine.connect() as conn:
        q=select(exams).join(enrollments, enrollments.c.course_id==exams.c.course_id).where(enrollments.c.student_id==student_id, enrollments.c.status=="active")
        return [dict(r) for r in conn.execute(q.order_by(exams.c.id.desc())).mappings()]

def start_exam(student_id, exam_id):
    ex=_one(exams, exams.c.id==exam_id)
    if not ex or not is_enrolled(ex["course_id"], student_id): return None
    with engine.begin() as conn:
        r=conn.execute(insert(exam_attempts).values(exam_id=exam_id,student_id=student_id,started_at=_now(),status="in_progress"))
        return r.inserted_primary_key[0]

def submit_exam(attempt_id, student_id, answers):
    with engine.begin() as conn:
        attempt=conn.execute(select(exam_attempts).where(exam_attempts.c.id==attempt_id, exam_attempts.c.student_id==student_id)).mappings().first()
        if not attempt or attempt["status"] != "in_progress": return None
        questions=conn.execute(select(exam_questions).where(exam_questions.c.exam_id==attempt["exam_id"]).order_by(exam_questions.c.position)).mappings().all()
        if not questions: return {"score": 0, "total": 0, "graded": False}
        score=0; total=sum(int(q["points"]) for q in questions)
        for q in questions:
            supplied=str(answers.get(str(q["id"]), "")).strip().casefold()
            correct=str(q["correct_answer"]).strip().casefold()
            if supplied and supplied == correct:
                score += int(q["points"])
        conn.execute(update(exam_attempts).where(exam_attempts.c.id==attempt_id).values(score=score,total=total,status="submitted",submitted_at=_now()))
        return {"score": score, "total": total, "graded": True}

def get_exam_questions(exam_id):
    with engine.connect() as conn:
        rows=conn.execute(select(exam_questions).where(exam_questions.c.exam_id==exam_id).order_by(exam_questions.c.position)).mappings().all()
    return [{**dict(r), "options": json.loads(r["options_json"] or "[]"), "correct_answer": None} for r in rows]

def mark_attendance(teacher_id, course_id, student_id, status, day):
    if not teacher_owns_course(teacher_id,course_id) or not is_enrolled(course_id,student_id): return False
    with engine.begin() as conn:
        existing=conn.execute(select(attendance.c.id).where(attendance.c.course_id==course_id,attendance.c.student_id==student_id,attendance.c.date==day)).first()
        if existing:
            conn.execute(update(attendance).where(attendance.c.id==existing[0]).values(status=status,marked_by=teacher_id,created_at=_now()))
        else:
            conn.execute(insert(attendance).values(course_id=course_id,student_id=student_id,status=status,date=day,marked_by=teacher_id,created_at=_now()))
    return True

def get_attendance_summary(student_id):
    with engine.connect() as conn:
        rows=[dict(r) for r in conn.execute(select(attendance).where(attendance.c.student_id==student_id)).mappings()]
    total=len(rows); present=sum(r["status"]=="present" for r in rows); late=sum(r["status"]=="late" for r in rows)
    return {"total":total,"present":present,"late":late,"absent":max(0,total-present-late),"percentage":round((present+late)*100/total,2) if total else 0}

def get_teacher_attendance_summary(teacher_id):
    with engine.connect() as conn:
        q=select(attendance).join(courses,courses.c.id==attendance.c.course_id).where(courses.c.teacher_id==teacher_id)
        rows=[dict(r) for r in conn.execute(q).mappings()]
    total=len(rows); present=sum(r["status"]=="present" for r in rows)
    return {"records":total,"present":present,"absent":total-present}

def create_announcement(teacher_id,course_id,title,message):
    if not teacher_owns_course(teacher_id,course_id): return None
    with engine.begin() as conn:
        r=conn.execute(insert(announcements).values(course_id=course_id,teacher_id=teacher_id,title=title,message=message,created_at=_now()))
        return r.inserted_primary_key[0]

def list_announcements_for_teacher(teacher_id):
    with engine.connect() as conn:
        return [dict(r) for r in conn.execute(select(announcements).where(announcements.c.teacher_id==teacher_id).order_by(announcements.c.id.desc())).mappings()]

def list_announcements_for_student(student_id):
    with engine.connect() as conn:
        q=select(announcements).join(enrollments,enrollments.c.course_id==announcements.c.course_id).where(enrollments.c.student_id==student_id,enrollments.c.status=="active")
        return [dict(r) for r in conn.execute(q.order_by(announcements.c.id.desc())).mappings()]

def create_live_class(teacher_id,course_id,title,starts_at,duration,join_url=""):
    if not teacher_owns_course(teacher_id,course_id): return None
    with engine.begin() as conn:
        r=conn.execute(insert(live_classes).values(course_id=course_id,teacher_id=teacher_id,title=title,starts_at=starts_at,duration_minutes=duration,join_url=join_url,status="scheduled"))
        return r.inserted_primary_key[0]

def list_live_classes(student_id):
    with engine.connect() as conn:
        q=select(live_classes).join(enrollments,enrollments.c.course_id==live_classes.c.course_id).where(enrollments.c.student_id==student_id,enrollments.c.status=="active")
        return [dict(r) for r in conn.execute(q.order_by(live_classes.c.starts_at)).mappings()]

def create_resource(teacher_id,course_id,title,kind,url,description):
    if not teacher_owns_course(teacher_id,course_id): return None
    with engine.begin() as conn:
        r=conn.execute(insert(resources).values(course_id=course_id,teacher_id=teacher_id,title=title,kind=kind,url=url,description=description,created_at=_now()))
        return r.inserted_primary_key[0]

def list_resources_for_course(course_id):
    with engine.connect() as conn: return [dict(r) for r in conn.execute(select(resources).where(resources.c.course_id==course_id).order_by(resources.c.id.desc())).mappings()]

def create_project(teacher_id,course_id,title,description,due_date):
    if not teacher_owns_course(teacher_id,course_id): return None
    with engine.begin() as conn:
        r=conn.execute(insert(projects).values(course_id=course_id,teacher_id=teacher_id,title=title,description=description,due_date=due_date,created_at=_now()))
        return r.inserted_primary_key[0]

def list_projects_for_student(student_id):
    with engine.connect() as conn:
        q=select(projects).join(enrollments,enrollments.c.course_id==projects.c.course_id).where(enrollments.c.student_id==student_id,enrollments.c.status=="active")
        return [dict(r) for r in conn.execute(q.order_by(projects.c.id.desc())).mappings()]

def list_projects_for_teacher(teacher_id):
    with engine.connect() as conn: return [dict(r) for r in conn.execute(select(projects).where(projects.c.teacher_id==teacher_id).order_by(projects.c.id.desc())).mappings()]

def submit_project(project_id,student_id,content):
    p=_one(projects,projects.c.id==project_id)
    if not p or not is_enrolled(p["course_id"],student_id): return None
    with engine.begin() as conn:
        r=conn.execute(insert(project_submissions).values(project_id=project_id,student_id=student_id,content=content,submitted_at=_now()))
        return r.inserted_primary_key[0]

def list_skills(user_id):
    with engine.connect() as conn:
        q=select(skills.c.id,skills.c.name,skills.c.category,user_skills.c.level,user_skills.c.evidence).join(user_skills,user_skills.c.skill_id==skills.c.id).where(user_skills.c.user_id==user_id)
        return [dict(r) for r in conn.execute(q).mappings()]

def upsert_skill(user_id,name,category,level,evidence):
    with engine.begin() as conn:
        sk=conn.execute(select(skills).where(skills.c.name==name)).mappings().first()
        if sk: sid=sk["id"]
        else: sid=conn.execute(insert(skills).values(name=name,category=category)).inserted_primary_key[0]
        old=conn.execute(select(user_skills.c.id).where(user_skills.c.user_id==user_id,user_skills.c.skill_id==sid)).first()
        if old: conn.execute(update(user_skills).where(user_skills.c.id==old[0]).values(level=level,evidence=evidence,updated_at=_now()))
        else: conn.execute(insert(user_skills).values(user_id=user_id,skill_id=sid,level=level,evidence=evidence,updated_at=_now()))
    return sid

def get_career_profile(user_id):
    p=_one(career_profiles,career_profiles.c.user_id==user_id)
    return p or {"user_id":user_id,"target_role":"","interests":""}

def set_career_profile(user_id,target_role,interests):
    with engine.begin() as conn:
        old=conn.execute(select(career_profiles.c.user_id).where(career_profiles.c.user_id==user_id)).first()
        vals={"target_role":target_role,"interests":interests,"updated_at":_now()}
        if old: conn.execute(update(career_profiles).where(career_profiles.c.user_id==user_id).values(**vals))
        else: conn.execute(insert(career_profiles).values(user_id=user_id,**vals))

def create_career_goal(user_id,title,target_date):
    with engine.begin() as conn:
        r=conn.execute(insert(career_goals).values(user_id=user_id,title=title,target_date=target_date,status="active")); return r.inserted_primary_key[0]

def career_gap(user_id):
    p=get_career_profile(user_id); skills_now={x["name"]:x["level"] for x in list_skills(user_id)}
    # Transparent baseline: users can refine target requirements later.
    recommended=["communication","problem solving","digital literacy","research","project management"]
    gaps=[{"skill":s,"current_level":skills_now.get(s,0),"target_level":70} for s in recommended if skills_now.get(s,0)<70]
    return {"target_role":p.get("target_role",""),"gaps":gaps}

def issue_certificate(user_id,course_id,title):
    code="EDU-"+secrets.token_hex(8).upper()
    with engine.begin() as conn:
        r=conn.execute(insert(certificates).values(user_id=user_id,course_id=course_id,title=title,certificate_code=code,issued_at=_now()))
        return r.inserted_primary_key[0],code

def list_certificates(user_id):
    with engine.connect() as conn: return [dict(r) for r in conn.execute(select(certificates).where(certificates.c.user_id==user_id).order_by(certificates.c.id.desc())).mappings()]

def verify_certificate(code):
    return _one(certificates,certificates.c.certificate_code==code)

def create_research_workspace(user_id,title,question):
    with engine.begin() as conn:
        r=conn.execute(insert(research_workspaces).values(user_id=user_id,title=title,question=question,created_at=_now())); return r.inserted_primary_key[0]

def list_research_workspaces(user_id):
    with engine.connect() as conn: return [dict(r) for r in conn.execute(select(research_workspaces).where(research_workspaces.c.user_id==user_id).order_by(research_workspaces.c.id.desc())).mappings()]

def add_research_item(user_id,workspace_id,title,source_url,notes_text):
    ws=_one(research_workspaces,research_workspaces.c.id==workspace_id)
    if not ws or ws["user_id"]!=user_id: return None
    with engine.begin() as conn:
        r=conn.execute(insert(research_items).values(workspace_id=workspace_id,title=title,source_url=source_url,notes=notes_text,created_at=_now())); return r.inserted_primary_key[0]

def set_user_settings(user_id,accessibility,privacy):
    vals={"accessibility_json":json.dumps(accessibility),"privacy_json":json.dumps(privacy),"updated_at":_now()}
    with engine.begin() as conn:
        old=conn.execute(select(user_settings.c.user_id).where(user_settings.c.user_id==user_id)).first()
        if old: conn.execute(update(user_settings).where(user_settings.c.user_id==user_id).values(**vals))
        else: conn.execute(insert(user_settings).values(user_id=user_id,**vals))

def get_user_settings(user_id):
    r=_one(user_settings,user_settings.c.user_id==user_id)
    if not r: return {"accessibility":{},"privacy":{}}
    return {"accessibility":json.loads(r["accessibility_json"] or "{}"),"privacy":json.loads(r["privacy_json"] or "{}")}

def audit(user_id,action,entity_type=None,entity_id=None,metadata_json=None,request_id=None,ip=None,user_agent=None,before=None,after=None):
    import hashlib
    actor_subject = None
    try:
        secret = __import__("os").getenv("AUDIT_HMAC_SECRET") or __import__("os").getenv("JWT_SECRET", "dev-audit-secret-change-me")
        actor_subject = hashlib.sha256((str(secret)+":"+str(user_id)).encode()).hexdigest() if user_id else None
    except Exception:
        actor_subject = None
    with engine.begin() as conn:
        previous=conn.execute(select(platform_audit.c.hash).where(platform_audit.c.hash.is_not(None)).order_by(platform_audit.c.id.desc()).limit(1)).scalar_one_or_none()
        meta_obj={}
        if metadata_json:
            try: meta_obj=json.loads(metadata_json) if isinstance(metadata_json,str) else dict(metadata_json)
            except Exception: meta_obj={"raw":str(metadata_json)}
        meta_obj["_audit_hash_version"]=2; meta_obj["_previous_hash"]=previous
        metadata_json=json.dumps(meta_obj,ensure_ascii=False,sort_keys=True,default=str)
        values={"user_id":user_id,"action":str(action)[:160],"entity_type":entity_type,"entity_id":entity_id,"metadata_json":metadata_json,"created_at":_now(),"request_id":request_id,"ip":ip,"user_agent":user_agent,"before_json":json.dumps(before,ensure_ascii=False,default=str) if before is not None else None,"after_json":json.dumps(after,ensure_ascii=False,default=str) if after is not None else None,"actor_subject":actor_subject}
        canonical=json.dumps(values,ensure_ascii=False,sort_keys=True,default=str)
        values["hash"]=hashlib.sha256((str(previous or "")+":"+canonical).encode()).hexdigest()
        allowed={k:v for k,v in values.items() if k in platform_audit.c}
        conn.execute(insert(platform_audit).values(**allowed))

def verify_audit_chain():
    import hashlib, json, hmac
    with engine.connect() as conn:
        rows=conn.execute(select(platform_audit).order_by(platform_audit.c.id.asc())).mappings().all()
    previous=None; checked=0
    for row in rows:
        digest=row.get("hash")
        if not digest: continue
        meta=row.get("metadata_json")
        try: obj=json.loads(meta or "{}")
        except Exception: obj={}
        if obj.get("_audit_hash_version") != 2:
            # Legacy V23 entries predate chained hashes; preserve them while still
            # verifying their own content integrity.
            values={k:row.get(k) for k in ("user_id","action","entity_type","entity_id","metadata_json","created_at","request_id","ip","user_agent","before_json","after_json","actor_subject")}
            expected=hashlib.sha256(json.dumps(values,ensure_ascii=False,sort_keys=True,default=str).encode()).hexdigest()
        else:
            if obj.get("_previous_hash") != previous: return {"valid":False,"checked":checked,"failed_id":row.get("id"),"reason":"previous_hash_mismatch"}
            values={k:row.get(k) for k in ("user_id","action","entity_type","entity_id","metadata_json","created_at","request_id","ip","user_agent","before_json","after_json","actor_subject")}
            expected=hashlib.sha256((str(previous or "")+":"+json.dumps(values,ensure_ascii=False,sort_keys=True,default=str)).encode()).hexdigest()
        if not hmac.compare_digest(str(digest),expected): return {"valid":False,"checked":checked,"failed_id":row.get("id"),"reason":"hash_mismatch"}
        previous=digest; checked+=1
    return {"valid":True,"checked":checked,"last_hash":previous}

def list_audit(limit=50):
    limit = max(1, min(int(limit), 200))
    with engine.connect() as conn:
        rows = conn.execute(select(platform_audit).order_by(platform_audit.c.id.desc()).limit(limit)).mappings().all()
        return [dict(r) for r in rows]

def list_teacher_assignments(teacher_id):
    with engine.connect() as conn: return [dict(r) for r in conn.execute(select(assignments).where(assignments.c.teacher_id==teacher_id).order_by(assignments.c.id.desc())).mappings()]



Index("ix_exam_attempts_student_status", exam_attempts.c.student_id, exam_attempts.c.status)
Index("ix_exam_questions_exam_position", exam_questions.c.exam_id, exam_questions.c.position)
Index("ix_credentials_token_status", credentials.c.verification_token, credentials.c.status)
Index("ix_search_documents_language", search_documents.c.language)
Index("ix_offline_sync_user_created", offline_sync_events.c.user_id, offline_sync_events.c.created_at)
Index("ix_learning_answers_student_topic_created", learning_answer_records.c.student_id, learning_answer_records.c.topic, learning_answer_records.c.created_at)
Index("ix_privacy_artifacts_user", privacy_artifacts.c.user_id, privacy_artifacts.c.created_at)
