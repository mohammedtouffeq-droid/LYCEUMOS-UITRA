from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

import database
from routers.entitlements import require_feature
from services.voice_personas import voice_catalog, get_voice, synthesize
from services.multilingual_level8 import normalize_language, SUPPORTED_LANGUAGES

router = APIRouter()


class VoicePreferenceRequest(BaseModel):
    voice_id: str = "premium_natural"
    speed: float = Field(default=1.0, ge=0.75, le=1.25)
    pitch: float = Field(default=0.0, ge=-6.0, le=6.0)
    style_intensity: float = Field(default=0.65, ge=0.0, le=1.0)
    auto_match_persona: bool = True


class SynthesisRequest(BaseModel):
    text: str = Field(min_length=1, max_length=12000)
    language: str = "en"
    voice_id: str = "premium_natural"
    speed: float = Field(default=1.0, ge=0.75, le=1.25)
    pitch: float = Field(default=0.0, ge=-6.0, le=6.0)
    style_intensity: float = Field(default=0.65, ge=0.0, le=1.0)


@router.get('/api/voice/level8/catalog')
async def level8_voice_catalog(user=Depends(require_feature('tutor'))):
    return voice_catalog()


@router.get('/api/voice/level8/profile')
async def level8_voice_profile(user=Depends(require_feature('tutor'))):
    profile = database.get_profile(user['user_id']) or {}
    voice_id = profile.get('preferred_voice') or 'premium_natural'
    try:
        voice = get_voice(voice_id)
    except ValueError:
        voice_id = 'premium_natural'; voice = get_voice(voice_id)
    return {
        'voice_id': voice_id,
        'voice': voice,
        'speed': float(profile.get('voice_speed') or 1.0),
        'pitch': float(profile.get('voice_pitch') or 0.0),
        'style_intensity': float(profile.get('voice_style_intensity') or 0.65),
        'auto_match_persona': bool(profile.get('voice_auto_persona', 1)),
    }


@router.put('/api/voice/level8/profile')
async def set_level8_voice_profile(payload: VoicePreferenceRequest, user=Depends(require_feature('tutor'))):
    try:
        voice = get_voice(payload.voice_id)
    except ValueError as exc:
        raise HTTPException(400, 'Unknown voice profile.') from exc
    values = {
        'preferred_voice': payload.voice_id,
        'voice_speed': payload.speed,
        'voice_pitch': payload.pitch,
        'voice_style_intensity': payload.style_intensity,
        'voice_auto_persona': 1 if payload.auto_match_persona else 0,
    }
    try:
        database.set_profile(user['user_id'], values)
        database.audit(user['user_id'], 'voice_profile_updated', 'profile', user['user_id'], after=values)
    except Exception as exc:
        raise HTTPException(500, 'Unable to save voice profile.') from exc
    return {'saved': True, 'profile': values, 'voice': voice}


@router.post('/api/voice/level8/synthesize')
async def level8_synthesize(payload: SynthesisRequest, user=Depends(require_feature('tutor'))):
    if user['role'] != 'student':
        raise HTTPException(403, 'Students only.')
    language = normalize_language(payload.language)
    if language not in SUPPORTED_LANGUAGES:
        raise HTTPException(400, 'Unsupported language.')
    try:
        result = synthesize(payload.text, language, payload.voice_id, payload.speed, payload.pitch, payload.style_intensity)
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(503, str(exc)) from exc
    except Exception as exc:
        raise HTTPException(502, 'Voice generation failed.') from exc
    database.log_learning_event(user['user_id'], 'multilingual_voice_teacher', 'voice', payload.voice_id)
    return {
        'status': result['status'],
        'cache_key': result['cache_key'],
        'provider': result.get('provider'),
        'model': result.get('model'),
        'language': language,
        'voice': result['voice'],
        'speed': result['speed'],
        'pitch': result['pitch'],
        'style_intensity': result['style_intensity'],
        'audio_url': f"/api/voice/level8/audio/{result['cache_key']}",
        'latency_ms': result.get('latency_ms'),
    }


@router.get('/api/voice/level8/audio/{cache_key}')
async def level8_audio(cache_key: str, user=Depends(require_feature('tutor'))):
    from pathlib import Path
    root = Path(__import__('os').getenv('LYCEUM_VOICE_CACHE_DIR', 'data/voice_cache')).resolve()
    candidate = (root / f'{cache_key}.mp3').resolve()
    if root not in candidate.parents or not candidate.exists():
        raise HTTPException(404, 'Audio not found.')
    return FileResponse(candidate, media_type='audio/mpeg', headers={'Cache-Control':'private, max-age=3600'})
