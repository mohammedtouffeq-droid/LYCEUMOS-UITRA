"""global routing, localization, privacy, billing, offline and BCI foundation."""
from alembic import op
import sqlalchemy as sa
revision = "20260827_40"
down_revision = "20260827_30"
branch_labels = None
depends_on = None

def _create(bind,name,cols):
    if name not in sa.inspect(bind).get_table_names(): op.create_table(name,*cols)

def upgrade():
    b=op.get_bind()
    _create(b,'region_residency',[sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),primary_key=True),sa.Column('country_code',sa.String(),nullable=False,server_default=''),sa.Column('data_region',sa.String(),nullable=False,server_default='ap-south-1'),sa.Column('processing_region',sa.String(),nullable=False,server_default='ap-south-1'),sa.Column('updated_at',sa.String(),nullable=False)])
    _create(b,'translation_cache',[sa.Column('cache_key',sa.String(),primary_key=True),sa.Column('source_text',sa.Text(),nullable=False),sa.Column('translated_text',sa.Text(),nullable=False),sa.Column('source_language',sa.String(),nullable=False),sa.Column('target_language',sa.String(),nullable=False),sa.Column('created_at',sa.String(),nullable=False)])
    _create(b,'privacy_consents',[sa.Column('id',sa.Integer(),primary_key=True,autoincrement=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('consent_type',sa.String(),nullable=False),sa.Column('granted',sa.Integer(),nullable=False),sa.Column('policy_version',sa.String(),nullable=False),sa.Column('source',sa.String(),nullable=False),sa.Column('created_at',sa.String(),nullable=False)])
    _create(b,'privacy_requests',[sa.Column('id',sa.Integer(),primary_key=True,autoincrement=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('request_type',sa.String(),nullable=False),sa.Column('status',sa.String(),nullable=False,server_default='received'),sa.Column('details_json',sa.Text(),nullable=False,server_default='{}'),sa.Column('created_at',sa.String(),nullable=False),sa.Column('completed_at',sa.String())])
    _create(b,'bci_consents',[sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),primary_key=True),sa.Column('enabled',sa.Integer(),nullable=False,server_default='0'),sa.Column('policy_version',sa.String(),nullable=False,server_default='2026-08-27'),sa.Column('updated_at',sa.String(),nullable=False)])
    _create(b,'bci_signals',[sa.Column('id',sa.Integer(),primary_key=True,autoincrement=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('metric',sa.String(),nullable=False),sa.Column('value',sa.String(),nullable=False),sa.Column('source',sa.String(),nullable=False,server_default='external-bci'),sa.Column('created_at',sa.String(),nullable=False)])

def downgrade():
    for t in ['bci_signals','bci_consents','privacy_requests','privacy_consents','translation_cache','region_residency']:
        op.drop_table(t)
