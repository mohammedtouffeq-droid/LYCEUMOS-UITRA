"""Lyceum Video Lecture Library: Domain Business Logic & Catalog Ingestion Service.

Coordinates:
- Multilingual hierarchical catalog browsing (Language -> Subject -> Chapter -> Channel -> Lecture).
- Duplicate prevention and exact original title preservation.
- Safe search index synchronization.
- Integration with Lyceum Learning OS bookmarks and events.
"""
from __future__ import annotations
import json
import secrets
from typing import Any, Dict, List, Optional
from datetime import datetime, timezone

import database
from .models import (
    IngestVideoRequest,
    PaginatedLecturesResponse,
    VideoActionRequest,
    VideoLectureDetail,
    VideoLectureItem,
)
from .youtube_provider import YouTubeProvider


def get_catalog_languages() -> List[Dict[str, Any]]:
    """Lists languages with active verified lecture counts."""
    return database.list_catalog_languages()


def get_catalog_boards(language: Optional[str] = None) -> List[Dict[str, Any]]:
    """Lists educational boards (CBSE, ICSE, SSC, etc.) with active verified counts."""
    return database.list_catalog_boards(language)


def get_catalog_subjects(language: Optional[str] = None) -> List[Dict[str, Any]]:
    """Lists subjects available (optionally filtered by language)."""
    return database.list_catalog_subjects(language)


def get_catalog_chapters(language: Optional[str] = None, subject: Optional[str] = None) -> List[Dict[str, Any]]:
    """Lists syllabus chapters available for a given language and subject."""
    return database.list_catalog_chapters(language, subject)


def get_catalog_channels(language: Optional[str] = None, subject: Optional[str] = None, status: Optional[str] = None) -> List[Dict[str, Any]]:
    """Lists verified creator channels and candidate channels."""
    return database.list_catalog_channels(language, subject, status)


def query_catalog(
    language: Optional[str] = None,
    subject: Optional[str] = None,
    chapter: Optional[str] = None,
    channel_id: Optional[str] = None,
    board: Optional[str] = None,
    grade: Optional[str] = None,
    query: Optional[str] = None,
    page: int = 1,
    limit: int = 24,
) -> PaginatedLecturesResponse:
    """Retrieves paginated, filtered, verified lectures with smart fuzzy search."""
    offset = max(0, (page - 1) * limit)
    raw = database.query_video_lectures(
        language=language,
        subject=subject,
        chapter=chapter,
        channel_id=channel_id,
        board=board,
        grade=grade,
        query=query,
        limit=limit,
        offset=offset,
    )
    items = [VideoLectureItem(**item) for item in raw["items"]]
    return PaginatedLecturesResponse(
        total=raw["total"],
        page=page,
        limit=limit,
        items=items,
        corrected_query=raw.get("corrected_query"),
        fallback_used=raw.get("fallback_used", False),
    )


def get_lecture(lecture_id: str) -> Optional[VideoLectureDetail]:
    """Retrieves an individual verified lecture with player details."""
    raw = database.get_video_lecture_by_id(lecture_id)
    if not raw:
        return None
    return VideoLectureDetail(**raw)


def record_learner_action(user_id: str, lecture_id: str, req: VideoActionRequest) -> Dict[str, Any]:
    """Handles bookmarking, watch event logging, and problem reports."""
    lecture = database.get_video_lecture_by_id(lecture_id)
    if not lecture:
        raise ValueError(f"Lecture '{lecture_id}' not found.")

    title = lecture["original_title"]

    if req.action == "bookmark":
        # Save via canonical learning bookmarks engine
        bid = database.bookmark(user_id, "video_lecture", lecture_id, title)
        database.log_learning_event(
            user_id, "video_lecture_bookmarked", "video_lecture", lecture_id,
            json.dumps({"title": title, "chapter": lecture["chapter"]})
        )
        return {"status": "saved", "bookmark_id": bid, "action": "bookmark"}

    elif req.action in {"watch_start", "watch_complete"}:
        # Note: watching does NOT artificially inflate BKT mastery (Rule 8)
        database.log_learning_event(
            user_id, f"video_lecture_{req.action}", "video_lecture", lecture_id,
            json.dumps({
                "title": title,
                "timestamp_seconds": req.timestamp_seconds,
                "subject": lecture["subject"],
                "chapter": lecture["chapter"]
            })
        )
        return {"status": "recorded", "action": req.action}

    elif req.action == "report_broken":
        database.log_learning_event(
            user_id, "video_lecture_reported", "video_lecture", lecture_id,
            json.dumps({"reason": req.reason or "Reported unavailable"})
        )
        return {"status": "reported", "action": req.action}

    return {"status": "ok"}


def ingest_verified_lecture(req: IngestVideoRequest) -> Dict[str, Any]:
    """Ingests a verified video lecture.
    
    CRITICAL RULE ENFORCEMENT:
    1. Extracts valid 11-char YouTube ID.
    2. Fetches exact live original title via YouTubeProvider or accepts pre-verified title.
    3. Never invents or fabricates titles.
    4. Automatically prevents duplicate video records.
    """
    yt_id = YouTubeProvider.extract_video_id(req.youtube_url_or_id)
    if not yt_id:
        raise ValueError(f"Invalid YouTube URL or ID: '{req.youtube_url_or_id}'.")

    # Fetch live metadata or use pre-verified title
    live_meta = YouTubeProvider.fetch_live_metadata(yt_id)
    original_title = ""
    thumbnail = ""

    if live_meta and live_meta.get("original_title"):
        original_title = live_meta["original_title"]
        thumbnail = live_meta.get("thumbnail_url") or YouTubeProvider.get_thumbnail_url(yt_id)
    elif req.verified_title and req.verified_title.strip():
        # Pre-verified against actual YouTube source
        original_title = req.verified_title.strip()
        thumbnail = YouTubeProvider.get_thumbnail_url(yt_id)
    else:
        # Cannot verify title -> fail closed, never guess!
        raise ValueError(
            f"Cannot verify YouTube video title for ID '{yt_id}'. "
            "Rule #1: YouTube titles must be authoritatively verified and never guessed."
        )

    video_data = {
        "youtube_video_id": yt_id,
        "youtube_url": YouTubeProvider.get_canonical_url(yt_id),
        "original_title": original_title,
        "channel_id": req.channel_id,
        "thumbnail_url": thumbnail,
        "duration_seconds": None,
        "duration_formatted": None,
        "published_at": None,
        "language": req.language,
        "subject": req.subject,
        "board": req.board,
        "grade": req.grade,
        "chapter": req.chapter,
        "topic": req.topic,
        "academic_tags": req.academic_tags,
        "verification_status": "VERIFIED",
        "quality_rating": "PRIMARY",
    }

    result = database.upsert_video_lecture(video_data)

    # Sync with Lyceum Global Search index
    try:
        _sync_lecture_to_search_index(result["id"], video_data)
    except Exception:
        pass

    lecture = database.get_video_lecture_by_id(result["id"])
    if lecture:
        return {**lecture, **result}
    return {**video_data, **result}


def _sync_lecture_to_search_index(video_id: str, video_data: Dict[str, Any]):
    """Indexes lecture into search_media_documents for universal search integration."""
    from database.core import engine
    from database.phase345 import search_media_documents
    from sqlalchemy import select, insert, update

    now = datetime.now(timezone.utc).isoformat()
    title = video_data["original_title"]
    body = f"{video_data['subject']} {video_data['chapter']} {video_data.get('topic') or ''} {video_data['language']}"
    meta = json.dumps({
        "subject": video_data["subject"],
        "chapter": video_data["chapter"],
        "language": video_data["language"],
        "youtube_url": video_data["youtube_url"],
        "thumbnail_url": video_data.get("thumbnail_url"),
    })

    with engine.begin() as conn:
        existing = conn.execute(
            select(search_media_documents.c.id)
            .where(
                search_media_documents.c.entity_type == "video_lecture",
                search_media_documents.c.entity_id == video_id
            )
        ).scalar_one_or_none()

        if existing:
            conn.execute(
                update(search_media_documents)
                .where(search_media_documents.c.id == existing)
                .values(title=title, body=body, metadata_json=meta, updated_at=now)
            )
        else:
            conn.execute(
                insert(search_media_documents).values(
                    entity_type="video_lecture",
                    entity_id=video_id,
                    owner_id="system_catalog",
                    title=title,
                    body=body,
                    language=video_data.get("language", "en")[:20],
                    metadata_json=meta,
                    updated_at=now
                )
            )
