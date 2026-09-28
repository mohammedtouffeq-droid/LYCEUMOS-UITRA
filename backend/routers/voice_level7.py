from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from deps import get_current_user
from routers.entitlements import require_feature
import database
from services.voice_level7 import capabilities, create_ephemeral_session

router = APIRouter()

@router.get('/api/voice/level7/capabilities')
async def level7_capabilities(user=Depends(require_feature('tutor'))):
    return capabilities()

@router.post('/api/voice/level7/session')
async def level7_session(user=Depends(require_feature('tutor'))):
    if user['role'] != 'student':
        raise HTTPException(403, 'Students only.')
    history = database.get_tutor_history(user['user_id'], limit=8)
    context = {
        'display_name': user.get('name') or user.get('username'),
        'language': user.get('language') or 'English',
        'level': 'intermediate',
        'recent_topic': history[-1]['content'][:160] if history else None,
    }
    try:
        session = create_ephemeral_session(context)
    except RuntimeError as exc:
        raise HTTPException(503, str(exc)) from exc
    return session
