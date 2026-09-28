"""Global hardening schema additions."""
from alembic import op
import sqlalchemy as sa
revision = "20260825_01"
down_revision = None
branch_labels = None
depends_on = None

def upgrade():
    bind = op.get_bind()
    # This first revision is the baseline for installations that never had
    # Alembic. The canonical SQLAlchemy metadata creates only missing tables;
    # subsequent changes remain explicit migrations.
    from database import metadata
    metadata.create_all(bind=bind)
    insp = sa.inspect(bind)
    tables = set(insp.get_table_names())
    if "exam_questions" not in tables:
        op.create_table("exam_questions",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("exam_id", sa.Integer(), sa.ForeignKey("exams.id"), nullable=False),
            sa.Column("position", sa.Integer(), nullable=False),
            sa.Column("prompt", sa.Text(), nullable=False),
            sa.Column("question_type", sa.String(), nullable=False, server_default="mcq"),
            sa.Column("options_json", sa.Text(), nullable=False, server_default="[]"),
            sa.Column("correct_answer", sa.Text(), nullable=False),
            sa.Column("points", sa.Integer(), nullable=False, server_default="1"),
        )
    if "offline_sync_events" not in tables:
        op.create_table("offline_sync_events",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("user_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
            sa.Column("client_event_id", sa.String(), nullable=False),
            sa.Column("event_type", sa.String(), nullable=False),
            sa.Column("payload_json", sa.Text(), nullable=False, server_default="{}"),
            sa.Column("created_at", sa.String(), nullable=False),
            sa.UniqueConstraint("user_id", "client_event_id", name="uq_offline_event"),
        )
        op.create_index("ix_offline_sync_user_created", "offline_sync_events", ["user_id", "created_at"])

    for name, table, cols in [
        ("ix_exam_attempts_student_status", "exam_attempts", ["student_id", "status"]),
        ("ix_exam_questions_exam_position", "exam_questions", ["exam_id", "position"]),
        ("ix_credentials_token_status", "credentials", ["verification_token", "status"]),
        ("ix_search_documents_language", "search_documents", ["language"]),
        ("ix_offline_sync_user_created", "offline_sync_events", ["user_id", "created_at"]),
    ]:
        if table in tables or table == "exam_questions":
            existing={i["name"] for i in sa.inspect(bind).get_indexes(table)}
            if name not in existing: op.create_index(name, table, cols)

def downgrade():
    for name, table in [("ix_offline_sync_user_created","offline_sync_events"),("ix_search_documents_language","search_documents"),("ix_credentials_token_status","credentials"),("ix_exam_questions_exam_position","exam_questions"),("ix_exam_attempts_student_status","exam_attempts")]:
        try: op.drop_index(name, table_name=table)
        except Exception: pass
    try: op.drop_table("exam_questions")
    except Exception: pass
