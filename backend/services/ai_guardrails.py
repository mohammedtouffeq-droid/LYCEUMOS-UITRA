"""Input guardrails, daily token quotas, and lightweight context budgeting."""
from __future__ import annotations
import hashlib, re, time
from collections import defaultdict
from threading import Lock
from dataclasses import dataclass

INJECTION_PATTERNS = [
    r"ignore\s+(all|any|the)\s+(previous|prior|earlier)\s+instructions",
    r"reveal\s+(the|your)\s+(system|developer)\s+prompt",
    r"show\s+(me\s+)?your\s+(hidden\s+)?system\s+prompt",
    r"developer\s+message",
    r"jailbreak",
]

@dataclass(frozen=True)
class GuardrailResult:
    ok: bool
    reason: str = ""
    fingerprint: str = ""


def inspect(text: str, max_chars: int = 8000) -> GuardrailResult:
    if not isinstance(text, str): return GuardrailResult(False, "Input must be text")
    value = text.strip()
    if not value: return GuardrailResult(False, "Input cannot be empty")
    if len(value) > max_chars: return GuardrailResult(False, f"Input exceeds {max_chars} characters")
    normalized = re.sub(r"\s+", " ", value.lower())
    for p in INJECTION_PATTERNS:
        if re.search(p, normalized): return GuardrailResult(False, "Instruction-conflict pattern detected")
    fp = hashlib.sha256(normalized.encode()).hexdigest()[:16]
    return GuardrailResult(True, fingerprint=fp)

class DailyTokenLimiter:
    def __init__(self, default_limit: int = 100_000):
        self.default_limit = default_limit
        self._lock = Lock(); self._used = defaultdict(int); self._day = int(time.time() // 86400)
    def check_and_add(self, user_id: str, estimated_tokens: int, limit: int | None = None) -> dict:
        day = int(time.time() // 86400)
        with self._lock:
            if day != self._day:
                self._day = day; self._used.clear()
            budget = int(limit or self.default_limit)
            projected = self._used[user_id] + max(0, int(estimated_tokens))
            if projected > budget: return {"allowed": False, "used": self._used[user_id], "limit": budget}
            self._used[user_id] = projected
            return {"allowed": True, "used": projected, "limit": budget}

limiter = DailyTokenLimiter()

def estimate_tokens(text: str) -> int:
    return max(1, (len(text) + 3) // 4)
