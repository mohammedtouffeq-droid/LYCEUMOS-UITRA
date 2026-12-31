"""Personal learning cloud sync, verified institutional onboarding, and secure account recovery."""
from alembic import op
import sqlalchemy as sa

revision = "20261228_206"
down_revision = "20261228_205"
branch_labels = None
depends_on = None


def upgrade():
    from database.school import (
        learning_sync,
        onboarding_requests,
        institution_invites,
        recovery_tokens,
    )
    bind = op.get_bind()
    for table in (learning_sync, onboarding_requests, institution_invites, recovery_tokens):
        table.create(bind, checkfirst=True)


def downgrade():
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    names = (
        "account_recovery_tokens",
        "institution_invites",
        "institution_onboarding_requests",
        "user_learning_sync",
    )
    for name in names:
        if inspector.has_table(name) and bind.execute(sa.text(f"SELECT 1 FROM {name} LIMIT 1")).first():
            raise RuntimeError(f"Preserve {name} records before downgrade.")
    for name in names:
        if inspector.has_table(name):
            op.drop_table(name)
