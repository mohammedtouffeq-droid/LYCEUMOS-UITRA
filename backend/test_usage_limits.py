import os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
os.environ.setdefault('JWT_SECRET','test-usage-secret-2026')
os.environ.setdefault('ENVIRONMENT','test')

import database, auth

def setup_module():
    database.init_db()
    database.metadata.create_all(database.engine)
    # unique test users per process
    pwd,salt=auth.hash_password('not-used')
    database.create_user('usage-free','Free','student',pwd,salt,email='usage-free@example.com')
    database.create_user('usage-premium','Premium','student',pwd,salt,email='usage-premium@example.com')
    database.set_subscription('usage-premium','premium','active','test',database._now(),None)

def test_free_can_start_and_has_three_hour_daily_budget():
    r=database.start_learning_session('usage-free')
    assert r['ok'] is True
    u=database.get_learning_usage('usage-free')
    assert u['daily_limit_seconds']==10800
    assert u['max_continuous_seconds']==3600
    assert u['max_sessions']==4

def test_free_feature_policy_is_not_locked_by_feature_flag():
    e=database.get_entitlement('usage-free')
    assert e['premium'] is False

def test_premium_is_unlimited():
    e=database.get_entitlement('usage-premium')
    assert e['premium'] is True

def test_admin_email_allowlist_is_environment_controlled():
    from routers import entitlements
    original=set(entitlements.ADMIN_EMAILS)
    try:
        entitlements.ADMIN_EMAILS={'verified-admin@example.com'}
        assert entitlements.is_admin({'role':'student','email':'verified-admin@example.com','email_verified':1}) is True
        assert entitlements.is_admin({'role':'student','email':'unlisted@example.com','email_verified':1}) is False
    finally:
        entitlements.ADMIN_EMAILS=original

def test_four_sessions_are_the_daily_cap():
    uid='usage-four'
    pwd,salt=auth.hash_password('x')
    database.create_user(uid,'Four','student',pwd,salt,email='usage-four@example.com')
    for _ in range(4):
        r=database.start_learning_session(uid)
        assert r['ok']
        database.stop_learning_session(uid,r['session_id'])
        # move the last ended session back more than 3 hours so the next session is eligible
        from sqlalchemy import update
        from datetime import datetime, timedelta, timezone
        old=(datetime.now(timezone.utc)-timedelta(hours=4)).isoformat()
        with database.engine.begin() as conn:
            conn.execute(update(database.learning_usage_sessions).where(database.learning_usage_sessions.c.user_id==uid).values(ended_at=old,last_seen_at=old))
    try:
        database.start_learning_session(uid)
        assert False, '5th session should be rejected'
    except ValueError as exc:
        assert '4 learning sessions' in str(exc)

def test_one_hour_continuous_session_ends_and_sets_cooldown():
    uid='usage-hour'
    pwd,salt=auth.hash_password('x')
    database.create_user(uid,'Hour','student',pwd,salt,email='usage-hour@example.com')
    r=database.start_learning_session(uid); sid=r['session_id']
    from sqlalchemy import update
    from datetime import datetime, timedelta, timezone
    old=(datetime.now(timezone.utc)-timedelta(seconds=10)).isoformat()
    with database.engine.begin() as conn:
        conn.execute(update(database.learning_usage_sessions).where(database.learning_usage_sessions.c.id==sid).values(used_seconds=3595,last_seen_at=old))
    h=database.heartbeat_learning_session(uid,sid)
    assert h['active'] is False
    u=database.get_learning_usage(uid)
    assert u['used_seconds'] >= 3600
    assert u['cooldown_until'] is not None
