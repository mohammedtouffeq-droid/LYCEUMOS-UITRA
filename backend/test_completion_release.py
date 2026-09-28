import os
os.environ.setdefault('JWT_SECRET','completion-test-secret-'+'x'*40)

from fastapi.testclient import TestClient
import pytest
from main import app

STUDENT={'user_id':'completion-student','role':'student'}
TEACHER={'user_id':'completion-teacher','role':'teacher'}
PARENT={'user_id':'completion-parent','role':'parent'}


@pytest.fixture(autouse=True)
def clear_overrides():
    yield
    app.dependency_overrides.clear()

def call_client(user):
    app.dependency_overrides.clear()
    from deps import get_current_user
    app.dependency_overrides[get_current_user]=lambda:user
    return TestClient(app)

def test_manifest_and_dashboard():
    with call_client(STUDENT) as c:
        m=c.get('/api/completion/manifest'); assert m.status_code==200 and len(m.json()['mountains'])==18
        d=c.get('/api/completion/dashboard'); assert d.status_code==200 and 'entitlement' in d.json()

def test_interactive_labs():
    with call_client(STUDENT) as c:
        r=c.post('/api/completion/labs/run',json={'lab_id':'science-ohms','parameters':{'voltage':12,'resistance':6}})
        assert r.status_code==200 and r.json()['result']['current']==2
        bad=c.post('/api/completion/labs/run',json={'lab_id':'science-ohms','parameters':{'voltage':12,'resistance':0}})
        assert bad.status_code==400

def test_practice_real_scoring():
    with call_client(STUDENT) as c:
        r=c.post('/api/nextgen/practice/session',json={'topic':'algebra','question_count':5})
        assert r.status_code==200
        qs=r.json()['questions']
        answers=[]
        for i,q in enumerate(qs):
            if q['format']=='mcq': a=1
            elif q['format']=='true_false': a=0
            elif q['format']=='multi_select': a=[0,1,3]
            elif q['format']=='ordering': a=[3,1,2,0]
            else: a='algebra is a core concept'
            answers.append({'question_id':q['id'],'answer':a,'confidence':5})
        out=c.post('/api/nextgen/practice/submit',json={'topic':'algebra','answers':answers})
        assert out.status_code==200 and 'accuracy' in out.json() and 'mistakes' in out.json()

def test_teacher_parent_and_premium_routes():
    with call_client(TEACHER) as c:
        assert c.post('/api/completion/teacher/plan',json={'objective':'Teach photosynthesis'}).status_code==200
        assert c.get('/api/completion/teacher/at-risk').status_code==200
    with call_client(PARENT) as c:
        # Invalid student is rejected by the canonical family flow.
        assert c.post('/api/completion/parent/invite',json={'student_id':'missing-student'}).status_code in (403,404)
    with call_client(STUDENT) as c:
        p=c.get('/api/completion/premium'); assert p.status_code==200 and p.json()['plans'][0]['price_inr']==300
        paid=c.post('/api/completion/premium/local-checkout',json={'plan':'premium_monthly'})
        assert paid.status_code==200 and paid.json()['status']=='paid'
