"""Regression tests for V23 Phase 1 + Phase 2 hardening."""
import importlib, sqlite3
from sqlalchemy import create_engine


def _fresh(tmp_path, monkeypatch):
    monkeypatch.setenv('DATABASE_URL', f'sqlite:///{tmp_path}/phase12.db')
    monkeypatch.setenv('ENVIRONMENT','development')
    import database, database.core as core
    fresh_engine=create_engine(f'sqlite:///{tmp_path}/phase12.db',pool_pre_ping=True)
    core.engine=fresh_engine; core.DATABASE_URL=f'sqlite:///{tmp_path}/phase12.db'
    database.engine=fresh_engine
    for name,mod in list(__import__('sys').modules.items()):
        if name.startswith('database.') and hasattr(mod,'engine'):
            mod.engine=fresh_engine
    database.init_db()
    return database


def test_phase1_idempotency_and_dlq(tmp_path, monkeypatch):
    db=_fresh(tmp_path, monkeypatch)
    from database.phase1_hardening import make_idempotency_key, complete_idempotency_key, enqueue_dead_letter, list_dead_letters
    first=make_idempotency_key('abc','test','hash1'); assert first['status']=='processing'
    complete_idempotency_key('abc','test',{'ok':True})
    assert make_idempotency_key('abc','test','hash1')['status']=='completed'
    enqueue_dead_letter('job-1','test','demo',{'x':1},5,5,'failure')
    row=list_dead_letters()[0]; assert row['status']=='dead' and row['attempts']==5


def test_phase2_session_metadata_export_and_append_only_audit(tmp_path, monkeypatch):
    db=_fresh(tmp_path, monkeypatch)
    import auth
    pw,salt=auth.hash_password('StrongPass123!')
    assert db.create_user('p2','Phase 2','student',pw,salt,'p2@example.com')
    db.register_security_session('p2','jti-1','127.0.0.1','Mozilla/5.0 Chrome Windows',None)
    session=db.list_sessions_enriched('p2','jti-1')[0]
    assert session['browser']=='Chrome' and session['os']=='Windows' and session['is_current'] is True
    payload=db.export_user_data_complete('p2'); aid,_=db.create_privacy_artifact('p2',payload)
    assert db.get_privacy_artifact('p2',aid)['status']=='completed'
    db.audit('p2','test_audit','test',metadata_json='{}')
    assert db.verify_audit_chain()['valid'] is True
    assert db.delete_account_data('p2',retain_audit=True)['deleted']; assert db.get_user_auth('p2') is None
    con=db.engine.raw_connection()
    assert [r[0] for r in con.execute("select action from platform_audit where action='test_audit'")] == ['test_audit']
    row=con.execute('select id from platform_audit limit 1').fetchone()[0]
    triggers=con.execute("select name from sqlite_master where type='trigger' and name like 'platform_audit%'").fetchall()
    if triggers:
        for statement in (f'update platform_audit set action=action where id={row}', f'delete from platform_audit where id={row}'):
            try: con.execute(statement); con.commit(); assert False, 'append-only audit mutation was allowed'
            except sqlite3.DatabaseError: con.rollback()
    con.close()
