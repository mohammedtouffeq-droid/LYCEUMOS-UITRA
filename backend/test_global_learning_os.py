"""Integration tests for the Global Learning OS using an isolated local DB."""
import os, tempfile
os.environ["JWT_SECRET"] = "test-secret-global-os"
os.environ["DATABASE_URL"] = "sqlite:///" + tempfile.mktemp(prefix="lyceum-os-", suffix=".db")

from fastapi.testclient import TestClient
from main import app
import database
database.init_db()


def register(user_id="os-student-global-001"):
    r = client.post('/api/auth/signup', json={
        'user_id': user_id, 'password': 'StrongPassword!123',
        'name': 'OS Student', 'role': 'student', 'email': f'{user_id}@example.test'
    })
    assert r.status_code in (200, 201), r.text
    return {'Authorization': f"Bearer {r.json()['token']}"}

client = TestClient(app)


def test_os_end_to_end_student_flow():
    h = register()
    assert client.get('/health/live').status_code == 200
    o = client.get('/api/os/overview', headers=h); assert o.status_code == 200
    goal = client.post('/api/os/goal', headers=h, json={'goal':'Become a software engineer','target_role':'software engineer','current_skills':['programming'],'weekly_minutes':300,'language':'en'})
    assert goal.status_code == 200 and goal.json()['goal']['skill_gaps']
    twin = client.get('/api/os/twin/analysis', headers=h); assert twin.status_code == 200
    tutor = client.post('/api/os/tutor', headers=h, json={'mode':'socratic','prompt':'What is recursion?','level':'basic','language':'en'})
    assert tutor.status_code == 200 and tutor.json()['provider']=='deterministic_local'
    assess = client.post('/api/os/assessment/generate', headers=h, json={'topic':'recursion','count':3,'skill_level':5})
    assert assess.status_code == 200 and len(assess.json()['questions'])==3
    aid=assess.json()['id']
    sub = client.post('/api/os/assessment/submit', headers=h, json={'assessment_id':aid,'answers':['answer 1','answer 2','answer 3'],'elapsed_seconds':120})
    assert sub.status_code == 200 and sub.json()['score']==100
    career = client.post('/api/os/career/plan', headers=h, json={'target_role':'software engineer','current_skills':['programming']})
    assert career.status_code == 200 and career.json()['skill_gaps']
    mission = client.post('/api/os/universe/mission', headers=h, json={'mission_id':'focus-25'})
    assert mission.status_code == 200 and mission.json()['awarded_xp']==50
    off = client.post('/api/os/offline/op', headers=h, json={'device_id':'device-1','entity':'lesson','entity_id':'1','field':'progress','value':0.75,'logical_clock':1})
    assert off.status_code == 200
    sync = client.post('/api/os/offline/sync', headers=h); assert sync.status_code == 200 and sync.json()['device_operations']==1
    cred = client.post('/api/os/credentials/issue', headers=h, json={'title':'Python Foundations','skill':'python','evidence':['assessment-1','project-1'],'level':'foundation'})
    assert cred.status_code == 200
    verify = client.get('/api/os/credentials/verify/'+cred.json()['id'], headers=h); assert verify.status_code == 200 and verify.json()['valid'] is True
    safety = client.get('/api/os/safety', headers=h); assert safety.status_code == 200


def test_os_public_router_contract_and_capabilities():
    paths = {r.path for r in app.routes}
    required = {
        '/api/os/overview','/api/os/goal','/api/os/twin/analysis','/api/os/tutor',
        '/api/os/camera/analyze','/api/os/curriculum/packs','/api/os/curriculum/map',
        '/api/os/language/pronunciation','/api/os/offline/op','/api/os/offline/sync',
        '/api/os/assessment/generate','/api/os/assessment/submit','/api/os/universe',
        '/api/os/teacher/copilot/generate','/api/os/parent/intelligence','/api/os/career/plan',
        '/api/os/credentials','/api/os/safety','/api/os/platform/readiness'
    }
    assert required.issubset(paths)
