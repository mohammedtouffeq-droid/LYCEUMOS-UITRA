import sys, os, tempfile
sys.path.insert(0,'.')
from datetime import datetime, timezone, timedelta
from sqlalchemy import insert, delete
import database
from database.phase91012 import *
from database.schema_core import users, profiles

def setup_users():
    database.init_db(); student='__p912_student__'; admin='__p912_admin__'
    with database.engine.begin() as c:
        c.execute(delete(profiles).where(profiles.c.user_id==student))
        c.execute(delete(users).where(users.c.user_id.in_([student,admin])))
        c.execute(insert(users),[dict(user_id=student,email='p912s@x',name='P912 Student',role='student',password_hash='x',salt='x',created_at=datetime.now(timezone.utc).isoformat()),dict(user_id=admin,email='p912a@x',name='P912 Admin',role='platform_admin',password_hash='x',salt='x',created_at=datetime.now(timezone.utc).isoformat())])
        c.execute(insert(profiles).values(user_id=student,display_name='P912',education='Grade 10',institution='Lyceum',updated_at=datetime.now(timezone.utc).isoformat()))
    return student,admin

def test_report_secure_pdf_and_expiry_cleanup(tmp_path,monkeypatch):
    student,admin=setup_users(); monkeypatch.setenv('LYCEUM_MEDIA_ROOT',str(tmp_path))
    r=create_report(student,'progress'); assert r['status']=='ready' and r['sha256']
    tok,exp=issue_report_token(r['id'],1); assert consume_report_token(tok)
    # Token is intentionally single-use to reduce link replay risk.
    assert consume_report_token(tok) is None
    with database.engine.begin() as c: c.execute(update(report_jobs).where(report_jobs.c.id==r['id']).values(expires_at=(datetime.now(timezone.utc)-timedelta(minutes=1)).isoformat()))
    assert cleanup_expired_reports() == 1

def test_cohort_dynamic_membership_and_actions():
    student,admin=setup_users(); cid=create_cohort(admin,'Grade10', [{'field':'grade_level','op':'eq','value':10}]); result=evaluate_cohort(cid); assert result['member_count']==1 and student in result['user_ids']
    aid=set_cohort_action(cid,'notification',{'title':'Study','body':'Targeted plan'}); assert aid

def test_feature_flag_rollout_kill_switch_and_fallback():
    student,admin=setup_users(); create_flag(admin,'legacy_impl',enabled=True,percentage=100); create_flag(admin,'new_impl',enabled=True,percentage=100,fallback_key='legacy_impl')
    assert resolve_flag('new_impl',student)['effective_key']=='new_impl'
    assert update_flag('new_impl',kill_switch=True)
    assert resolve_flag('new_impl',student)['effective_key']=='legacy_impl'

def test_telemetry_snapshot_and_prometheus():
    record_telemetry('db_latency_ms',12); record_telemetry('db_retries',2); snap=telemetry_snapshot(); assert snap['db_latency_ms']['value']>=12
    from metrics import prometheus
    text=prometheus(); assert 'http_requests_total' in text and 'lyceum_dlq_depth' in text
