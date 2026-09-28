"""razorpay payment records table."""
from alembic import op
import sqlalchemy as sa
revision = "20260830_50"
down_revision = "20260827_40"
branch_labels = None
depends_on = None

def upgrade():
    b = op.get_bind()
    if "payments" not in sa.inspect(b).get_table_names():
        op.create_table(
            "payments",
            sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column("user_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
            sa.Column("plan", sa.String(), nullable=False),
            sa.Column("amount_paise", sa.Integer(), nullable=False),
            sa.Column("razorpay_order_id", sa.String(), nullable=False),
            sa.Column("razorpay_payment_id", sa.String(), nullable=False, unique=True),
            sa.Column("status", sa.String(), nullable=False, server_default="paid"),
            sa.Column("created_at", sa.String(), nullable=False),
        )

def downgrade():
    op.drop_table("payments")
