from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from routers.entitlements import require_feature
from services.reality_check import start_check, submit_check

router=APIRouter()

class RealityStart(BaseModel):
    topic:str=Field(min_length=1,max_length=255)
    context:str=Field(default='',max_length=5000)
    source:str=Field(default='completion',max_length=40)

class RealityAnswer(BaseModel):
    answer:str=Field(min_length=1,max_length=10000)
    confidence:float=Field(default=50,ge=0,le=100)
    time_spent_seconds:int=Field(default=45,ge=0,le=300)

@router.post('/api/reality-check/start')
def reality_start(payload:RealityStart,user=Depends(require_feature('tutor'))):
    try:return start_check(user['user_id'],payload.topic,payload.context,payload.source)
    except ValueError as e: raise HTTPException(400,str(e))

@router.post('/api/reality-check/{check_id}/submit')
def reality_submit(check_id:int,payload:RealityAnswer,user=Depends(require_feature('tutor'))):
    try:return submit_check(user['user_id'],check_id,payload.answer,payload.confidence,payload.time_spent_seconds)
    except ValueError as e: raise HTTPException(400,str(e))
