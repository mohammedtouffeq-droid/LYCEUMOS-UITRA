from alembic import op
import sqlalchemy as sa
revision='20260911_200'; down_revision='20260911_199'; branch_labels=None; depends_on=None

def upgrade():
    b=op.get_bind(); insp=sa.inspect(b); tables=set(insp.get_table_names())
    if 'tier4_micro_goal_sessions' not in tables:
        op.create_table('tier4_micro_goal_sessions',
            sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),
            sa.Column('planned_minutes',sa.Integer(),nullable=False),sa.Column('focused_seconds',sa.Integer(),nullable=False,server_default='0'),
            sa.Column('distraction_seconds',sa.Integer(),nullable=False,server_default='0'),sa.Column('rewarded_blocks',sa.Integer(),nullable=False,server_default='0'),
            sa.Column('reward_points',sa.Integer(),nullable=False,server_default='0'),sa.Column('milestones_json',sa.Text(),nullable=False,server_default='[]'),
            sa.Column('status',sa.String(30),nullable=False,server_default='active'),sa.Column('started_at',sa.String(),nullable=False),sa.Column('updated_at',sa.String(),nullable=False),sa.Column('completed_at',sa.String()))
    if 'tier4_micro_goal_awards' not in tables:
        op.create_table('tier4_micro_goal_awards',
            sa.Column('id',sa.Integer(),primary_key=True),sa.Column('session_id',sa.Integer(),sa.ForeignKey('tier4_micro_goal_sessions.id'),nullable=False),
            sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('block_number',sa.Integer(),nullable=False),sa.Column('xp_awarded',sa.Integer(),nullable=False),sa.Column('created_at',sa.String(),nullable=False))
    if 'tier4_micro_goal_unlocks' not in tables:
        op.create_table('tier4_micro_goal_unlocks',
            sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('reward_code',sa.String(100),nullable=False),
            sa.Column('reward_type',sa.String(40),nullable=False),sa.Column('label',sa.String(255),nullable=False),sa.Column('metadata_json',sa.Text(),nullable=False),sa.Column('unlocked_at',sa.String(),nullable=False))
    if 'tier4_voice_visual_sessions' not in tables:
        op.create_table('tier4_voice_visual_sessions',sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),
            sa.Column('title',sa.String(255),nullable=False),sa.Column('language',sa.String(32),nullable=False,server_default='en'),sa.Column('scene_json',sa.Text(),nullable=False),
            sa.Column('command_history_json',sa.Text(),nullable=False,server_default='[]'),sa.Column('status',sa.String(30),nullable=False,server_default='active'),sa.Column('created_at',sa.String(),nullable=False),sa.Column('updated_at',sa.String(),nullable=False))
    # Idempotent indexes
    for name,table,cols,unique in [
        ('ix_tier4_micro_goal_user_status','tier4_micro_goal_sessions',['user_id','status'],False),
        ('ix_tier4_micro_award_session_block','tier4_micro_goal_awards',['session_id','block_number'],True),
        ('ix_tier4_micro_unlock_user','tier4_micro_goal_unlocks',['user_id','reward_code'],True),
        ('ix_tier4_voice_visual_user','tier4_voice_visual_sessions',['user_id','updated_at'],False)]:
        if name not in {i['name'] for i in sa.inspect(b).get_indexes(table)}: op.create_index(name,table,cols,unique=unique)

def downgrade():
    b=op.get_bind(); insp=sa.inspect(b); tables=set(insp.get_table_names())
    for table in ['tier4_voice_visual_sessions','tier4_micro_goal_unlocks','tier4_micro_goal_awards','tier4_micro_goal_sessions']:
        if table in tables: op.drop_table(table)
