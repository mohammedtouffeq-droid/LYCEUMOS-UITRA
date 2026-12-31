"""Lyceum AI Tutor routes: self-hosted chat, streaming, vision and knowledge ingestion."""
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, ConfigDict, Field
from deps import get_current_user
from routers.entitlements import require_feature
from schemas import TutorAskRequest
import ai_tutor
import database
from services.ai_provider import list_configured_providers
from services.local_ai_runtime import status as ai_status, vision_chat
from services.socratic_tutor import socratic_stream
from services.tutor_engine import answer as tutor_answer, stream as tutor_stream
from services.rag_engine import ingest as rag_ingest

router = APIRouter()
TUTOR_HISTORY_LIMIT = 20
MAX_IMAGE_BYTES = 8 * 1024 * 1024

@router.get("/api/tutor/status")
def tutor_status(user=Depends(get_current_user)):
    """Returns model runtime status without exposing internal secrets."""
    return ai_status()

@router.post("/api/tutor/ask")
def tutor_ask(payload: TutorAskRequest, user=Depends(require_feature("tutor"))):
    message = payload.message.strip()
    if not message:
        raise HTTPException(status_code=400, detail="Please type a question.")
    level = payload.explain_level if payload.explain_level in ("basic", "intermediate", "advanced") else "intermediate"
    history_rows = database.get_tutor_history(user["user_id"], limit=TUTOR_HISTORY_LIMIT)
    history = [{"role": r["role"], "content": r["content"]} for r in history_rows]
    try:
        result = tutor_answer(message, history=history, level=level)
        reply = result["answer"]
        database.save_tutor_message(user["user_id"], "user", message, level)
        database.save_tutor_message(user["user_id"], "assistant", reply)
        return result
    except Exception as exc:
        # Preserve the legacy provider route as a fallback for existing deployments.
        try:
            reply = ai_tutor.get_tutor_reply(history, message, level)
            database.save_tutor_message(user["user_id"], "user", message, level)
            database.save_tutor_message(user["user_id"], "assistant", reply)
            return {"answer": reply, "mode": "legacy-fallback", "grounded": False, "sources": [], "error": str(exc)}
        except Exception:
            raise HTTPException(status_code=503, detail="The AI Tutor is temporarily unavailable.")

@router.post("/api/tutor/stream")
def tutor_stream_route(payload: TutorAskRequest, user=Depends(require_feature("tutor"))):
    message = payload.message.strip()
    if not message:
        raise HTTPException(status_code=400, detail="Please type a question.")
    level = payload.explain_level if payload.explain_level in ("basic", "intermediate", "advanced") else "intermediate"
    history_rows = database.get_tutor_history(user["user_id"], limit=TUTOR_HISTORY_LIMIT)
    history = [{"role": r["role"], "content": r["content"]} for r in history_rows]
    try:
        chunks, sources = tutor_stream(message, history=history, level=level)
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"AI streaming unavailable: {exc}")

    def events():
        collected=[]
        try:
            for chunk in chunks:
                collected.append(chunk)
                safe_chunk = chunk.replace(chr(10), '\\n')
                yield f"data: {safe_chunk}\n\n"
            reply=''.join(collected).strip()
            database.save_tutor_message(user["user_id"], "user", message, level)
            database.save_tutor_message(user["user_id"], "assistant", reply)
            yield "data: [DONE]\n\n"
        except Exception as exc:
            yield f"data: [ERROR] {str(exc)}\n\n"
    return StreamingResponse(events(), media_type="text/event-stream", headers={"Cache-Control":"no-cache","X-Accel-Buffering":"no"})

@router.post("/api/tutor/vision")
async def tutor_vision(question: str = Form(""), file: UploadFile = File(...), user=Depends(require_feature("tutor"))):
    data = await file.read()
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image is too large. Maximum 8 MB.")
    if not (file.content_type or "").startswith("image/"):
        raise HTTPException(status_code=400, detail="Please upload an image file.")
    try:
        answer = vision_chat(question, data, filename=file.filename or "image")
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Vision Tutor unavailable: {exc}")
    return {"answer": answer, "mode": "self-hosted-vision", "filename": file.filename}

@router.post("/api/tutor/knowledge/ingest")
async def tutor_ingest(file: UploadFile = File(...), subject: str = Form(""), user=Depends(require_feature("tutor"))):
    """Index a PDF/text study document into the optional local Qdrant knowledge base."""
    data = await file.read()
    if len(data) > 25 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Document is too large. Maximum 25 MB.")
    title = file.filename or "study-material"
    try:
        if (file.content_type or "").lower() == "application/pdf" or title.lower().endswith(".pdf"):
            from pypdf import PdfReader
            import io
            reader=PdfReader(io.BytesIO(data))
            text="\n".join((page.extract_text() or "") for page in reader.pages)
        else:
            text=data.decode("utf-8", errors="ignore")
        if len(text.strip()) < 20:
            raise HTTPException(status_code=400, detail="The document contains too little readable text.")
        return rag_ingest(text, title=title, source=title, subject=subject.strip() or None)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Knowledge indexing unavailable: {exc}")

@router.get("/api/tutor/history")
def tutor_history(user=Depends(get_current_user)):
    return database.get_tutor_history(user["user_id"], limit=TUTOR_HISTORY_LIMIT)


@router.get("/api/tutor/providers")
def tutor_providers():
    """Returns non-sensitive live AI provider availability (zero API keys)."""
    providers = list_configured_providers()
    return {
        "live_ai_available": len(providers) > 0,
        "providers": providers,
        "supported_modes": ["explain", "socratic_hint", "diagnose_mistake", "anti_cheat_exam"],
    }


class SocraticTutorInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    question: str = Field(min_length=2, max_length=4000)
    teaching_mode: str = Field(default="explain", pattern="^(explain|socratic_hint|diagnose_mistake|anti_cheat_exam)$")
    subject: str = Field(default="General", max_length=80)
    chapter: str = Field(default="", max_length=120)
    curriculum: str = Field(default="", max_length=120)
    language: str = Field(default="English", max_length=40)
    student_attempt: str = Field(default="", max_length=2500)
    preferred_provider: str | None = Field(default=None, max_length=32)


@router.post("/api/tutor/socratic/ask")
def tutor_socratic_ask(body: SocraticTutorInput):
    chunks, meta = socratic_stream(
        body.question,
        teaching_mode=body.teaching_mode,
        subject=body.subject,
        chapter=body.chapter,
        curriculum=body.curriculum,
        language=body.language,
        student_attempt=body.student_attempt,
        preferred_provider=body.preferred_provider,
    )
    answer = "".join(chunks).strip()
    return {"answer": answer, **meta}


@router.post("/api/tutor/socratic/stream")
def tutor_socratic_stream(body: SocraticTutorInput):
    import json as _json
    chunks, meta = socratic_stream(
        body.question,
        teaching_mode=body.teaching_mode,
        subject=body.subject,
        chapter=body.chapter,
        curriculum=body.curriculum,
        language=body.language,
        student_attempt=body.student_attempt,
        preferred_provider=body.preferred_provider,
    )

    def _sse():
        yield f"event: meta\ndata: {_json.dumps(meta)}\n\n"
        try:
            for chunk in chunks:
                yield f"data: {_json.dumps({'token': chunk})}\n\n"
            yield "data: [DONE]\n\n"
        except Exception as exc:
            yield f"data: {_json.dumps({'error': str(exc)})}\n\n"

    return StreamingResponse(
        _sse(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache, no-store", "X-Accel-Buffering": "no"},
    )
