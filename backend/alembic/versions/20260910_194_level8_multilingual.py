"""Production multilingual Level 8 profile fields."""
from alembic import op
import sqlalchemy as sa
from sqlalchemy import inspect

revision='20260910_194'
down_revision='20260910_193'
branch_labels=None
depends_on=None

_COLUMNS = [
    ('preferred_language', sa.String(16)),
    ('language_medium', sa.String(80)),
    ('language_style', sa.String(120)),
    ('language_script', sa.String(40)),
    ('language_region', sa.String(80)),
    ('language_code_switching', sa.Integer(), '1'),
]

def upgrade():
    bind=op.get_bind()
    insp=inspect(bind)
    existing={c['name'] for c in insp.get_columns('profiles')}
    for item in _COLUMNS:
        name, typ, *default = item
        if name not in existing:
            op.add_column('profiles', sa.Column(name, typ, nullable=True, server_default=default[0] if default else None))

def downgrade():
    bind=op.get_bind()
    insp=inspect(bind)
    existing={c['name'] for c in insp.get_columns('profiles')}
    for name, _typ, *_default in reversed(_COLUMNS):
        if name in existing:
            op.drop_column('profiles', name)
