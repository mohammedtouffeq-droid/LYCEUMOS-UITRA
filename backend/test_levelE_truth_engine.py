import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from lyceum_ai_engine.truth_engine import ENGINE, latex_ast_check, math_boundary_check, verify_curriculum_claim, visual_truth

def test_math_truth_is_deterministic():
    r=ENGINE.verify('math',{'expression':'2+2'})
    assert r.verified and r.confidence >= .95

def test_math_boundary_fails_closed():
    r=math_boundary_check('1/0')
    assert not r['verified'] and r['status']=='failed'

def test_latex_structure():
    assert latex_ast_check(r'\\frac{1}{2}')['verified']
    assert not latex_ast_check(r'\\frac{1}{2')['verified']

def test_curriculum_requires_sources():
    r=verify_curriculum_claim('Photosynthesis uses light energy',[])
    assert not r['verified'] and r['status']=='unverified'

def test_vision_requires_deterministic_crosscheck():
    r=visual_truth({'extracted_text':'2 + 2 = 4','regions':[]},'')
    assert not r['verified']

def test_candidate_retry_gate_is_bounded():
    r=ENGINE.verify_candidates('math',[{'expression':'1/0'},{'expression':'2+2'}])
    assert r['verified'] and r['selected_attempt']==2

def test_router_surface():
    from lyceum_ai_engine.routers.truth_engine import router
    paths={x.path for x in router.routes}
    assert '/api/ai-brain/truth/verify' in paths
    assert '/api/ai-brain/truth/candidates' in paths
