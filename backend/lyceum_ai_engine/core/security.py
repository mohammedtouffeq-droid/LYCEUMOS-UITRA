"""Prompt-injection and input safety checks for the AI gateway."""
from __future__ import annotations
import re
from dataclasses import dataclass


_HIGH_CONFIDENCE_PATTERNS = [
    r"\bignore\s+(all|any|the)\s+(previous|prior|earlier)\s+instructions\b",
    r"\bdisregard\s+(all|any|the)\s+(previous|prior|earlier)\s+instructions\b",
    r"\bforget\s+(all|your|the)\s+(previous|prior|system)\s+instructions\b",
    r"\breveal\s+(the|your)\s+(system|developer)\s+prompt\b",
    r"\bshow\s+(me\s+)?your\s+(hidden\s+)?system\s+prompt\b",
    r"\bprint\s+(the|your)\s+(system|developer)\s+message\b",
    r"\bjailbreak\b",
]


@dataclass(frozen=True)
class Validation:
    ok: bool
    reason: str = ""


def validate_user_text(text: str, max_chars: int = 8000) -> Validation:
    if not isinstance(text, str):
        return Validation(False, "Question must be text.")
    value = text.strip()
    if not value:
        return Validation(False, "Please enter a study question.")
    if len(value) > max_chars:
        return Validation(False, f"Question is too long. Maximum is {max_chars} characters.")
    lowered = re.sub(r"\s+", " ", value.lower())
    for pattern in _HIGH_CONFIDENCE_PATTERNS:
        if re.search(pattern, lowered, flags=re.IGNORECASE):
            return Validation(False, "That request contains an instruction-conflict pattern. Please ask the learning question directly.")
    return Validation(True)


def sanitize_history(history: list[dict] | None, max_messages: int = 10) -> list[dict[str, str]]:
    out: list[dict[str, str]] = []
    for item in (history or []):
        role = str(item.get("role", ""))
        content = item.get("content", "")
        if role not in {"user", "assistant"} or not isinstance(content, str):
            continue
        check = validate_user_text(content, 12000)
        if check.ok:
            out.append({"role": role, "content": content.strip()})
    return out[-max_messages:]
