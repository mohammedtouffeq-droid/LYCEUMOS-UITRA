"""Tier 3 multiplayer tables: Doubt World, Study Room Pomodoro/Whiteboard, Academic Leagues, Safe Channels & Mutual DMs.

Revision ID: 20261228_208
Revises: 20261228_207
Create Date: 2026-12-28
"""
from alembic import op
import sqlalchemy as sa

revision = "20261228_208"
down_revision = "20261228_207"
branch_labels = None
depends_on = None


def upgrade():
    bind = op.get_bind()
    insp = sa.inspect(bind)
    existing = set(insp.get_table_names())

    if "doubt_questions" not in existing:
        op.create_table(
            "doubt_questions",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("author_user_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
            sa.Column("institution_id", sa.Integer(), sa.ForeignKey("institutions.id"), nullable=True),
            sa.Column("visibility", sa.String(24), nullable=False, server_default="school_private"),
            sa.Column("subject", sa.String(80), nullable=False),
            sa.Column("chapter", sa.String(120), nullable=False),
            sa.Column("title", sa.String(200), nullable=False),
            sa.Column("body_markdown", sa.Text(), nullable=False),
            sa.Column("image_url", sa.Text(), nullable=True),
            sa.Column("status", sa.String(24), nullable=False, server_default="open"),
            sa.Column("accepted_answer_id", sa.Integer(), nullable=True),
            sa.Column("upvotes", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("report_count", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("created_at", sa.String(), nullable=False),
            sa.Column("updated_at", sa.String(), nullable=False),
        )
        op.create_index("ix_doubt_questions_author", "doubt_questions", ["author_user_id"])
        op.create_index("ix_doubt_questions_subject", "doubt_questions", ["subject"])

    if "doubt_answers" not in existing:
        op.create_table(
            "doubt_answers",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("doubt_id", sa.Integer(), sa.ForeignKey("doubt_questions.id"), nullable=False),
            sa.Column("author_user_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
            sa.Column("body_markdown", sa.Text(), nullable=False),
            sa.Column("is_accepted", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("teacher_verified", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("teacher_verified_by", sa.String(150), nullable=True),
            sa.Column("upvotes", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("report_count", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("hidden", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("created_at", sa.String(), nullable=False),
        )
        op.create_index("ix_doubt_answers_doubt", "doubt_answers", ["doubt_id"])

    if "doubt_votes" not in existing:
        op.create_table(
            "doubt_votes",
            sa.Column("user_id", sa.String(), sa.ForeignKey("users.user_id"), primary_key=True),
            sa.Column("target_type", sa.String(16), primary_key=True),
            sa.Column("target_id", sa.Integer(), primary_key=True),
            sa.Column("created_at", sa.String(), nullable=False),
        )

    if "doubt_moderation_reports" not in existing:
        op.create_table(
            "doubt_moderation_reports",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("reporter_user_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
            sa.Column("target_type", sa.String(16), nullable=False),
            sa.Column("target_id", sa.Integer(), nullable=False),
            sa.Column("reason", sa.String(500), nullable=False),
            sa.Column("status", sa.String(24), nullable=False, server_default="open"),
            sa.Column("created_at", sa.String(), nullable=False),
            sa.UniqueConstraint("reporter_user_id", "target_type", "target_id", name="uq_doubt_report_once"),
        )

    if "study_room_pomodoro" not in existing:
        op.create_table(
            "study_room_pomodoro",
            sa.Column("room_id", sa.Integer(), sa.ForeignKey("study_rooms.id"), primary_key=True),
            sa.Column("phase", sa.String(20), nullable=False, server_default="idle"),
            sa.Column("focus_minutes", sa.Integer(), nullable=False, server_default="25"),
            sa.Column("break_minutes", sa.Integer(), nullable=False, server_default="5"),
            sa.Column("ends_at", sa.String(), nullable=True),
            sa.Column("updated_by", sa.String(), sa.ForeignKey("users.user_id"), nullable=True),
            sa.Column("updated_at", sa.String(), nullable=False),
        )

    if "study_room_whiteboard_strokes" not in existing:
        op.create_table(
            "study_room_whiteboard_strokes",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("room_id", sa.Integer(), sa.ForeignKey("study_rooms.id"), nullable=False),
            sa.Column("user_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
            sa.Column("stroke_json", sa.Text(), nullable=False),
            sa.Column("created_at", sa.String(), nullable=False),
        )
        op.create_index("ix_study_room_wb_room", "study_room_whiteboard_strokes", ["room_id"])

    if "academic_xp_ledger" not in existing:
        op.create_table(
            "academic_xp_ledger",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("user_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
            sa.Column("institution_id", sa.Integer(), sa.ForeignKey("institutions.id"), nullable=True),
            sa.Column("event_type", sa.String(40), nullable=False),
            sa.Column("source_key", sa.String(160), nullable=False),
            sa.Column("xp_awarded", sa.Integer(), nullable=False),
            sa.Column("season_week", sa.String(16), nullable=False),
            sa.Column("created_at", sa.String(), nullable=False),
            sa.UniqueConstraint("user_id", "source_key", name="uq_academic_xp_once"),
        )
        op.create_index("ix_academic_xp_user", "academic_xp_ledger", ["user_id"])
        op.create_index("ix_academic_xp_week", "academic_xp_ledger", ["season_week"])

    if "study_channels" not in existing:
        op.create_table(
            "study_channels",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("slug", sa.String(64), nullable=False),
            sa.Column("name", sa.String(100), nullable=False),
            sa.Column("topic", sa.String(240), nullable=False),
            sa.Column("institution_id", sa.Integer(), sa.ForeignKey("institutions.id"), nullable=True),
            sa.Column("created_by", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
            sa.Column("created_at", sa.String(), nullable=False),
        )
        op.create_index("ix_study_channels_slug", "study_channels", ["slug"])

    if "study_channel_messages" not in existing:
        op.create_table(
            "study_channel_messages",
            sa.Column("id", Integer := sa.Integer(), primary_key=True),
            sa.Column("channel_id", sa.Integer(), sa.ForeignKey("study_channels.id"), nullable=False),
            sa.Column("user_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
            sa.Column("body_markdown", sa.Text(), nullable=False),
            sa.Column("attachment_json", sa.Text(), nullable=True),
            sa.Column("created_at", sa.String(), nullable=False),
        )
        op.create_index("ix_study_channel_msgs_chan", "study_channel_messages", ["channel_id"])

    if "safe_follows" not in existing:
        op.create_table(
            "safe_follows",
            sa.Column("follower_id", sa.String(), sa.ForeignKey("users.user_id"), primary_key=True),
            sa.Column("following_id", sa.String(), sa.ForeignKey("users.user_id"), primary_key=True),
            sa.Column("status", sa.String(16), nullable=False, server_default="pending"),
            sa.Column("created_at", sa.String(), nullable=False),
        )

    if "safe_peer_dms" not in existing:
        op.create_table(
            "safe_peer_dms",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("sender_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
            sa.Column("receiver_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
            sa.Column("body", sa.Text(), nullable=False),
            sa.Column("created_at", sa.String(), nullable=False),
        )

    if "safe_peer_controls" not in existing:
        op.create_table(
            "safe_peer_controls",
            sa.Column("actor_user_id", sa.String(), sa.ForeignKey("users.user_id"), primary_key=True),
            sa.Column("target_user_id", sa.String(), sa.ForeignKey("users.user_id"), primary_key=True),
            sa.Column("action", sa.String(16), primary_key=True),
            sa.Column("reason", sa.String(400), nullable=False, server_default=""),
            sa.Column("created_at", sa.String(), nullable=False),
        )


def downgrade():
    bind = op.get_bind()
    insp = sa.inspect(bind)
    tables = [
        "safe_peer_controls",
        "safe_peer_dms",
        "safe_follows",
        "study_channel_messages",
        "study_channels",
        "academic_xp_ledger",
        "study_room_whiteboard_strokes",
        "study_room_pomodoro",
        "doubt_moderation_reports",
        "doubt_votes",
        "doubt_answers",
        "doubt_questions",
    ]
    for tbl in tables:
        if insp.has_table(tbl):
            cnt = bind.execute(sa.text(f"SELECT count(*) FROM {tbl}")).scalar() or 0
            if cnt > 0:
                raise RuntimeError(f"Refusing to drop populated table {tbl}.")
            op.drop_table(tbl)
