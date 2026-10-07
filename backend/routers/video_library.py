"""Lyceum Video Lecture Library: RESTful API Router.

Endpoints for:
- Multilingual catalog navigation: Languages, Subjects, Chapters, Channels.
- Paginated search and filtering.
- Individual lecture playback view.
- Learner bookmarking & telemetry.
- Privileged admin ingestion with strict source verification.
"""
from __future__ import annotations
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request

from deps import get_current_user_or_guest, get_current_user, require_roles
from domains.video_library.models import (
    IngestVideoRequest,
    PaginatedLecturesResponse,
    VideoActionRequest,
    VideoLectureDetail,
)
from domains.video_library.batch_importer import BatchImporter, BatchIngestRequest
from domains.video_library.health_check import CatalogHealthCheckWorker
import database
from domains.video_library.service import (
    get_catalog_languages,
    get_catalog_boards,
    get_catalog_subjects,
    get_catalog_chapters,
    get_catalog_channels,
    query_catalog,
    get_lecture,
    record_learner_action,
    ingest_verified_lecture,
)

router = APIRouter(prefix="/api/video-lectures", tags=["video-lecture-library"])


def _uid(user: dict) -> str:
    return user.get("user_id") or "guest"


@router.get("/languages")
def list_languages():
    """Lists languages with active verified lecture counts in catalog."""
    return {"languages": get_catalog_languages()}


@router.get("/seed-catalog")
@router.post("/seed-catalog")
def seed_catalog():
    """Initializes or repopulates the verified video lecture catalog in database."""
    from scripts.seed_video_library import seed_video_library
    seed_video_library()
    return {"status": "ok", "languages": database.list_catalog_languages()}


@router.get("/boards")
def list_boards(language: Optional[str] = None):
    """Lists educational boards (CBSE, ICSE, SSC, etc.) with active verified counts."""
    return {"boards": get_catalog_boards(language)}


@router.get("/subjects")
def list_subjects(language: Optional[str] = None):
    """Lists subjects available (optionally filtered by language)."""
    return {"language": language, "subjects": get_catalog_subjects(language)}


@router.get("/chapters")
def list_chapters(
    language: Optional[str] = None,
    subject: Optional[str] = None
):
    """Lists syllabus chapters for a given language and/or subject."""
    return {
        "language": language,
        "subject": subject,
        "chapters": get_catalog_chapters(language, subject)
    }


@router.get("/channels")
def list_channels(
    language: Optional[str] = None,
    subject: Optional[str] = None,
    status: Optional[str] = None
):
    """Lists verified creator channels and candidate channels."""
    return {"channels": get_catalog_channels(language, subject, status)}


@router.get("/playlists")
def list_playlists(
    language: Optional[str] = None,
    subject: Optional[str] = None,
    channel_id: Optional[str] = None,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    user=Depends(get_current_user_or_guest)
):
    """Lists cataloged course playlists and video series."""
    return {"playlists": database.list_video_playlists(language, subject, channel_id, limit, offset)}


@router.get("", response_model=PaginatedLecturesResponse)
def get_lectures(
    language: Optional[str] = None,
    subject: Optional[str] = None,
    chapter: Optional[str] = None,
    channel_id: Optional[str] = None,
    board: Optional[str] = None,
    grade: Optional[str] = None,
    q: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=24, ge=1, le=100),
    user=Depends(get_current_user_or_guest)
):
    """Retrieves paginated, filtered, verified video lectures with smart fuzzy search."""
    return query_catalog(
        language=language,
        subject=subject,
        chapter=chapter,
        channel_id=channel_id,
        board=board,
        grade=grade,
        query=q,
        page=page,
        limit=limit,
    )


@router.get("/{lecture_id}", response_model=VideoLectureDetail)
def get_lecture_by_id(
    lecture_id: str,
    user=Depends(get_current_user_or_guest)
):
    """Retrieves an individual verified lecture with player details and related chapter videos."""
    lecture = get_lecture(lecture_id)
    if not lecture:
        raise HTTPException(status_code=404, detail="Video lecture not found.")
    return lecture


@router.post("/{lecture_id}/action")
def perform_lecture_action(
    lecture_id: str,
    req: VideoActionRequest,
    user=Depends(get_current_user_or_guest)
):
    """Handles learner actions: bookmark, watch_start, watch_complete, report_broken."""
    try:
        return record_learner_action(_uid(user), lecture_id, req)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.post("/{lecture_id}/watch-start")
def watch_start(lecture_id: str, user=Depends(get_current_user_or_guest)):
    try:
        return record_learner_action(_uid(user), lecture_id, VideoActionRequest(action="watch_start"))
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.post("/{lecture_id}/watch-complete")
def watch_complete(lecture_id: str, payload: Optional[Dict[str, Any]] = None, user=Depends(get_current_user_or_guest)):
    try:
        ts = payload.get("watched_seconds") if payload else None
        return record_learner_action(_uid(user), lecture_id, VideoActionRequest(action="watch_complete", timestamp_seconds=ts))
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.post("/{lecture_id}/bookmark")
def bookmark_lecture(lecture_id: str, user=Depends(get_current_user_or_guest)):
    try:
        return record_learner_action(_uid(user), lecture_id, VideoActionRequest(action="bookmark"))
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.post("/{lecture_id}/report-broken")
def report_broken_lecture(lecture_id: str, payload: Optional[Dict[str, Any]] = None, user=Depends(get_current_user_or_guest)):
    try:
        reason = payload.get("reason") if payload else "Reported unavailable"
        return record_learner_action(_uid(user), lecture_id, VideoActionRequest(action="report_broken", reason=reason))
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.post("/ingest", dependencies=[Depends(require_roles("admin", "platform_admin", "institution_admin", "teacher"))])
@router.post("/admin/ingest", dependencies=[Depends(require_roles("admin", "platform_admin", "institution_admin", "teacher"))])
def admin_ingest_lecture(
    req: IngestVideoRequest,
    user=Depends(get_current_user)
):
    """Privileged endpoint for importing a verified video lecture.
    
    Guarantees that original YouTube title is preserved verbatim.
    """
    try:
        return ingest_verified_lecture(req)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/admin/batch-ingest", dependencies=[Depends(require_roles("admin", "platform_admin", "institution_admin", "teacher"))])
def admin_batch_ingest_lectures(
    req: BatchIngestRequest,
    user=Depends(get_current_user)
):
    """Privileged endpoint for importing batches of educational playlist videos."""
    try:
        return BatchImporter.execute_batch_import(req, delay_seconds=0.1)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/admin/jobs", dependencies=[Depends(require_roles("admin", "platform_admin", "institution_admin", "teacher"))])
def admin_get_jobs(
    limit: int = Query(default=20, ge=1, le=100),
    user=Depends(get_current_user)
):
    """Lists recent ingestion and health check jobs."""
    return {"jobs": database.list_ingestion_jobs(limit=limit)}


@router.get("/admin/jobs/{job_id}", dependencies=[Depends(require_roles("admin", "platform_admin", "institution_admin", "teacher"))])
def admin_get_job_detail(
    job_id: str,
    user=Depends(get_current_user)
):
    """Retrieves progress and logs for a specific batch job."""
    job = database.get_ingestion_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@router.post("/admin/health-check", dependencies=[Depends(require_roles("admin", "platform_admin", "institution_admin"))])
def admin_trigger_health_check(
    payload: Optional[Dict[str, Any]] = None,
    user=Depends(get_current_user)
):
    """Triggers an automated catalog sweep to detect unavailable or private YouTube videos."""
    limit = payload.get("limit") if payload else None
    return CatalogHealthCheckWorker.run_health_check(limit=limit, delay_seconds=0.05)
