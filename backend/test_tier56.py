from __future__ import annotations
import os, uuid, json
import pytest
os.environ.setdefault('ENVIRONMENT','test')
from sqlalchemy import create_engine, select
from database.core import metadata
from database.schema_core import users
from database.tier56 import contextual_audio_sessions, contextual_audio_events, exam_sprint_sessions, exam_sprint_tasks
import database
import services.contextual_audio as ca
import services.exam_sprint as es

def make_user(eng):
    uid='tier56-'+uuid.uuid4().hex[:12]
    with eng.begin() as c:
        cols={x.name for x in users.columns}
        vals={'user_id':uid,'email':uid+'@example.com','email_verified':0,'name':'Tier56','role':'student','password_hash':'x','salt':'s','created_at':'2026-09-11T00:00:00+00:00'}
        c.execute(users.insert().values(**{k:v for k,v in vals.items() if k in cols}))
    return uid

@pytest.fixture()
def db(monkeypatch,tmp_path):
    eng=create_engine('sqlite:///'+str(tmp_path/'db.sqlite'),connect_args={'check_same_thread':False})
    metadata.create_all(eng,tables=[users,contextual_audio_sessions,contextual_audio_events,exam_sprint_sessions,exam_sprint_tasks])
    import database.core as core
    monkeypatch.setattr(core,'engine',eng); monkeypatch.setattr(database,'engine',eng); monkeypatch.setattr(ca,'engine',eng); monkeypatch.setattr(es,'engine',eng)
    monkeypatch.setattr(ca,'generate_with_provider',lambda prompt: (_ for _ in ()).throw(RuntimeError('no provider')))
    monkeypatch.setattr(es,'_graph_evidence',lambda user_id,course_id: ([{'topic':'Integration','mastery':40,'accuracy':40,'attempts':5,'status':'gap','evidence':'personal_learning_graph'},{'topic':'Algebra','mastery':82,'accuracy':85,'attempts':8,'status':'mastered','evidence':'personal_learning_graph'}],{}))
    return eng

def test_contextual_overlay_preserves_terms(db):
    uid=make_user(db); s=ca.start_session(uid,'lecture-1','hi',region='india')
    out=ca.render_overlay(uid,s['id'],31.2,'Momentum is conserved in this collision.')
    assert any(t.lower()=='momentum' for t in out['technical_terms'])
    assert 'momentum' in out['overlay'].lower()
    assert out['verification']['passed']
    ev=ca.list_events(uid,s['id'])
    assert len(ev['events'])==1 and ev['events'][0]['at_seconds']==31.2

def test_exam_sprint_is_evidence_grounded_and_persistent(db):
    uid=make_user(db)
    out=es.start_sprint(uid,'Physics sprint',None,None,120,['Integration','Algebra'],{'topic_weights':{'Integration':2}})
    assert out['plan']
    assert any(x['topic']=='Integration' for x in out['evidence'])
    assert 'probability claims' in out['grounding'].lower()
    saved=es.get_sprint(uid,out['id']); assert saved['plan']
    task=saved['plan'][0]
    done=es.complete_task(uid,out['id'],task['id'])
    assert done['plan'][0]['status']=='completed'

def test_exam_sprint_no_fake_probability_without_data(db):
    uid=make_user(db)
    out=es.start_sprint(uid,'Sprint',None,None,60,['Chemistry'],{})
    assert 'probability' not in json.dumps(out['evidence']).lower()
