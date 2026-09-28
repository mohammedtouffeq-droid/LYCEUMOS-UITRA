from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from deps import get_current_user
from services.adaptive_engine import sm2,bkt,next_review,recommendation
from services.realtime_gateway import media_config
import bci_adapter

router=APIRouter(prefix='/api/future',tags=['future-runtime'])
class AdaptiveInput(BaseModel):
    topic:str=Field(min_length=1,max_length=200); correct:bool
    prior_mastery:float=Field(.5,ge=0,le=1); interval_days:int=Field(1,ge=1,le=3650)
    repetitions:int=Field(0,ge=0); easiness:float=Field(2.5,ge=1.3,le=3.0); quality:int=Field(3,ge=0,le=5)
class BCICapability(BaseModel):
    device_type:str=Field(min_length=1,max_length=100); consented:bool=False

@router.post('/adaptive/evaluate')
def evaluate(p:AdaptiveInput,user=Depends(get_current_user)):
    interval,reps,ef=sm2(p.interval_days,p.repetitions,p.easiness,p.quality)
    mastery=bkt(p.prior_mastery,p.correct)
    return {'mastery':mastery,'sm2':{'interval_days':interval,'repetitions':reps,'easiness':ef,'next_review':next_review(interval)},'next':recommendation(p.topic,mastery,interval<=1)}

@router.get('/realtime/media')
def realtime(user=Depends(get_current_user)): return media_config()

@router.post('/bci/capability')
def capability(p:BCICapability,user=Depends(get_current_user)):
    return bci_adapter.device_capability(p.device_type,p.consented)
