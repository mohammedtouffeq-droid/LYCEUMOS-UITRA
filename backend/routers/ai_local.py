from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from deps import get_current_user
from ai_tutor import get_tutor_reply
from services.ai_runtime import resolve
router=APIRouter(prefix='/api/ai',tags=['ai'])
class TutorReq(BaseModel):
    question:str=Field(min_length=1,max_length=8000); level:str='intermediate'
@router.post('/local-tutor')
def local_tutor(payload:TutorReq,user=Depends(get_current_user)):
    result=resolve(payload.question,payload.level,lambda:get_tutor_reply([],payload.question,payload.level))
    return {'answer':result.answer,'mode':result.mode,'provider':result.provider,'provider_configured':result.configured}
