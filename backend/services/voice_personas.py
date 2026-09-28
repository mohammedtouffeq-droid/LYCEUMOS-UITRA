"""Lyceum premium voice teacher personas and synthesis orchestration."""
from __future__ import annotations

import hashlib
import os
import time
from pathlib import Path
from typing import Any, Dict, List

import requests

VOICE_PROFILES: List[Dict[str, Any]] = [
    {"id":"warm_teacher","name":"Warm Teacher","tagline":"Calm, friendly, patient","personality":"warm, patient, reassuring","pace":"steady","energy":"low-medium","expression":"gentle emphasis and natural pauses","best_for":["daily learning","concept building","first-time learners"]},
    {"id":"clear_expert","name":"Clear Expert","tagline":"Crisp, academic, confident","personality":"precise, confident, academic","pace":"measured","energy":"medium","expression":"crisp articulation with purposeful emphasis","best_for":["STEM","definitions","deep explanations"]},
    {"id":"energetic_coach","name":"Energetic Coach","tagline":"Motivating, active","personality":"positive, lively, motivating","pace":"brisk","energy":"high","expression":"dynamic emphasis and upbeat momentum","best_for":["practice","revision","motivation"]},
    {"id":"storyteller","name":"Storyteller","tagline":"Expressive, vivid","personality":"expressive, vivid, curious","pace":"variable","energy":"medium-high","expression":"dramatic but controlled pauses and emphasis","best_for":["history","literature","examples","analogies"]},
    {"id":"study_buddy","name":"Study Buddy","tagline":"Casual, conversational","personality":"friendly, relaxed, conversational","pace":"natural","energy":"medium","expression":"light conversational rhythm, never childish","best_for":["homework","Q&A","casual study"]},
    {"id":"deep_mentor","name":"Deep Mentor","tagline":"Mature, reassuring","personality":"thoughtful, composed, wise","pace":"slow-steady","energy":"low-medium","expression":"measured pauses and deliberate emphasis","best_for":["advanced topics","career learning","reflection"]},
    {"id":"focus_voice","name":"Focus Voice","tagline":"Steady, distraction-free","personality":"minimal, calm, focused","pace":"even","energy":"low","expression":"clean delivery with minimal expressive variation","best_for":["long study sessions","reading","revision"]},
    {"id":"exam_coach","name":"Exam Coach","tagline":"Direct, high-energy revision","personality":"direct, alert, exam-focused","pace":"brisk","energy":"high","expression":"strong cueing for key facts and steps","best_for":["exam prep","quick revision","timed practice"]},
    {"id":"young_learner","name":"Young Learner","tagline":"Simple and cheerful","personality":"bright, simple, encouraging","pace":"moderate","energy":"medium-high","expression":"clear warmth with playful-but-respectful emphasis","best_for":["school learning","beginner concepts"]},
    {"id":"premium_natural","name":"Premium Natural","tagline":"Highly natural flagship","personality":"natural, expressive, human-like","pace":"adaptive","energy":"adaptive","expression":"subtle realistic emphasis, pauses and conversational flow","best_for":["all-purpose tutoring","flagship experience"]},
]

VOICE_MAP_ENV = {
    p["id"]: f"LYCEUM_VOICE_{p['id'].upper()}_ID" for p in VOICE_PROFILES
}

VALID_PACING = {"slow", "slow-steady", "steady", "moderate", "natural", "measured", "brisk", "adaptive", "even", "fast"}
VALID_EXPRESSION = {"minimal", "gentle", "natural", "expressive", "high", "adaptive", "balanced"}


def _safe_float(value: Any, default: float, low: float, high: float) -> float:
    try:
        return max(low, min(high, float(value)))
    except (TypeError, ValueError):
        return default


def voice_catalog() -> Dict[str, Any]:
    configured_provider = "elevenlabs" if os.getenv("ELEVENLABS_API_KEY") else ("openai" if os.getenv("OPENAI_API_KEY") else "unconfigured")
    return {
        "count": len(VOICE_PROFILES),
        "provider": configured_provider,
        "selection_model": "persona-first, provider-voice-second",
        "voices": [
            {
                **voice,
                "provider_voice_configured": bool(os.getenv(VOICE_MAP_ENV[voice["id"]])),
                "provider_voice_id": None if not os.getenv(VOICE_MAP_ENV[voice["id"]]) else "configured",
            }
            for voice in VOICE_PROFILES
        ],
        "controls": {
            "speed": {"min": 0.75, "max": 1.25, "default": 1.0},
            "pitch": {"min": -6.0, "max": 6.0, "default": 0.0},
            "style_intensity": {"min": 0.0, "max": 1.0, "default": 0.65},
            "sentence_pause_ms": {"min": 100, "max": 1400, "default": 280},
        },
    }


def get_voice(voice_id: str) -> Dict[str, Any]:
    for voice in VOICE_PROFILES:
        if voice["id"] == voice_id:
            return voice
    raise ValueError("Unknown voice profile.")


def build_voice_directive(voice_id: str, language: str, speed: float, style_intensity: float) -> str:
    voice = get_voice(voice_id)
    return (
        f"Voice persona: {voice['name']}. {voice['personality']}. "
        f"Delivery: {voice['expression']}. Pace: {voice['pace']}. "
        f"Language/locale: {language}. Keep pronunciation natural for the requested language. "
        f"Style intensity: {style_intensity:.2f}. Never sound robotic, theatrical beyond the persona, or emotionally manipulative."
    )


def _elevenlabs_speech(text: str, voice_id: str, speed: float, style_intensity: float) -> tuple[bytes, str, str]:
    key = os.getenv("ELEVENLABS_API_KEY")
    provider_voice_id = os.getenv(VOICE_MAP_ENV[voice_id])
    if not key or not provider_voice_id:
        raise RuntimeError("ElevenLabs voice provider is not fully configured for this voice.")
    model = os.getenv("LYCEUM_TTS_MODEL", "eleven_multilingual_v2")
    output_format = os.getenv("LYCEUM_TTS_OUTPUT_FORMAT", "mp3_44100_128")
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{provider_voice_id}?output_format={output_format}"
    voice_settings = {
        "stability": round(max(0.0, min(1.0, 0.65 - (style_intensity * 0.15))), 3),
        "similarity_boost": 0.82,
        "style": round(max(0.0, min(1.0, style_intensity)), 3),
        "use_speaker_boost": True,
    }
    payload = {"text": text, "model_id": model, "voice_settings": voice_settings}
    # ElevenLabs current API accepts speed as an explicit TTS option on supported models;
    # we keep it env-configurable and include it only when requested by the deployment.
    if os.getenv("LYCEUM_TTS_SEND_SPEED", "0") == "1":
        payload["speed"] = round(speed, 3)
    resp = requests.post(url, headers={"xi-api-key": key, "Content-Type": "application/json"}, json=payload, timeout=90)
    if resp.status_code >= 400:
        raise RuntimeError(f"TTS provider rejected request ({resp.status_code}).")
    return resp.content, "audio/mpeg", model


def _openai_speech(text: str, voice_id: str, speed: float, style_intensity: float) -> tuple[bytes, str, str]:
    key = os.getenv("OPENAI_API_KEY")
    if not key:
        raise RuntimeError("OPENAI_API_KEY not configured.")
    provider_voice_id = os.getenv(VOICE_MAP_ENV[voice_id]) or os.getenv("OPENAI_TTS_VOICE")
    if not provider_voice_id:
        raise RuntimeError("OPENAI_TTS_VOICE not configured for the selected voice.")
    model = os.getenv("OPENAI_TTS_MODEL", "gpt-4o-mini-tts")
    data = {
        "model": model,
        "voice": provider_voice_id,
        "input": text,
        "response_format": "mp3",
        "speed": round(speed, 2),
    }
    instructions = build_voice_directive(voice_id, "multilingual", speed, style_intensity)
    data["instructions"] = instructions
    resp = requests.post("https://api.openai.com/v1/audio/speech", headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"}, json=data, timeout=90)
    if resp.status_code >= 400:
        raise RuntimeError(f"TTS provider rejected request ({resp.status_code}).")
    return resp.content, "audio/mpeg", model


def synthesize(text: str, language: str, voice_id: str, speed: float = 1.0, pitch: float = 0.0, style_intensity: float = 0.65, cache_dir: str | None = None) -> Dict[str, Any]:
    text = text.strip()
    if not text or len(text) > 12000:
        raise ValueError("Voice text must be between 1 and 12,000 characters.")
    get_voice(voice_id)
    speed = _safe_float(speed, 1.0, 0.75, 1.25)
    pitch = _safe_float(pitch, 0.0, -6.0, 6.0)
    style_intensity = _safe_float(style_intensity, 0.65, 0.0, 1.0)
    cache_root = Path(cache_dir or os.getenv("LYCEUM_VOICE_CACHE_DIR", "data/voice_cache"))
    cache_root.mkdir(parents=True, exist_ok=True)
    provider_choice = (os.getenv("LYCEUM_TTS_PROVIDER") or "auto").lower()
    cache_key = hashlib.sha256(json_bytes({"t": text, "l": language, "v": voice_id, "s": round(speed,2), "p": round(pitch,2), "i": round(style_intensity,2), "provider": provider_choice})).hexdigest()
    path = cache_root / f"{cache_key}.mp3"
    if path.exists() and path.stat().st_size > 0:
        return {"status":"cached","cache_key":cache_key,"file_path":str(path),"content_type":"audio/mpeg","voice":get_voice(voice_id),"language":language,"speed":speed,"pitch":pitch,"style_intensity":style_intensity}

    providers = [provider_choice] if provider_choice in {"elevenlabs","openai"} else ["elevenlabs","openai"]
    errors = []
    started = time.perf_counter()
    for provider in providers:
        try:
            if provider == "elevenlabs":
                audio, content_type, model = _elevenlabs_speech(text, voice_id, speed, style_intensity)
            else:
                audio, content_type, model = _openai_speech(text, voice_id, speed, style_intensity)
            path.write_bytes(audio)
            return {"status":"generated","cache_key":cache_key,"file_path":str(path),"content_type":content_type,"provider":provider,"model":model,"voice":get_voice(voice_id),"language":language,"speed":speed,"pitch":pitch,"style_intensity":style_intensity,"latency_ms":int((time.perf_counter()-started)*1000)}
        except Exception as exc:
            errors.append(f"{provider}: {str(exc)[:180]}")
    raise RuntimeError("No configured TTS provider succeeded: " + " | ".join(errors))


def json_bytes(value: Dict[str, Any]) -> bytes:
    import json
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")
