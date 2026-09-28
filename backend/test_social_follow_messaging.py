import os, sys
from datetime import datetime, timezone
import pytest

sys.path.insert(0, os.path.dirname(__file__))

def _fresh_db(tmp_path, monkeypatch):
    db_path = tmp_path / 'social.db'
    monkeypatch.setenv('DATABASE_URL', f'sqlite:///{db_path}')
    import importlib, database
    importlib.reload(database)
    database.init_db()
    return database


def _seed(db, *uids):
    for uid in uids:
        db.create_user(uid, uid.title(), 'student', 'hash', 'salt')

def test_follow_request_notification_accept_and_mutual_dm(tmp_path, monkeypatch):
    db = _fresh_db(tmp_path, monkeypatch)
    _seed(db, 'alice', 'bob')

    req = db.send_follow_request('alice', 'bob')
    assert req['status'] == 'pending'
    assert db.social_snapshot('alice')['following'] == []
    assert db.social_snapshot('bob')['follow_requests_incoming'][0]['sender_id'] == 'alice'
    assert db.list_notifications('bob', unread_only=True)[0]['kind'] == 'follow_request'

    with pytest.raises(ValueError, match='only after both learners'):
        db.send_dm('alice', 'bob', 'hello')

    assert db.respond_follow_request('bob', req['id'], 'accepted') is True
    assert db.social_snapshot('alice')['connected'] == ['bob']
    assert db.social_snapshot('bob')['connected'] == ['alice']

    mid = db.send_dm('alice', 'bob', 'hello')
    assert mid > 0
    assert db.list_dms('bob', 'alice')[0]['body'] == 'hello'
    assert db.list_notifications('bob', unread_only=True)[0]['kind'] == 'message'

def test_reverse_request_auto_connects(tmp_path, monkeypatch):
    db = _fresh_db(tmp_path, monkeypatch)
    _seed(db, 'carol', 'dave')
    first = db.send_follow_request('carol', 'dave')
    assert first['status'] == 'pending'
    second = db.send_follow_request('dave', 'carol')
    assert second['status'] == 'connected'
    assert set(db.social_snapshot('carol')['connected']) == {'dave'}
    assert set(db.social_snapshot('dave')['connected']) == {'carol'}
