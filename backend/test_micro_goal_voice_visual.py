from __future__ import annotations
import json, os, tempfile, uuid
import pytest

os.environ.setdefault('DATABASE_URL','sqlite:///./tier34_test.db')
os.environ.setdefault('ENVIRONMENT','test')

from database.core import engine as core_engine, metadata
from database.schema_core import users
from database import init_db
from database.tier34 import micro_goal_sessions, micro_goal_awards, micro_goal_unlocks, voice_visual_sessions
import services.micro_goal_rewards as mgr
from services.micro_goal_rewards import start_micro_goal, tick_micro_goal, list_unlocks
import services.voice_visual_canvas as vvc
from services.voice_visual_canvas import start_voice_visual, apply_voice_visual_command, get_voice_visual

def make_user(engine):
    uid='tier34-test-user-'+uuid.uuid4().hex[:12]
    with engine.begin() as c:
        vals={'user_id':uid,'email':uid+'@example.com','email_verified':0,'name':'Tier 34 Test','role':'student','password_hash':'x','salt':'tier34-salt','created_at':'2026-09-11T00:00:00+00:00'}
        vals={k:v for k,v in vals.items() if k in [col.name for col in users.columns]}
        c.execute(users.insert().values(**vals))
    return uid

@pytest.fixture(scope='function')
def isolated_db(monkeypatch, tmp_path):
    from sqlalchemy import create_engine
    db_url='sqlite:///'+str(tmp_path/'tier34.db')
    eng=create_engine(db_url, connect_args={'check_same_thread':False})
    tables=[users,micro_goal_sessions,micro_goal_awards,micro_goal_unlocks,voice_visual_sessions]
    metadata.create_all(eng, tables=tables)
    import database, database.core as core, database.tier34 as dbt
    monkeypatch.setattr(core, 'engine', eng)
    monkeypatch.setattr(core, 'DATABASE_URL', db_url)
    monkeypatch.setattr(database, 'engine', eng)
    monkeypatch.setattr(dbt, 'engine', eng)
    monkeypatch.setattr(mgr, 'engine', eng)
    monkeypatch.setattr(vvc, 'engine', eng)
    monkeypatch.setattr(mgr, 'award_activity_xp', lambda user_id,xp,activity='activity': {'xp_gained':xp,'total_xp':xp,'activity':activity})
    return eng


def test_micro_goal_awards_once(isolated_db):
    uid=make_user(isolated_db)
    s=start_micro_goal(uid,30)
    r1=tick_micro_goal(uid,s['id'],900,0)
    r2=tick_micro_goal(uid,s['id'],1,0)
    assert r1['xp_awarded']==25
    assert r2['xp_awarded']==0
    assert r1['rewarded_blocks']==1
    assert any(x['code']=='focus_1' for x in list_unlocks(uid))


def test_voice_visual_flowchart_add_connect_explain(isolated_db):
    uid=make_user(isolated_db)
    s=start_voice_visual(uid,'Photosynthesis Visual','hi')
    r=apply_voice_visual_command(uid,s['id'],'draw a flowchart of sunlight -> chlorophyll -> glucose')
    assert len(r['scene']['nodes'])==3
    assert len(r['scene']['edges'])==2
    apply_voice_visual_command(uid,s['id'],'add a node called oxygen')
    apply_voice_visual_command(uid,s['id'],'connect chlorophyll to oxygen')
    out=apply_voice_visual_command(uid,s['id'],'explain photosynthesis in Hindi')
    assert out['scene']['equations']==[]
    assert out['scene']['explanations']
    saved=get_voice_visual(uid,s['id'])
    assert len(saved['history'])==4
