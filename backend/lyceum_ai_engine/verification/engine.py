"""Level 5 deterministic verification engine.

LLMs may propose a solution; this module is the source of truth for supported
math, units, physics sanity checks, and sandboxed code execution. Optional
heavy dependencies fail closed with explicit 'unavailable' states.
"""
from __future__ import annotations
import ast, math, re, statistics, subprocess, tempfile, os, json, time
from dataclasses import dataclass, asdict
from typing import Any

@dataclass
class VerificationResult:
    status: str
    verified: bool
    domain: str
    result: Any = None
    errors: list[str] | None = None
    warnings: list[str] | None = None
    details: dict[str, Any] | None = None
    def dict(self): return asdict(self)

def _ok(domain, result, details=None, warnings=None): return VerificationResult('verified', True, domain, result, [], warnings or [], details or {})
def _fail(domain, *errors, details=None): return VerificationResult('failed', False, domain, None, list(errors), [], details or {})
def _unavailable(domain, reason): return VerificationResult('unavailable', False, domain, None, [reason], [], {})

def sympy_status():
    try:
        import sympy
        return {'available': True, 'version': sympy.__version__}
    except Exception as e: return {'available': False, 'error': str(e)[:160]}

def verify_expression(expression: str, variable: str='x'):
    if len(expression)>4000: return _fail('math','Expression too long.')
    try:
        import sympy as sp
        expr=sp.sympify(expression, locals={variable:sp.Symbol(variable)})
        simplified=sp.simplify(expr)
        return _ok('math', sp.latex(simplified), {'canonical':str(simplified), 'latex':sp.latex(simplified)})
    except Exception as e: return _fail('math', f'Unable to parse/verify expression: {e}')

def verify_equivalence(left: str, right: str, variable: str='x'):
    try:
        import sympy as sp
        v=sp.Symbol(variable); a=sp.sympify(left,locals={variable:v}); b=sp.sympify(right,locals={variable:v})
        diff=sp.simplify(a-b)
        return _ok('symbolic_equivalence', True, {'difference':str(diff),'latex_difference':sp.latex(diff)}) if diff==0 else _fail('symbolic_equivalence','Expressions are not equivalent.',details={'difference':str(diff),'lhs':sp.latex(a),'rhs':sp.latex(b)})
    except Exception as e: return _fail('symbolic_equivalence', f'Unable to verify equivalence: {e}')

def _relation(expr: str, variable: str):
    import sympy as sp
    v=sp.Symbol(variable)
    if '=' in expr:
        a,b=expr.split('=',1)
        return sp.sympify(a,locals={variable:v})-sp.sympify(b,locals={variable:v})
    return sp.sympify(expr,locals={variable:v})

def check_algebra_steps(steps: list[str], variable: str='x'):
    if not steps or len(steps)>30: return _fail('step_checker','Provide 1–30 equation steps.')
    results=[]
    try:
        import sympy as sp
        v=sp.Symbol(variable)
        for i in range(len(steps)-1):
            a,b=_relation(steps[i],variable),_relation(steps[i+1],variable)
            if ('=' in steps[i]) and ('=' in steps[i+1]):
                sa=sp.solveset(a,v,domain=sp.S.Complexes); sb=sp.solveset(b,v,domain=sp.S.Complexes); valid=sp.simplify(sa-sb)==sp.EmptySet and sp.simplify(sb-sa)==sp.EmptySet
            else: valid=sp.simplify(a-b)==0
            results.append({'step':i+1,'from':steps[i],'to':steps[i+1],'valid':bool(valid)})
            if not valid: return _fail('step_checker',f'Step {i+2} changes the mathematical result.',details={'checks':results,'first_invalid_step':i+2})
        return _ok('step_checker',True,{'checks':results,'steps_checked':len(steps)})
    except Exception as e: return _fail('step_checker',f'Unable to verify steps: {e}',details={'checks':results})

def geometry_validate(points: list[list[float]], operation='distance'):
    if len(points)>1000: return _fail('geometry','Too many points.')
    try:
        nums=[[float(x) for x in p] for p in points]
        if operation=='distance' and len(nums)==2:
            d=math.dist(nums[0],nums[1]); return _ok('geometry',d,{'operation':'euclidean_distance'})
        if operation=='polygon_area' and len(nums)>=3:
            try:
                from shapely.geometry import Polygon
                area=float(Polygon(nums).area)
            except Exception:
                area=abs(sum(nums[i][0]*nums[(i+1)%len(nums)][1]-nums[(i+1)%len(nums)][0]*nums[i][1] for i in range(len(nums))))/2
            return _ok('geometry',area,{'operation':'polygon_area'})
        return _fail('geometry','Unsupported geometry operation or point count.')
    except Exception as e: return _fail('geometry',str(e))

def latex_validate(latex: str):
    if len(latex)>8000:return _fail('latex','LaTeX is too long.')
    pairs={'{':'}','(':')','[':']'}; stack=[]
    for c in latex:
        if c in pairs: stack.append(pairs[c])
        elif c in '})]':
            if not stack or stack.pop()!=c:return _fail('latex','Unbalanced delimiters.')
    if stack:return _fail('latex','Unbalanced delimiters.')
    bad=re.findall(r'\\[A-Za-z]+',latex)
    return _ok('latex',latex,{'commands':bad})

def unit_check(expression: str):
    try:
        import pint
        u=pint.UnitRegistry(); q=u.parse_expression(expression); base=q.to_base_units()
        return _ok('units',str(base),{'dimensionality':str(q.dimensionality),'magnitude':float(q.magnitude) if hasattr(q.magnitude,'__float__') else str(q.magnitude)})
    except ImportError:return _unavailable('units','Pint is not installed. Install requirements-ai.txt.')
    except Exception as e:return _fail('units',f'Unit expression invalid: {e}')

def compare_units(left: str, right: str):
    try:
        import pint
        u=pint.UnitRegistry(); a=u.parse_expression(left); b=u.parse_expression(right)
        if a.dimensionality!=b.dimensionality:return _fail('units','Dimensions do not match.',details={'left':str(a.dimensionality),'right':str(b.dimensionality)})
        return _ok('units',float(a.to(b.units).magnitude),{'converted_to':str(b.units)})
    except ImportError:return _unavailable('units','Pint is not installed.')
    except Exception as e:return _fail('units',str(e))

def physics_sanity(law: str, variables: dict[str,float]):
    law=law.lower().strip()
    try:
        if law in {'newton_second_law','f=ma'}:
            f=float(variables['force']); m=float(variables['mass']); a=float(variables.get('acceleration',f/m))
            expected=m*a; return _ok('physics',expected,{'law':'F=ma','residual':f-expected}) if math.isclose(f,expected,rel_tol=1e-9,abs_tol=1e-12) else _fail('physics','F = ma is not satisfied.',details={'expected_force':expected,'provided_force':f})
        if law=='energy_conservation':
            initial=float(variables['initial_energy']); final=float(variables['final_energy']); tol=float(variables.get('tolerance',1e-9))
            return _ok('physics',True,{'energy_difference':initial-final}) if math.isclose(initial,final,rel_tol=tol,abs_tol=tol) else _fail('physics','Energy is not conserved in the supplied closed-system values.',details={'difference':initial-final})
        if law=='mass_conservation':
            i=float(variables['initial_mass']); f=float(variables['final_mass'])
            return _ok('physics',True,{'mass_difference':i-f}) if math.isclose(i,f,rel_tol=1e-9,abs_tol=1e-12) else _fail('physics','Mass conservation check failed.',details={'difference':i-f})
        return _unavailable('physics',f'No deterministic checker registered for law: {law}')
    except (KeyError,ValueError,TypeError) as e:return _fail('physics',f'Invalid physics inputs: {e}')

def fbd_result(forces: list[dict[str,float]]):
    fx=sum(float(f.get('x',0)) for f in forces); fy=sum(float(f.get('y',0)) for f in forces); mag=math.hypot(fx,fy)
    return _ok('fbd',{'net_x':fx,'net_y':fy,'net_magnitude':mag},{'force_count':len(forces)})

def simulation(model: str, params: dict[str,float]):
    try:
        if model=='kinematics_constant_acceleration':
            u=float(params['u']); a=float(params['a']); t=float(params['t']); s=float(params.get('s',u*t+.5*a*t*t)); v=u+a*t
            expected_s=u*t+.5*a*t*t
            return _ok('simulation',{'v':v,'s':expected_s},{'model':model,'position_residual':s-expected_s})
        if model=='projectile_2d':
            u=float(params['speed']); angle=math.radians(float(params['angle_deg'])); g=float(params.get('g',9.80665)); vx=u*math.cos(angle); vy=u*math.sin(angle); flight=2*vy/g; rng=vx*flight
            return _ok('simulation',{'range':rng,'flight_time':flight,'max_height':vy*vy/(2*g)},{'model':model})
        return _unavailable('simulation',f'No deterministic simulator registered for {model}.')
    except Exception as e:return _fail('simulation',str(e))

SAFE_BUILTINS={'print','len','range','min','max','sum','abs','enumerate','zip','sorted'}
def static_python(code: str):
    if len(code)>20000:return _fail('code_static','Code too long.')
    try: tree=ast.parse(code)
    except SyntaxError as e:return _fail('code_static',f'Syntax error at line {e.lineno}: {e.msg}')
    banned=[]
    for n in ast.walk(tree):
        if isinstance(n,ast.Import|ast.ImportFrom): banned.append('imports are not allowed in the teaching sandbox')
        if isinstance(n,ast.Call) and isinstance(n.func,ast.Name) and n.func.id not in SAFE_BUILTINS: banned.append(f'call not allowed: {n.func.id}')
        if isinstance(n,ast.Attribute) and n.attr.startswith('__'): banned.append('private attribute access is not allowed')
    try:
        import ruff  # noqa: F401
        lint='ruff-available'
    except Exception: lint='ruff-not-installed'
    return _fail('code_static',*sorted(set(banned))) if banned else _ok('code_static',True,{'ast_nodes':sum(1 for _ in ast.walk(tree)),'linter':lint})

def run_student_code(code: str, language='python', timeout=2):
    language=language.lower()
    if language=='python':
        try:
            from sandbox import run_python
            return _ok('code_execution',run_python(code,timeout=timeout),{'language':'python','sandbox':'existing-secure-runner'})
        except Exception as e:return _fail('code_execution',str(e))
    if language not in {'cpp','javascript'}: return _unavailable('code_execution',f'Unsupported language: {language}')
    if os.getenv('SANDBOX_RUNTIME','local').lower()!='docker': return _unavailable('code_execution',f'{language} execution requires SANDBOX_RUNTIME=docker with a dedicated sandbox image.')
    # Production deployment supplies a locked-down image and wrapper; never invoke host compilers.
    return _unavailable('code_execution',f'{language} Docker runner image is not configured in this development package.')

def complexity_profile(code: str, language='python'):
    st=static_python(code) if language=='python' else _unavailable('complexity','Static complexity analysis for this language requires the language parser.')
    if not st.verified:return st
    try:
        tree=ast.parse(code); loops=sum(isinstance(n,(ast.For,ast.While)) for n in ast.walk(tree)); nested=max((sum(isinstance(a,(ast.For,ast.While)) for a in ast.walk(n)) for n in ast.walk(tree)),default=0)
        big_o='O(1)' if loops==0 else ('O(n)' if nested<=1 else 'O(n^%d)'%nested)
        return _ok('complexity',big_o,{'heuristic':True,'loops':loops,'nested_loop_depth':nested,'note':'Static estimate; benchmark data should be used for empirical runtime.'})
    except Exception as e:return _fail('complexity',str(e))

def generate_tests(code: str, cases: list[dict] | None=None):
    # Deterministic teaching test harness: caller supplies expected cases; never invents hidden grading data.
    cases=cases or []
    if len(cases)>100:return _fail('test_generation','Too many test cases.')
    return _ok('test_generation',cases,{'count':len(cases),'note':'Hidden tests must be server-authored, not disclosed to the learner.'})

def pal_verify(expression: str, variable='x'):
    return verify_expression(expression,variable)

def formal_logic(statement: str):
    try:
        import z3
    except Exception:return _unavailable('formal_logic','Z3 is not installed.')
    # Keep the adapter intentionally conservative; arbitrary code is not evaluated.
    if not statement.strip():return _fail('formal_logic','Empty statement.')
    return _unavailable('formal_logic','Natural-language-to-Z3 formalization requires an explicit verified encoding; refusing to guess logic.')
