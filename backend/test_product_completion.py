import os
os.environ.setdefault('JWT_SECRET','product-completion-test-'+'x'*40)
from fastapi.testclient import TestClient
import pytest
from main import app
from deps import get_current_user

ST={'user_id':'pc-student','role':'student'}
TE={'user_id':'pc-teacher','role':'teacher'}
PA={'user_id':'pc-parent','role':'parent'}
IA={'user_id':'pc-admin','role':'institution_admin'}

@pytest.fixture(autouse=True)
def overrides():
    yield
    app.dependency_overrides.clear()

def client(user):
    app.dependency_overrides[get_current_user]=lambda:user
    return TestClient(app)

def test_practice_adaptive_and_challenges():
    with client(ST) as c:
        r=c.post('/api/product/practice/plan',json={'topic':'algebra','difficulty':'adaptive','count':8,'mode':'weakness'})
        assert r.status_code==200 and r.json()['workflow'][-1]=='schedule review'
        r=c.post('/api/product/practice/challenge',json={'action':'create','payload':{'topic':'algebra','count':10}})
        assert r.status_code==200 and r.json()['id']

def test_gamification_and_collaboration():
    with client(ST) as c:
        assert c.get('/api/product/gamification/quests').status_code==200
        assert c.post('/api/product/gamification/action',json={'action':'daily-challenge'}).status_code==200
        team=c.post('/api/product/gamification/teams',json={'action':'create','payload':{'name':'Alpha'}})
        assert team.status_code==200 and team.json()['teams']
        com=c.post('/api/product/collaboration/community',json={'name':'Algebra Club','topic':'algebra','visibility':'public'})
        assert com.status_code==200
        pr=c.post('/api/product/collaboration/project',json={'title':'Math Build','description':'shared','members':[]})
        assert pr.status_code==200
        pid=pr.json()['id']
        assert c.post(f'/api/product/collaboration/project/{pid}/action',json={'action':'task','payload':{'title':'Solve set'}}).status_code==200
        assert c.post(f'/api/product/collaboration/project/{pid}/action',json={'action':'comment','payload':{'text':'done'}}).status_code==200

def test_teacher_parent_content_accessibility():
    with client(TE) as c:
        assert c.post('/api/product/teacher/course',json={'title':'Python','subject':'Programming'}).status_code==200
        assert c.post('/api/product/teacher/rubric',json={'criteria':['accuracy','reasoning'],'scale':4}).status_code==200
        assert c.post('/api/product/teacher/feedback',json={'student_id':'pc-student','submission':'x','rubric':{'accuracy':4,'reasoning':2}}).status_code==200
        assert c.get('/api/product/teacher/copilot').status_code==200
    with client(ST) as c:
        media=c.post('/api/product/content/media',json={'title':'Lesson','transcript':'First idea. Second idea.','duration_seconds':20})
        assert media.status_code==200 and len(media.json()['captions'])==2
        mid=media.json()['id']
        assert c.get(f'/api/product/content/media/{mid}').status_code==200
        assert c.post('/api/product/accessibility/speech-ready',json={'action':'speech','payload':{'text':'Hello','speed':1.2}}).status_code==200
    with client(PA) as c:
        assert c.get('/api/product/parent/notifications').status_code==200

def test_analytics_career_ecosystem_security_premium_mobile_integrity():
    with client(ST) as c:
        assert c.get('/api/product/analytics/student').status_code==200
        assert c.post('/api/product/career/pathway',json={'target_role':'python developer','current_skills':['Python']}).status_code==200
        assert c.post('/api/product/career/interview/score',json={'action':'score','payload':{'answer':'I tested an example and learned the result because I validated it'}}).status_code==200
        assert c.post('/api/product/credentials/portfolio',json={'action':'project','payload':{'title':'App'}}).status_code==200
        assert c.get('/api/product/credentials/portfolio').status_code==200
        assert c.get('/api/product/ecosystem/oidc/.well-known/openid-configuration').status_code==200
        assert c.post('/api/product/ecosystem/import',json={'action':'qti','payload':{'records':[1,2]}}).status_code==200
        assert c.get('/api/product/security/audit').status_code==200
        assert c.get('/api/product/premium/state').status_code==200
        assert c.get('/api/product/mobile/manifest').status_code==200
        out=c.get('/api/product/integrity')
        assert out.status_code==200 and all(out.json()['checks'].values())

def test_lti_admin_boundary():
    with client(IA) as c:
        r=c.post('/api/product/ecosystem/lti/config',json={'issuer':'https://example.test','client_id':'client','deployment_id':'dep'})
        assert r.status_code==200 and r.json()['status']=='test-ready'

def test_full_practice_session_updates_canonical_xp_and_adapts():
    with client(ST) as c:
        r=c.post('/api/product/practice/session',json={'topic':'quadratics','mode':'timed','difficulty':'adaptive','count':4})
        assert r.status_code==200
        session=r.json(); assert session['time_limit_seconds']==360
        for q in session['questions']:
            answer=q['correct'] if q['format']!='short_answer' else 'feedback helps repair a mistake through practice'
            a=c.post('/api/product/practice/answer',json={'session_id':session['id'],'question_id':q['id'],'answer':answer,'confidence':5,'elapsed_seconds':3})
            assert a.status_code==200 and 'explanation' in a.json()
        out=c.post(f"/api/product/practice/session/{session['id']}/finish")
        assert out.status_code==200 and out.json()['accuracy']>=75
        assert out.json()['xp']['total_xp']>0


def test_parent_consent_student_acceptance_and_content_actions():
    import database as db
    import uuid, datetime
    student_id='pc-s-'+uuid.uuid4().hex[:10]; parent_id='pc-p-'+uuid.uuid4().hex[:10]; created=datetime.datetime.now(datetime.timezone.utc).isoformat()
    with db.engine.begin() as conn:
        for user_id,name,role in [(student_id,'PC Student','student'),(parent_id,'PC Parent','parent')]:
            conn.execute(db.insert(db.users).values(user_id=user_id,name=name,role=role,password_hash='x',salt='x',created_at=created))
    parent={'user_id':parent_id,'role':'parent'}; student={'user_id':student_id,'role':'student'}
    with client(parent) as c:
        inv=c.post('/api/product/parent/invite',json={'student_id':student_id})
        assert inv.status_code==200 and inv.json()['code']
        code=inv.json()['code']
    with client(student) as c:
        acc=c.post('/api/product/parent/accept',json={'code':code})
        assert acc.status_code==200 and acc.json()['accepted'] is True
        media=c.post('/api/product/content/media',json={'title':'Connected lesson','transcript':'One idea. Second idea.','duration_seconds':16}).json()
        for action,payload in [('bookmark',{}),('complete_checkpoint',{'index':0}),('schedule_revision',{'date':'2099-01-01'})]:
            r=c.post(f"/api/product/content/media/{media['id']}/action",json={'action':action,'payload':payload})
            assert r.status_code==200


def test_registry_covers_all_18_mountains():
    with client(ST) as c:
        r=c.get('/api/product/audit/registry')
        assert r.status_code==200
        data=r.json(); assert data['count']==18 and data['feature_count']>=130
        assert len(data['mountains'])==18


def test_hardening_pass_exposes_registered_flow_contracts_and_controls():
    with client(ST) as c:
        f=c.get('/api/product/audit/flows').json()
        assert f['status']=='pass' and f['missing']==[] and f['total_contracts']>=69
        assert c.post('/api/product/ai/tutor-mode',json={'mode':'science','explain_level':'basic','persona':'coach'}).status_code==200
        assert c.post('/api/product/learning-graph/goal',json={'action':'add','payload':{'goal':'Master calculus'}}).status_code==200
        assert c.post('/api/product/learning-graph/interest',json={'action':'add','payload':{'interest':'physics'}}).status_code==200
        assert c.put('/api/product/accessibility/profile',json={'font_scale':1.2,'high_contrast':True,'reduced_motion':True,'captions':True,'reading_mode':True,'speech_rate':1.1,'low_bandwidth':True,'language':'hi'}).status_code==200
        assert c.post('/api/product/career/interview/questions',json={'role':'Python developer','difficulty':'hard'}).status_code==200
        assert c.get('/api/product/ecosystem/exports').status_code==200
        assert c.get('/api/product/mobile/feature-parity').status_code==200


def test_lti_test_adapter_signs_and_validates_launch():
    with client(ST) as c:
        token=c.post('/api/product/ecosystem/lti/test-launch',json={'action':'launch','payload':{'iss':'https://lyceum.local','client_id':'test-client','deployment_id':'test-deployment','nonce':'n'}}).json()['id_token']
        r=c.post('/api/product/ecosystem/lti/validate-launch',json={'action':'validate','payload':{'id_token':token,'audience':'test-client','issuer':'https://lyceum.local'}})
        assert r.status_code==200 and r.json()['valid'] is True
        assert c.get('/api/product/ecosystem/lti/jwks.json').json()['keys'][0]['alg']=='RS256'


def test_parent_notification_requires_active_consent_and_content_has_learning_assets():
    import database as db, uuid, datetime
    sid='pc-s2-'+uuid.uuid4().hex[:8]; pid='pc-p2-'+uuid.uuid4().hex[:8]; created=datetime.datetime.now(datetime.timezone.utc).isoformat()
    with db.engine.begin() as conn:
        for user_id,name,role in [(sid,'PC Student 2','student'),(pid,'PC Parent 2','parent')]:
            conn.execute(db.insert(db.users).values(user_id=user_id,name=name,role=role,password_hash='x',salt='x',created_at=created))
    parent={'user_id':pid,'role':'parent'}; student={'user_id':sid,'role':'student'}
    with client(parent) as c:
        denied=c.post('/api/product/parent/notify',json={'action':'notify','payload':{'student_id':sid,'message':'hello'}})
        assert denied.status_code==403
        inv=c.post('/api/product/parent/invite',json={'student_id':sid}).json(); code=inv['code']
    with client(student) as c:
        assert c.post('/api/product/parent/accept',json={'code':code}).status_code==200
        media=c.post('/api/product/content/media',json={'title':'Assets','transcript':'First point. Second point. Third point.','duration_seconds':30}).json()
        assert media['summary'] and media['flashcards_seed'] and media['captions']
    with client(parent) as c:
        allowed=c.post('/api/product/parent/notify',json={'action':'notify','payload':{'student_id':sid,'message':'Great work'}})
        assert allowed.status_code==200
