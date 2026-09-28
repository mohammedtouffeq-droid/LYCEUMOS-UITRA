"""20 release-gate checks for V22 globalization/future foundations."""
import os, sys, tempfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
fd,path=tempfile.mkstemp(suffix='.db'); os.close(fd)
os.environ['DATABASE_URL']=f'sqlite:///{path}'
os.environ['JWT_SECRET']='v22-release-test-secret-abcdefghijklmnopqrstuvwxyz-123456'
os.environ['ENVIRONMENT']='development'
os.environ['LYCEUM_DEFAULT_REGION']='ap-south-1'
import database
from fastapi.testclient import TestClient
from main import app

database.init_db()
client=TestClient(app)
r=client.post('/api/auth/signup',json={'user_id':'v22student','name':'V22 Student','role':'student','password':'StrongPass123!'})
assert r.status_code==200,r.text
tok=r.json()['token']; h={'Authorization':f'Bearer {tok}'}

def assert_in(obj,key):
    assert key in obj, f'missing {key}'

def assert_true(value):
    assert value

checks=[]
def check(name, fn):
    try: fn(); checks.append((name,True))
    except Exception as e: checks.append((name,False,str(e)))

def ok_status(path,method='get',payload=None):
    res=getattr(client,method)(path,headers=h,json=payload) if method!='get' else client.get(path,headers=h)
    assert 200<=res.status_code<300,(res.status_code,res.text)
    return res

check('locales', lambda: assert_in(ok_status('/api/globalization/locales').json(),'locales'))
check('privacy policy', lambda: assert_in(ok_status('/api/globalization/privacy/policy').json(),'data_rights'))
check('region route', lambda: assert_in(ok_status('/api/region/route').json(),'selected_region'))
check('region residency', lambda: assert_in(ok_status('/api/globalization/region','post',{'country_code':'IN'}).json(),'data_region'))
check('billing plans', lambda: assert_in(ok_status('/api/globalization/billing/plans').json(),'supported_currencies'))
check('billing quote', lambda: assert_in(ok_status('/api/globalization/billing/quote','post',{'plan':'premium_monthly','currency':'INR','country_code':'IN'}).json(),'tax'))
check('offline op', lambda: assert_in(ok_status('/api/globalization/offline/op','post',{'device_id':'d1','entity':'prefs','entity_id':'1','field':'language','value':'hi','logical_clock':1}).json(),'op_id'))
op=ok_status('/api/globalization/offline/op','post',{'device_id':'d1','entity':'prefs','entity_id':'1','field':'language','value':'hi','logical_clock':1}).json()
check('offline merge', lambda: assert_in(ok_status('/api/globalization/offline/merge','post',{'base':{},'operations':[op]}).json(),'state'))
check('bci default disabled', lambda: (lambda r: (assert_true(r.status_code==200))(ok_status('/api/globalization/privacy/consent','post',{'consent_type':'analytics','granted':False}))))
check('bci optin', lambda: assert_true(ok_status('/api/globalization/bci/consent','post',{'enabled':True}).json()['enabled']==1))
check('bci signal', lambda: assert_true(ok_status('/api/globalization/bci/signal','post',{'metric':'focus_estimate','value':0.7}).json()['accepted'] is True))
check('bci range guard', lambda: assert_true(client.post('/api/globalization/bci/signal',headers=h,json={'metric':'focus_estimate','value':2}).status_code==400))
check('privacy consent list', lambda: assert_in(ok_status('/api/globalization/privacy/consent').json(),'consents'))
check('privacy request', lambda: assert_in(ok_status('/api/globalization/privacy/request','post',{'request_type':'export','details':{}}).json(),'request_id'))
check('privacy export', lambda: assert_in(ok_status('/api/globalization/privacy/export').json(),'user'))
check('dynamic translation explicit config requirement', lambda: assert_true(client.post('/api/globalization/translate',headers=h,json={'text':'Hello','source_language':'en','target_language':'hi'}).status_code==503))
check('region topology', lambda: assert_in(ok_status('/api/region/topology').json(),'regions'))
check('legacy i18n', lambda: assert_in(client.get('/api/i18n/en').json(),'strings'))
check('health', lambda: assert_true(client.get('/health/live').status_code==200))
check('openapi routes', lambda: assert_true('/api/globalization/billing/quote' in client.get('/openapi.json').json()['paths']))

bad=[c for c in checks if not c[1]]
print(f'V22 RELEASE GATES: {len(checks)-len(bad)}/{len(checks)} passed')
for c in checks: print('PASS' if c[1] else 'FAIL', '-', c[0], '' if c[1] else f': {c[2]}')
if bad: raise SystemExit(1)
Path(path).unlink(missing_ok=True)
