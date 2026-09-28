import os, tempfile
os.environ.setdefault('ENVIRONMENT','development')
from lyceum_ai_engine.memory.level4 import bkt_update, retention_probability, record_attempt, journey, update_profile
import database

def test_bkt_moves_up_on_correct_and_down_on_wrong():
    p=0.4
    up=bkt_update(p,True); down=bkt_update(p,False)
    assert up>p and down<p

def test_retention_decays_with_time(monkeypatch):
    from datetime import datetime, timezone, timedelta
    ts=(datetime.now(timezone.utc)-timedelta(days=4)).isoformat()
    assert 0 < retention_probability(ts,8) < 1

def test_level4_tables_exist_after_init():
    database.init_db()
    names=set(database.inspect(database.engine).get_table_names())
    assert {'learner_skill_mastery','learner_error_patterns','learner_misconceptions','learner_memory_episodes','learner_profile_memory'} <= names

def test_record_attempt_persists_skill_error_and_episode():
    uid='level4-test-student'
    database.init_db()
    database.get_user_auth(uid)  # harmless lookup; persistence path is tested by metadata layer in integration environments
    r=record_attempt(uid,'physics.vectors.cross_product',False,42,'conceptual_flaw','student thinks cross product is scalar','Cross Product','Class11/Physics/Vectors')
    assert float(r['mastery']) < .5
    j=journey(uid)
    assert any(x['skill_key']=='physics.vectors.cross_product' for x in j['skills'])
    assert any(x['archetype']=='conceptual_flaw' for x in j['errors'])
    assert any(x['skill_key']=='physics.vectors.cross_product' for x in j['misconceptions'])

def test_profile_memory_update():
    uid='level4-profile-test'
    p=update_profile(uid,25,{'7':.8},{'analogy':.9},{'goal':'board_rank'},.3,.7)
    assert p['cognitive_minutes_threshold']==25
    assert p['goal']['goal']=='board_rank'
