"""add currency column to payments for multi-currency billing."""
from alembic import op
import sqlalchemy as sa

revision = "20260909_150"
down_revision = "20260905_140_levelG_api"
branch_labels = None
depends_on = None


def upgrade():
    b = op.get_bind()
    cols = [c["name"] for c in sa.inspect(b).get_columns("payments")]
    if "currency" not in cols:
        op.add_column("payments", sa.Column("currency", sa.String(), nullable=False, server_default="INR"))


def downgrade():
    op.drop_column("payments", "currency")
