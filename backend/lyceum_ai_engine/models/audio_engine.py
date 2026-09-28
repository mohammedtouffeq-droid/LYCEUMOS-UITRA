"""Local audio adapter: Whisper STT with lazy optional dependency loading."""
from __future__ import annotations
import os
import tempfile
from pathlib import Path


def transcribe(audio_bytes: bytes, filename: str = "audio.webm", language: str | None = None) -> str:
    if not audio_bytes:
        raise ValueError("Audio payload is empty.")
    if len(audio_bytes) > 15 * 1024 * 1024:
        raise ValueError("Audio is too large. Maximum is 15 MB.")
    try:
        import whisper  # type: ignore
    except ImportError as exc:
        raise RuntimeError("Local Whisper is not installed. Install the optional AI voice dependencies.") from exc
    model_name = os.getenv("WHISPER_MODEL", "base")
    model = whisper.load_model(model_name)
    suffix = Path(filename).suffix or ".webm"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(audio_bytes)
        path = tmp.name
    try:
        result = model.transcribe(path, language=language or None, fp16=False)
        return (result.get("text") or "").strip()
    finally:
        try:
            os.unlink(path)
        except OSError:
            pass


def tts_status() -> dict[str, str]:
    return {
        "status": "adapter-ready",
        "engine": os.getenv("TTS_ENGINE", "none"),
        "note": "Configure a self-hosted TTS engine such as Kokoro behind TTS_BASE_URL for local speech output.",
    }
