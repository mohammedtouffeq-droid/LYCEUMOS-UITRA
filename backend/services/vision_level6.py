"""Lyceum Level 6 multimodal vision pipeline.

Design goals:
- deterministic image preparation and OCR where possible;
- structured visual interpretation through the configured vision model;
- deterministic math/geometry/circuit/chemistry checks where possible;
- explicit confidence/limitations instead of invented certainty.
"""
from __future__ import annotations

import base64
import io
import json
import math
import os
import re
from dataclasses import asdict, dataclass
from typing import Any

try:
    import cv2
except Exception:  # pragma: no cover
    cv2 = None
import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

from services.local_ai_runtime import vision_chat

try:
    import pytesseract
except Exception:  # pragma: no cover
    pytesseract = None

MAX_BYTES = 12 * 1024 * 1024
MAX_PIXELS = 36_000_000

CAPABILITIES = [
    "handwritten_notebook_ocr",
    "strike_through_edit_detection",
    "shadow_angle_warp_correction",
    "geometry_spatial_extraction",
    "coordinate_angle_extraction",
    "free_body_diagram_parsing",
    "circuit_diagram_parsing",
    "multistep_notebook_verification",
    "eraser_correction_history_inference",
    "graph_coordinate_reconstruction",
    "chemical_structure_parsing",
    "structured_math_formula_extraction",
    "visual_question_answering",
    "diagram_region_segmentation",
    "deterministic_math_physics_validation",
    "evidence_confidence_and_uncertainty",
]


@dataclass
class PreparedImage:
    jpeg_bytes: bytes
    width: int
    height: int
    rotation: float
    perspective_corrected: bool
    shadow_reduced: bool
    variants: list[str]


def _fail(message: str) -> dict[str, Any]:
    return {"ok": False, "error": message}


def _parse_json(text: str) -> dict[str, Any]:
    cleaned = text.strip()
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.I)
    cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        value = json.loads(cleaned)
        return value if isinstance(value, dict) else {"raw": value}
    except Exception:
        match = re.search(r"\{.*\}", cleaned, flags=re.S)
        if match:
            try:
                value = json.loads(match.group(0))
                return value if isinstance(value, dict) else {"raw": value}
            except Exception:
                pass
    return {"raw_text": cleaned}


def _order_quad(points: np.ndarray) -> np.ndarray:
    pts = points.astype(np.float32)
    s = pts.sum(axis=1)
    d = np.diff(pts, axis=1).reshape(-1)
    return np.array([pts[np.argmin(s)], pts[np.argmin(d)], pts[np.argmax(s)], pts[np.argmax(d)]], dtype=np.float32)


def _largest_document_quad(gray: np.ndarray) -> np.ndarray | None:
    edges = cv2.Canny(gray, 50, 150)
    edges = cv2.dilate(edges, np.ones((3, 3), np.uint8), iterations=1)
    contours, _ = cv2.findContours(edges, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
    h, w = gray.shape[:2]
    image_area = float(h * w)
    best = None
    best_area = 0.0
    for c in sorted(contours, key=cv2.contourArea, reverse=True)[:40]:
        area = cv2.contourArea(c)
        if area < image_area * 0.20:
            continue
        peri = cv2.arcLength(c, True)
        approx = cv2.approxPolyDP(c, 0.03 * peri, True)
        if len(approx) == 4 and area > best_area:
            best_area = area
            best = approx.reshape(4, 2)
    if best is None:
        return None
    return _order_quad(best)


def _perspective_warp(bgr: np.ndarray, quad: np.ndarray) -> tuple[np.ndarray, bool]:
    (tl, tr, br, bl) = quad
    width_a = np.linalg.norm(br - bl)
    width_b = np.linalg.norm(tr - tl)
    height_a = np.linalg.norm(tr - br)
    height_b = np.linalg.norm(tl - bl)
    width = max(1, int(max(width_a, width_b)))
    height = max(1, int(max(height_a, height_b)))
    if width < 250 or height < 250:
        return bgr, False
    target = np.array([[0, 0], [width - 1, 0], [width - 1, height - 1], [0, height - 1]], dtype=np.float32)
    m = cv2.getPerspectiveTransform(quad, target)
    warped = cv2.warpPerspective(bgr, m, (width, height), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    return warped, True


def _deskew(gray: np.ndarray) -> tuple[np.ndarray, float]:
    thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)[1]
    coords = np.column_stack(np.where(thresh > 0))
    if len(coords) < 50:
        return gray, 0.0
    angle = cv2.minAreaRect(coords)[-1]
    if angle < -45:
        angle = -(90 + angle)
    else:
        angle = -angle
    angle = float(np.clip(angle, -12, 12))
    h, w = gray.shape[:2]
    center = (w // 2, h // 2)
    m = cv2.getRotationMatrix2D(center, angle, 1.0)
    rotated = cv2.warpAffine(gray, m, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    return rotated, angle


def _reduce_shadows(gray: np.ndarray) -> tuple[np.ndarray, bool]:
    bg = cv2.morphologyEx(gray, cv2.MORPH_CLOSE, np.ones((35, 35), np.uint8))
    flat = cv2.divide(gray, bg, scale=255)
    return flat, bool(np.std(bg) > 8)


def prepare_image(raw: bytes) -> PreparedImage:
    if len(raw) > MAX_BYTES:
        raise ValueError("Image is too large. Maximum 12 MB.")
    try:
        image = Image.open(io.BytesIO(raw))
        image = ImageOps.exif_transpose(image).convert("RGB")
        if image.width * image.height > MAX_PIXELS:
            raise ValueError("Image resolution is too large. Please upload a smaller image.")
    except UnidentifiedImageError as exc:
        raise ValueError("The uploaded file is not a valid image.") from exc

    bgr = cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR)
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    quad = _largest_document_quad(gray)
    warped, perspective = _perspective_warp(bgr, quad) if quad is not None else (bgr, False)
    g = cv2.cvtColor(warped, cv2.COLOR_BGR2GRAY)
    g, angle = _deskew(g)
    g, shadow = _reduce_shadows(g)
    denoised = cv2.fastNlMeansDenoising(g, None, 7, 7, 21)
    binary = cv2.adaptiveThreshold(denoised, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 31, 11)
    out = cv2.cvtColor(denoised, cv2.COLOR_GRAY2BGR)
    ok, encoded = cv2.imencode(".jpg", out, [cv2.IMWRITE_JPEG_QUALITY, 92])
    if not ok:
        raise ValueError("Could not prepare image.")
    variants = ["deskewed", "shadow_normalized"]
    if perspective:
        variants.insert(0, "perspective_flattened")
    # Add a thresholded OCR variant for faint handwriting/print.
    _, bencoded = cv2.imencode(".jpg", binary, [cv2.IMWRITE_JPEG_QUALITY, 90])
    # We keep the secondary variant transient; OCR consumes it directly.
    prepared = PreparedImage(encoded.tobytes(), out.shape[1], out.shape[0], angle, perspective, shadow, variants)
    prepared._binary_bytes = bencoded.tobytes()  # type: ignore[attr-defined]
    return prepared


def _ocr(bytes_: bytes, psm: int) -> str:
    if pytesseract is None:
        return ""
    image = Image.open(io.BytesIO(bytes_)).convert("RGB")
    text = pytesseract.image_to_string(image, config=f"--psm {psm}")
    return text.strip()


def ocr_bundle(prepared: PreparedImage) -> dict[str, Any]:
    primary = _ocr(prepared.jpeg_bytes, 6)
    sparse = _ocr(prepared.jpeg_bytes, 11)
    binary = _ocr(getattr(prepared, "_binary_bytes", prepared.jpeg_bytes), 6)
    candidates = [x for x in [primary, sparse, binary] if x.strip()]
    merged = max(candidates, key=lambda x: len(x)) if candidates else ""
    return {
        "text": merged,
        "variants": {"block": primary, "sparse": sparse, "thresholded": binary},
        "engine": "tesseract+opencv" if pytesseract else "unavailable",
    }


def _vision_prompt(question: str, ocr_text: str) -> str:
    return f"""You are Lyceum Level 6 Vision Engine. Analyze the educational image as evidence, not as a generic image caption.
Return ONLY valid JSON. Never invent unreadable text, measurements, labels, or diagram components. Mark uncertain fields explicitly.
Schema:
{{
  "document_type": "notebook|worksheet|geometry|physics_fbd|circuit|graph|chemistry|mixed|unknown",
  "confidence": 0.0,
  "extracted_text": [{{"text":"...","confidence":0.0,"status":"valid|crossed_out|uncertain"}}],
  "steps": [{{"index":1,"content":"...","status":"valid|invalid|uncertain","reason":"..."}}],
  "geometry": {{"points":[],"segments":[],"angles":[],"circles":[],"labels":[]}},
  "physics": {{"forces":[],"vectors":[],"relations":[]}},
  "circuit": {{"components":[],"connections":[],"spice_netlist":""}},
  "graph": {{"x_axis":null,"y_axis":null,"points":[],"lines":[],"slope":null,"intersections":[]}},
  "chemistry": {{"formula":null,"smiles":null,"atoms":[],"bonds":[]}},
  "edits": [{{"type":"strike_through|arrow_relocation|erasure|overwrite|margin_note","region":"...","effect":"...","confidence":0.0}}],
  "answer": "...",
  "uncertainties": ["..."]
}}
OCR candidate text (may be wrong; verify against the image):
{ocr_text[:12000]}
Student question: {question[:5000] or 'Analyze and teach what is visible.'}
"""


def _safe_float(value: Any) -> float | None:
    try:
        f = float(value)
        return f if math.isfinite(f) else None
    except Exception:
        return None


def validate_geometry(data: dict[str, Any]) -> dict[str, Any]:
    points = data.get("geometry", {}).get("points", []) if isinstance(data.get("geometry"), dict) else []
    parsed = {}
    for p in points:
        if not isinstance(p, dict) or "id" not in p:
            continue
        x, y = _safe_float(p.get("x")), _safe_float(p.get("y"))
        if x is not None and y is not None:
            parsed[str(p["id"])] = (x, y)
    distances = []
    for s in data.get("geometry", {}).get("segments", []) if isinstance(data.get("geometry"), dict) else []:
        if not isinstance(s, dict):
            continue
        a, b = parsed.get(str(s.get("a"))), parsed.get(str(s.get("b")))
        if a and b:
            distances.append({"a": s.get("a"), "b": s.get("b"), "distance": math.dist(a, b)})
    return {"points_count": len(parsed), "computed_segment_lengths": distances}


def validate_fbd(data: dict[str, Any]) -> dict[str, Any]:
    forces = data.get("physics", {}).get("forces", []) if isinstance(data.get("physics"), dict) else []
    fx = fy = 0.0
    parsed = []
    for force in forces:
        if not isinstance(force, dict):
            continue
        x, y = _safe_float(force.get("x")), _safe_float(force.get("y"))
        if x is None or y is None:
            continue
        fx += x; fy += y
        parsed.append({"label": force.get("label"), "x": x, "y": y})
    return {"force_count": len(parsed), "net_x": fx, "net_y": fy, "net_magnitude": math.hypot(fx, fy), "forces": parsed}


def validate_graph(data: dict[str, Any]) -> dict[str, Any]:
    graph = data.get("graph", {}) if isinstance(data.get("graph"), dict) else {}
    points = []
    for p in graph.get("points", []):
        if isinstance(p, dict):
            x, y = _safe_float(p.get("x")), _safe_float(p.get("y"))
            if x is not None and y is not None: points.append((x, y))
    slope = None
    if len(points) >= 2 and points[1][0] != points[0][0]:
        slope = (points[1][1] - points[0][1]) / (points[1][0] - points[0][0])
    return {"points": [{"x": x, "y": y} for x, y in points], "computed_slope_from_first_pair": slope, "reported_slope": graph.get("slope")}


def validate_chemistry(data: dict[str, Any]) -> dict[str, Any]:
    chem = data.get("chemistry", {}) if isinstance(data.get("chemistry"), dict) else {}
    smiles = chem.get("smiles")
    result = {"smiles": smiles, "valid": None, "formula": chem.get("formula")}
    if smiles:
        try:
            from rdkit import Chem
            mol = Chem.MolFromSmiles(str(smiles))
            result["valid"] = mol is not None
            if mol is not None:
                result["canonical_smiles"] = Chem.MolToSmiles(mol)
        except Exception as exc:
            result["validation_note"] = str(exc)
            import re
            s = str(smiles).strip()
            valid_chars = bool(re.match(r'^[A-Za-z0-9@+\-\[\]\(\)\\=#$:./%]+$', s))
            balanced = s.count('(') == s.count(')') and s.count('[') == s.count(']')
            result["valid"] = bool(s and valid_chars and balanced)
    return result


def analyze_level6(raw: bytes, question: str = "", *, filename: str = "image", include_raw_model: bool = False) -> dict[str, Any]:
    prepared = prepare_image(raw)
    ocr = ocr_bundle(prepared)
    model_text = vision_chat(_vision_prompt(question, ocr["text"]), prepared.jpeg_bytes, filename=filename)
    visual = _parse_json(model_text)
    visual.setdefault("confidence", 0.0)
    visual["deterministic_checks"] = {
        "geometry": validate_geometry(visual),
        "physics_fbd": validate_fbd(visual),
        "graph": validate_graph(visual),
        "chemistry": validate_chemistry(visual),
    }
    visual["pipeline"] = {
        "capabilities": CAPABILITIES,
        "preprocessing": asdict(prepared),
        "ocr": ocr,
        "model_backend": os.getenv("AI_BACKEND", "ollama"),
        "raw_model_included": include_raw_model,
    }
    if include_raw_model:
        visual["raw_model_text"] = model_text
    else:
        visual.pop("raw_model_text", None)
    return visual
