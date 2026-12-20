"""
database.schema_core
--------------------
Original V1-V9 core schema: users, courses, notes, quizzes, questions, attempts,
tutor chat, spaced repetition, flashcards, and gamification tables.
"""

from .core import Column, ForeignKey, Integer, String, Table, Text, UniqueConstraint, Index, metadata

users = Table(
    "users", metadata,
    Column("user_id", String, primary_key=True),   # internal stable ID; not a public username
    Column("email", String, nullable=True),
    Column("email_verified", Integer, nullable=False, server_default="0"),
    Column("name", String, nullable=False),
    Column("role", String, nullable=False),         # "student" or "teacher"
    Column("password_hash", String, nullable=False),
    Column("salt", String, nullable=False),
    Column("created_at", String, nullable=False),
)

profiles = Table(
    "profiles", metadata,
    Column("user_id", String, ForeignKey("users.user_id"), primary_key=True),
    Column("display_name", String, nullable=True),
    Column("bio", Text, nullable=True),
    Column("avatar_url", String, nullable=True),
    Column("education", String, nullable=True),
    Column("institution", String, nullable=True),
    Column("profile_visible", Integer, nullable=False, server_default="1"),
    Column("preferred_language", String, nullable=True),
    Column("language_medium", String, nullable=True),
    Column("language_style", String, nullable=True),
    Column("language_script", String, nullable=True),
    Column("language_region", String, nullable=True),
    Column("language_code_switching", Integer, nullable=True, server_default="1"),
    Column("updated_at", String, nullable=False),
)

courses = Table(
    "courses", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("teacher_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("title", String, nullable=False),
    Column("subject", String, nullable=False),
    Column("created_at", String, nullable=False),
)

notes = Table(
    "notes", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("course_id", Integer, ForeignKey("courses.id"), nullable=False),
    Column("title", String, nullable=False),
    Column("content", Text, nullable=False),
    Column("created_at", String, nullable=False),
)

quizzes = Table(
    "quizzes", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("note_id", Integer, ForeignKey("notes.id"), nullable=False),
    Column("title", String, nullable=False),
    Column("difficulty", String, nullable=False, server_default="medium"),  # [V2] easy/medium/hard
    Column("created_at", String, nullable=False),
)

questions = Table(
    "questions", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("quiz_id", Integer, ForeignKey("quizzes.id"), nullable=False),
    Column("question_text", Text, nullable=False),
    Column("option_a", String, nullable=False),
    Column("option_b", String, nullable=False),
    Column("option_c", String, nullable=False),
    Column("option_d", String, nullable=False),
    Column("correct_option", String, nullable=False),  # "A"/"B"/"C"/"D"
    Column("explanation", Text),
)

attempts = Table(
    "attempts", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("quiz_id", Integer, ForeignKey("quizzes.id"), nullable=False),
    Column("score", Integer, nullable=False),
    Column("total", Integer, nullable=False),
    Column("taken_at", String, nullable=False),
)

# [V2] Per-question result, so analytics can find weak/strong topics later.
attempt_answers = Table(
    "attempt_answers", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("attempt_id", Integer, ForeignKey("attempts.id"), nullable=False),
    Column("question_id", Integer, ForeignKey("questions.id"), nullable=False),
    Column("note_id", Integer, ForeignKey("notes.id"), nullable=False),   # denormalized for fast topic grouping
    Column("is_correct", Integer, nullable=False),  # 1 or 0 (sqlite has no real bool)
)

# [V2] AI Tutor chat history — one row per message, per student.
tutor_messages = Table(
    "tutor_messages", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("role", String, nullable=False),       # "user" or "assistant"
    Column("content", Text, nullable=False),
    Column("explain_level", String),               # basic / intermediate / advanced (user turns only)
    Column("created_at", String, nullable=False),
)

# [V3] Spaced-repetition schedule — one row per (student, topic/note).
revision_schedule = Table(
    "revision_schedule", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("note_id", Integer, ForeignKey("notes.id"), nullable=False),
    Column("interval_days", Integer, nullable=False, server_default="0"),
    Column("next_review_date", String, nullable=False),   # ISO date, e.g. "2026-08-25"
    Column("last_result", String),                         # "weak" / "average" / "strong"
    Column("updated_at", String, nullable=False),
)

# [V3] AI-generated flashcards, per note.
flashcards = Table(
    "flashcards", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("note_id", Integer, ForeignKey("notes.id"), nullable=False),
    Column("question", Text, nullable=False),
    Column("answer", Text, nullable=False),
    Column("created_at", String, nullable=False),
)

# [V4] Gamification — one row per user.
xp_table = Table(
    "xp", metadata,
    Column("user_id", String, ForeignKey("users.user_id"), primary_key=True),
    Column("total_xp", Integer, nullable=False, server_default="0"),
    Column("current_streak", Integer, nullable=False, server_default="0"),
    Column("longest_streak", Integer, nullable=False, server_default="0"),
    Column("last_activity_date", String),   # ISO date of last XP-earning action
)

# [V4] Badges earned.

# [V5] Multimodal study sessions
study_sessions = Table(
    "study_sessions", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("mode", String, nullable=False),
    Column("topic", String),
    Column("created_at", String, nullable=False),
)

# [V6] Student goals
study_goals = Table(
    "study_goals", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("title", String, nullable=False),
    Column("target_date", String, nullable=False),
    Column("status", String, nullable=False, server_default="active"),
    Column("created_at", String, nullable=False),
)

# [V7] Learning intelligence foundation
# [V21] Future-learning persistence. These tables live in the canonical database
# metadata (rather than only inside a service module) so development/test
# create_all(), Alembic, and module reloads all see the same schema.
learning_twin_profiles = Table(
    "learning_twin_profiles", metadata,
    Column("user_id", String, ForeignKey("users.user_id"), primary_key=True),
    Column("profile_json", Text, nullable=False, server_default="{}"),
    Column("updated_at", String, nullable=False),
)

future_lab_runs = Table(
    "future_lab_runs", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("lab_type", String, nullable=False),
    Column("parameters_json", Text, nullable=False),
    Column("result_json", Text, nullable=False),
    Column("created_at", String, nullable=False),
)

family_links = Table(
    "family_links", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("parent_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("invite_code", String, unique=True),
    Column("status", String, nullable=False, server_default="pending"),
    Column("expires_at", String),
    Column("created_at", String, nullable=False),
    UniqueConstraint("parent_id", "student_id", name="uq_family_link"),
)

learning_events = Table(
    "learning_events", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("event_type", String, nullable=False),
    Column("entity_type", String),
    Column("entity_ref", String),
    Column("entity_id", Integer),
    Column("metadata_json", Text),
    Column("created_at", String, nullable=False),
)

# [V4] Long-term learner memory: skill mastery, error patterns, misconceptions and episodic memory.
learner_skill_mastery = Table(
    "learner_skill_mastery", metadata,
    Column("student_id", String, ForeignKey("users.user_id"), primary_key=True),
    Column("skill_key", String, primary_key=True),
    Column("label", String, nullable=False), Column("syllabus_path", String, nullable=False, server_default=""),
    Column("p_known", String, nullable=False, server_default="0.30"), Column("mastery", String, nullable=False, server_default="0.30"),
    Column("attempts", Integer, nullable=False, server_default="0"), Column("correct_count", Integer, nullable=False, server_default="0"),
    Column("avg_response_seconds", String, nullable=False, server_default="0"), Column("last_seen", String), Column("next_review_at", String),
    Column("half_life_days", String, nullable=False, server_default="2"), Column("updated_at", String, nullable=False),
)
learner_error_patterns = Table(
    "learner_error_patterns", metadata,
    Column("student_id", String, ForeignKey("users.user_id"), primary_key=True), Column("archetype", String, primary_key=True),
    Column("count", Integer, nullable=False, server_default="0"), Column("last_seen", String, nullable=False), Column("examples_json", Text, nullable=False, server_default="[]"),
)
learner_misconceptions = Table(
    "learner_misconceptions", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True), Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("skill_key", String, nullable=False), Column("statement", Text, nullable=False), Column("severity", String, nullable=False, server_default="0.5"),
    Column("occurrences", Integer, nullable=False, server_default="1"), Column("first_seen", String, nullable=False), Column("last_seen", String, nullable=False), Column("status", String, nullable=False, server_default="active"),
)
learner_memory_episodes = Table(
    "learner_memory_episodes", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True), Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("topic", String, nullable=False), Column("summary", Text, nullable=False), Column("content", Text, nullable=False), Column("importance", String, nullable=False, server_default="0.5"),
    Column("created_at", String, nullable=False), Column("last_accessed", String, nullable=False), Column("decay_half_life_days", String, nullable=False, server_default="30"),
)
learner_profile_memory = Table(
    "learner_profile_memory", metadata,
    Column("student_id", String, ForeignKey("users.user_id"), primary_key=True),
    Column("cognitive_minutes_threshold", Integer, nullable=False, server_default="30"), Column("optimal_time_json", Text, nullable=False, server_default="{}"),
    Column("explanation_preferences_json", Text, nullable=False, server_default="{}"), Column("goal_json", Text, nullable=False, server_default="{}"),
    Column("frustration_index", String, nullable=False, server_default="0.5"), Column("patience_index", String, nullable=False, server_default="0.5"),
    Column("updated_at", String, nullable=False),
)

learner_personal_profile = Table(
    "learner_personal_profile", metadata,
    Column("student_id", String, ForeignKey("users.user_id"), primary_key=True),
    Column("preferred_name", String), Column("language", String, nullable=False, server_default="en"),
    Column("timezone", String, nullable=False, server_default="UTC"), Column("metadata_json", Text, nullable=False, server_default="{}"),
    Column("privacy_json", Text, nullable=False, server_default="{}"), Column("updated_at", String, nullable=False),
)
learner_style_observations = Table(
    "learner_style_observations", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True), Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("style", String, nullable=False), Column("signal", String, nullable=False), Column("source", String, nullable=False, server_default="conversation"), Column("created_at", String, nullable=False),
)

verification_runs = Table(
    "verification_runs", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("domain", String, nullable=False),
    Column("input_hash", String, nullable=False),
    Column("status", String, nullable=False),
    Column("verified", Integer, nullable=False),
    Column("result_json", Text),
    Column("created_at", String, nullable=False),
)

learner_preferences = Table(
    "learner_preferences", metadata,
    Column("student_id", String, ForeignKey("users.user_id"), primary_key=True),
    Column("preferred_level", String, nullable=False, server_default="intermediate"),
    Column("daily_minutes", Integer, nullable=False, server_default="30"),
    Column("language", String, nullable=False, server_default="en"),
    Column("updated_at", String, nullable=False),
)

knowledge_concepts = Table(
    "knowledge_concepts", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("note_id", Integer, ForeignKey("notes.id"), nullable=False),
    Column("name", String, nullable=False),
    Column("keywords", Text),
    Column("created_at", String, nullable=False),
)

concept_edges = Table(
    "concept_edges", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("from_concept_id", Integer, ForeignKey("knowledge_concepts.id"), nullable=False),
    Column("to_concept_id", Integer, ForeignKey("knowledge_concepts.id"), nullable=False),
    Column("relation", String, nullable=False, server_default="related"),
)

notifications = Table(
    "notifications", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("title", String, nullable=False),
    Column("message", Text, nullable=False),
    Column("kind", String, nullable=False, server_default="info"),
    Column("call_id", String),
    Column("read_at", String),
    Column("created_at", String, nullable=False),
)

# [V8] Personalized learning paths and session tracking
learning_paths = Table(
    "learning_paths", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("title", String, nullable=False),
    Column("status", String, nullable=False, server_default="active"),
    Column("created_at", String, nullable=False),
    Column("updated_at", String, nullable=False),
)

path_steps = Table(
    "path_steps", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("path_id", Integer, ForeignKey("learning_paths.id"), nullable=False),
    Column("position", Integer, nullable=False),
    Column("action_type", String, nullable=False),
    Column("note_id", Integer, ForeignKey("notes.id")),
    Column("title", String, nullable=False),
    Column("reason", Text),
    Column("status", String, nullable=False, server_default="pending"),
)

study_sessions_v8 = Table(
    "study_sessions_v8", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("started_at", String, nullable=False),
    Column("ended_at", String),
    Column("planned_minutes", Integer, nullable=False, server_default="30"),
    Column("actual_minutes", Integer),
    Column("focus_score", Integer),
    Column("status", String, nullable=False, server_default="active"),
)

# [V9] Classroom/assignment foundation
enrollments = Table(
    "enrollments", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("course_id", Integer, ForeignKey("courses.id"), nullable=False),
    Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("status", String, nullable=False, server_default="active"),
    Column("created_at", String, nullable=False),
)

assignments = Table(
    "assignments", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("course_id", Integer, ForeignKey("courses.id"), nullable=False),
    Column("teacher_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("title", String, nullable=False),
    Column("instructions", Text, nullable=False),
    Column("due_date", String, nullable=False),
    Column("created_at", String, nullable=False),
)

assignment_submissions = Table(
    "assignment_submissions", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("assignment_id", Integer, ForeignKey("assignments.id"), nullable=False),
    Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("content", Text, nullable=False),
    Column("status", String, nullable=False, server_default="submitted"),
    Column("score", Integer),
    Column("feedback", Text),
    Column("submitted_at", String, nullable=False),
    Column("graded_at", String),
)

badges = Table(
    "badges", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("badge_code", String, nullable=False),
    Column("awarded_at", String, nullable=False),
)




Index("ix_attempt_answers_note_attempt", attempt_answers.c.note_id, attempt_answers.c.attempt_id)
