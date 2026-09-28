from __future__ import annotations
import base64, html, json, os, re, requests
from dataclasses import dataclass
from typing import Any, Protocol

class ImageProvider(Protocol):
    name: str
    def generate(self, prompt: str, *, size: str, quality: str = "auto") -> dict[str, Any]: ...
    def edit(self, prompt: str, image_bytes: bytes, *, size: str) -> dict[str, Any]: ...

@dataclass
class OpenAIImageProvider:
    name: str = "openai"
    def generate(self, prompt: str, *, size: str, quality: str = "auto") -> dict[str, Any]:
        key = os.getenv("OPENAI_API_KEY", "")
        if not key: return {"ok": False, "provider": self.name, "error": "OPENAI_API_KEY_NOT_CONFIGURED"}
        payload = {"model": os.getenv("OPENAI_IMAGE_MODEL", "gpt-image-1"), "prompt": prompt[:4000], "size": size}
        if quality != "auto": payload["quality"] = quality
        r = requests.post("https://api.openai.com/v1/images/generations", json=payload, headers={"Authorization":"Bearer "+key,"Content-Type":"application/json"}, timeout=120)
        r.raise_for_status(); item = (r.json().get("data") or [{}])[0]
        return {"ok": True, "provider": self.name, "model": payload["model"], "url": item.get("url"), "b64_json": item.get("b64_json")}
    def edit(self, prompt: str, image_bytes: bytes, *, size: str) -> dict[str, Any]:
        key = os.getenv("OPENAI_API_KEY", "")
        if not key: return {"ok": False, "provider": self.name, "error": "OPENAI_API_KEY_NOT_CONFIGURED"}
        files = {"image": ("source.png", image_bytes, "image/png")}
        data = {"model": os.getenv("OPENAI_IMAGE_MODEL", "gpt-image-1"), "prompt": prompt[:4000], "size": size}
        r = requests.post("https://api.openai.com/v1/images/edits", data=data, files=files, headers={"Authorization":"Bearer "+key}, timeout=120)
        r.raise_for_status(); item = (r.json().get("data") or [{}])[0]
        return {"ok": True, "provider": self.name, "model": data["model"], "url": item.get("url"), "b64_json": item.get("b64_json")}

@dataclass
class GenericOpenAICompatibleImageProvider:
    name: str
    base_url: str
    api_key: str = ""
    model: str = ""
    def generate(self, prompt: str, *, size: str, quality: str = "auto") -> dict[str, Any]:
        if not self.base_url: return {"ok": False, "provider": self.name, "error": "PROVIDER_URL_NOT_CONFIGURED"}
        payload = {"model": self.model, "prompt": prompt[:4000], "size": size, "quality": quality}
        headers = {"Authorization": "Bearer " + self.api_key} if self.api_key else {}
        r = requests.post(self.base_url.rstrip("/") + "/images/generations", json=payload, headers=headers, timeout=120)
        r.raise_for_status(); item = (r.json().get("data") or [{}])[0]
        return {"ok": True, "provider": self.name, "model": self.model, "url": item.get("url"), "b64_json": item.get("b64_json")}
    def edit(self, prompt: str, image_bytes: bytes, *, size: str) -> dict[str, Any]:
        return {"ok": False, "provider": self.name, "error": "EDIT_ENDPOINT_NOT_IMPLEMENTED_FOR_GENERIC_PROVIDER"}


def provider_registry() -> dict[str, ImageProvider]:
    providers: dict[str, ImageProvider] = {"openai": OpenAIImageProvider()}
    if os.getenv("IMAGE_PROVIDER_URL"):
        providers[os.getenv("IMAGE_PROVIDER_NAME", "compatible")] = GenericOpenAICompatibleImageProvider(
            os.getenv("IMAGE_PROVIDER_NAME", "compatible"), os.getenv("IMAGE_PROVIDER_URL", ""), os.getenv("IMAGE_PROVIDER_API_KEY", ""), os.getenv("IMAGE_PROVIDER_MODEL", "")
        )
    return providers


def _params(prompt: str) -> tuple[str, str]:
    low = prompt.lower()
    if "portrait" in low or "poster" in low: return "1024x1536", "high"
    if "wide" in low or "landscape" in low or "banner" in low: return "1536x1024", "high"
    if "small" in low or "quick" in low: return "1024x1024", "low"
    return "1024x1024", "auto"


def safety_ok(prompt: str) -> tuple[bool, str]:
    banned = ["explicit sexual", "pornographic", "graphic gore", "instructions to make a weapon"]
    for term in banned:
        if term in prompt.lower(): return False, "Generation request is outside the educational visual safety boundary."
    return True, "ok"


def educational_prompt(prompt: str, language: str = "en") -> str:
    base = f"Create an accurate educational visual for learning. Prioritize scientific correctness, clean composition, readable labels, and age-appropriate presentation. Requested label language: {language}. User request: {prompt[:3500]}"
    return base


def generate_visual(prompt: str, *, provider: str | None = None, language: str = "en", force_image: bool = False) -> dict[str, Any]:
    ok, reason = safety_ok(prompt)
    if not ok: return {"ok": False, "error": reason, "suppressed": True}
    size, quality = _params(prompt)
    registry = provider_registry()
    names = [provider] if provider else list(registry)
    last = None
    for name in names:
        p = registry.get(name)
        if not p: continue
        try:
            result = p.generate(educational_prompt(prompt, language), size=size, quality=quality)
            if result.get("ok"): return {**result, "size": size, "quality": quality, "language": language}
            last = result
        except Exception as exc:
            last = {"ok": False, "provider": name, "error": str(exc)[:500]}
    return {"ok": False, "error": (last or {}).get("error", "NO_IMAGE_PROVIDER_CONFIGURED"), "fallback": "svg_or_text", "providers": list(registry)}



def edit_visual(prompt: str, image_bytes: bytes, *, provider: str | None = None, language: str = "en") -> dict[str, Any]:
    ok, reason = safety_ok(prompt)
    if not ok: return {"ok": False, "error": reason, "suppressed": True}
    size, _ = _params(prompt)
    registry = provider_registry()
    names = [provider] if provider else list(registry)
    for name in names:
        p = registry.get(name)
        if not p: continue
        try:
            result = p.edit(educational_prompt(prompt, language), image_bytes, size=size)
            if result.get("ok"): return {**result, "size": size, "language": language}
        except Exception as exc:
            last = {"ok": False, "provider": name, "error": str(exc)[:500]}
            continue
    return {"ok": False, "error": "IMAGE_EDIT_PROVIDER_UNAVAILABLE", "fallback": "return_original_or_svg", "providers": list(registry)}

def _translate_label(text: str, language: str) -> str:
    maps = {
        "hi": {"sunlight":"सूर्य प्रकाश", "water":"जल", "carbon dioxide":"कार्बन डाइऑक्साइड", "oxygen":"ऑक्सीजन", "glucose":"ग्लूकोज़", "chloroplast":"क्लोरोप्लास्ट"},
        "ta": {"sunlight":"சூரிய ஒளி", "water":"நீர்", "oxygen":"ஆக்சிஜன்", "glucose":"குளுக்கோஸ்"},
    }
    return maps.get(language.lower(), {}).get(text.lower(), text)


def render_svg_diagram(description: str, *, language: str = "en", labels: list[str] | None = None, width: int = 1200, height: int = 700) -> dict[str, Any]:
    labels = labels or [x.strip() for x in re.split(r"\s*(?:->|→|then)\s*", description, flags=re.I) if x.strip()]
    if len(labels) < 2: labels = [description.strip()[:100], "Explanation", "Check"]
    labels = [_translate_label(x[:70], language) for x in labels[:8]]
    step_w = max(180, int((width-80) / len(labels)))
    rects, lines = [], []
    for i, label in enumerate(labels):
        x = 40 + i*step_w
        rects.append(f'<rect x="{x}" y="250" width="{step_w-24}" height="130" rx="20" fill="white" stroke="#234" stroke-width="3"/>')
        rects.append(f'<text x="{x+(step_w-24)/2}" y="325" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" fill="#122">{html.escape(label)}</text>')
        if i < len(labels)-1: lines.append(f'<path d="M{x+step_w-24} 315 L{x+step_w-5} 315" stroke="#456" stroke-width="4" marker-end="url(#arrow)"/>')
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" role="img" aria-label="{html.escape(description[:180])}"><defs><marker id="arrow" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#456"/></marker></defs><rect width="100%" height="100%" fill="#f7f9fc"/><text x="60" y="100" font-family="Arial,sans-serif" font-size="34" font-weight="700" fill="#102030">Lyceum Educational Diagram</text>{''.join(rects)}{''.join(lines)}</svg>'''
    return {"ok": True, "format": "svg", "svg": svg, "interactive": True, "zoomable": True, "language": language, "labels": labels}
