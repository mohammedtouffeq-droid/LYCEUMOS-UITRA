"""Voice input: audio -> text -> existing Lyceum tutor."""
import os
import requests
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from deps import get_current_user
from routers.entitlements import require_feature
import ai_tutor
import database

router = APIRouter()

@router.post('/api/voice/listen')
async def voice_listen(
    file: UploadFile = File(...),
    explain_level: str = Form(default='intermediate'),
    user=Depends(require_feature('tutor')),
):
    if user['role'] != 'student':
        raise HTTPException(403, 'Students only.')
    if not file.content_type or not file.content_type.startswith(('audio/', 'video/')):
        raise HTTPException(400, 'Please upload an audio recording.')
    audio = await file.read()
    if not audio or len(audio) > 15 * 1024 * 1024:
        raise HTTPException(400, 'Audio must be between 1 byte and 15 MB.')
    key = os.getenv('OPENAI_API_KEY')
    if not key:
        raise HTTPException(503, 'Voice transcription is not configured. Set OPENAI_API_KEY for speech-to-text.')
    try:
        resp = requests.post(
            'https://api.openai.com/v1/audio/transcriptions',
            headers={'Authorization': f'Bearer {key}'},
            files={'file': (file.filename or 'voice.webm', audio, file.content_type)},
            data={'model': os.getenv('OPENAI_TRANSCRIBE_MODEL', 'gpt-4o-mini-transcribe')},
            timeout=60,
        )
        resp.raise_for_status()
        transcript = (resp.json().get('text') or '').strip()
    except requests.RequestException as exc:
        raise HTTPException(502, 'Voice transcription provider is temporarily unavailable.') from exc
    if not transcript:
        raise HTTPException(422, 'No speech was detected. Please try again.')
    level = explain_level if explain_level in ('basic','intermediate','advanced') else 'intermediate'
    history = database.get_tutor_history(user['user_id'], limit=20)
    reply = ai_tutor.get_tutor_reply([{'role': r['role'], 'content': r['content']} for r in history], transcript, level)
    database.save_tutor_message(user['user_id'], 'user', transcript, level)
    database.save_tutor_message(user['user_id'], 'assistant', reply)
    database.log_learning_event(user['user_id'], 'voice_tutor', 'tutor')
    return {'transcript': transcript, 'reply': reply}
