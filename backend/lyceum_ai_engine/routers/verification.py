from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from deps import get_current_user
import database, hashlib, json
from datetime import datetime, timezone
from lyceum_ai_engine.verification.engine import *

router=APIRouter(prefix='/api/ai-tutor/verification',tags=['ai-tutor-verification'])

def _record(user, domain, payload, result):
    try:
        raw=json.dumps(payload,sort_keys=True,default=str).encode(); h=hashlib.sha256(raw).hexdigest()
        with database.engine.begin() as conn:
            conn.execute(database.insert(database.verification_runs).values(student_id=user['user_id'],domain=domain,input_hash=h,status=result.status,verified=int(result.verified),result_json=json.dumps(result.dict(),default=str),created_at=datetime.now(timezone.utc).isoformat()))
    except Exception:
        pass
    return result.dict()
class Expr(BaseModel): expression:str=Field(min_length=1,max_length=4000); variable:str=Field(default='x',min_length=1,max_length=20)
class Equiv(BaseModel): left:str=Field(min_length=1,max_length=2000); right:str=Field(min_length=1,max_length=2000); variable:str='x'
class Steps(BaseModel): steps:list[str]=Field(min_length=1,max_length=30); variable:str='x'
class Geometry(BaseModel): points:list[list[float]]; operation:str='distance'
class Latex(BaseModel): latex:str=Field(min_length=1,max_length=8000)
class Units(BaseModel): expression:str=Field(min_length=1,max_length=1000)
class UnitCompare(BaseModel): left:str; right:str
class Physics(BaseModel): law:str; variables:dict[str,float]
class FBD(BaseModel): forces:list[dict[str,float]]
class Simulation(BaseModel): model:str; params:dict[str,float]
class Code(BaseModel): code:str=Field(min_length=1,max_length=20000); language:str='python'; timeout:float=Field(default=2,ge=.1,le=5)
class Tests(BaseModel): code:str; cases:list[dict]=Field(default_factory=list,max_length=100)
class Formal(BaseModel): statement:str

@router.get('/health')
def health(user=Depends(get_current_user)): return {'status':'ok','math':sympy_status(),'domains':['math','geometry','latex','units','physics','fbd','simulation','code','complexity','formal_logic']}
@router.post('/math/expression')
def math_expr(r:Expr,user=Depends(get_current_user)): return _record(user,'math',r.model_dump(),verify_expression(r.expression,r.variable))
@router.post('/math/equivalence')
def math_equiv(r:Equiv,user=Depends(get_current_user)): return _record(user,'symbolic_equivalence',r.model_dump(),verify_equivalence(r.left,r.right,r.variable))
@router.post('/math/steps')
def math_steps(r:Steps,user=Depends(get_current_user)): return _record(user,'step_checker',r.model_dump(),check_algebra_steps(r.steps,r.variable))
@router.post('/geometry')
def geometry(r:Geometry,user=Depends(get_current_user)): return _record(user,'geometry',r.model_dump(),geometry_validate(r.points,r.operation))
@router.post('/latex')
def latex(r:Latex,user=Depends(get_current_user)): return _record(user,'latex',r.model_dump(),latex_validate(r.latex))
@router.post('/units')
def units(r:Units,user=Depends(get_current_user)): return _record(user,'units',r.model_dump(),unit_check(r.expression))
@router.post('/units/compare')
def units_compare(r:UnitCompare,user=Depends(get_current_user)): return _record(user,'units',r.model_dump(),compare_units(r.left,r.right))
@router.post('/physics')
def physics(r:Physics,user=Depends(get_current_user)): return _record(user,'physics',r.model_dump(),physics_sanity(r.law,r.variables))
@router.post('/fbd')
def fbd(r:FBD,user=Depends(get_current_user)): return _record(user,'fbd',r.model_dump(),fbd_result(r.forces))
@router.post('/simulation')
def sim(r:Simulation,user=Depends(get_current_user)): return _record(user,'simulation',r.model_dump(),simulation(r.model,r.params))
@router.post('/code/static')
def code_static(r:Code,user=Depends(get_current_user)): return static_python(r.code).dict() if r.language=='python' else {'status':'unavailable','verified':False,'domain':'code_static','errors':['Only Python static analysis is built into this release.']}
@router.post('/code/run')
def code_run(r:Code,user=Depends(get_current_user)): return _record(user,'code_execution',r.model_dump(),run_student_code(r.code,r.language,r.timeout))
@router.post('/code/tests')
def code_tests(r:Tests,user=Depends(get_current_user)): return _record(user,'test_generation',r.model_dump(),generate_tests(r.code,r.cases))
@router.post('/code/complexity')
def code_complexity(r:Code,user=Depends(get_current_user)): return _record(user,'complexity',r.model_dump(),complexity_profile(r.code,r.language))
@router.post('/pal')
def pal(r:Expr,user=Depends(get_current_user)): return _record(user,'pal',r.model_dump(),pal_verify(r.expression,r.variable))
@router.post('/formal')
def formal(r:Formal,user=Depends(get_current_user)): return _record(user,'formal_logic',r.model_dump(),formal_logic(r.statement))

@router.get('/history')
def verification_history(user=Depends(get_current_user)):
    with database.engine.connect() as conn:
        rows=conn.execute(database.select(database.verification_runs).where(database.verification_runs.c.student_id==user['user_id']).order_by(database.verification_runs.c.id.desc()).limit(50)).mappings().all()
    return [dict(r) for r in rows]
