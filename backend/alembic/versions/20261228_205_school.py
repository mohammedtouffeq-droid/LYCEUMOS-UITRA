"""Scoped school sections, work and teacher Q&A."""
from alembic import op
import sqlalchemy as sa

revision = "20261228_205"
down_revision = "20261220_204"
branch_labels = None
depends_on = None


def upgrade():
    # Older baseline migrations can already have created the full metadata.
    from database.school import sections, roster, tasks, work, questions
    bind = op.get_bind()
    for table in (sections, roster, tasks, work, questions):
        table.create(bind, checkfirst=True)


def downgrade():
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    names = ("school_questions", "school_work", "school_tasks", "school_roster", "school_sections")
    for name in names:
        if inspector.has_table(name) and bind.execute(sa.text(f"SELECT 1 FROM {name} LIMIT 1")).first():
            raise RuntimeError("Preserve school records before downgrade.")
    for name in names:
        if inspector.has_table(name):
            op.drop_table(name)
