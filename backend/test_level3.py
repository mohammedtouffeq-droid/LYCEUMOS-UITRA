from pathlib import Path
import sys, tempfile
ROOT=Path(__file__).resolve().parent
if str(ROOT) not in sys.path: sys.path.insert(0,str(ROOT))

def test_hint_ladder_and_adaptive_update():
    from lyceum_ai_engine.pedagogy.engine import PedagogyState,next_hint,update_state
    assert next_hint(1)['type']=='nudge'
    assert next_hint(2)['type']=='formula_or_rule'
    assert next_hint(3)['type']=='partial_solution'
    s=PedagogyState(); old=s.difficulty
    s=update_state(s,correct=False,confused=True,topic='Chain Rule')
    assert s.hint_level==2 and s.confusion>0 and s.difficulty<old
    assert s.recent_topics==['Chain Rule']

def test_error_diagnosis_categories():
    from lyceum_ai_engine.pedagogy.engine import diagnose_error
    assert diagnose_error('I copied the question wrong').category=='misread_question'
    assert diagnose_error('I did the calculation 4+4=9').category=='calculation_mistake'
    assert diagnose_error('My definition means velocity is distance only').category=='conceptual_flaw'
    assert diagnose_error('4', '4').category=='correct'

def test_emotion_detection():
    from lyceum_ai_engine.pedagogy.engine import detect_emotion
    assert detect_emotion("ugh I don't get this")[0]=='frustrated'

def test_dual_analogy_and_assessment():
    from lyceum_ai_engine.assessment.session import make_dual_analogy,make_active_recall,make_edge_case,make_feynman
    assert set(make_dual_analogy('current'))=={'real_world','technical'}
    assert make_active_recall('current')['time_limit_seconds']==60
    assert 'edge_case' in make_edge_case('current')['type']
    assert '10-year-old' in make_feynman('current')['instruction']

def test_learner_state_persists():
    from lyceum_ai_engine.pedagogy.memory import LearnerStateStore
    from lyceum_ai_engine.pedagogy.engine import PedagogyState
    with tempfile.TemporaryDirectory() as td:
        s=LearnerStateStore(); s.path=Path(td)/'s.json'; s.data={}
        state=PedagogyState(micro_concept='Newton',recent_topics=['Newton'])
        s.save('u1',state); got=s.get('u1')
        assert got.micro_concept=='Newton' and got.recent_topics==['Newton']

def test_level3_routes_present():
    import main
    paths={r.path for r in main.app.routes}
    for p in ['/api/ai-tutor/pedagogy/teach','/api/ai-tutor/pedagogy/diagnose','/api/ai-tutor/pedagogy/recall','/api/ai-tutor/pedagogy/feynman','/api/ai-tutor/pedagogy/synthesis','/api/ai-tutor/pedagogy/state']:
        assert p in paths
