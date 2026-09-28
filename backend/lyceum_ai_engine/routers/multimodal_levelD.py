from __future__ import annotations
import base64
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, Field
from deps import get_current_user
from routers.entitlements import require_feature
from lyceum_ai_engine.multimodal.router import decide_visual_route
from lyceum_ai_engine.multimodal.vision import analyze_image, analyze_sequence, localize_homework_errors, image_to_code
from lyceum_ai_engine.multimodal.generation import generate_visual, edit_visual, render_svg_diagram, provider_registry

router = APIRouter(prefix="/api/ai-vision", tags=["level-d-multimodal"])

class IntentRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=5000)
    has_image: bool = False

class GenerateRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=5000)
    language: str = Field(default="en", min_length=2, max_length=20)
    provider: str | None = Field(default=None, max_length=80)

class DiagramRequest(BaseModel):
    description: str = Field(min_length=1, max_length=2000)
    language: str = Field(default="en", min_length=2, max_length=20)
    labels: list[str] = Field(default_factory=list, max_length=12)

@router.post("/route")
def route_visual(payload: IntentRequest, user=Depends(get_current_user)):
    return decide_visual_route(payload.prompt, has_image=payload.has_image).to_dict()

@router.post("/analyze")
async def analyze(file: UploadFile = File(...), question: str = Form(default=""), user=Depends(require_feature("vision"))):
    raw = await file.read()
    try:
        return analyze_image(raw, file.content_type or "image/jpeg", question, file.filename or "image")
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    except Exception as exc:
        raise HTTPException(503, "Vision analysis is unavailable on this server right now.") from exc

@router.post("/homework/localize")
async def localize(file: UploadFile = File(...), question: str = Form(default=""), user=Depends(require_feature("vision"))):
    raw = await file.read()
    try: return localize_homework_errors(raw, file.content_type or "image/jpeg", question)
    except ValueError as exc: raise HTTPException(400, str(exc)) from exc
    except Exception as exc: raise HTTPException(503, "Homework visual analysis is unavailable right now.") from exc

@router.post("/analyze-sequence")
async def sequence(files: list[UploadFile] = File(...), question: str = Form(default=""), user=Depends(require_feature("vision"))):
    if not files or len(files) > 8: raise HTTPException(400, "Upload between 1 and 8 images.")
    items=[]
    for f in files:
        items.append((await f.read(), f.content_type or "image/jpeg", f.filename or "image"))
    return analyze_sequence(items, question)

@router.post("/generate")
def generate(payload: GenerateRequest, user=Depends(require_feature("tutor"))):
    decision = decide_visual_route(payload.prompt)
    if decision.route != "image_generation":
        return {"ok": False, "suppressed": True, "decision": decision.to_dict(), "message": "Image generation was suppressed because this prompt is better handled by another visual tool."}
    return {"decision": decision.to_dict(), **generate_visual(payload.prompt, provider=payload.provider, language=payload.language)}


@router.post("/edit")
async def edit(file: UploadFile = File(...), prompt: str = Form(...), language: str = Form(default="en"), provider: str | None = Form(default=None), user=Depends(require_feature("tutor"))):
    raw = await file.read()
    try:
        return edit_visual(prompt, raw, provider=provider, language=language)
    except ValueError as exc: raise HTTPException(400, str(exc)) from exc

@router.post("/image-to-code")
async def image_to_code_route(file: UploadFile = File(...), question: str = Form(default=""), user=Depends(require_feature("tutor"))):
    raw = await file.read()
    try:
        return image_to_code(raw, file.content_type or "image/png", question)
    except ValueError as exc: raise HTTPException(400, str(exc)) from exc

@router.post("/diagram")
def diagram(payload: DiagramRequest, user=Depends(require_feature("tutor"))):
    return render_svg_diagram(payload.description, language=payload.language, labels=payload.labels or None)

@router.get("/providers")
def providers(user=Depends(get_current_user)):
    registry = provider_registry()
    return {"providers": [{"name": n, "configured": True} for n in registry], "generation_requires_explicit_intent": True}

@router.get("/capabilities")
def capabilities(user=Depends(get_current_user)):
    return {
        "level": "D",
        "vision": ["ocr_handwriting", "spatial_layout_mapping", "homework_error_localization", "visual_math_verification", "multi_image_sequence", "image_to_code"],
        "generation": ["educational_diagram_specialist", "provider_abstraction", "dynamic_parameter_tuning", "label_overlay_svg", "iterative_edit_boundary"],
        "routing": ["vision_vs_generation", "text_to_diagram_vs_image", "generation_suppression_guard", "multimodal_conversion", "safety_filter"],
        "rendering": ["interactive_svg", "step_annotation_ready", "webp_compression", "fallback_visual_engine", "multilingual_labels"],
    }
