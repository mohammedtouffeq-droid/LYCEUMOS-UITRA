"""Personal learning graph metadata indexes."""
from alembic import op
import sqlalchemy as sa

revision = "20260903_70"
down_revision = "20260903_60"
branch_labels = None
depends_on = None


def upgrade():
    bind = op.get_bind()
    tables = set(sa.inspect(bind).get_table_names())
    if "learning_graph_snapshots" not in tables:
        op.create_table(
            "learning_graph_snapshots",
            sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column("student_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
            sa.Column("version", sa.String(), nullable=False, server_default="2.0"),
            sa.Column("graph_json", sa.Text(), nullable=False, server_default="{}"),
            sa.Column("created_at", sa.String(), nullable=False),
        )
    learning_indexes = {x["name"] for x in sa.inspect(bind).get_indexes("learning_answer_records")}
    attempt_indexes = {x["name"] for x in sa.inspect(bind).get_indexes("attempt_answers")}
    if "ix_learning_answers_student_topic_created" not in learning_indexes:
        op.create_index("ix_learning_answers_student_topic_created", "learning_answer_records", ["student_id", "topic", "created_at"])
    if "ix_attempt_answers_note_attempt" not in attempt_indexes:
        op.create_index("ix_attempt_answers_note_attempt", "attempt_answers", ["note_id", "attempt_id"])


def downgrade():
    bind=op.get_bind(); insp=sa.inspect(bind)
    for idx,table in (("ix_attempt_answers_note_attempt","attempt_answers"),("ix_learning_answers_student_topic_created","learning_answer_records")):
        if idx in {x["name"] for x in insp.get_indexes(table)}:
            # Only remove indexes that this migration explicitly manages; the
            # idempotent upgrade is safe when an earlier metadata bootstrap
            # already supplied the same index.
            try: op.drop_index(idx, table_name=table)
            except Exception: pass
    if "learning_graph_snapshots" in set(insp.get_table_names()): op.drop_table("learning_graph_snapshots")
