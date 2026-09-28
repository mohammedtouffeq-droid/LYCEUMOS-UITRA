from fastapi import APIRouter,Depends,HTTPException
from pydantic import BaseModel,Field
from deps import get_current_user
from routers.entitlements import require_feature
from sandbox import run_python
router=APIRouter(prefix='/api/sandbox',tags=['sandbox'])
class Code(BaseModel): code:str=Field(min_length=1,max_length=12000)
@router.post('/python')
def python_exec(payload:Code,user=Depends(require_feature("sandbox"))):
    try:return run_python(payload.code)
    except ValueError as e:raise HTTPException(400,str(e))
