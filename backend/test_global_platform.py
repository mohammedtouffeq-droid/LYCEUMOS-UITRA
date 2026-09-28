import os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
os.environ.setdefault("JWT_SECRET", "test-secret-key-for-edcore-global-tests-2026")
os.environ.setdefault("DATABASE_URL", "sqlite:///" + str(Path(__file__).resolve().parent.parent / "data" / "test_global_v20.db"))

import database
database.init_db()
import auth
from fastapi.testclient import TestClient
from main import app

# Keep auth-rate-limit state isolated between test cases; production limiter behavior is tested separately.
from core.rate_limit import limiter

def _reset_test_rate_limit():
    with limiter._lock:
        limiter._hits.clear()

client=TestClient(app)

def signup(uid, role):
    _reset_test_rate_limit()
    if role != 'student':
        pwd_hash, salt = auth.hash_password('StrongPass123!')
        database.create_user(uid, uid, role, pwd_hash, salt, None)
        return auth.create_token(uid, role)
    r=client.post('/api/auth/signup', json={'user_id':uid,'name':uid,'role':'student','password':'StrongPass123!'})
    if r.status_code == 400 and 'already' in r.text.lower():
        r=client.post('/api/auth/login', json={'user_id':uid,'password':'StrongPass123!'})
    assert r.status_code == 200, r.text
    return r.json()['token']

def test_institution_and_career_flow():
    token=signup('gadmin','institution_admin')
    h={'Authorization':f'Bearer {token}'}
    r=client.post('/api/global/institutions',headers=h,json={'name':'Global Test Academy','country_code':'IN','region_code':'TS','institution_type':'school'})
    assert r.status_code==200, r.text
    iid=r.json()['id']
    r=client.get(f'/api/global/institutions/{iid}/dashboard',headers=h)
    assert r.status_code==200 and r.json()['institution']['name']=='Global Test Academy'

def test_search_and_job_boundary():
    token=signup('gstudent','student'); h={'Authorization':f'Bearer {token}'}
    r=client.post('/api/global/ai/workflows',headers=h,json={'workflow':'study-plan','prompt':'Create a short study plan for algebra.'})
    assert r.status_code==200 and r.json()['status']=='completed'
    r=client.post('/api/global/search',headers=h,json={'q':'algebra'})
    assert r.status_code==200 and 'results' in r.json()

def test_health_and_security_headers():
    r=client.get('/health/live')
    assert r.status_code==200 and r.json()['status']=='ok'
    assert r.headers.get('X-Content-Type-Options') == 'nosniff'
    assert r.headers.get('X-Frame-Options') == 'DENY'
    assert r.headers.get('X-Request-ID')


def test_global_settings_and_search_pagination():
    token=signup('gsettings','student'); h={'Authorization':f'Bearer {token}'}
    r=client.put('/api/global/settings',headers=h,json={'accessibility':{'reduced_motion':True},'privacy':{'analytics':False}})
    assert r.status_code==200 and r.json()['accessibility']['reduced_motion'] is True
    r=client.post('/api/global/search',headers=h,json={'q':'algebra','limit':5,'offset':0})
    assert r.status_code==200 and r.json()['limit']==5 and 'results' in r.json()
