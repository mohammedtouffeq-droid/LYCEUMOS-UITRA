from alembic import op
import sqlalchemy as sa
revision='20260911_201'; down_revision='20260911_200'; branch_labels=None; depends_on=None

def upgrade():
    b=op.get_bind(); insp=sa.inspect(b); tables=set(insp.get_table_names())
    if 'tier5_contextual_audio_sessions' not in tables:
        op.create_table('tier5_contextual_audio_sessions',sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('media_id',sa.String(255),nullable=False),sa.Column('target_language',sa.String(32),nullable=False),sa.Column('locale',sa.String(32)),sa.Column('region',sa.String(64),nullable=False,server_default='india'),sa.Column('style',sa.String(64),nullable=False,server_default='natural-code-switching'),sa.Column('source_title',sa.String(255)),sa.Column('status',sa.String(30),nullable=False,server_default='active'),sa.Column('created_at',sa.String(),nullable=False),sa.Column('updated_at',sa.String(),nullable=False))
    if 'tier5_contextual_audio_events' not in tables:
        op.create_table('tier5_contextual_audio_events',sa.Column('id',sa.Integer(),primary_key=True),sa.Column('session_id',sa.Integer(),sa.ForeignKey('tier5_contextual_audio_sessions.id'),nullable=False),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('at_seconds',sa.Float(),nullable=False),sa.Column('source_text',sa.Text(),nullable=False),sa.Column('overlay_text',sa.Text(),nullable=False),sa.Column('technical_terms_json',sa.Text(),nullable=False,server_default='[]'),sa.Column('local_analogy',sa.Text()),sa.Column('provider',sa.String(40),nullable=False),sa.Column('verification_json',sa.Text(),nullable=False,server_default='{}'),sa.Column('created_at',sa.String(),nullable=False))
    for name,table,cols,unique in [('ix_tier5_audio_user_media','tier5_contextual_audio_sessions',['user_id','media_id'],False),('ix_tier5_audio_events_session_time','tier5_contextual_audio_events',['session_id','at_seconds'],False)]:
        if name not in {i['name'] for i in sa.inspect(b).get_indexes(table)}: op.create_index(name,table,cols,unique=unique)

def downgrade():
    b=op.get_bind(); insp=sa.inspect(b); 
    for table in ['tier5_contextual_audio_events','tier5_contextual_audio_sessions']:
        if table in set(insp.get_table_names()): op.drop_table(table)
