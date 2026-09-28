"""Lyceum Video Lecture Library: Administrative Batch Ingestion Pipeline.

Supports:
1. Playlist / multi-video series discovery and ingestion (20–50+ video series).
2. Live, non-fabricated metadata extraction via YouTubeProvider oEmbed.
3. Layer A exact title preservation (verbatim creator title).
4. Academic chapter segmentation based on syllabus defaults and title markers.
5. Ingestion job tracking and error auditing in video_ingestion_jobs table.
"""
from __future__ import annotations
import re
import time
import urllib.request
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field

import database
from domains.video_library.youtube_provider import YouTubeProvider


class BatchIngestRequest(BaseModel):
    channel_id: str
    language: str
    subject: str
    default_chapter: str
    board: Optional[str] = "CBSE"
    grade: Optional[str] = None
    default_tags: List[str] = Field(default_factory=list)
    # Playlist URL or explicit list of YouTube URLs / video IDs
    playlist_url: Optional[str] = None
    video_urls: List[str] = Field(default_factory=list)


class BatchIngestResult(BaseModel):
    job_id: str
    status: str
    total_items: int
    verified_items: int
    error_count: int
    ingested_lectures: List[Dict[str, Any]]
    error_log: List[Dict[str, Any]]


class BatchImporter:
    """Manages resilient, rate-paced batch ingestion of educational video playlists."""

    @staticmethod
    def discover_playlist(playlist_url_or_id: str, timeout: int = 8) -> tuple[Optional[str], Optional[str], List[str]]:
        """Discovers playlist metadata and contained video IDs directly from YouTube playlist page."""
        text = str(playlist_url_or_id).strip()
        pl_match = re.search(r'[?&]list=([a-zA-Z0-9_-]+)', text)
        pl_id = pl_match.group(1) if pl_match else (text if re.match(r'^[a-zA-Z0-9_-]+$', text) else None)
        if not pl_id:
            return None, None, []

        url = f"https://www.youtube.com/playlist?list={pl_id}"
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "Accept-Language": "en-US,en;q=0.9"
            }
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                html = resp.read().decode('utf-8', errors='ignore')
                video_ids = re.findall(r'"videoId":"([a-zA-Z0-9_-]{11})"', html)
                unique_vids = list(dict.fromkeys(video_ids))
                
                title = None
                m_title = re.search(r'<title>(.+?)</title>', html)
                if m_title:
                    raw_title = m_title.group(1)
                    title = re.sub(r'\s*-\s*YouTube\s*$', '', raw_title).strip()
                return pl_id, title or f"Course Playlist {pl_id}", unique_vids
        except Exception:
            return pl_id, None, []

    @staticmethod
    def segment_chapter_and_topic(
        title: str,
        default_chapter: str,
        subject: str
    ) -> tuple[str, str]:
        """Segments academic chapter and topic intelligently from video title while keeping title immutable."""
        t_clean = title.strip()
        
        # Check for explicit Chapter markers in title (e.g., "Chapter 8", "Ch 3", "Part 2")
        ch_match = re.search(r'(?:Chapter|Ch\.?)\s*(\d+|[IVXLCDM]+)', t_clean, re.IGNORECASE)
        chap = default_chapter
        
        # Check for common syllabus topics
        known_keywords = [
            "Trigonometry", "Real Numbers", "Polynomials", "Quadratic Equations",
            "Linear Equations", "Triangles", "Coordinate Geometry", "Circles",
            "Statistics", "Probability", "Calculus", "Linear Algebra", "Derivatives",
            "Chemical Reactions", "Acids Bases", "Metals and Non-metals", "Light",
            "Electricity", "Magnetic Effects", "Life Processes", "Motion", "Gravitation",
            "Python", "JavaScript", "HTML", "CSS", "C++", "Java", "Data Structures"
        ]
        
        for kw in known_keywords:
            if re.search(r'\b' + re.escape(kw) + r'\b', t_clean, re.IGNORECASE):
                chap = kw
                break

        # Topic is refined from subtitles or segments separated by | or -
        parts = re.split(r'[\s]*[|:–—\-][\s]*', t_clean)
        topic = parts[0] if len(parts) > 1 else t_clean
        if len(topic) > 140:
            topic = topic[:137] + "..."

        return chap, topic

    @classmethod
    def execute_batch_import(
        cls,
        req: BatchIngestRequest,
        delay_seconds: float = 0.2
    ) -> BatchIngestResult:
        """Executes full batch ingestion with live oEmbed verification and job tracking."""
        video_items = list(req.video_urls)
        discovered_pl_id = None
        discovered_pl_title = None

        if req.playlist_url:
            pl_id, pl_title, pl_vids = cls.discover_playlist(req.playlist_url)
            discovered_pl_id = pl_id
            discovered_pl_title = pl_title
            if not video_items and pl_vids:
                video_items = pl_vids
        
        # Dedup items
        unique_urls = []
        seen_ids = set()
        for u in video_items:
            vid = YouTubeProvider.extract_video_id(u)
            if vid and vid not in seen_ids:
                seen_ids.add(vid)
                unique_urls.append(u)

        # Register playlist in video_playlists table if playlist was provided
        if discovered_pl_id:
            database.upsert_video_playlist({
                "id": f"pl_{discovered_pl_id}",
                "channel_id": req.channel_id,
                "playlist_name": discovered_pl_title or f"Course {discovered_pl_id}",
                "youtube_playlist_id": discovered_pl_id,
                "youtube_playlist_url": f"https://www.youtube.com/playlist?list={discovered_pl_id}",
                "language": req.language,
                "subject": req.subject,
                "grade_level": req.grade,
                "chapter": req.default_chapter,
                "course_type": "full_course",
                "video_count": len(unique_urls),
                "verification_status": "VERIFIED"
            })

        total = len(unique_urls)
        job_id = database.create_ingestion_job(
            job_type="playlist_import" if req.playlist_url else "batch_video_import",
            channel_id=req.channel_id,
            total_items=total
        )

        verified = 0
        errors = 0
        error_log = []
        ingested = []

        for idx, url_or_id in enumerate(unique_urls):
            vid = YouTubeProvider.extract_video_id(url_or_id)
            if not vid:
                errors += 1
                error_log.append({"item": url_or_id, "error": "Invalid YouTube URL or ID format"})
                continue

            try:
                # Live oEmbed verification (Rule #1 & #2: Zero title fabrication)
                meta = YouTubeProvider.fetch_live_metadata(vid)
                if not meta or not meta.get("original_title"):
                    errors += 1
                    error_log.append({"item": vid, "error": "Live oEmbed metadata unavailable or video private"})
                    continue

                original_title = meta["original_title"].strip()
                chap, topic = cls.segment_chapter_and_topic(original_title, req.default_chapter, req.subject)

                lecture_data = {
                    "youtube_video_id": vid,
                    "youtube_url": YouTubeProvider.get_canonical_url(vid),
                    "original_title": original_title,
                    "channel_id": req.channel_id,
                    "playlist_id": f"pl_{discovered_pl_id}" if discovered_pl_id else None,
                    "thumbnail_url": meta.get("thumbnail_url") or YouTubeProvider.get_thumbnail_url(vid),
                    "language": req.language,
                    "subject": req.subject,
                    "board": req.board,
                    "grade": req.grade,
                    "chapter": chap,
                    "topic": topic,
                    "academic_tags": list(req.default_tags) + [chap, req.subject],
                    "verification_status": "VERIFIED",
                    "quality_rating": "PRIMARY"
                }

                saved = database.upsert_video_lecture(lecture_data)
                verified += 1
                ingested.append({
                    "id": saved["id"],
                    "youtube_video_id": vid,
                    "original_title": original_title,
                    "chapter": chap,
                    "topic": topic
                })

            except Exception as e:
                errors += 1
                error_log.append({"item": vid, "error": str(e)})

            # Update job progress periodically
            database.update_ingestion_job(
                job_id=job_id,
                processed_items=idx + 1,
                verified_items=verified,
                error_count=errors
            )

            # Polite pacing to respect YouTube endpoints
            if delay_seconds > 0 and idx < total - 1:
                time.sleep(delay_seconds)

        status = "completed" if errors == 0 else ("partial" if verified > 0 else "failed")
        database.update_ingestion_job(
            job_id=job_id,
            status=status,
            processed_items=total,
            verified_items=verified,
            error_count=errors,
            error_log=error_log
        )

        return BatchIngestResult(
            job_id=job_id,
            status=status,
            total_items=total,
            verified_items=verified,
            error_count=errors,
            ingested_lectures=ingested,
            error_log=error_log
        )
