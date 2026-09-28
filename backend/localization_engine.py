"""Centralized dynamic localization with deterministic fallback.

Static UI strings are served instantly; dynamic content can be translated via
an optional LLM provider and cached in the database. Provider secrets never
leave the server.
"""
from __future__ import annotations
import json, os, hashlib
from datetime import datetime, timezone
import requests
import database

SUPPORTED_LOCALES = {
    "en": "English", "es": "Spanish", "fr": "French", "de": "German",
    "ar": "Arabic", "zh": "Mandarin Chinese", "ja": "Japanese", "pt": "Portuguese",
    "ru": "Russian", "hi": "Hindi", "ur": "Urdu", "bn": "Bengali", "id": "Indonesian",
    "ta": "Tamil", "te": "Telugu", "mr": "Marathi", "pa": "Punjabi", "ne": "Nepali",
}

def locale_catalog():
    return SUPPORTED_LOCALES

def _key(text, source, target):
    return hashlib.sha256(f"{source}|{target}|{text}".encode()).hexdigest()

def translate(text: str, source: str, target: str, level: str = "same"):
    source = source.lower(); target = target.lower()
    if source == target:
        return {"text": text, "source": source, "target": target, "cached": True, "provider": "identity"}
    if target not in SUPPORTED_LOCALES or source not in SUPPORTED_LOCALES:
        raise ValueError("Unsupported locale. Use the Lyceum locale catalogue.")
    cache_key = _key(text, source, target)
    cached = database.get_translation_cache(cache_key)
    if cached:
        return {**cached, "cached": True}
    provider = os.getenv("OPENAI_API_KEY")
    if not provider:
        raise RuntimeError("Dynamic translation provider is not configured. Set OPENAI_API_KEY.")
    prompt = (
        f"Translate this educational content from {SUPPORTED_LOCALES[source]} to {SUPPORTED_LOCALES[target]}. "
        f"Preserve equations, code, markdown and factual meaning. Level: {level}. Return only the translation.\n\n{text}"
    )
    try:
        resp = requests.post(
            "https://api.openai.com/v1/responses",
            headers={"Authorization": f"Bearer {provider}", "Content-Type": "application/json"},
            json={"model": os.getenv("OPENAI_TRANSLATE_MODEL", os.getenv("OPENAI_MODEL", "gpt-4.1-mini")), "input": prompt},
            timeout=60,
        )
        resp.raise_for_status()
        data = resp.json()
        output = (data.get("output_text") or "").strip()
        if not output:
            for item in data.get("output", []):
                for content in item.get("content", []):
                    if content.get("type") == "output_text":
                        output += content.get("text", "")
        output = output.strip()
    except requests.RequestException as exc:
        raise RuntimeError("Translation provider unavailable.") from exc
    if not output:
        raise RuntimeError("Translation provider returned no text.")
    result = {"text": output, "source": source, "target": target, "provider": "openai"}
    database.save_translation_cache(cache_key, text, output, source, target)
    return {**result, "cached": False}
