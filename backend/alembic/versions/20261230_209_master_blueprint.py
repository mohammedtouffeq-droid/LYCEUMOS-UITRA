"""Master Blueprint core tables: Galti Notebook, Knowledge World, Attendance, Grade Amendments, Institution Plans, DPDP/COPPA/AU Consent & AI Answer Flags.

Revision ID: 20261230_209
Revises: 20261228_208
Create Date: 2026-12-30
"""
from alembic import op
import sqlalchemy as sa

revision = "20261230_209"
down_revision = "20261228_208"
branch_labels = None
depends_on = None


def upgrade():
    bind = op.get_bind()
    insp = sa.inspect(bind)
    existing = set(insp.get_table_names())

    if "galti_notebook" not in existing:
        op.create_table(
            "galti_notebook",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("user_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
            sa.Column("subject", sa.String(80), nullable=False),
            sa.Column("chapter", sa.String(120), nullable=False),
            sa.Column("question_text", sa.Text(), nullable=False),
            sa.Column("wrong_step", sa.Text(), nullable=False),
            sa.Column("misconception_tag", sa.String(120), nullable=False),
            sa.Column("correct_rule", sa.Text(), nullable=False),
            sa.Column("retest_prompt", sa.Text(), nullable=False),
            sa.Column("retest_expected", sa.String(200), nullable=False),
            sa.Column("mastered_independently", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("retest_attempts", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("created_at", sa.String(), nullable=False),
            sa.Column("mastered_at", sa.String(), nullable=True),
        )
        op.create_index("ix_galti_notebook_user", "galti_notebook", ["user_id"])

    if "knowledge_world_progress" not in existing:
        op.create_table(
            "knowledge_world_progress",
            sa.Column("user_id", sa.String(), sa.ForeignKey("users.user_id"), primary_key=True),
            sa.Column("chapter_id", sa.String(64), primary_key=True),
            sa.Column("area_name", sa.String(120), nullable=False),
            sa.Column("unlocked", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("boss_passed", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("defend_due_at", sa.String(), nullable=True),
            sa.Column("defend_passed_count", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("earned_coins", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("updated_at", sa.String(), nullable=False),
        )

    if "knowledge_squad_quests" not in existing:
        op.create_table(
            "knowledge_squad_quests",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("institution_id", sa.Integer(), sa.ForeignKey("institutions.id"), nullable=True),
            sa.Column("kind", sa.String(24), nullable=False),
            sa.Column("title", sa.String(160), nullable=False),
            sa.Column("chapter_id", sa.String(64), nullable=False),
            sa.Column("target_goal", sa.Integer(), nullable=False, server_default="5"),
            sa.Column("current_progress", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("status", sa.String(20), nullable=False, server_default="active"),
            sa.Column("created_by", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
            sa.Column("created_at", sa.String(), nullable=False),
        )

    if "knowledge_quest_members" not in existing:
        op.create_table(
            "knowledge_quest_members",
            sa.Column("quest_id", sa.Integer(), sa.ForeignKey("knowledge_squad_quests.id"), primary_key=True),
            sa.Column("user_id", sa.String(), sa.ForeignKey("users.user_id"), primary_key=True),
            sa.Column("assigned_part", sa.String(120), nullable=False, server_default="Core Skill"),
            sa.Column("accuracy_pct", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("completed", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("joined_at", sa.String(), nullable=False),
        )

    if "learner_wellbeing_prefs" not in existing:
        op.create_table(
            "learner_wellbeing_prefs",
            sa.Column("user_id", sa.String(), sa.ForeignKey("users.user_id"), primary_key=True),
            sa.Column("daily_minutes_plan", sa.Integer(), nullable=False, server_default="20"),
            sa.Column("weekly_goal_days", sa.Integer(), nullable=False, server_default="4"),
            sa.Column("active_days_this_week", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("opt_in_league", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("low_data_mode", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("dyslexia_font", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("updated_at", sa.String(), nullable=False),
        )

    if "section_attendance" not in existing:
        op.create_table(
            "section_attendance",
            sa.Column("section_id", sa.Integer(), sa.ForeignKey("school_sections.id"), primary_key=True),
            sa.Column("student_id", sa.String(), sa.ForeignKey("users.user_id"), primary_key=True),
            sa.Column("session_date", sa.String(16), primary_key=True),
            sa.Column("status", sa.String(16), nullable=False),
            sa.Column("marked_by", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
            sa.Column("note", sa.String(240), nullable=False, server_default=""),
            sa.Column("updated_at", sa.String(), nullable=False),
        )

    if "school_grade_amendments" not in existing:
        op.create_table(
            "school_grade_amendments",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("task_id", sa.Integer(), sa.ForeignKey("school_tasks.id"), nullable=False),
            sa.Column("student_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
            sa.Column("old_score", sa.Integer(), nullable=True),
            sa.Column("new_score", sa.Integer(), nullable=False),
            sa.Column("reason", sa.String(400), nullable=False),
            sa.Column("amended_by", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
            sa.Column("created_at", sa.String(), nullable=False),
        )

    if "institution_plans" not in existing:
        op.create_table(
            "institution_plans",
            sa.Column("institution_id", sa.Integer(), sa.ForeignKey("institutions.id"), primary_key=True),
            sa.Column("plan_tier", sa.String(32), nullable=False, server_default="pilot"),
            sa.Column("seat_limit", sa.Integer(), nullable=False, server_default="60"),
            sa.Column("price_inr_per_student_year", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("discount_pct", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("status", sa.String(24), nullable=False, server_default="active"),
            sa.Column("updated_by", sa.String(), sa.ForeignKey("users.user_id"), nullable=True),
            sa.Column("updated_at", sa.String(), nullable=False),
        )

    if "child_safety_consents" not in existing:
        op.create_table(
            "child_safety_consents",
            sa.Column("user_id", sa.String(), sa.ForeignKey("users.user_id"), primary_key=True),
            sa.Column("country_code", sa.String(8), nullable=False, server_default="IN"),
            sa.Column("birth_year", sa.Integer(), nullable=False),
            sa.Column("requires_parent_consent", sa.Integer(), nullable=False, server_default="1"),
            sa.Column("consent_status", sa.String(24), nullable=False, server_default="pending"),
            sa.Column("parent_user_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=True),
            sa.Column("consent_verified_at", sa.String(), nullable=True),
            sa.Column("updated_at", sa.String(), nullable=False),
        )

    if "ai_answer_flags" not in existing:
        op.create_table(
            "ai_answer_flags",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("reporter_user_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
            sa.Column("institution_id", sa.Integer(), sa.ForeignKey("institutions.id"), nullable=True),
            sa.Column("subject", sa.String(80), nullable=False),
            sa.Column("question_text", sa.Text(), nullable=False),
            sa.Column("ai_response_excerpt", sa.Text(), nullable=False),
            sa.Column("student_note", sa.String(500), nullable=False),
            sa.Column("review_status", sa.String(24), nullable=False, server_default="pending_teacher"),
            sa.Column("teacher_correction", sa.Text(), nullable=True),
            sa.Column("reviewed_by", sa.String(), sa.ForeignKey("users.user_id"), nullable=True),
            sa.Column("created_at", sa.String(), nullable=False),
            sa.Column("reviewed_at", sa.String(), nullable=True),
        )


def downgrade():
    bind = op.get_bind()
    insp = sa.inspect(bind)
    for tbl in (
        "ai_answer_flags",
        "child_safety_consents",
        "institution_plans",
        "school_grade_amendments",
        "section_attendance",
        "learner_wellbeing_prefs",
        "knowledge_quest_members",
        "knowledge_squad_quests",
        "knowledge_world_progress",
        "galti_notebook",
    ):
        if insp.has_table(tbl):
            cnt = bind.execute(sa.text(f"SELECT count(*) FROM {tbl}")).scalar() or 0
            if cnt > 0:
                raise RuntimeError(f"Refusing to drop populated table {tbl}.")
            op.drop_table(tbl)
