"""Lyceum V20 learning intelligence, voice, and study rooms."""
from alembic import op
import sqlalchemy as sa

revision = "20260827_20"
down_revision = "20260825_01"
branch_labels = None
depends_on = None


def _create_if_missing(bind, name, columns, constraints=()):
    if name in sa.inspect(bind).get_table_names():
        return
    op.create_table(name, *columns, *constraints)


def upgrade():
    bind = op.get_bind()
    _create_if_missing(bind, "learning_answer_records", [
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("student_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
        sa.Column("topic", sa.String(), nullable=False),
        sa.Column("topic_id", sa.Integer()),
        sa.Column("question_id", sa.Integer()),
        sa.Column("is_correct", sa.Integer(), nullable=False),
        sa.Column("time_spent_seconds", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("source", sa.String(), nullable=False, server_default="practice"),
        sa.Column("created_at", sa.String(), nullable=False),
    ])
    _create_if_missing(bind, "study_rooms", [
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("topic", sa.String(), nullable=False),
        sa.Column("title", sa.String(), nullable=False),
        sa.Column("created_by", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
        sa.Column("created_at", sa.String(), nullable=False),
        sa.Column("status", sa.String(), nullable=False, server_default="active"),
    ])
    _create_if_missing(bind, "study_room_members", [
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("room_id", sa.Integer(), sa.ForeignKey("study_rooms.id"), nullable=False),
        sa.Column("user_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
        sa.Column("joined_at", sa.String(), nullable=False),
        sa.UniqueConstraint("room_id", "user_id", name="uq_study_room_member"),
    ])
    _create_if_missing(bind, "study_room_messages", [
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("room_id", sa.Integer(), sa.ForeignKey("study_rooms.id"), nullable=False),
        sa.Column("user_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("created_at", sa.String(), nullable=False),
    ])
    _create_if_missing(bind, "safety_reports_blocks", [
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("actor_user_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
        sa.Column("target_user_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
        sa.Column("action", sa.String(), nullable=False),
        sa.Column("room_id", sa.Integer(), sa.ForeignKey("study_rooms.id")),
        sa.Column("reason", sa.Text()),
        sa.Column("created_at", sa.String(), nullable=False),
    ])
    insp=sa.inspect(bind)
    for name,table,cols in [
        ("ix_learning_answers_student_created","learning_answer_records",["student_id","created_at"]),
        ("ix_study_room_members_room","study_room_members",["room_id"]),
        ("ix_study_room_messages_room_created","study_room_messages",["room_id","created_at"]),
        ("ix_safety_actions_actor_target","safety_reports_blocks",["actor_user_id","target_user_id"]),
    ]:
        existing={x["name"] for x in insp.get_indexes(table)}
        if name not in existing: op.create_index(name,table,cols)


def downgrade():
    for name,table in [
        ("ix_safety_actions_actor_target","safety_reports_blocks"),
        ("ix_study_room_messages_room_created","study_room_messages"),
        ("ix_study_room_members_room","study_room_members"),
        ("ix_learning_answers_student_created","learning_answer_records"),
    ]:
        try: op.drop_index(name, table_name=table)
        except Exception: pass
    for table in ["safety_reports_blocks","study_room_messages","study_room_members","study_rooms","learning_answer_records"]:
        try: op.drop_table(table)
        except Exception: pass
