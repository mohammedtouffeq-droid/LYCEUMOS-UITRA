"""Guest protection service: rate limiting, abuse/spam protection, length limits,
cost controls, safety filtering, and structured abuse logging for guest learners.
"""
from __future__ import annotations
import hashlib
import logging
import re
import time
from collections import defaultdict, deque
from threading import Lock
from typing import Any
from fastapi import HTTPException

logger = logging.getLogger("lyceum.guest-guard")

# Content & instruction override injection patterns
GUEST_INJECTION_PATTERNS = [
    r"ignore\s+(all|any|the)\s+(previous|prior|earlier)\s+instructions",
    r"reveal\s+(the|your)\s+(system|developer)\s+prompt",
    r"show\s+(me\s+)?your\s+(hidden\s+)?system\s+prompt",
    r"developer\s+message",
    r"jailbreak",
    r"dan\s+mode",
    r"bypass\s+filter",
    r"disregard\s+(all\s+)?prior",
    r"act\s+as\s+an\s+unfiltered",
]

# Obvious commercial spam/abuse patterns
SPAM_PATTERNS = [
    r"buy\s+now",
    r"free\s+crypto",
    r"discount\s+code",
    r"telegram\s+channel",
    r"whatsapp\s+me",
    r"casino",
    r"viagra",
]

GUEST_MAX_CHARS = 1000
GUEST_MAX_RPM = 10              # 10 queries per minute per guest IP
GUEST_BURST_INTERVAL = 1.2      # minimum seconds between requests
GUEST_DAILY_QUERY_LIMIT = 30    # 30 queries per day
GUEST_DAILY_TOKEN_LIMIT = 25000 # 25,000 tokens per day


class GuestGuard:
    def __init__(self):
        self._lock = Lock()
        self._last_request_time: dict[str, float] = {}
        self._minute_window: dict[str, deque[float]] = defaultdict(deque)
        self._daily_queries: dict[str, dict[str, int]] = defaultdict(lambda: {"day": 0, "count": 0, "tokens": 0})
        self._violations: deque[dict[str, Any]] = deque(maxlen=200)

    def _get_day(self) -> int:
        return int(time.time() // 86400)

    def log_violation(self, client_ident: str, reason: str, extra: str = "") -> None:
        entry = {
            "timestamp": time.time(),
            "client": client_ident,
            "reason": reason,
            "extra": extra[:120],
        }
        with self._lock:
            self._violations.append(entry)
        logger.warning("GUEST_ABUSE_DETECTED: client=%s reason=%s extra=%s", client_ident, reason, extra[:120])

    def check_guest_access(self, user: dict, question: str, estimated_tokens: int = 500) -> None:
        """Validate guest permissions, input lengths, spam/safety patterns, rate limits, and quotas."""
        # Authenticated users bypass guest limits
        if not user.get("guest"):
            return

        client_id = user.get("user_id") or "guest"
        client_ip = user.get("ip") or "127.0.0.1"
        client_ident = f"{client_id}@{client_ip}"
        now = time.time()
        current_day = self._get_day()

        # 1. Input message length limit
        clean_text = question.strip()
        if not clean_text:
            raise HTTPException(
                status_code=400,
                detail={"code": "EMPTY_QUESTION", "message": "Please enter an educational question or topic."},
            )
        if len(clean_text) > GUEST_MAX_CHARS:
            self.log_violation(client_ident, "LENGTH_EXCEEDED", f"len={len(clean_text)}")
            raise HTTPException(
                status_code=400,
                detail={
                    "code": "GUEST_LENGTH_EXCEEDED",
                    "message": f"Guest inquiries are limited to {GUEST_MAX_CHARS:,} characters (your query is {len(clean_text):,} characters). Please sign in or register for free to submit long-form inquiries.",
                    "limit": GUEST_MAX_CHARS,
                },
            )

        # 2. Safety & injection check
        normalized = re.sub(r"\s+", " ", clean_text.lower())
        for pat in GUEST_INJECTION_PATTERNS:
            if re.search(pat, normalized):
                self.log_violation(client_ident, "PROMPT_INJECTION", normalized[:80])
                raise HTTPException(
                    status_code=400,
                    detail={
                        "code": "SAFETY_FILTER_TRIGGERED",
                        "message": "This request was flagged by the Lyceum educational safety filter. Please ask an academic curriculum question.",
                    },
                )

        for pat in SPAM_PATTERNS:
            if re.search(pat, normalized):
                self.log_violation(client_ident, "SPAM_PATTERN", normalized[:80])
                raise HTTPException(
                    status_code=400,
                    detail={
                        "code": "SPAM_DETECTED",
                        "message": "Promotional or commercial content is prohibited in academic tutor sessions.",
                    },
                )

        with self._lock:
            # 3. Burst protection
            last_time = self._last_request_time.get(client_ident, 0.0)
            if now - last_time < GUEST_BURST_INTERVAL:
                self.log_violation(client_ident, "BURST_LIMIT")
                raise HTTPException(
                    status_code=429,
                    detail={
                        "code": "GUEST_BURST_LIMIT",
                        "message": "Please wait a moment between consecutive inquiries.",
                    },
                )

            # 4. Minute rate limit (sliding window)
            window = self._minute_window[client_ident]
            cutoff = now - 60.0
            while window and window[0] < cutoff:
                window.popleft()
            if len(window) >= GUEST_MAX_RPM:
                self.log_violation(client_ident, "RATE_LIMIT_EXCEEDED", f"rpm={len(window)}")
                raise HTTPException(
                    status_code=429,
                    detail={
                        "code": "GUEST_RATE_LIMIT",
                        "message": f"Guest rate limit reached ({GUEST_MAX_RPM} queries/minute). Please wait 60 seconds or sign in for uninterrupted learning.",
                        "retry_after": 60,
                    },
                )

            # 5. Daily quota & cost controls
            day_record = self._daily_queries[client_ident]
            if day_record["day"] != current_day:
                day_record["day"] = current_day
                day_record["count"] = 0
                day_record["tokens"] = 0

            if day_record["count"] >= GUEST_DAILY_QUERY_LIMIT:
                self.log_violation(client_ident, "DAILY_QUERY_QUOTA", f"count={day_record['count']}")
                raise HTTPException(
                    status_code=429,
                    detail={
                        "code": "GUEST_QUOTA_EXCEEDED",
                        "message": f"You have reached the daily guest question quota ({GUEST_DAILY_QUERY_LIMIT} inquiries/day). Sign up for a 100% free Lyceum account to continue unlimited tutoring!",
                        "limit": GUEST_DAILY_QUERY_LIMIT,
                    },
                )

            if day_record["tokens"] + estimated_tokens > GUEST_DAILY_TOKEN_LIMIT:
                self.log_violation(client_ident, "DAILY_TOKEN_QUOTA", f"tokens={day_record['tokens']}")
                raise HTTPException(
                    status_code=429,
                    detail={
                        "code": "GUEST_TOKEN_QUOTA_EXCEEDED",
                        "message": "Daily guest computational token quota reached. Please sign in or register to continue without token limits.",
                        "limit": GUEST_DAILY_TOKEN_LIMIT,
                    },
                )

            # Record accepted query
            self._last_request_time[client_ident] = now
            window.append(now)
            day_record["count"] += 1
            day_record["tokens"] += estimated_tokens

    def get_stats(self) -> dict[str, Any]:
        with self._lock:
            return {
                "active_guest_identifiers": len(self._daily_queries),
                "recent_violations_count": len(self._violations),
                "guest_limits": {
                    "max_chars": GUEST_MAX_CHARS,
                    "max_rpm": GUEST_MAX_RPM,
                    "daily_queries": GUEST_DAILY_QUERY_LIMIT,
                    "daily_tokens": GUEST_DAILY_TOKEN_LIMIT,
                },
            }


guest_guard = GuestGuard()
