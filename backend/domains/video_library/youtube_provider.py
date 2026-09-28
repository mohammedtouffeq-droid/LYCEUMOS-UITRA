"""Lyceum YouTube Provider: Secure Server-Side Resource Discovery & Verification.

Enforces:
1. Exact original YouTube title extraction (Zero title fabrication).
2. Compliant YouTube oEmbed metadata verification.
3. Safe URL normalization and YouTube Video ID parsing.
4. No API keys exposed to frontend clients.
"""
from __future__ import annotations
import os
import re
import urllib.parse
import urllib.request
import json
from typing import Any, Dict, Optional


# Regex pattern supporting all standard YouTube URL variations
YOUTUBE_ID_REGEX = re.compile(
    r'(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?|live|shorts)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})',
    re.IGNORECASE
)


class YouTubeProvider:
    """Server-side provider abstraction for YouTube educational video discovery and verification."""

    @staticmethod
    def extract_video_id(url_or_id: str) -> Optional[str]:
        """Extracts the canonical 11-character YouTube video ID from any format."""
        if not url_or_id:
            return None
        text = str(url_or_id).strip()
        # Direct 11-char ID format (alphanumeric + _ -)
        if len(text) == 11 and re.match(r'^[a-zA-Z0-9_-]{11}$', text):
            return text
        match = YOUTUBE_ID_REGEX.search(text)
        if match:
            return match.group(1)
        return None

    @staticmethod
    def get_canonical_url(video_id: str) -> str:
        """Returns standard canonical YouTube watch URL."""
        return f"https://www.youtube.com/watch?v={video_id}"

    @staticmethod
    def get_thumbnail_url(video_id: str, quality: str = "hqdefault") -> str:
        """Returns standard high-quality YouTube thumbnail CDN URL."""
        return f"https://i.ytimg.com/vi/{video_id}/{quality}.jpg"

    @classmethod
    def fetch_live_metadata(cls, url_or_id: str, timeout: int = 5) -> Optional[Dict[str, Any]]:
        """Fetches live, author-verified metadata directly from YouTube via official oEmbed.
        
        Guarantees that original_title is retrieved verbatim from YouTube.
        """
        video_id = cls.extract_video_id(url_or_id)
        if not video_id:
            return None

        canonical_url = cls.get_canonical_url(video_id)
        oembed_url = f"https://www.youtube.com/oembed?url={urllib.parse.quote(canonical_url)}&format=json"

        req = urllib.request.Request(
            oembed_url,
            headers={
                "User-Agent": "Lyceum-Learning-OS/1.0 (Educational Catalog Verification Engine)",
                "Accept": "application/json",
            }
        )

        try:
            with urllib.request.urlopen(req, timeout=timeout) as response:
                if response.status == 200:
                    raw = json.loads(response.read().decode('utf-8'))
                    return {
                        "youtube_video_id": video_id,
                        "youtube_url": canonical_url,
                        "original_title": raw.get("title", "").strip(),
                        "channel_name": raw.get("author_name", "").strip(),
                        "channel_url": raw.get("author_url", "").strip(),
                        "thumbnail_url": raw.get("thumbnail_url") or cls.get_thumbnail_url(video_id),
                        "width": raw.get("width"),
                        "height": raw.get("height"),
                        "verified_live": True,
                    }
        except Exception:
            # If network is unavailable or video is private/deleted, returns None
            pass
        return None
