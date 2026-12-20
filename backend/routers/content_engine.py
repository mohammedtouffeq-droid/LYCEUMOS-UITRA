"""Lyceum Learning OS: Multimodal Learning Content Engine Router.

Exposes RESTful endpoints for composite lessons, typed learning blocks,
formative check-in evaluations, and accessible media transcripts.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from deps import get_current_user, get_current_user_or_guest
from domains.content.models import (
    CheckInEvaluationRequest,
    CheckInEvaluationResult,
    CompositeLesson,
    LearningBlock,
)
from domains.content.service import (
    ContentLookupError,
    evaluate_check_in,
    get_composite_lesson,
    get_content_block,
    get_media_transcript,
)

router = APIRouter(prefix="/api/content", tags=["content-engine"])


def _uid(user: dict) -> str:
    if user.get("role") == "guest":
        return "guest"
    return user.get("user_id") or "guest"


@router.get("/lessons/{pack_id}/{topic_slug}", response_model=CompositeLesson)
def get_lesson(pack_id: str, topic_slug: str, user=Depends(get_current_user_or_guest)):
    """Retrieves a complete CompositeLesson with sequenced multimodal LearningBlocks."""
    try:
        return get_composite_lesson(_uid(user), pack_id, topic_slug)
    except ContentLookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception:
        raise HTTPException(status_code=500, detail="Could not load this lesson.") from None


@router.get("/blocks/{pack_id}/{topic_slug}/{block_id}", response_model=LearningBlock)
def get_block(pack_id: str, topic_slug: str, block_id: str, user=Depends(get_current_user_or_guest)):
    """Retrieves a single standalone LearningBlock for modular embedding."""
    try:
        return get_content_block(pack_id, topic_slug, block_id)
    except ContentLookupError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.post("/interactive/evaluate", response_model=CheckInEvaluationResult)
def evaluate_interactive(payload: CheckInEvaluationRequest, user=Depends(get_current_user_or_guest)):
    """Evaluates an inline check-in question, recording verified mastery evidence."""
    try:
        return evaluate_check_in(_uid(user), payload)
    except ContentLookupError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception:
        raise HTTPException(status_code=500, detail="Could not evaluate your answer.") from None


@router.get("/media/{media_id}/transcript")
def get_transcript(media_id: str, user=Depends(get_current_user)):
    """Retrieves synchronized WebVTT captions and chapter markers for audio/video media."""
    return get_media_transcript(media_id)
