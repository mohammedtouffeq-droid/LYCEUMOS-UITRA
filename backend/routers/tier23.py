from __future__ import annotations
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from deps import get_current_user
from services.tier23 import *
router=APIRouter()
class Micro(BaseModel): media_id:str=''; segments:List[Dict[str,Any]]=Field(default_factory=list)
class Playground(BaseModel): kind:str; source_text:str; title:Optional[str]=None; language:str='text'
class Debate(BaseModel): topic:str; side:str='pro'
class Turn(BaseModel): text:str=Field(min_length=1,max_length=8000)
class Pom(BaseModel): minutes:int=Field(ge=1,le=180)
class Tick(BaseModel): focused_seconds:int=Field(default=60,ge=0); distraction_seconds:int=Field(default=0,ge=0)
class Ghost(BaseModel): topic:str; attempt_snapshot:Dict[str,Any]; friend_id:Optional[str]=None
class Widget(BaseModel): item_id:str; prompt:str; answer:str; due_at:Optional[str]=None
class Comic(BaseModel): topic:str; failed_attempts:int=Field(ge=2); style:str='3-panel educational comic'
class Confusion(BaseModel): signals:Dict[str,float]
class Whisper(BaseModel): rms_db:float; pitch_hz:float=150; speech_rate:float=0.9
@router.post('/api/tier23/micro-pause/schedule')
async def micro(p:Micro,u=Depends(get_current_user)): return schedule_micro_pause(u['user_id'],p.media_id,p.segments)
@router.post('/api/tier23/playground')
async def playground(p:Playground,u=Depends(get_current_user)):
    try:return create_playground(u['user_id'],p.kind,p.source_text,p.title,p.language)
    except ValueError as e:raise HTTPException(400,str(e))
@router.post('/api/tier23/debate/start')
async def debate(p:Debate,u=Depends(get_current_user)): return start_debate(u['user_id'],p.topic,p.side)
@router.post('/api/tier23/debate/{session_id}/turn')
async def debate_turn_api(session_id:int,p:Turn,u=Depends(get_current_user)):
    try:return debate_turn(u['user_id'],session_id,p.text)
    except ValueError as e:raise HTTPException(404,str(e))
@router.post('/api/tier23/reverse-pomodoro/start')
async def pom(p:Pom,u=Depends(get_current_user)): return start_reverse_pomodoro(u['user_id'],p.minutes)
@router.post('/api/tier23/reverse-pomodoro/{session_id}/tick')
async def pom_tick(session_id:int,p:Tick,u=Depends(get_current_user)):
    try:return tick_reverse_pomodoro(u['user_id'],session_id,p.focused_seconds,p.distraction_seconds)
    except ValueError as e:raise HTTPException(404,str(e))
@router.post('/api/tier23/ghost-duel')
async def ghost(p:Ghost,u=Depends(get_current_user)): return create_ghost(u['user_id'],p.topic,p.attempt_snapshot,p.friend_id)
@router.post('/api/tier23/sr-widget')
async def widget(p:Widget,u=Depends(get_current_user)): return create_sr_widget(u['user_id'],p.item_id,p.prompt,p.answer,p.due_at)
@router.post('/api/tier23/comic')
async def comic(p:Comic,u=Depends(get_current_user)):
    try:return build_comic_job(u['user_id'],p.topic,p.failed_attempts,p.style)
    except ValueError as e:raise HTTPException(400,str(e))
@router.post('/api/tier23/confusion')
async def confusion(p:Confusion,u=Depends(get_current_user)): return record_confusion(u['user_id'],p.signals)
@router.post('/api/tier23/whisper/detect')
async def whisper(p:Whisper,u=Depends(get_current_user)): return detect_whisper(u['user_id'],p.model_dump())
