from __future__ import annotations
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from deps import get_current_user
from services.contextual_audio import start_session, render_overlay, list_events
from services.exam_sprint import start_sprint, get_sprint, complete_task

router=APIRouter()

class AudioStart(BaseModel):
    media_id:str=Field(min_length=1,max_length=255)
    target_language:str='en'
    locale:str|None=None
    region:str='india'
    style:str='natural-code-switching'
    title:str|None=None
class AudioOverlay(BaseModel):
    at_seconds:float=Field(ge=0)
    source_text:str=Field(min_length=1,max_length=12000)
    graph_context:dict|None=None
    profile:dict|None=None
class SprintStart(BaseModel):
    title:str='Exam Sprint'
    course_id:int|None=None
    exam_at:str|None=None
    available_minutes:int|None=Field(default=None,ge=30,le=1440)
    syllabus:list=Field(default_factory=list)
    exam_pattern:dict=Field(default_factory=dict)
class SprintTask(BaseModel):
    status:str='completed'

@router.post('/api/contextual-audio/start')
def audio_start(p:AudioStart,user=Depends(get_current_user)):
    try:return start_session(user['user_id'],p.media_id,p.target_language,p.locale,p.region,p.style,p.title)
    except ValueError as e: raise HTTPException(400,str(e))

@router.post('/api/contextual-audio/{session_id}/overlay')
def audio_overlay(session_id:int,p:AudioOverlay,user=Depends(get_current_user)):
    try:return render_overlay(user['user_id'],session_id,p.at_seconds,p.source_text,p.graph_context,p.profile)
    except ValueError as e: raise HTTPException(404,str(e))

@router.get('/api/contextual-audio/{session_id}/events')
def audio_events(session_id:int,user=Depends(get_current_user)):
    try:return list_events(user['user_id'],session_id)
    except ValueError as e: raise HTTPException(404,str(e))

@router.post('/api/exam-sprint/start')
def sprint_start(p:SprintStart,user=Depends(get_current_user)):
    try:return start_sprint(user['user_id'],p.title,p.course_id,p.exam_at,p.available_minutes,p.syllabus,p.exam_pattern)
    except ValueError as e: raise HTTPException(400,str(e))

@router.get('/api/exam-sprint/{session_id}')
def sprint_get(session_id:int,user=Depends(get_current_user)):
    try:return get_sprint(user['user_id'],session_id)
    except ValueError as e: raise HTTPException(404,str(e))

@router.post('/api/exam-sprint/{session_id}/tasks/{task_id}')
def sprint_task(session_id:int,task_id:int,p:SprintTask,user=Depends(get_current_user)):
    try:return complete_task(user['user_id'],session_id,task_id,p.status)
    except ValueError as e: raise HTTPException(404,str(e))
