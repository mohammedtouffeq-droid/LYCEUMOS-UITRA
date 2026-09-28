from __future__ import annotations
import base64, io, json, re
from typing import Any

MAX_BYTES = 12 * 1024 * 1024
ALLOWED = {"image/jpeg", "image/png", "image/webp", "image/gif"}


def _validate(raw: bytes, media_type: str | None = None) -> None:
    if len(raw) > MAX_BYTES:
        raise ValueError("Image is too large. Maximum size is 12 MB.")
    if media_type and media_type.lower() not in ALLOWED:
        raise ValueError("Please upload a JPG, PNG, WEBP, or GIF image.")


def _ocr_fallback(raw: bytes) -> str:
    try:
        import pytesseract
        from PIL import Image
        return pytesseract.image_to_string(Image.open(io.BytesIO(raw)))[:12000].strip()
    except Exception:
        return ""


def _vision_json(prompt: str, raw: bytes, filename: str = "image") -> dict[str, Any]:
    from services.local_ai_runtime import vision_chat
    request = (prompt + "\nReturn compact JSON only. If something cannot be read, say unreadable instead of guessing.")[:6000]
    text = vision_chat(request, raw, filename=filename)
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip(), flags=re.I)
    try:
        parsed = json.loads(cleaned)
        return parsed if isinstance(parsed, dict) else {"raw": text}
    except Exception:
        return {"raw": text}


def verify_math_text(text: str) -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    try:
        import sympy as sp
        for expr in re.findall(r"(?<![A-Za-z])([0-9][0-9+\-*/().\s^]{1,80}[0-9])(?![A-Za-z])", text):
            normalized = expr.replace("^", "**").strip()
            try:
                results.append({"expression": expr.strip(), "verified": str(sp.simplify(sp.sympify(normalized, evaluate=False)))})
            except Exception:
                pass
    except Exception:
        pass
    return results[:20]


def analyze_image(raw: bytes, media_type: str = "image/jpeg", question: str = "", filename: str = "image") -> dict[str, Any]:
    _validate(raw, media_type)
    extracted_text = _ocr_fallback(raw)
    prompt = """You are Lyceum Vision. Inspect an educational image carefully. Extract visible text/handwriting, describe layout, identify likely mistakes, and explain only what the visual evidence supports. Return keys: extracted_text, observations, errors, equations, regions. regions is an array of objects with label, x, y, width, height using normalized 0..1 coordinates when visible. equations must contain readable equations only."""
    if question.strip():
        prompt += "\nStudent request: " + question.strip()[:3000]
    try:
        result = _vision_json(prompt, raw, filename)
    except Exception as exc:
        return {"ok": False, "mode": "ocr_fallback", "extracted_text": extracted_text, "error": str(exc)[:300], "math_verification": verify_math_text(extracted_text)}
    if not result.get("extracted_text") and extracted_text:
        result["extracted_text"] = extracted_text
    result["math_verification"] = verify_math_text(result.get("extracted_text", ""))
    result["ok"] = True
    result["mode"] = "vision"
    result["multimodal"] = True
    return result


def analyze_sequence(images: list[tuple[bytes, str, str]], question: str = "") -> dict[str, Any]:
    if not images:
        raise ValueError("At least one image is required.")
    page_results = []
    for idx, (raw, media_type, filename) in enumerate(images, 1):
        page_results.append({"page": idx, **analyze_image(raw, media_type, question, filename)})
    continuity = "\n\n".join(f"PAGE {x['page']}: {x.get('extracted_text','')}" for x in page_results)
    return {"ok": True, "pages": page_results, "sequence_context": continuity[:30000], "page_count": len(page_results)}


def localize_homework_errors(raw: bytes, media_type: str = "image/jpeg", question: str = "") -> dict[str, Any]:
    result = analyze_image(raw, media_type, question or "Find the first incorrect step in this homework. Return regions with normalized bounding boxes and a concise reason.")
    regions = result.get("regions") or []
    errors = result.get("errors") or []
    annotated = None
    try:
        from PIL import Image, ImageDraw
        image = Image.open(io.BytesIO(raw)).convert("RGB")
        draw = ImageDraw.Draw(image)
        w, h = image.size
        for region in regions:
            x, y = float(region.get("x", 0)), float(region.get("y", 0))
            rw, rh = float(region.get("width", 0)), float(region.get("height", 0))
            if rw <= 0 or rh <= 0: continue
            box = (max(0,int(x*w)), max(0,int(y*h)), min(w,int((x+rw)*w)), min(h,int((y+rh)*h)))
            draw.rectangle(box, outline=(230, 40, 40), width=max(2, min(w,h)//250))
        buf = io.BytesIO(); image.save(buf, format="WEBP", quality=86)
        annotated = base64.b64encode(buf.getvalue()).decode("ascii")
    except Exception:
        pass
    result.update({"localized": bool(regions), "errors": errors, "annotated_webp_b64": annotated})
    return result


def image_to_code(raw: bytes, media_type: str = "image/png", question: str = "") -> dict[str, Any]:
    _validate(raw, media_type)
    prompt = """Inspect this UI screenshot. Convert the visible layout into a clean starter implementation. Return JSON with keys framework, html, css, notes. Prefer semantic HTML/CSS unless the user explicitly asks for React/Next.js. Preserve visible structure but do not claim pixel-perfect identity when the screenshot is ambiguous."""
    if question.strip(): prompt += "\nImplementation request: " + question.strip()[:2000]
    try:
        result = _vision_json(prompt, raw, "ui-screenshot")
        result["ok"] = True
        result["mode"] = "vision_to_code"
        return result
    except Exception as exc:
        return {"ok": False, "mode": "vision_to_code", "error": str(exc)[:300]}
