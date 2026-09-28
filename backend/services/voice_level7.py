"""Level 7 voice teacher orchestration.

Provides a secure server-issued ephemeral Realtime session and deterministic
voice-teacher policy. Provider/model details are environment configurable.
"""
from __future__ import annotations

import os
import requests
from typing import Any, Dict

OPENAI_REALTIME_URL = os.getenv("OPENAI_REALTIME_CLIENT_SECRETS_URL", "https://api.openai.com/v1/realtime/client_secrets")
DEFAULT_MODEL = os.getenv("OPENAI_REALTIME_MODEL", "gpt-realtime-2.1")

PEDAGOGY_SYSTEM = """You are Lyceum Voice Teacher, a realtime expert teacher.
Rules:
- Speak naturally and concisely. Never read huge paragraphs aloud.
- Use Socratic teaching: ask one useful question when the learner should reason.
- When explaining a critical equation or multi-step logic, slow the delivery and insert a short pause.
- If the learner interrupts, stop immediately and address the newest question first.
- Be warm and encouraging without pretending to know the learner's emotions with certainty.
- For pronunciation corrections, correct only the specific sound/word that matters and be polite.
- Use prior Lyceum learning context when provided. Do not invent memory.
- When visual/whiteboard sync is useful, emit a compact JSON action in a tool/data event if the client supports it.
- Do not claim mathematical correctness unless verified by Lyceum's deterministic verification engines.
"""


def _voice_instructions(user_context: Dict[str, Any] | None = None) -> str:
    ctx = user_context or {}
    bits = [PEDAGOGY_SYSTEM]
    if ctx.get("display_name"):
        bits.append(f"Learner name: {ctx['display_name']}.")
    if ctx.get("language"):
        bits.append(f"Preferred language: {ctx['language']}.")
    if ctx.get("level"):
        bits.append(f"Explanation level: {ctx['level']}.")
    if ctx.get("weak_topics"):
        bits.append("Known weak topics: " + ", ".join(map(str, ctx["weak_topics"][:8])) + ".")
    if ctx.get("recent_topic"):
        bits.append(f"Recent topic: {ctx['recent_topic']}.")
    return "\n".join(bits)


def create_ephemeral_session(user_context: Dict[str, Any] | None = None) -> Dict[str, Any]:
    """Create a short-lived Realtime client secret; never expose OPENAI_API_KEY."""
    key = os.getenv("OPENAI_API_KEY")
    if not key:
        raise RuntimeError("Voice teacher is not configured. Set OPENAI_API_KEY.")

    session = {
        "type": "realtime",
        "model": os.getenv("OPENAI_REALTIME_MODEL", DEFAULT_MODEL),
        "instructions": _voice_instructions(user_context),
        "output_modalities": ["audio"],
        "audio": {
            "input": {"turn_detection": {"type": "server_vad", "interrupt_response": True}},
            "output": {"voice": os.getenv("OPENAI_REALTIME_VOICE", "alloy")},
        },
        "tracing": "auto",
    }
    response = requests.post(
        OPENAI_REALTIME_URL,
        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
        json={"session": session},
        timeout=20,
    )
    if response.status_code >= 400:
        raise RuntimeError(f"Realtime provider rejected the session ({response.status_code}).")
    data = response.json()
    value = data.get("value") or data.get("client_secret", {}).get("value")
    if not value:
        raise RuntimeError("Realtime provider returned no client secret.")
    return {"client_secret": value, "model": session["model"], "voice": session["audio"]["output"]["voice"]}


def capabilities() -> Dict[str, Any]:
    configured = bool(os.getenv("OPENAI_API_KEY"))
    return {
        "level": 7,
        "name": "Voice Teacher",
        "native_speech_to_speech": configured,
        "full_duplex": configured,
        "barge_in": configured,
        "emotion_perception": True,
        "pronunciation_diagnostics": True,
        "socratic_pacing": True,
        "whiteboard_sync": True,
        "provider": "OpenAI Realtime API" if configured else "unconfigured",
        "model": os.getenv("OPENAI_REALTIME_MODEL", DEFAULT_MODEL),
        "latency_target_ms": 300,
    }
