"""
Tier 3 — Real Multiplayer, Doubt World, Live Study Rooms (Pomodoro + Whiteboard),
Verified Academic Leagues, and Safe Peer Channels / Mutual-Follow DMs.
"""
from sqlalchemy import Column, ForeignKey, Integer, String, Table, Text, UniqueConstraint
from .core import metadata

# --- 1. LIVE DOUBT WORLD ---
doubt_questions = Table(
    "doubt_questions", metadata,
    Column("id", Integer, primary_key=True),
    Column("author_user_id", ForeignKey("users.user_id"), nullable=False, index=True),
    Column("institution_id", ForeignKey("institutions.id"), nullable=True, index=True),
    Column("visibility", String(24), nullable=False, server_default="school_private"),  # school_private | global
    Column("subject", String(80), nullable=False, index=True),
    Column("chapter", String(120), nullable=False),
    Column("title", String(200), nullable=False),
    Column("body_markdown", Text, nullable=False),
    Column("image_url", Text, nullable=True),
    Column("status", String(24), nullable=False, server_default="open"),  # open | resolved | hidden_by_mod
    Column("accepted_answer_id", Integer, nullable=True),
    Column("upvotes", Integer, nullable=False, server_default="0"),
    Column("report_count", Integer, nullable=False, server_default="0"),
    Column("created_at", String, nullable=False),
    Column("updated_at", String, nullable=False),
)

doubt_answers = Table(
    "doubt_answers", metadata,
    Column("id", Integer, primary_key=True),
    Column("doubt_id", ForeignKey("doubt_questions.id"), nullable=False, index=True),
    Column("author_user_id", ForeignKey("users.user_id"), nullable=False, index=True),
    Column("body_markdown", Text, nullable=False),
    Column("is_accepted", Integer, nullable=False, server_default="0"),
    Column("teacher_verified", Integer, nullable=False, server_default="0"),
    Column("teacher_verified_by", String(150), nullable=True),
    Column("upvotes", Integer, nullable=False, server_default="0"),
    Column("report_count", Integer, nullable=False, server_default="0"),
    Column("hidden", Integer, nullable=False, server_default="0"),
    Column("created_at", String, nullable=False),
)

doubt_votes = Table(
    "doubt_votes", metadata,
    Column("user_id", ForeignKey("users.user_id"), primary_key=True),
    Column("target_type", String(16), primary_key=True),  # doubt | answer
    Column("target_id", Integer, primary_key=True),
    Column("created_at", String, nullable=False),
)

doubt_moderation_reports = Table(
    "doubt_moderation_reports", metadata,
    Column("id", Integer, primary_key=True),
    Column("reporter_user_id", ForeignKey("users.user_id"), nullable=False),
    Column("target_type", String(16), nullable=False),
    Column("target_id", Integer, nullable=False, index=True),
    Column("reason", String(500), nullable=False),
    Column("status", String(24), nullable=False, server_default="open"),
    Column("created_at", String, nullable=False),
    UniqueConstraint("reporter_user_id", "target_type", "target_id", name="uq_doubt_report_once"),
)

# --- 2. REAL-TIME STUDY ROOMS STATE (POMODORO + COLLABORATIVE WHITEBOARD) ---
study_room_pomodoro = Table(
    "study_room_pomodoro", metadata,
    Column("room_id", ForeignKey("study_rooms.id"), primary_key=True),
    Column("phase", String(20), nullable=False, server_default="idle"),  # idle | focus | break
    Column("focus_minutes", Integer, nullable=False, server_default="25"),
    Column("break_minutes", Integer, nullable=False, server_default="5"),
    Column("ends_at", String, nullable=True),
    Column("updated_by", ForeignKey("users.user_id"), nullable=True),
    Column("updated_at", String, nullable=False),
)

study_room_whiteboard_strokes = Table(
    "study_room_whiteboard_strokes", metadata,
    Column("id", Integer, primary_key=True),
    Column("room_id", ForeignKey("study_rooms.id"), nullable=False, index=True),
    Column("user_id", ForeignKey("users.user_id"), nullable=False),
    Column("stroke_json", Text, nullable=False),
    Column("created_at", String, nullable=False),
)

# --- 3. HEALTHY GAMIFICATION (VERIFIED ACADEMIC LEAGUES & SCHOOL CHALLENGES) ---
academic_xp_ledger = Table(
    "academic_xp_ledger", metadata,
    Column("id", Integer, primary_key=True),
    Column("user_id", ForeignKey("users.user_id"), nullable=False, index=True),
    Column("institution_id", ForeignKey("institutions.id"), nullable=True, index=True),
    Column("event_type", String(40), nullable=False),  # doubt_accepted | doubt_teacher_verified | independent_retry_mastered | timed_exam_passed
    Column("source_key", String(160), nullable=False),
    Column("xp_awarded", Integer, nullable=False),
    Column("season_week", String(16), nullable=False, index=True),  # e.g. 2026-W53
    Column("created_at", String, nullable=False),
    UniqueConstraint("user_id", "source_key", name="uq_academic_xp_once"),
)

# --- 4. SAFE PEER CHANNELS (SLACK-STYLE) & MUTUAL-FOLLOW GATED DMS ---
study_channels = Table(
    "study_channels", metadata,
    Column("id", Integer, primary_key=True),
    Column("slug", String(64), nullable=False, index=True),  # e.g. matrices-doubts
    Column("name", String(100), nullable=False),
    Column("topic", String(240), nullable=False),
    Column("institution_id", ForeignKey("institutions.id"), nullable=True, index=True),  # null = global academic channel
    Column("created_by", ForeignKey("users.user_id"), nullable=False),
    Column("created_at", String, nullable=False),
)

study_channel_messages = Table(
    "study_channel_messages", metadata,
    Column("id", Integer, primary_key=True),
    Column("channel_id", ForeignKey("study_channels.id"), nullable=False, index=True),
    Column("user_id", ForeignKey("users.user_id"), nullable=False, index=True),
    Column("body_markdown", Text, nullable=False),
    Column("attachment_json", Text, nullable=True),  # { name, kind, size_bytes, ref }
    Column("created_at", String, nullable=False),
)

safe_follows = Table(
    "safe_follows", metadata,
    Column("follower_id", ForeignKey("users.user_id"), primary_key=True),
    Column("following_id", ForeignKey("users.user_id"), primary_key=True),
    Column("status", String(16), nullable=False, server_default="pending"),  # pending | accepted
    Column("created_at", String, nullable=False),
)

safe_peer_dms = Table(
    "safe_peer_dms", metadata,
    Column("id", Integer, primary_key=True),
    Column("sender_id", ForeignKey("users.user_id"), nullable=False, index=True),
    Column("receiver_id", ForeignKey("users.user_id"), nullable=False, index=True),
    Column("body", Text, nullable=False),
    Column("created_at", String, nullable=False),
)

safe_peer_controls = Table(
    "safe_peer_controls", metadata,
    Column("actor_user_id", ForeignKey("users.user_id"), primary_key=True),
    Column("target_user_id", ForeignKey("users.user_id"), primary_key=True),
    Column("action", String(16), primary_key=True),  # block | mute | report
    Column("reason", String(400), nullable=False, server_default=""),
    Column("created_at", String, nullable=False),
)
