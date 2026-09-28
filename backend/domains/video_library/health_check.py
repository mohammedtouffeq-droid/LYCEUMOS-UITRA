"""Lyceum Video Lecture Library: Automated Catalog Health-Check Worker.

Periodically sweeps cataloged lectures, verifies live availability via YouTube oEmbed,
and flags unavailable/private/deleted videos as 'BROKEN/UNAVAILABLE' with full audit trail.
"""
from __future__ import annotations
import time
from typing import Any, Dict, List, Optional
from pydantic import BaseModel

import database
from domains.video_library.youtube_provider import YouTubeProvider


class HealthCheckResult(BaseModel):
    job_id: str
    total_checked: int
    healthy_count: int
    broken_count: int
    broken_lectures: List[Dict[str, Any]]


class CatalogHealthCheckWorker:
    """Automated maintenance worker for monitoring YouTube educational lecture availability."""

    @classmethod
    def run_health_check(
        cls,
        limit: Optional[int] = None,
        delay_seconds: float = 0.1
    ) -> HealthCheckResult:
        """Executes a full or sample health check across active video lectures."""
        lectures = database.list_all_lectures_for_audit()
        if limit and limit > 0:
            lectures = lectures[:limit]

        total = len(lectures)
        job_id = database.create_ingestion_job(
            job_type="health_check_cron",
            total_items=total
        )

        healthy = 0
        broken = 0
        broken_list = []

        for idx, lec in enumerate(lectures):
            vid = lec["youtube_video_id"]
            lec_id = lec["id"]
            
            # Query live metadata
            meta = YouTubeProvider.fetch_live_metadata(vid, timeout=4)
            is_available = bool(meta and meta.get("original_title"))

            if is_available:
                healthy += 1
                # If it was previously broken, restore to VERIFIED
                if lec["verification_status"] == "BROKEN/UNAVAILABLE":
                    database.update_lecture_verification_status(
                        lecture_id=lec_id,
                        new_status="VERIFIED",
                        source="health_check_cron_restore",
                        reason="Video returned live via oEmbed"
                    )
            else:
                broken += 1
                broken_list.append({
                    "id": lec_id,
                    "youtube_video_id": vid,
                    "original_title": lec["original_title"],
                    "previous_status": lec["verification_status"]
                })
                # Mark as broken and log audit trail
                database.update_lecture_verification_status(
                    lecture_id=lec_id,
                    new_status="BROKEN/UNAVAILABLE",
                    source="health_check_cron",
                    reason="oEmbed metadata returned null or HTTP 404"
                )

            # Update progress
            database.update_ingestion_job(
                job_id=job_id,
                processed_items=idx + 1,
                verified_items=healthy,
                error_count=broken
            )

            if delay_seconds > 0 and idx < total - 1:
                time.sleep(delay_seconds)

        database.update_ingestion_job(
            job_id=job_id,
            status="completed",
            processed_items=total,
            verified_items=healthy,
            error_count=broken
        )

        return HealthCheckResult(
            job_id=job_id,
            total_checked=total,
            healthy_count=healthy,
            broken_count=broken,
            broken_lectures=broken_list
        )
