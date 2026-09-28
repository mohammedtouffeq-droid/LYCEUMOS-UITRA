"""future learning layer: AI twin, labs, family links."""
from alembic import op
import sqlalchemy as sa

revision = "20260827_30"
down_revision = "20260827_20"
branch_labels = None
depends_on = None

def _create_if_missing(bind, name, columns, constraints=()):
    if name in sa.inspect(bind).get_table_names():
        return
    op.create_table(name, *columns, *constraints)

def upgrade():
    bind = op.get_bind()
    _create_if_missing(bind, "learning_twin_profiles", [
        sa.Column("user_id", sa.String(), sa.ForeignKey("users.user_id"), primary_key=True),
        sa.Column("profile_json", sa.Text(), nullable=False, server_default="{}"),
        sa.Column("updated_at", sa.String(), nullable=False)])
    _create_if_missing(bind, "future_lab_runs", [
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("user_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
        sa.Column("lab_type", sa.String(), nullable=False),
        sa.Column("parameters_json", sa.Text(), nullable=False),
        sa.Column("result_json", sa.Text(), nullable=False),
        sa.Column("created_at", sa.String(), nullable=False)])
    _create_if_missing(bind, "family_links", [
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("parent_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
        sa.Column("student_id", sa.String(), sa.ForeignKey("users.user_id"), nullable=False),
        sa.Column("invite_code", sa.String(), unique=True),
        sa.Column("status", sa.String(), nullable=False, server_default="pending"),
        sa.Column("expires_at", sa.String()),
        sa.Column("created_at", sa.String(), nullable=False),
        sa.UniqueConstraint("parent_id", "student_id", name="uq_family_link")])

def downgrade():
    op.drop_table("family_links")
    op.drop_table("future_lab_runs")
    op.drop_table("learning_twin_profiles")
