from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from deps import get_current_user
from lyceum_ai_engine.personal_ai import personal_context, set_profile, observe_style, style_profile, build_prompt_addendum

router=APIRouter()
class ProfileIn(BaseModel):
    preferred_name: str|None=None
    language: str|None=None
    timezone: str|None=None
    metadata: dict=Field(default_factory=dict)
    privacy: dict|None=None
class StyleIn(BaseModel):
    style: str
    signal: float=1.0
    source: str="conversation"

@router.get('/api/personal-ai/context')
def context(topic: str|None=None,user=Depends(get_current_user)):
    return personal_context(user['user_id'],topic)
@router.get('/api/personal-ai/profile')
def profile(user=Depends(get_current_user)):
    return personal_context(user['user_id'])['student_profile']
@router.put('/api/personal-ai/profile')
def profile_update(payload:ProfileIn,user=Depends(get_current_user)):
    return set_profile(user['user_id'],payload.preferred_name,payload.language,payload.timezone,payload.metadata,payload.privacy)
@router.post('/api/personal-ai/style/observe')
def style_observe(payload:StyleIn,user=Depends(get_current_user)):
    try: observe_style(user['user_id'],payload.style,payload.signal,payload.source)
    except ValueError as e: raise HTTPException(400,str(e))
    return style_profile(user['user_id'])
@router.get('/api/personal-ai/prompt-context')
def prompt_context(topic: str|None=None,user=Depends(get_current_user)):
    return {'addendum':build_prompt_addendum(user['user_id'],topic)}
@router.get('/api/personal-ai/health')
def health(user=Depends(get_current_user)):
    c=personal_context(user['user_id']); return {'status':'ok','durable_profile':True,'mastery':True,'mistakes':True,'goals':True,'style_observations':True,'context_items':len(c['memory']['recent_episodes'])}
