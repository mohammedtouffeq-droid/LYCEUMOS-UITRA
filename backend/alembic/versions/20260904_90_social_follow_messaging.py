"""Add follow-request state and keep DMs gated by mutual follows."""
from alembic import op
import sqlalchemy as sa

revision = '20260904_90'
down_revision = '20260904_80'
branch_labels = None
depends_on = None

def upgrade():
    bind = op.get_bind()
    existing = set(sa.inspect(bind).get_table_names())
    if 'follow_requests' not in existing:
        op.create_table(
            'follow_requests',
            sa.Column('id', sa.Integer, primary_key=True, autoincrement=True),
            sa.Column('sender_id', sa.String, sa.ForeignKey('users.user_id'), nullable=False),
            sa.Column('receiver_id', sa.String, sa.ForeignKey('users.user_id'), nullable=False),
            sa.Column('status', sa.String, nullable=False, server_default='pending'),
            sa.Column('created_at', sa.String, nullable=False),
            sa.Column('responded_at', sa.String),
            sa.UniqueConstraint('sender_id','receiver_id',name='uq_follow_request'),
        )
        op.create_index('ix_follow_requests_receiver_status','follow_requests',['receiver_id','status'])
        op.create_index('ix_follow_requests_sender_status','follow_requests',['sender_id','status'])

def downgrade():
    bind = op.get_bind()
    if 'follow_requests' in set(sa.inspect(bind).get_table_names()):
        op.drop_index('ix_follow_requests_sender_status', table_name='follow_requests')
        op.drop_index('ix_follow_requests_receiver_status', table_name='follow_requests')
        op.drop_table('follow_requests')
