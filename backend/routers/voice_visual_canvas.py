from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from deps import get_current_user
from services.voice_visual_canvas import start_voice_visual, apply_voice_visual_command, get_voice_visual

router=APIRouter()
class Start(BaseModel):
    title:str=Field(default='Voice Visual Canvas',max_length=255)
    language:str=Field(default='en',max_length=32)
class Command(BaseModel):
    command:str=Field(min_length=1,max_length=4000)

@router.post('/api/voice-visual-canvas/start')
def start(p:Start,user=Depends(get_current_user)):
    return start_voice_visual(user['user_id'],p.title,p.language)

@router.post('/api/voice-visual-canvas/{session_id}/command')
def command(session_id:int,p:Command,user=Depends(get_current_user)):
    try:return apply_voice_visual_command(user['user_id'],session_id,p.command)
    except ValueError as e:raise HTTPException(400,str(e))

@router.get('/api/voice-visual-canvas/{session_id}')
def get(session_id:int,user=Depends(get_current_user)):
    try:return get_voice_visual(user['user_id'],session_id)
    except ValueError as e:raise HTTPException(404,str(e))
