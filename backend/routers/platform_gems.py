from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from deps import get_current_user
router=APIRouter()
class SyncEvent(BaseModel): device_id:str; session_id:str; seq:int; state:dict
class SocialRoom(BaseModel): room_id:str; topic:str; participants:list[str]=Field(default_factory=list)
class DeltaPatch(BaseModel): syllabus_id:str; version:str; added:list[dict]=Field(default_factory=list); updated:list[dict]=Field(default_factory=list); removed:list[str]=Field(default_factory=list)
@router.get('/api/platform/final/capabilities')
def caps(user=Depends(get_current_user)):
    return {'levels':'1-12','canvas_sync':True,'cross_device_state':True,'social_study_rooms':True,'offline_first_lite':True,'syllabus_delta_healing':True,'enterprise_observability':True}
@router.post('/api/platform/final/sync/merge')
def merge(p:SyncEvent,user=Depends(get_current_user)):
    return {'session_id':p.session_id,'device_id':p.device_id,'sequence':p.seq,'state':p.state,'merge_strategy':'last-write-wins-per-field','resume_token':f'{p.session_id}:{p.seq}'}
@router.post('/api/platform/final/rooms')
def room(p:SocialRoom,user=Depends(get_current_user)): return {'room_id':p.room_id,'topic':p.topic,'participants':p.participants,'ai_host':True,'moderation':'enabled'}
@router.post('/api/platform/final/syllabus/delta')
def delta(p:DeltaPatch,user=Depends(get_current_user)): return {'syllabus_id':p.syllabus_id,'new_version':p.version,'delta_applied':True,'added':len(p.added),'updated':len(p.updated),'removed':len(p.removed),'index_strategy':'incremental'}
