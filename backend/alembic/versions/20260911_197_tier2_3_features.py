from alembic import op
import sqlalchemy as sa
revision='20260911_197'; down_revision='20260910_196'; branch_labels=None; depends_on=None

def table(name,cols,indexes=()):
    b=op.get_bind(); insp=sa.inspect(b)
    if name not in insp.get_table_names(): op.create_table(name,*cols)
    insp=sa.inspect(b)
    existing={i['name'] for i in insp.get_indexes(name)}
    for n,c,u in indexes:
        if n not in existing: op.create_index(n,name,c,unique=u)

def upgrade():
    U=sa.String()
    table('tier23_micro_pause_events',[sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',U,sa.ForeignKey('users.user_id'),nullable=False),sa.Column('media_id',U),sa.Column('at_seconds',sa.Float(),nullable=False),sa.Column('topic',sa.String(255)),sa.Column('complexity',sa.Float(),nullable=False),sa.Column('question',sa.Text(),nullable=False),sa.Column('status',sa.String(30),nullable=False,server_default='pending'),sa.Column('created_at',U,nullable=False)], [('ix_tier23_micro_pause_user_time',['user_id','created_at'],False)])
    table('tier23_playground_artifacts',[sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',U,sa.ForeignKey('users.user_id'),nullable=False),sa.Column('kind',sa.String(20),nullable=False),sa.Column('title',sa.String(255)),sa.Column('source_text',sa.Text(),nullable=False),sa.Column('language',sa.String(40)),sa.Column('artifact_json',sa.Text(),nullable=False),sa.Column('created_at',U,nullable=False)])
    table('tier23_debate_sessions',[sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',U,sa.ForeignKey('users.user_id'),nullable=False),sa.Column('topic',sa.String(255),nullable=False),sa.Column('side',sa.String(20),nullable=False),sa.Column('status',sa.String(30),nullable=False),sa.Column('turns_json',sa.Text(),nullable=False),sa.Column('created_at',U,nullable=False),sa.Column('updated_at',U,nullable=False)], [('ix_tier23_debate_user_status',['user_id','status'],False)])
    table('tier23_reverse_pomodoros',[sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',U,sa.ForeignKey('users.user_id'),nullable=False),sa.Column('planned_minutes',sa.Integer(),nullable=False),sa.Column('remaining_seconds',sa.Integer(),nullable=False),sa.Column('points',sa.Integer(),nullable=False),sa.Column('status',sa.String(30),nullable=False),sa.Column('started_at',U),sa.Column('updated_at',U,nullable=False)])
    table('tier23_ghost_duels',[sa.Column('id',sa.Integer(),primary_key=True),sa.Column('owner_id',U,sa.ForeignKey('users.user_id'),nullable=False),sa.Column('friend_id',U,sa.ForeignKey('users.user_id')),sa.Column('topic',sa.String(255),nullable=False),sa.Column('attempt_snapshot_json',sa.Text(),nullable=False),sa.Column('status',sa.String(30),nullable=False,server_default='active'),sa.Column('created_at',U,nullable=False)])
    table('tier23_sr_widgets',[sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',U,sa.ForeignKey('users.user_id'),nullable=False),sa.Column('item_id',sa.String(255),nullable=False),sa.Column('prompt',sa.Text(),nullable=False),sa.Column('answer',sa.Text(),nullable=False),sa.Column('due_at',U,nullable=False),sa.Column('enabled',sa.Boolean(),nullable=False,server_default=sa.true()),sa.Column('created_at',U,nullable=False)], [('ix_tier23_widget_user_due',['user_id','due_at'],False)])
    table('tier23_comic_jobs',[sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',U,sa.ForeignKey('users.user_id'),nullable=False),sa.Column('topic',sa.String(255),nullable=False),sa.Column('attempts',sa.Integer(),nullable=False,server_default='0'),sa.Column('prompt_json',sa.Text(),nullable=False),sa.Column('status',sa.String(30),nullable=False),sa.Column('artifact_url',sa.String(500)),sa.Column('created_at',U,nullable=False),sa.Column('completed_at',U)])
    table('tier23_confusion_events',[sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',U,sa.ForeignKey('users.user_id'),nullable=False),sa.Column('signal_json',sa.Text(),nullable=False),sa.Column('score',sa.Float(),nullable=False),sa.Column('action',sa.String(80),nullable=False),sa.Column('created_at',U,nullable=False)], [('ix_tier23_confusion_user_time',['user_id','created_at'],False)])
    table('tier23_whisper_sessions',[sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',U,sa.ForeignKey('users.user_id'),nullable=False),sa.Column('detected',sa.Boolean(),nullable=False),sa.Column('confidence',sa.Float(),nullable=False),sa.Column('target_speed',sa.Float(),nullable=False),sa.Column('target_gain_db',sa.Float(),nullable=False),sa.Column('target_style',sa.String(40),nullable=False),sa.Column('created_at',U,nullable=False),sa.Column('ended_at',U)])

def downgrade():
    b=op.get_bind(); insp=sa.inspect(b)
    for n in ['tier23_whisper_sessions','tier23_confusion_events','tier23_comic_jobs','tier23_sr_widgets','tier23_ghost_duels','tier23_reverse_pomodoros','tier23_debate_sessions','tier23_playground_artifacts','tier23_micro_pause_events']:
        if n in insp.get_table_names(): op.drop_table(n)
