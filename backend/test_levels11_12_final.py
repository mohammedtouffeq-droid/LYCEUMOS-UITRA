from services.teacher_level11 import lecture_plan,batch_grade,risk_alerts,differentiated_sets
from services.production_level12 import mask_pii,route_request,canvas_event

def test_teacher_plan():
    p=lecture_plan('Newton laws'); assert sum(p[k] for k in ['recap_minutes','core_minutes','activity_minutes','qa_minutes'])==45

def test_batch():
    r=batch_grade([{'student_id':'s1','text':'x = 2 + 3 = 5'}]); assert r['count']==1

def test_risk(): assert risk_alerts([{'student_id':'s','accuracy':.4,'accuracy_change':-.1,'mastery':.3,'attempts':6}])

def test_worksheets(): assert set(differentiated_sets('algebra'))=={'support','core','stretch'}

def test_pii(): assert '[EMAIL]' in mask_pii('test@example.com') and '[PHONE]' in mask_pii('9876543210')

def test_route(): assert route_request('hello')['tier'] in {'local','cloud','frontier','offline'}

def test_canvas(): assert canvas_event('s',1,'draw',{})['seq']==1
