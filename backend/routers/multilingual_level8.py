from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

import database
from deps import get_current_user
from routers.entitlements import require_feature
from services.multilingual_level8 import (
    SUPPORTED_LANGUAGES,
    capability_matrix,
    cross_lingual_query,
    detect_languages,
    detect_script,
    explain_multilingual,
    normalize_language,
    prepare_input,
    voice_contract,
)

router = APIRouter()


class ExplainRequest(BaseModel):
    text: str = Field(min_length=1, max_length=12000)
    language: str = "en"
    profile: dict = Field(default_factory=dict)
    learning_context: dict = Field(default_factory=dict)
    retrieval_context: list[dict] = Field(default_factory=list)
    verify: Optional[bool] = None


class RetrievalRequest(BaseModel):
    query: str = Field(min_length=1, max_length=4000)
    language: str = "en"
    chunks: list[dict] = Field(default_factory=list)
    top_k: int = Field(default=8, ge=1, le=25)


class DetectRequest(BaseModel):
    text: str = Field(min_length=1, max_length=12000)


class LanguageProfileRequest(BaseModel):
    language: str = "en"
    medium: str = Field(default="english-medium", max_length=80)
    style: str = Field(default="natural-code-switching", max_length=100)
    script_preference: str = Field(default="auto", max_length=40)
    region: str = Field(default="india", max_length=80)
    code_switching: bool = True


@router.get('/api/i18n/level8/capabilities')
async def level8_capabilities(user=Depends(require_feature('tutor'))):
    return capability_matrix()


@router.get('/api/i18n/level8/languages')
async def level8_languages(user=Depends(require_feature('tutor'))):
    return {"count": len(SUPPORTED_LANGUAGES), "languages": SUPPORTED_LANGUAGES}


@router.post('/api/i18n/level8/detect')
async def level8_detect(payload: DetectRequest, user=Depends(require_feature('tutor'))):
    return {
        "detected_languages": detect_languages(payload.text),
        "script": detect_script(payload.text),
        "prepared": prepare_input(payload.text),
    }


@router.get('/api/i18n/level8/profile')
async def get_language_profile(user=Depends(require_feature('tutor'))):
    profile = database.get_profile(user['user_id']) or {}
    return {
        "language": profile.get("preferred_language", "en"),
        "medium": profile.get("language_medium", "english-medium"),
        "style": profile.get("language_style", "natural-code-switching"),
        "script_preference": profile.get("language_script", "auto"),
        "region": profile.get("language_region", "india"),
        "code_switching": bool(profile.get("language_code_switching", 1)),
    }


@router.put('/api/i18n/level8/profile')
async def set_language_profile(payload: LanguageProfileRequest, user=Depends(require_feature('tutor'))):
    language = normalize_language(payload.language)
    values = {
        "preferred_language": language,
        "language_medium": payload.medium,
        "language_style": payload.style,
        "language_script": payload.script_preference,
        "language_region": payload.region,
        "language_code_switching": 1 if payload.code_switching else 0,
    }
    try:
        updated = database.set_profile(user['user_id'], values)
    except Exception as exc:
        raise HTTPException(500, "Unable to save language profile.") from exc
    database.audit(user['user_id'], 'language_profile_updated', 'profile', user['user_id'], after=values)
    return {"saved": True, "profile": values, "database_result": updated}


@router.post('/api/i18n/level8/explain')
async def level8_explain(payload: ExplainRequest, user=Depends(require_feature('tutor'))):
    try:
        saved_profile = database.get_profile(user['user_id']) or {}
        merged_profile = {
            "language": saved_profile.get("preferred_language", payload.language),
            "medium": saved_profile.get("language_medium", payload.profile.get("medium", "english-medium")),
            "style": saved_profile.get("language_style", payload.profile.get("style", "natural-code-switching")),
            "script_preference": saved_profile.get("language_script", payload.profile.get("script_preference", "auto")),
            "region": saved_profile.get("language_region", payload.profile.get("region", "india")),
            "code_switching": bool(saved_profile.get("language_code_switching", payload.profile.get("code_switching", True))),
            **payload.profile,
        }
        server_learning_context = dict(payload.learning_context or {})
        try:
            mastery = database.get_mastery_map(user['user_id'])
            server_learning_context.setdefault('weak_topics', [x.get('topic') for x in mastery if x.get('mastery', 100) < 75][:10])
            server_learning_context.setdefault('mastery', {str(x.get('topic')): x.get('mastery') for x in mastery[:20]})
            goals = database.list_study_goals(user['user_id'])
            server_learning_context.setdefault('goals', [g.get('title') for g in goals[:5]])
        except Exception:
            # Learning context is an enhancement; multilingual teaching must remain available.
            pass
        result = explain_multilingual(
            payload.text,
            payload.language,
            merged_profile,
            server_learning_context,
            payload.retrieval_context,
            payload.verify,
        )
        try:
            database.log_learning_event(user['user_id'], 'multilingual_teacher_use', 'language', result['target_language'], result['intent'])
        except Exception:
            pass
        return result
    except RuntimeError as exc:
        raise HTTPException(503, str(exc)) from exc
    except Exception as exc:
        raise HTTPException(502, "Multilingual teacher provider failed.") from exc


@router.post('/api/i18n/level8/retrieve')
async def level8_retrieve(payload: RetrievalRequest, user=Depends(require_feature('tutor'))):
    return cross_lingual_query(payload.query, payload.language, payload.chunks, payload.top_k)


@router.get('/api/i18n/level8/voice-contract')
async def level8_voice_contract(user=Depends(require_feature('tutor'))):
    return voice_contract()
