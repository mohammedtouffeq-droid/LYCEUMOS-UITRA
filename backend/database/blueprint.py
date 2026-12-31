"""
Lyceum Master Blueprint Core Tables (Dec 30, 2026):
- Galti Notebook (mistake log + exact wrong step + independent no-help retest)
- Knowledge World (skill map unlock, Boss Battles, 2-day Defend schedule, Squad Quests, Class Raids, 1v1 Institution Duels, opt-in leagues & rest-day-friendly weekly streaks)
- Teacher / School ERP (Attendance separated from 0 grades, Grade Amendment Audit Log, Institution Pilot/School/College Billing Plans)
- Safety & Privacy Compliance (India DPDP <18, USA COPPA <13, Australia <15 age-gate & verifiable parental consent; Parent-Child link for zero-surveillance weekly digest; AI "Galat lag raha hai" teacher review flags)
"""
from sqlalchemy import Column, ForeignKey, Integer, String, Table, Text, UniqueConstraint
from .core import metadata

# --- 1. GALTI NOTEBOOK (MISTAKE LOG + INDEPENDENT RETEST) ---
galti_notebook = Table(
    "galti_notebook", metadata,
    Column("id", Integer, primary_key=True),
    Column("user_id", ForeignKey("users.user_id"), nullable=False, index=True),
    Column("subject", String(80), nullable=False),
    Column("chapter", String(120), nullable=False),
    Column("question_text", Text, nullable=False),
    Column("wrong_step", Text, nullable=False),
    Column("misconception_tag", String(120), nullable=False),
    Column("correct_rule", Text, nullable=False),
    Column("retest_prompt", Text, nullable=False),
    Column("retest_expected", String(200), nullable=False),
    Column("mastered_independently", Integer, nullable=False, server_default="0"),
    Column("retest_attempts", Integer, nullable=False, server_default="0"),
    Column("created_at", String, nullable=False),
    Column("mastered_at", String, nullable=True),
)

# --- 2. KNOWLEDGE WORLD (SKILL MAP, BOSS BATTLES, SQUAD QUESTS, CLASS RAIDS, 1V1 DUELS) ---
knowledge_world_progress = Table(
    "knowledge_world_progress", metadata,
    Column("user_id", ForeignKey("users.user_id"), primary_key=True),
    Column("chapter_id", String(64), primary_key=True),  # e.g. matrices, quadratics, vectors
    Column("area_name", String(120), nullable=False),    # e.g. Matrices ka Darwaza
    Column("unlocked", Integer, nullable=False, server_default="0"),
    Column("boss_passed", Integer, nullable=False, server_default="0"),
    Column("defend_due_at", String, nullable=True),      # 2 days after boss pass
    Column("defend_passed_count", Integer, nullable=False, server_default="0"),
    Column("earned_coins", Integer, nullable=False, server_default="0"),  # strictly earned, NEVER purchasable!
    Column("updated_at", String, nullable=False),
)

knowledge_squad_quests = Table(
    "knowledge_squad_quests", metadata,
    Column("id", Integer, primary_key=True),
    Column("institution_id", ForeignKey("institutions.id"), nullable=True, index=True),
    Column("kind", String(24), nullable=False),  # squad_quest | class_raid | duel_1v1
    Column("title", String(160), nullable=False),
    Column("chapter_id", String(64), nullable=False),
    Column("target_goal", Integer, nullable=False, server_default="5"),
    Column("current_progress", Integer, nullable=False, server_default="0"),
    Column("status", String(20), nullable=False, server_default="active"),  # active | completed
    Column("created_by", ForeignKey("users.user_id"), nullable=False),
    Column("created_at", String, nullable=False),
)

knowledge_quest_members = Table(
    "knowledge_quest_members", metadata,
    Column("quest_id", ForeignKey("knowledge_squad_quests.id"), primary_key=True),
    Column("user_id", ForeignKey("users.user_id"), primary_key=True),
    Column("assigned_part", String(120), nullable=False, server_default="Core Skill"),
    Column("accuracy_pct", Integer, nullable=False, server_default="0"),
    Column("completed", Integer, nullable=False, server_default="0"),
    Column("joined_at", String, nullable=False),
)

learner_wellbeing_prefs = Table(
    "learner_wellbeing_prefs", metadata,
    Column("user_id", ForeignKey("users.user_id"), primary_key=True),
    Column("daily_minutes_plan", Integer, nullable=False, server_default="20"),  # 10 | 20 | 45
    Column("weekly_goal_days", Integer, nullable=False, server_default="4"),     # rest days allowed!
    Column("active_days_this_week", Integer, nullable=False, server_default="0"),
    Column("opt_in_league", Integer, nullable=False, server_default="0"),        # opt-in only, zero public shaming!
    Column("low_data_mode", Integer, nullable=False, server_default="0"),
    Column("dyslexia_font", Integer, nullable=False, server_default="0"),
    Column("updated_at", String, nullable=False),
)

# --- 3. TEACHER / SCHOOL ERP (ATTENDANCE SEPARATE FROM ZERO, GRADE AMENDMENTS, INSTITUTION PLANS) ---
section_attendance = Table(
    "section_attendance", metadata,
    Column("section_id", ForeignKey("school_sections.id"), primary_key=True),
    Column("student_id", ForeignKey("users.user_id"), primary_key=True),
    Column("session_date", String(16), primary_key=True),  # YYYY-MM-DD
    Column("status", String(16), nullable=False),          # present | late | absent | excused
    Column("marked_by", ForeignKey("users.user_id"), nullable=False),
    Column("note", String(240), nullable=False, server_default=""),
    Column("updated_at", String, nullable=False),
)

school_grade_amendments = Table(
    "school_grade_amendments", metadata,
    Column("id", Integer, primary_key=True),
    Column("task_id", ForeignKey("school_tasks.id"), nullable=False, index=True),
    Column("student_id", ForeignKey("users.user_id"), nullable=False),
    Column("old_score", Integer, nullable=True),
    Column("new_score", Integer, nullable=False),
    Column("reason", String(400), nullable=False),
    Column("amended_by", ForeignKey("users.user_id"), nullable=False),
    Column("created_at", String, nullable=False),
)

institution_plans = Table(
    "institution_plans", metadata,
    Column("institution_id", ForeignKey("institutions.id"), primary_key=True),
    Column("plan_tier", String(32), nullable=False, server_default="pilot"),  # pilot | school | college_quote | international
    Column("seat_limit", Integer, nullable=False, server_default="60"),
    Column("price_inr_per_student_year", Integer, nullable=False, server_default="0"),
    Column("discount_pct", Integer, nullable=False, server_default="0"),
    Column("status", String(24), nullable=False, server_default="active"),
    Column("updated_by", ForeignKey("users.user_id"), nullable=True),
    Column("updated_at", String, nullable=False),
)

# --- 4. SAFETY & PRIVACY COMPLIANCE (DPDP / COPPA / AU + PARENT LINK + AI FLAGS) ---
child_safety_consents = Table(
    "child_safety_consents", metadata,
    Column("user_id", ForeignKey("users.user_id"), primary_key=True),
    Column("country_code", String(8), nullable=False, server_default="IN"),  # IN | US | AU | OTHER
    Column("birth_year", Integer, nullable=False),
    Column("requires_parent_consent", Integer, nullable=False, server_default="1"),
    Column("consent_status", String(24), nullable=False, server_default="pending"),  # not_required | pending | verified
    Column("parent_user_id", ForeignKey("users.user_id"), nullable=True),
    Column("consent_verified_at", String, nullable=True),
    Column("updated_at", String, nullable=False),
)

ai_answer_flags = Table(
    "ai_answer_flags", metadata,
    Column("id", Integer, primary_key=True),
    Column("reporter_user_id", ForeignKey("users.user_id"), nullable=False, index=True),
    Column("institution_id", ForeignKey("institutions.id"), nullable=True, index=True),
    Column("subject", String(80), nullable=False),
    Column("question_text", Text, nullable=False),
    Column("ai_response_excerpt", Text, nullable=False),
    Column("student_note", String(500), nullable=False),
    Column("review_status", String(24), nullable=False, server_default="pending_teacher"),  # pending_teacher | confirmed_error | verified_correct
    Column("teacher_correction", Text, nullable=True),
    Column("reviewed_by", ForeignKey("users.user_id"), nullable=True),
    Column("created_at", String, nullable=False),
    Column("reviewed_at", String, nullable=True),
)
