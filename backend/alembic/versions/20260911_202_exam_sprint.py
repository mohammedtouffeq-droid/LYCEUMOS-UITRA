from alembic import op
import sqlalchemy as sa
revision='20260911_202'; down_revision='20260911_201'; branch_labels=None; depends_on=None

def upgrade():
    b=op.get_bind(); insp=sa.inspect(b); tables=set(insp.get_table_names())
    if 'tier6_exam_sprint_sessions' not in tables:
        op.create_table('tier6_exam_sprint_sessions',sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('course_id',sa.Integer(),sa.ForeignKey('courses.id')),sa.Column('title',sa.String(255),nullable=False),sa.Column('exam_at',sa.String()),sa.Column('available_minutes',sa.Integer(),nullable=False),sa.Column('requested_minutes',sa.Integer()),sa.Column('syllabus_json',sa.Text(),nullable=False,server_default='[]'),sa.Column('exam_pattern_json',sa.Text(),nullable=False,server_default='{}'),sa.Column('evidence_json',sa.Text(),nullable=False,server_default='[]'),sa.Column('plan_json',sa.Text(),nullable=False,server_default='[]'),sa.Column('status',sa.String(30),nullable=False,server_default='active'),sa.Column('created_at',sa.String(),nullable=False),sa.Column('updated_at',sa.String(),nullable=False),sa.Column('completed_at',sa.String()))
    if 'tier6_exam_sprint_tasks' not in tables:
        op.create_table('tier6_exam_sprint_tasks',sa.Column('id',sa.Integer(),primary_key=True),sa.Column('session_id',sa.Integer(),sa.ForeignKey('tier6_exam_sprint_sessions.id'),nullable=False),sa.Column('position',sa.Integer(),nullable=False),sa.Column('start_offset_min',sa.Integer(),nullable=False),sa.Column('duration_min',sa.Integer(),nullable=False),sa.Column('kind',sa.String(40),nullable=False),sa.Column('topic',sa.String(255),nullable=False),sa.Column('reason',sa.Text(),nullable=False),sa.Column('evidence_json',sa.Text(),nullable=False,server_default='[]'),sa.Column('priority_score',sa.Float(),nullable=False),sa.Column('status',sa.String(30),nullable=False,server_default='pending'),sa.Column('completed_at',sa.String()))
    for name,table,cols,unique in [('ix_tier6_sprint_user_status','tier6_exam_sprint_sessions',['user_id','status'],False),('ix_tier6_sprint_task_session_pos','tier6_exam_sprint_tasks',['session_id','position'],True)]:
        if name not in {i['name'] for i in sa.inspect(b).get_indexes(table)}: op.create_index(name,table,cols,unique=unique)

def downgrade():
    b=op.get_bind(); insp=sa.inspect(b); 
    for table in ['tier6_exam_sprint_tasks','tier6_exam_sprint_sessions']:
        if table in set(insp.get_table_names()): op.drop_table(table)
