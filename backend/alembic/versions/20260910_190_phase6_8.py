"""Phase 6-8: intelligent bookmarks, teacher AI analysis, support and SMS."""
from alembic import op
import sqlalchemy as sa
revision='20260910_190'; down_revision='20260910_182'; branch_labels=None; depends_on=None

def _tables(): return set(sa.inspect(op.get_bind()).get_table_names())
def upgrade():
    b=op.get_bind(); t=_tables()
    defs=[
    ('bookmark_intelligence',[sa.Column('id',sa.Integer,primary_key=True),sa.Column('bookmark_id',sa.Integer,sa.ForeignKey('learning_bookmarks.id'),nullable=False,unique=True),sa.Column('user_id',sa.String,sa.ForeignKey('users.user_id'),nullable=False),sa.Column('entity_type',sa.String(40),nullable=False),sa.Column('entity_id',sa.String(255),nullable=False),sa.Column('timestamp_seconds',sa.Integer),sa.Column('timestamp_label',sa.String(32)),sa.Column('transcript_segment',sa.Text),sa.Column('lesson_id',sa.Integer,sa.ForeignKey('notes.id')),sa.Column('topic',sa.String(300)),sa.Column('personal_note',sa.Text),sa.Column('tags_json',sa.Text,nullable=False,server_default='[]'),sa.Column('review_item_id',sa.Integer),sa.Column('created_at',sa.String,nullable=False),sa.Column('updated_at',sa.String,nullable=False)]),
    ('bookmark_actions',[sa.Column('id',sa.Integer,primary_key=True),sa.Column('bookmark_id',sa.Integer,sa.ForeignKey('learning_bookmarks.id'),nullable=False),sa.Column('user_id',sa.String,sa.ForeignKey('users.user_id'),nullable=False),sa.Column('action',sa.String(40),nullable=False),sa.Column('metadata_json',sa.Text,nullable=False,server_default='{}'),sa.Column('created_at',sa.String,nullable=False)]),
    ('submission_ai_analysis',[sa.Column('id',sa.Integer,primary_key=True),sa.Column('submission_id',sa.Integer,sa.ForeignKey('assignment_submissions.id'),nullable=False),sa.Column('teacher_id',sa.String,sa.ForeignKey('users.user_id'),nullable=False),sa.Column('extracted_text',sa.Text,nullable=False,server_default=''),sa.Column('ai_generated_signal',sa.Float,nullable=False,server_default='0'),sa.Column('ai_signal_reasons_json',sa.Text,nullable=False,server_default='[]'),sa.Column('content_hash',sa.String(64),nullable=False),sa.Column('created_at',sa.String,nullable=False)]),
    ('support_tickets',[sa.Column('id',sa.Integer,primary_key=True),sa.Column('requester_id',sa.String,sa.ForeignKey('users.user_id'),nullable=False),sa.Column('category',sa.String(60),nullable=False),sa.Column('priority',sa.String(20),nullable=False,server_default='normal'),sa.Column('subject',sa.String(200),nullable=False),sa.Column('status',sa.String(30),nullable=False,server_default='open'),sa.Column('assigned_admin_id',sa.String,sa.ForeignKey('users.user_id')),sa.Column('resolution',sa.Text),sa.Column('created_at',sa.String,nullable=False),sa.Column('updated_at',sa.String,nullable=False),sa.Column('resolved_at',sa.String)]),
    ('support_messages',[sa.Column('id',sa.Integer,primary_key=True),sa.Column('ticket_id',sa.Integer,sa.ForeignKey('support_tickets.id'),nullable=False),sa.Column('sender_id',sa.String,sa.ForeignKey('users.user_id'),nullable=False),sa.Column('body',sa.Text,nullable=False),sa.Column('attachment_json',sa.Text,nullable=False,server_default='{}'),sa.Column('created_at',sa.String,nullable=False)]),
    ('support_attachments',[sa.Column('id',sa.Integer,primary_key=True),sa.Column('ticket_id',sa.Integer,sa.ForeignKey('support_tickets.id'),nullable=False),sa.Column('message_id',sa.Integer,sa.ForeignKey('support_messages.id'),nullable=False),sa.Column('filename',sa.String(255),nullable=False),sa.Column('storage_key',sa.String(500),nullable=False),sa.Column('content_type',sa.String(150)),sa.Column('size_bytes',sa.Integer,nullable=False,server_default='0'),sa.Column('sha256',sa.String(64),nullable=False),sa.Column('created_at',sa.String,nullable=False)]),
    ('sms_deliveries',[sa.Column('id',sa.Integer,primary_key=True),sa.Column('user_id',sa.String,sa.ForeignKey('users.user_id')),sa.Column('phone_e164',sa.String(32),nullable=False),sa.Column('template',sa.String(80),nullable=False),sa.Column('body',sa.Text,nullable=False),sa.Column('provider',sa.String(40),nullable=False),sa.Column('status',sa.String(30),nullable=False,server_default='queued'),sa.Column('provider_message_id',sa.String(255)),sa.Column('attempts',sa.Integer,nullable=False,server_default='0'),sa.Column('last_error',sa.Text),sa.Column('created_at',sa.String,nullable=False),sa.Column('updated_at',sa.String,nullable=False)])]
    for name,cols in defs:
        if name not in t: op.create_table(name,*cols)
    idx=[('ix_bookmark_intelligence_user','bookmark_intelligence',['user_id','updated_at']),('ix_submission_ai_analysis_submission','submission_ai_analysis',['submission_id','created_at']),('ix_support_tickets_requester','support_tickets',['requester_id','updated_at']),('ix_support_tickets_queue','support_tickets',['status','priority','updated_at']),('ix_support_attachments_message','support_attachments',['message_id']),('ix_support_messages_ticket','support_messages',['ticket_id','created_at']),('ix_sms_delivery_status','sms_deliveries',['status','updated_at'])]
    for n,tn,cs in idx:
        if tn in t:
            existing = {i['name'] for i in sa.inspect(b).get_indexes(tn)}
            if n not in existing:
                op.create_index(n, tn, cs)

def downgrade():
    for n in ['sms_deliveries','support_attachments','support_messages','support_tickets','submission_ai_analysis','bookmark_actions','bookmark_intelligence']:
        if n in _tables(): op.drop_table(n)
