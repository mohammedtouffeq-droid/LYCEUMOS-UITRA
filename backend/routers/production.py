"""Production-completion APIs: HLS, billing lifecycle, analytics, sync, RBAC and notifications."""
from __future__ import annotations
import csv, io, json, os, secrets
from datetime import datetime, timezone
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Request
from pydantic import BaseModel, Field
import database
from core.validation import StrictModel
from deps import get_current_user, require_roles
from services.ai_guardrails import inspect as inspect_ai_text, estimate_tokens, limiter as ai_limiter
from services.db_router import resolver
from services.hls_pipeline import build_hls
from services.notification_dispatcher import dispatcher

router = APIRouter(prefix="/api/production", tags=["production-completion"])

class RefundRequest(StrictModel):
    payment_id: int = Field(ge=1)
    reason: str = Field(default="", max_length=500)
    amount_minor: int | None = Field(default=None, ge=1)

class SubscriptionChangeRequest(StrictModel):
    to_plan: str = Field(pattern=r"^(premium_monthly|premium_yearly|free)$")
    currency: str = Field(default="INR", min_length=3, max_length=3)

class NotificationRequest(StrictModel):
    title: str = Field(min_length=1, max_length=120)
    body: str = Field(min_length=1, max_length=2000)
    token: str | None = Field(default=None, max_length=4096)
    data: dict[str, str] = Field(default_factory=dict)

class AIUsageRequest(StrictModel):
    input_text: str = Field(min_length=1, max_length=50000)
    output_text: str = Field(default="", max_length=50000)
    daily_limit: int = Field(default=100000, ge=100, le=1000000)

class ContentBulkRequest(StrictModel):
    subject: str = Field(min_length=1, max_length=120)
    syllabus_id: str | None = Field(default=None, max_length=180)
    dry_run: bool = True


def _payment_by_id(user_id: str, payment_id: int):
    for p in database.list_payments_for_user(user_id, 100):
        if int(p.get("id", 0)) == int(payment_id):
            return p
    return None

@router.post("/media/hls/package")
async def package_hls(file: UploadFile = File(...), user=Depends(require_roles("teacher", "institution_admin", "platform_admin"))):
    if not file.content_type or not (file.content_type.startswith("video/") or file.content_type.startswith("application/octet-stream")):
        raise HTTPException(400, "A video file is required.")
    data = await file.read()
    if not data or len(data) > int(os.getenv("HLS_MAX_INPUT_BYTES", str(2*1024*1024*1024))):
        raise HTTPException(400, "Video payload is empty or exceeds the configured limit.")
    job_id = secrets.token_hex(12)
    root = Path(os.getenv("HLS_WORK_DIR", "/tmp/lyceum-hls")) / job_id
    root.mkdir(parents=True, exist_ok=True)
    source = root / (file.filename or "input.mp4")
    source.write_bytes(data)
    try:
        result = build_hls(str(source), str(root / "output"))
    except (RuntimeError, ValueError) as exc:
        raise HTTPException(503 if isinstance(exc, RuntimeError) else 422, str(exc)) from exc
    bucket=os.getenv("MEDIA_S3_BUCKET", "").strip()
    if bucket:
        try:
            from services.media_optimizer import upload_directory_s3
            keys=upload_directory_s3(result["output_dir"], bucket, f"hls/{job_id}")
            result["storage_keys"]=keys
            return {"job_id":job_id,"status":"completed","storage":"s3",**result}
        except Exception as exc:
            raise HTTPException(503, "HLS packaging succeeded but configured media storage upload failed.") from exc
    return {"job_id": job_id, "status": "completed", "storage": "local-workdir", **result}

@router.get("/db/routing")
def db_routing(user=Depends(require_roles("platform_admin", "institution_admin"))):
    snap = resolver.snapshot
    return {"shard_count": snap.shard_count, "replica_count": snap.replica_count, "write_hosts_configured": len(snap.write_hosts), "read_hosts_configured": len(snap.read_hosts), "sample_shard": resolver.shard_for(user["user_id"])}

@router.post("/billing/refund")
def refund(payload: RefundRequest, user=Depends(get_current_user)):
    payment = _payment_by_id(user["user_id"], payload.payment_id)
    if not payment: raise HTTPException(404, "Payment not found.")
    if payment.get("status") in {"refunded", "refund_requested"}: raise HTTPException(409, "A refund is already in progress or completed for this payment.")
    provider_payment_id = str(payment.get("razorpay_payment_id") or "")
    if not provider_payment_id: raise HTTPException(422, "Payment is missing provider transaction data.")
    amount = int(payload.amount_minor or payment.get("amount_paise") or 0)
    if amount <= 0 or amount > int(payment.get("amount_paise") or amount): raise HTTPException(400, "Refund amount is invalid.")
    key_id=os.getenv("RAZORPAY_KEY_ID", ""); secret=os.getenv("RAZORPAY_KEY_SECRET", "")
    if not key_id or not secret: raise HTTPException(503, "Payment provider is not configured for refunds.")
    import requests
    try:
        r=requests.post(f"https://api.razorpay.com/v1/payments/{provider_payment_id}/refund", auth=(key_id, secret), json={"amount": amount}, timeout=15)
        if r.status_code >= 300: raise RuntimeError("provider rejected refund")
        out=r.json()
    except Exception as exc:
        raise HTTPException(502, "Refund provider request failed.") from exc
    now=datetime.now(timezone.utc).isoformat()
    from database.production_features import refund_requests
    with database.engine.begin() as conn:
        conn.execute(database.insert(refund_requests).values(id=secrets.token_hex(12), user_id=user["user_id"], payment_id=payload.payment_id, provider_payment_id=provider_payment_id, amount_minor=amount, currency=(payment.get("currency") or "INR"), reason=payload.reason, status="submitted", provider_refund_id=out.get("id"), created_at=now, updated_at=now))
    return {"status":"submitted", "provider_refund_id":out.get("id"), "amount_minor":amount, "currency":payment.get("currency") or "INR"}

@router.post("/billing/subscription/change")
def change_subscription(payload: SubscriptionChangeRequest, user=Depends(get_current_user)):
    from routers.payments import CURRENCY_PLANS, PLAN_DURATION_DAYS
    currency=payload.currency.upper(); target=payload.to_plan
    if target != "free" and currency not in CURRENCY_PLANS: raise HTTPException(400, "Unsupported currency.")
    payments=database.list_payments_for_user(user["user_id"], 100)
    current=next((p for p in payments if p.get("status") in {"paid","payment.captured","payment.authorized"}), None)
    from_price=int(CURRENCY_PLANS.get(currency, {}).get(current.get("plan") if current else "", 0) or 0)
    to_price=int(CURRENCY_PLANS.get(currency, {}).get(target, 0) or 0)
    credit=0; charge=0
    if current and current.get("plan") in PLAN_DURATION_DAYS and target != "free" and current.get("currency","INR")==currency:
        created=datetime.fromisoformat(str(current["created_at"]).replace("Z","+00:00"))
        total=PLAN_DURATION_DAYS[current["plan"]]; used=max(0, (datetime.now(timezone.utc)-created).days); remaining=max(0,total-used)
        old_price=int(current.get("amount_paise") or from_price); credit=(old_price*remaining)//max(1,total); charge=max(0,to_price-credit)
    elif target != "free":
        charge=to_price
    now=datetime.now(timezone.utc).isoformat()
    from database.production_features import subscription_changes
    with database.engine.begin() as conn:
        conn.execute(database.insert(subscription_changes).values(user_id=user["user_id"],from_plan=current.get("plan") if current else "free",to_plan=target,change_type="upgrade" if target!="free" else "downgrade",credit_minor=credit,charge_minor=charge,currency=currency,effective_at=now,created_at=now))
    database.set_subscription(user["user_id"], "premium" if target!="free" else "free", "active", "plan_change", now, None)
    return {"from_plan": current.get("plan") if current else "free", "to_plan":target,"currency":currency,"credit_minor":credit,"charge_minor":charge,"proration":"deterministic-day-based"}

@router.post("/ai/usage/check")
def ai_usage(payload: AIUsageRequest, user=Depends(get_current_user)):
    prompt=inspect_ai_text(payload.input_text)
    if not prompt.ok: raise HTTPException(400, prompt.reason)
    estimate=estimate_tokens(payload.input_text)+estimate_tokens(payload.output_text)
    gate=ai_limiter.check_and_add(user["user_id"], estimate, payload.daily_limit)
    if not gate["allowed"]: raise HTTPException(429, {"code":"AI_DAILY_QUOTA_EXCEEDED", **gate})
    database.create_ai_usage(user["user_id"], estimate_tokens(payload.input_text), estimate_tokens(payload.output_text))
    return {"allowed":True,"estimated_tokens":estimate,"memory_usage":database.ai_usage_today(user["user_id"]) }

@router.post("/notifications/dispatch")
def notification(payload: NotificationRequest, user=Depends(get_current_user)):
    result=dispatcher.dispatch(user_id=user["user_id"],title=payload.title,body=payload.body,token=payload.token,data=payload.data)
    from database.production_features import notification_jobs
    now=datetime.now(timezone.utc).isoformat()
    with database.engine.begin() as conn:
        conn.execute(database.insert(notification_jobs).values(id=secrets.token_hex(12),user_id=user["user_id"],channel=result["provider"],title=payload.title,body=payload.body,payload_json=json.dumps(payload.data),status="sent" if result["provider"]!="none" else "queued",attempts=1 if result["provider"]!="none" else 0,created_at=now,updated_at=now))
    return result

@router.post("/content/bulk")
async def bulk_content(subject: str = Form(...), syllabus_id: str | None = Form(default=None), dry_run: bool = Form(default=True), file: UploadFile=File(...), user=Depends(require_roles("teacher","institution_admin","content_creator","platform_admin"))):
    if not subject.strip() or len(subject.strip())>120: raise HTTPException(400,"Subject is required and must be at most 120 characters.")
    data=await file.read(); name=(file.filename or "").lower()
    rows=[]
    try:
        if name.endswith(".csv"):
            reader=csv.DictReader(io.StringIO(data.decode("utf-8-sig"))); rows=[dict(r) for r in reader]
        elif name.endswith(".json"):
            raw=json.loads(data.decode("utf-8")); rows=raw if isinstance(raw,list) else raw.get("items",[])
        else: raise HTTPException(400,"Bulk content must be JSON or CSV.")
    except UnicodeDecodeError as exc: raise HTTPException(400,"File must be UTF-8 encoded.") from exc
    valid=[]
    for idx,row in enumerate(rows):
        title=str(row.get("title") or "").strip(); body=str(row.get("content") or row.get("body") or "").strip()
        if not title or not body: raise HTTPException(422,f"Row {idx+1} needs title and content/body.")
        valid.append({"title":title[:300],"content":body[:100000],"subject":subject.strip(),"syllabus_id":syllabus_id})
    if dry_run:
        return {"valid_rows":len(valid),"dry_run":True,"items":valid[:100]}
    course_id = database.create_course(user["user_id"], f"{subject.strip()} · Bulk Import", subject.strip())
    created=[]
    for row in valid:
        note_id=database.add_note(course_id,row["title"],row["content"]); created.append(note_id)
    return {"valid_rows":len(valid),"dry_run":False,"course_id":course_id,"created_note_ids":created}
