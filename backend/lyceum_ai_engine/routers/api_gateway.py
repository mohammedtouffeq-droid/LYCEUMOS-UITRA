"""Level G — public Lyceum AI API."""
from __future__ import annotations
import json, time, uuid
from typing import Any
from fastapi import APIRouter, Header, HTTPException, Request, Depends
from pydantic import BaseModel, Field
from sqlalchemy import insert, select, update
import database
from deps import get_current_user
from core.rate_limit import limiter
from lyceum_ai_engine.api_gateway import (API_KEY_PREFIX, DEFAULT_FREE_RPM, DEFAULT_PAID_RPM, capabilities, make_tenant_context, new_api_key, openai_chat_response, route_request, safe_webhook, validate_messages, last_user_text, estimate_tokens, hash_key, now_iso)
from lyceum_ai_engine.models.llm_engine import engine

router = APIRouter(prefix="/v1", tags=["lyceum-ai-api-level-g"])

class ChatMessage(BaseModel):
    role: str
    content: Any
class ChatRequest(BaseModel):
    model: str | None = None
    messages: list[ChatMessage] = Field(min_length=1, max_length=100)
    temperature: float = Field(default=0.2, ge=0, le=2)
    max_tokens: int = Field(default=1200, ge=1, le=8192)
    session_id: str | None = Field(default=None, max_length=120)
    tenant_context: dict[str, Any] | None = None
    stream: bool = False
class KeyCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    tenant_id: str = Field(min_length=2, max_length=120)
    plan: str = Field(default="free", pattern="^(free|paid|enterprise)$")
class WebhookRequest(BaseModel):
    job_id: str = Field(min_length=3, max_length=120)
    webhook_url: str = Field(min_length=8, max_length=500)


def _extract_key(authorization: str | None) -> str:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(401, detail={"code":"API_KEY_REQUIRED","message":"Use Authorization: Bearer lyceum_sec_..."})
    raw = authorization.split(" ",1)[1].strip()
    if not raw.startswith(API_KEY_PREFIX):
        raise HTTPException(401, detail={"code":"INVALID_API_KEY","message":"Invalid Lyceum API key."})
    return raw


def _lookup_key(raw: str):
    kh = hash_key(raw)
    with database.engine.connect() as conn:
        row = conn.execute(select(database.api_keys).where(database.api_keys.c.key_hash == kh, database.api_keys.c.revoked == 0)).mappings().first()
    if not row:
        raise HTTPException(401, detail={"code":"INVALID_API_KEY","message":"Invalid or revoked Lyceum API key."})
    return dict(row)


def api_tenant(authorization: str | None):
    row = _lookup_key(_extract_key(authorization))
    plan = row.get("plan", "free")
    limit = DEFAULT_PAID_RPM if plan in {"paid","enterprise"} else DEFAULT_FREE_RPM
    limiter.check(f"api_key:{row['key_id']}", limit, 60)
    return make_tenant_context(row["key_id"], row["tenant_id"], plan, None)

@router.get("/capabilities")
def api_capabilities():
    return capabilities()

@router.post("/keys")
def create_key(payload: KeyCreateRequest, user=Depends(get_current_user)):
    raw, kh = new_api_key(); key_id = "key_" + uuid.uuid4().hex[:16]
    with database.engine.begin() as conn:
        conn.execute(insert(database.api_keys).values(key_id=key_id, tenant_id=payload.tenant_id, name=payload.name, key_hash=kh, plan=payload.plan, revoked=0, created_by=user["user_id"], created_at=now_iso()))
    return {"key_id":key_id,"api_key":raw,"tenant_id":payload.tenant_id,"plan":payload.plan,"warning":"Store this key now; the raw secret is not retrievable later."}

@router.post("/chat/completions")
def chat_completions(payload: ChatRequest, request: Request, authorization: str | None = Header(default=None)):
    ctx = api_tenant(authorization)
    msgs=[m.model_dump() for m in payload.messages]
    try: validate_messages(msgs)
    except ValueError as exc: raise HTTPException(400, detail={"code":"INVALID_REQUEST","message":str(exc)})
    route=route_request(msgs, payload.model)
    if route["route"] in {"image_generation","image_edit"}:
        raise HTTPException(400, detail={"code":"USE_IMAGE_ENDPOINT","message":"Image generation/editing uses the multimodal image endpoint; conversational lines do not trigger it automatically."})
    system = "You are Lyceum API. Use tenant context only as supplied; never invent learner facts."
    text=last_user_text(msgs)
    started=time.perf_counter()
    out=engine.chat(msgs, system=system, model=payload.model or route.get("model"), temperature=payload.temperature, max_tokens=payload.max_tokens)
    elapsed=round((time.perf_counter()-started)*1000,3)
    total=estimate_tokens(text)+estimate_tokens(out)
    req_id="chatcmpl_"+uuid.uuid4().hex
    usage={"prompt_tokens":estimate_tokens(text),"completion_tokens":estimate_tokens(out),"total_tokens":total}
    with database.engine.begin() as conn:
        conn.execute(insert(database.api_usage_events).values(event_id=uuid.uuid4().hex, key_id=ctx.key_id, tenant_id=ctx.tenant_id, request_id=req_id, route=route["route"], prompt_tokens=usage["prompt_tokens"], completion_tokens=usage["completion_tokens"], latency_ms=elapsed, status="success", session_id=payload.session_id, created_at=now_iso()))
    return openai_chat_response(content=out, model=payload.model or route.get("model") or "lyceum-auto", request_id=req_id, usage=usage, route=route)

@router.get("/sessions/{session_id}")
def session_status(session_id: str, authorization: str | None = Header(default=None)):
    ctx=api_tenant(authorization)
    with database.engine.connect() as conn:
        rows=conn.execute(select(database.api_sessions).where(database.api_sessions.c.tenant_id==ctx.tenant_id, database.api_sessions.c.session_id==session_id).order_by(database.api_sessions.c.id.desc()).limit(20)).mappings().all()
    return {"session_id":session_id,"tenant_id":ctx.tenant_id,"events":[dict(r) for r in rows]}

@router.post("/jobs/webhook")
def webhook_contract(payload: WebhookRequest, authorization: str | None = Header(default=None)):
    ctx=api_tenant(authorization)
    if not safe_webhook(payload.webhook_url): raise HTTPException(400, detail={"code":"UNSAFE_WEBHOOK_URL","message":"Webhook URL must be a non-local HTTP(S) endpoint."})
    with database.engine.begin() as conn:
        conn.execute(insert(database.api_webhook_jobs).values(job_id=payload.job_id, tenant_id=ctx.tenant_id, webhook_url=payload.webhook_url, status="queued", created_at=now_iso()))
    return {"job_id":payload.job_id,"status":"queued","webhook_url":payload.webhook_url}

@router.get("/usage")
def usage(authorization: str | None = Header(default=None)):
    ctx=api_tenant(authorization)
    with database.engine.connect() as conn:
        row=conn.execute(select(database.api_usage_events.c.route, database.api_usage_events.c.status).where(database.api_usage_events.c.key_id==ctx.key_id)).all()
    return {"tenant_id":ctx.tenant_id,"plan":ctx.plan,"requests":len(row),"rate_limit_rpm":ctx.rate_limit_rpm}

@router.get("/openapi-contract")
def contract():
    return {"name":"Lyceum AI API","version":"v1","chat":"POST /v1/chat/completions","authentication":"Bearer API key","payload":{"model":"auto","messages":[{"role":"user","content":"question"}],"session_id":"optional","stream":False}}
