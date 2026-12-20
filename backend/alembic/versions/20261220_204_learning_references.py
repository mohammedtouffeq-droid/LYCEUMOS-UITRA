"""Allow text curriculum references alongside existing numeric IDs."""
from alembic import op
import sqlalchemy as sa

revision = "20261220_204"
down_revision = "20260911_203"
branch_labels = None
depends_on = None

_COLUMNS = (("learning_events", "entity_ref"), ("learning_answer_records", "question_ref"))


def upgrade():
    inspector = sa.inspect(op.get_bind())
    for table, name in _COLUMNS:
        if name not in {col["name"] for col in inspector.get_columns(table)}:
            op.add_column(table, sa.Column(name, sa.String(), nullable=True))


def downgrade():
    bind = op.get_bind()
    for table, name in _COLUMNS:
        if bind.execute(sa.text(f"SELECT 1 FROM {table} WHERE {name} IS NOT NULL LIMIT 1")).first():
            raise RuntimeError("Back up and migrate text references before downgrading")
    for table, name in _COLUMNS:
        op.drop_column(table, name)
