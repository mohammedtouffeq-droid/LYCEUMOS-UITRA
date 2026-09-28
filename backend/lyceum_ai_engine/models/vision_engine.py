"""Vision model adapter; keeps image bytes server-side."""
from __future__ import annotations
from services.local_ai_runtime import vision_chat


def analyze(question: str, image_bytes: bytes, filename: str = "image") -> str:
    if len(image_bytes) > 12 * 1024 * 1024:
        raise ValueError("Image is too large. Maximum is 12 MB.")
    return vision_chat(question, image_bytes, filename=filename)
