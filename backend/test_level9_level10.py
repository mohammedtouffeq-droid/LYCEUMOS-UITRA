import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from services.assessment_level9 import *
from services.personal_agent_level10 import *

def test_adaptive_engine_moves_difficulty():
    t,d=next_difficulty(0,True); assert t>0 and d=='medium'
    t2,d2=next_difficulty(t,False); assert t2<t

def test_blueprint_and_numerical():
    b=build_blueprint(10,{'easy':.3,'medium':.5,'hard':.2}); assert sum(b.values())==10
    assert numerical_check(9.8,9.85,0.1)['correct']

def test_step_grading_and_remedial():
    g=partial_math_grade(['x=2','y=4'],['x=2','y=5']); assert g['partial_score']==0.5
    r=remedial_assignment([{'topic':'Mechanics','mastery':.3}]); assert r['topics']==['Mechanics']

def test_goal_adaptation_and_fatigue():
    p=plan_goal('Finish physics','2026-12-01T00:00:00+00:00',30,{'mechanics':.3,'optics':.8})
    assert p['priority_topics'][0]=='mechanics'
    assert adapt_plan(p,.4,.0)['daily_minutes']>30
    assert fatigue_score(120,.4,.4,True)>=.75


def test_goal_date_only_deadline():
    p=plan_goal('Finish chemistry','2026-12-01',30,{})
    assert p['days'] > 0
    assert build_daily_schedule(p)
