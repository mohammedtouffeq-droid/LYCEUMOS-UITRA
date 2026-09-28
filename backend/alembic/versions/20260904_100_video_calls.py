"""Secure WebRTC call/class sessions with participant authorization."""
from alembic import op
import sqlalchemy as sa

revision = '20260904_100'
down_revision = '20260904_90'
branch_labels = None
depends_on = None

def upgrade():
    bind = op.get_bind()
    existing = set(sa.inspect(bind).get_table_names())
    if 'notifications' in existing:
        cols = {c['name'] for c in sa.inspect(bind).get_columns('notifications')}
        if 'call_id' not in cols:
            op.add_column('notifications', sa.Column('call_id', sa.String))
    if 'call_sessions' not in existing:
        op.create_table(
            'call_sessions',
            sa.Column('id', sa.String, primary_key=True),
            sa.Column('kind', sa.String, nullable=False),  # direct | class
            sa.Column('host_id', sa.String, sa.ForeignKey('users.user_id'), nullable=False),
            sa.Column('target_user_id', sa.String, sa.ForeignKey('users.user_id')),
            sa.Column('title', sa.String, nullable=False, server_default='Lyceum Call'),
            sa.Column('status', sa.String, nullable=False, server_default='active'),
            sa.Column('max_participants', sa.Integer, nullable=False, server_default='6'),
            sa.Column('created_at', sa.String, nullable=False),
            sa.Column('ended_at', sa.String),
        )
    if 'call_participants' not in existing:
        op.create_table(
            'call_participants',
            sa.Column('id', sa.Integer, primary_key=True, autoincrement=True),
            sa.Column('call_id', sa.String, sa.ForeignKey('call_sessions.id'), nullable=False),
            sa.Column('user_id', sa.String, sa.ForeignKey('users.user_id'), nullable=False),
            sa.Column('joined_at', sa.String, nullable=False),
            sa.Column('left_at', sa.String),
            sa.Column('status', sa.String, nullable=False, server_default='invited'),
            sa.UniqueConstraint('call_id', 'user_id', name='uq_call_participant'),
        )
        op.create_index('ix_call_participants_call', 'call_participants', ['call_id', 'status'])
    if 'call_safety_events' not in existing:
        op.create_table(
            'call_safety_events',
            sa.Column('id', sa.Integer, primary_key=True, autoincrement=True),
            sa.Column('call_id', sa.String, sa.ForeignKey('call_sessions.id'), nullable=False),
            sa.Column('actor_user_id', sa.String, sa.ForeignKey('users.user_id'), nullable=False),
            sa.Column('target_user_id', sa.String, sa.ForeignKey('users.user_id'), nullable=False),
            sa.Column('action', sa.String, nullable=False),  # block | report
            sa.Column('reason', sa.Text),
            sa.Column('created_at', sa.String, nullable=False),
        )
        op.create_index('ix_call_safety_target', 'call_safety_events', ['target_user_id', 'action'])

def downgrade():
    if 'notifications' in set(sa.inspect(bind).get_table_names()):
        cols = {c['name'] for c in sa.inspect(bind).get_columns('notifications')}
        if 'call_id' in cols:
            op.drop_column('notifications', 'call_id')
    for name in ['call_safety_events', 'call_participants', 'call_sessions']:
        bind = op.get_bind()
        if name in set(sa.inspect(bind).get_table_names()):
            if name == 'call_participants':
                op.drop_index('ix_call_participants_call', table_name=name)
            if name == 'call_safety_events':
                op.drop_index('ix_call_safety_target', table_name=name)
            op.drop_table(name)
