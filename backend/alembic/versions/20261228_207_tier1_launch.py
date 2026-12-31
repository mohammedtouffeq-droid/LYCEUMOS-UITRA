"""Tier 1 launch tables: email OTP codes and GDPR/DPDP privacy audit log.

Revision ID: 20261228_207
Revises: 20261228_206
Create Date: 2026-12-28
"""
from alembic import op
import sqlalchemy as sa

revision = "20261228_207"
down_revision = "20261228_206"
branch_labels = None
depends_on = None


def upgrade():
    bind = op.get_bind()
    insp = sa.inspect(bind)
    existing = set(insp.get_table_names())

    if "email_otp_codes" not in existing:
        op.create_table(
            "email_otp_codes",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("email", sa.String(length=254), nullable=False),
            sa.Column("code_hash", sa.String(length=64), nullable=False),
            sa.Column("expires_at", sa.String(), nullable=False),
            sa.Column("used_at", sa.String(), nullable=True),
            sa.Column("attempts", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("created_at", sa.String(), nullable=False),
        )
        op.create_index("ix_email_otp_codes_email", "email_otp_codes", ["email"])

    if "privacy_audit_log" not in existing:
        op.create_table(
            "privacy_audit_log",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("actor_hash", sa.String(length=64), nullable=False),
            sa.Column("action", sa.String(length=40), nullable=False),
            sa.Column("details_json", sa.Text(), nullable=False),
            sa.Column("created_at", sa.String(), nullable=False),
        )
        op.create_index("ix_privacy_audit_log_actor_hash", "privacy_audit_log", ["actor_hash"])


def downgrade():
    bind = op.get_bind()
    insp = sa.inspect(bind)
    for table_name in ("privacy_audit_log", "email_otp_codes"):
        if insp.has_table(table_name):
            count = bind.execute(sa.text(f"SELECT count(*) FROM {table_name}")).scalar() or 0
            if count > 0:
                raise RuntimeError(f"Refusing to drop populated table {table_name}.")
            op.drop_table(table_name)
