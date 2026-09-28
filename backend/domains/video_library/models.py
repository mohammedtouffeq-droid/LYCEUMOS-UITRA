"""Lyceum Video Lecture Library: Pydantic Validation & Transfer Models.

Enforces strict separation of Layer A (Original YouTube Source Metadata)
and Layer B (Lyceum Academic Taxonomy).
"""
from __future__ import annotations
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class ChannelModel(BaseModel):
    id: str
    channel_name: str
    youtube_channel_id: Optional[str] = None
    youtube_channel_url: str
    primary_language: str
    secondary_languages: List[str] = Field(default_factory=list)
    subjects: List[str] = Field(default_factory=list)
    description: Optional[str] = ""
    quality_tier: str = "PRIMARY" # PRIMARY, SECONDARY, SUPPLEMENTARY
    verification_status: str = "VERIFIED"
    source: str = "curated_registry"


class SourceVideoMetadata(BaseModel):
    """Layer A: Exact, immutable YouTube resource metadata."""
    youtube_video_id: str = Field(min_length=5, max_length=30)
    youtube_url: str
    original_title: str = Field(min_length=1, max_length=500) # EXACT TITLE FROM CREATOR
    channel_id: str
    channel_name: Optional[str] = None
    thumbnail_url: Optional[str] = None
    duration_seconds: Optional[int] = None
    duration_formatted: Optional[str] = None
    published_at: Optional[str] = None


class AcademicMetadata(BaseModel):
    """Layer B: Lyceum Academic Taxonomy."""
    language: str = Field(min_length=2, max_length=50)
    subject: str = Field(min_length=2, max_length=100)
    board: Optional[str] = None
    grade: Optional[str] = None
    chapter: str = Field(min_length=2, max_length=150)
    topic: Optional[str] = None
    subtopic: Optional[str] = None
    academic_tags: List[str] = Field(default_factory=list)
    description: Optional[str] = None


class VideoLectureItem(BaseModel):
    """Normalized Video Lecture combining Layer A and Layer B."""
    id: str
    youtube_video_id: str
    youtube_url: str
    original_title: str
    channel_id: str
    channel_name: Optional[str] = None
    channel_tier: Optional[str] = "PRIMARY"
    thumbnail_url: Optional[str] = None
    duration_seconds: Optional[int] = None
    duration_formatted: Optional[str] = None
    published_at: Optional[str] = None
    language: str
    subject: str
    board: Optional[str] = None
    grade: Optional[str] = None
    chapter: str
    topic: Optional[str] = None
    academic_tags: List[str] = Field(default_factory=list)
    verification_status: str = "VERIFIED"
    quality_rating: str = "PRIMARY"
    created_at: Optional[str] = None


class VideoLectureDetail(VideoLectureItem):
    """Full detail view including channel link, description, and related lectures in chapter."""
    youtube_channel_url: Optional[str] = None
    description: Optional[str] = None
    related_lectures: List[Dict[str, Any]] = Field(default_factory=list)


class PaginatedLecturesResponse(BaseModel):
    total: int
    page: int
    limit: int
    items: List[VideoLectureItem]
    corrected_query: Optional[str] = None
    fallback_used: Optional[bool] = False


class VideoActionRequest(BaseModel):
    action: str = Field(pattern="^(bookmark|watch_start|watch_complete|report_broken)$")
    timestamp_seconds: Optional[int] = None
    reason: Optional[str] = None


class IngestVideoRequest(BaseModel):
    youtube_url_or_id: str = Field(min_length=5, max_length=500)
    channel_id: str
    language: str
    subject: str
    chapter: str
    board: Optional[str] = None
    grade: Optional[str] = None
    topic: Optional[str] = None
    academic_tags: List[str] = Field(default_factory=list)
    # Optional manual override for title ONLY if verified against live YouTube
    verified_title: Optional[str] = None
