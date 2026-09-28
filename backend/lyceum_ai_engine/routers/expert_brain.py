"""Level B Expert Brain API: route, execute, diagram and study-document tools."""
from __future__ import annotations
import os, tempfile
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from starlette.background import BackgroundTask
from pydantic import BaseModel, Field
from deps import get_current_user
from lyceum_ai_engine.expert_brain import route, execute_code, safe_math, make_mermaid, generate_pdf, generate_image, route_capability_matrix

router=APIRouter(prefix="/api/ai-brain", tags=["expert-brain-level-b"])

class RouteRequest(BaseModel):
    question:str=Field(min_length=1,max_length=10000)
    has_image:bool=False
    has_document:bool=False

class CodeRequest(BaseModel):
    code:str=Field(min_length=1,max_length=20000)
    language:str=Field(default="python",pattern="^(python|javascript|java|cpp)$")
    timeout:int=Field(default=5,ge=1,le=8)

class MathRequest(BaseModel):
    expression:str=Field(min_length=1,max_length=2000)

class DiagramRequest(BaseModel):
    description:str=Field(min_length=1,max_length=1000)

class ImageRequest(BaseModel):
    prompt:str=Field(min_length=1,max_length=4000)
    size:str=Field(default="1024x1024",pattern="^(1024x1024|1536x1024|1024x1536)$")

class PDFRequest(BaseModel):
    title:str=Field(min_length=1,max_length=200)
    markdown:str=Field(min_length=1,max_length=50000)

@router.post("/route")
def expert_route(payload:RouteRequest,user=Depends(get_current_user)):
    return route(payload.question,has_image=payload.has_image,has_document=payload.has_document).to_dict()

@router.post("/math/verify")
def math_verify(payload:MathRequest,user=Depends(get_current_user)):
    return safe_math(payload.expression)

@router.post("/code/execute")
def code_execute(payload:CodeRequest,user=Depends(get_current_user)):
    try:return execute_code(payload.code,payload.language,payload.timeout)
    except Exception as exc: raise HTTPException(400,detail=str(exc)) from exc

@router.post("/diagram")
def diagram(payload:DiagramRequest,user=Depends(get_current_user)):
    mermaid=make_mermaid(payload.description)
    return {"format":"mermaid","source":mermaid,"image_generation_available":bool(os.getenv("OPENAI_API_KEY"))}

@router.post("/image")
def image(payload:ImageRequest,user=Depends(get_current_user)):
    return generate_image(payload.prompt,size=payload.size)

@router.get("/capabilities")
def capabilities(user=Depends(get_current_user)):
    return route_capability_matrix()

@router.post("/pdf")
def pdf(payload:PDFRequest,user=Depends(get_current_user)):
    fd,path=tempfile.mkstemp(suffix=".pdf",prefix="lyceum_notes_"); os.close(fd)
    try:
        generate_pdf(payload.title,payload.markdown,path)
        return FileResponse(path,media_type="application/pdf",filename="lyceum-study-notes.pdf",background=BackgroundTask(os.unlink,path))
    except Exception as exc:
        try: os.unlink(path)
        except OSError: pass
        raise HTTPException(500,detail=f"PDF generation failed: {exc}") from exc

@router.get("/health")
def expert_health(user=Depends(get_current_user)):
    return {"level":"B","router":"deterministic-first","slm_refinement":os.getenv("AI_ROUTER_USE_SLM","false").lower()=="true","routes":["general","simple_math","advanced_math","coding","vision","rag_tutor","diagram","pdf_notes"],"tools":["sympy","hybrid_rag","vision","code_sandbox","mermaid","pdf_renderer"],"image_generation_provider":"openai-images-when-key-configured","multilingual":"delegated-to-level-a-language-engine"}
