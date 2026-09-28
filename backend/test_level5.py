from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parent
if str(ROOT) not in sys.path: sys.path.insert(0,str(ROOT))

def test_math_equivalence_and_steps():
    from lyceum_ai_engine.verification.engine import verify_equivalence, check_algebra_steps
    assert verify_equivalence('x+2','2+x').verified
    assert not verify_equivalence('x+2','x+3').verified
    assert check_algebra_steps(['x+2=5','x=3']).verified
    assert not check_algebra_steps(['x+2=5','x=4']).verified

def test_latex_and_geometry():
    from lyceum_ai_engine.verification.engine import latex_validate, geometry_validate
    assert latex_validate(r'\\frac{1}{2}').verified
    assert not latex_validate(r'\\frac{1}{2').verified
    assert abs(geometry_validate([[0,0],[3,4]],'distance').result-5)<1e-9

def test_physics_and_fbd():
    from lyceum_ai_engine.verification.engine import physics_sanity, fbd_result, simulation
    assert physics_sanity('newton_second_law',{'force':10,'mass':2,'acceleration':5}).verified
    assert not physics_sanity('newton_second_law',{'force':10,'mass':2,'acceleration':4}).verified
    assert fbd_result([{'x':3,'y':4},{'x':-3,'y':-4}]).result['net_magnitude']==0
    assert simulation('projectile_2d',{'speed':10,'angle_deg':45}).verified

def test_code_static_and_safe_run():
    from lyceum_ai_engine.verification.engine import static_python, run_student_code
    assert static_python('x=2\nprint(x+3)').verified
    assert not static_python('import os\nprint(1)').verified
    r=run_student_code('print(2+3)','python'); assert r.verified and r.result['stdout'].strip()=='5'

def test_complexity_and_optional_formal():
    from lyceum_ai_engine.verification.engine import complexity_profile, formal_logic
    r=complexity_profile('for i in range(n):\n    print(i)')
    assert r.verified and r.result=='O(n)'
    assert formal_logic('P -> Q').status in {'unavailable','verified','failed'}

def test_level5_routes_present():
    import main
    paths={r.path for r in main.app.routes}
    for p in ['/api/ai-tutor/verification/math/expression','/api/ai-tutor/verification/math/equivalence','/api/ai-tutor/verification/math/steps','/api/ai-tutor/verification/physics','/api/ai-tutor/verification/code/run','/api/ai-tutor/verification/code/complexity','/api/ai-tutor/verification/pal']:
        assert p in paths
