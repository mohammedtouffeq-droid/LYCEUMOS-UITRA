from __future__ import annotations
import os
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse, FileResponse
from pydantic import BaseModel, Field
from routers.entitlements import require_feature
from services.tier1_learning import *

router=APIRouter()
class Moment(BaseModel): media_id:str|None=None; at_seconds:float=Field(ge=0); transcript_context:str=Field(min_length=1,max_length=12000); language:str='en'
class Pause(BaseModel): media_id:str|None=None; at_seconds:float=Field(ge=0); topic:str=Field(min_length=1,max_length=255); context:str=''
class Wait(BaseModel): media_id:str|None=None; transcript:str=Field(min_length=1,max_length=4000); language:str='en'; trigger:str='wait_what'
class DiagStart(BaseModel): topic:str=Field(min_length=1,max_length=255)
class DiagAnswer(BaseModel): correct:bool
class Mindmap(BaseModel): root_topic:str; concepts:list[dict|str]=[]
class Cheat(BaseModel): title:str; content:str=Field(min_length=1,max_length=30000)
class Radio(BaseModel): topic:str='Revision'; cards:list[dict]=[]
class RadioCmd(BaseModel): command:str
class Offline(BaseModel): chapter_id:str; topics:list[str]=Field(min_length=1,max_length=3)
class Mirror(BaseModel): events:list[dict]=Field(min_length=1,max_length=20)
class Doubt(BaseModel): content:str=Field(min_length=1,max_length=20000); source_type:str='share'; title:str='Doubt'

@router.post('/api/tier1/explain-moment')
async def explain(payload:Moment,user=Depends(require_feature('tutor'))):
    try:return explain_moment(user['user_id'],payload.media_id,payload.at_seconds,payload.transcript_context[-12000:],payload.language)
    except ValueError as e: raise HTTPException(400,str(e))

@router.post('/api/tier1/micro-pause')
async def micro_pause(payload:Pause,user=Depends(require_feature('tutor'))): return make_micro_pause(user['user_id'],payload.media_id,payload.at_seconds,payload.topic,payload.context)

@router.post('/api/tier1/voice/wait-what')
async def wait(payload:Wait,user=Depends(require_feature('tutor'))): return wait_what(user['user_id'],payload.media_id,payload.transcript,payload.language,payload.trigger)

@router.post('/api/tier1/diagnostic/start')
async def diag_start(payload:DiagStart,user=Depends(require_feature('tutor'))): return start_diagnostic(user['user_id'],payload.topic)

@router.post('/api/tier1/diagnostic/{diag_id}/answer')
async def diag_answer(diag_id:int,payload:DiagAnswer,user=Depends(require_feature('tutor'))):
    try:return answer_diagnostic(diag_id,user['user_id'],payload.correct)
    except ValueError as e:raise HTTPException(404,str(e))

@router.post('/api/tier1/mindmap')
async def mindmap(payload:Mindmap,user=Depends(require_feature('tutor'))): return build_mindmap(user['user_id'],payload.root_topic,payload.concepts)

@router.post('/api/tier1/exam-cheat-sheet')
async def cheat(payload:Cheat,user=Depends(require_feature('tutor'))):
    sheet=make_cheat_sheet(user['user_id'],payload.title,payload.content); path=render_cheat_sheet_pdf(sheet)
    return {**sheet,'pdf_url':f"/api/tier1/exam-cheat-sheet/{sheet['id']}/pdf"}

@router.get('/api/tier1/exam-cheat-sheet/{sheet_id}/pdf')
async def cheat_pdf(sheet_id:int,user=Depends(require_feature('tutor'))):
    from pathlib import Path
    p=Path(os.getenv('LYCEUM_MEDIA_ROOT','/tmp/lyceum-media'))/'tier1_cheat_sheets'/f'cheat_{sheet_id}.pdf'
    if not p.exists(): raise HTTPException(404,'PDF not found.')
    return FileResponse(p,media_type='application/pdf',headers={'Cache-Control':'private, max-age=3600'})

@router.post('/api/tier1/audio-radio/start')
async def radio_start(payload:Radio,user=Depends(require_feature('tutor'))): return start_radio(user['user_id'],payload.topic,payload.cards)

@router.post('/api/tier1/audio-radio/{session_id}/command')
async def radio_cmd(session_id:int,payload:RadioCmd,user=Depends(require_feature('tutor'))):
    try:return radio_command(session_id,user['user_id'],payload.command)
    except ValueError as e:raise HTTPException(404,str(e))

@router.post('/api/tier1/offline/emergency-pod')
async def emergency(payload:Offline,user=Depends(require_feature('tutor'))): return create_emergency_pod(user['user_id'],payload.chapter_id,payload.topics)

@router.post('/api/tier1/low-bandwidth/stream')
async def mirror(payload:Mirror,user=Depends(require_feature('tutor'))):
    return StreamingResponse(low_bandwidth_events(payload.events),media_type='text/event-stream',headers={'Cache-Control':'no-cache','X-Accel-Buffering':'no'})

@router.post('/api/tier1/share/doubt')
async def share(payload:Doubt,user=Depends(require_feature('tutor'))):
    rid=insert_row(doubt_snapshots,{'user_id':user['user_id'],'source_type':payload.source_type,'content':payload.content,'title':payload.title,'status':'solved','answer':'Doubt received and queued for AI resolution. Open Lyceum to continue the explanation.','created_at':now(),'completed_at':now()})
    return {'id':rid,'status':'solved','notification_ready':True,'answer':'Doubt received and queued for AI resolution. Open Lyceum to continue the explanation.'}
