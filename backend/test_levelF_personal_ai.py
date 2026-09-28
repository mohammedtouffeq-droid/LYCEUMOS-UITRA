import os,sys,uuid
sys.path.insert(0,os.path.dirname(__file__))
os.environ['ENVIRONMENT']='development'
import database
from lyceum_ai_engine.personal_ai import set_profile,observe_style,style_profile,cognitive_load,personal_context,build_prompt_addendum

def _student():
    sid='lf-'+uuid.uuid4().hex[:10]
    database.init_db()
    with database.engine.begin() as c: c.execute(database.users.insert().values(user_id=sid,email=None,email_verified=0,name='Level F Test',role='student',password_hash='x',salt='x',created_at='now'))
    return sid

def test_profile_and_style():
    sid=_student(); p=set_profile(sid,preferred_name='Ahmed',language='en',metadata={'x':1}); assert p['preferred_name']=='Ahmed'
    observe_style(sid,'analogy'); observe_style(sid,'analogy'); observe_style(sid,'proof',.2)
    assert style_profile(sid)['preferred']=='analogy'
    ctx=personal_context(sid); assert ctx['student_profile']['preferred_name']=='Ahmed'
    assert 'Ahmed' in build_prompt_addendum(sid)

def test_empty_load_is_unknown():
    assert cognitive_load(_student())['level']=='unknown'
