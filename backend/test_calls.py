import os, sys
import pytest
sys.path.insert(0, os.path.dirname(__file__))

def _fresh_db(tmp_path, monkeypatch):
    db_path=tmp_path/'calls.db'; monkeypatch.setenv('DATABASE_URL',f'sqlite:///{db_path}')
    import importlib, database, sys
    importlib.reload(database)
    from sqlalchemy import create_engine
    eng=create_engine(f'sqlite:///{db_path}',pool_pre_ping=True); database.engine=eng
    for name,mod in list(sys.modules.items()):
        if name.startswith('database.') and hasattr(mod,'engine'): mod.engine=eng
    database.init_db(); return database

def _seed(db,*uids):
    for uid in uids: db.create_user(uid,uid.title(),'student','hash','salt')

def _connect(db,a,b):
    db.add_social_edge(a,b,'follow'); db.add_social_edge(b,a,'follow')

def test_direct_call_requires_mutual_follow_and_is_scoped(tmp_path,monkeypatch):
    db=_fresh_db(tmp_path,monkeypatch); _seed(db,'alice','bob','eve')
    with pytest.raises(ValueError,match='both learners follow'):
        db.create_direct_call('alice','bob')
    _connect(db,'alice','bob')
    call_id=db.create_direct_call('alice','bob')
    assert db.get_call(call_id)['max_participants']==2
    assert {p['user_id'] for p in db.list_call_participants(call_id)}=={'alice','bob'}
    with pytest.raises(ValueError,match='restricted'):
        db.join_call('eve',call_id)

def test_report_closes_call_and_blocks_future_calls(tmp_path,monkeypatch):
    db=_fresh_db(tmp_path,monkeypatch); _seed(db,'alice','bob')
    _connect(db,'alice','bob')
    call_id=db.create_direct_call('alice','bob')
    assert db.call_safety_action('alice',call_id,'bob','report','harassment')
    assert db.get_call(call_id)['status']=='ended'
    assert 'bob' in db.blocked_user_ids('alice')
    with pytest.raises(ValueError,match='blocked'):
        db.create_direct_call('alice','bob')
