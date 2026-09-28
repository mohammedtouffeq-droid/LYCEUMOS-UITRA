"""Razorpay payments with verified orders, webhooks, cancellation and restore.

Multi-currency: pricing is defined per ISO-4217 currency in CURRENCY_PLANS below.
Razorpay's core settlement account is INR; for accounts enabled for international
billing Razorpay accepts a `currency` field on order creation for a limited set of
currencies (commonly USD). We therefore route by currency but validate against
RAZORPAY_SUPPORTED_CURRENCIES (env-configurable) so an unsupported currency fails
fast with a clear error instead of silently charging the wrong amount.
"""
import hmac, hashlib, os
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse
import requests
import database
from deps import get_current_user
from schemas import RazorpayCreateOrderRequest, RazorpayVerifyRequest

router = APIRouter(prefix="/api/payments/razorpay", tags=["payments"])

# Amounts are in each currency's smallest unit (paise/cents), mirroring Razorpay's convention.
CURRENCY_PLANS = {
    "INR": {"premium_monthly": 30000, "premium_yearly": 300000},
    "USD": {"premium_monthly": 499, "premium_yearly": 4999},
    "EUR": {"premium_monthly": 459, "premium_yearly": 4599},
    "GBP": {"premium_monthly": 399, "premium_yearly": 3999},
    "AED": {"premium_monthly": 1899, "premium_yearly": 18999},
}
PLAN_DURATION_DAYS = {"premium_monthly": 31, "premium_yearly": 366}
DEFAULT_CURRENCY = os.getenv("DEFAULT_CURRENCY", "INR").upper()
# Currencies Razorpay is actually configured to settle for this deployment.
# Most Razorpay merchant accounts only settle INR; add others only once enabled with Razorpay.
SUPPORTED_RAZORPAY_CURRENCIES = {
    c.strip().upper() for c in os.getenv("RAZORPAY_SUPPORTED_CURRENCIES", "INR").split(",") if c.strip()
}

# Region -> currency mapping so clients can request /plans?region=AE without
# needing to know currency codes themselves.
REGION_CURRENCY = {
    "IN": "INR", "US": "USD", "GB": "USD" if "GBP" not in CURRENCY_PLANS else "GBP",
    "EU": "EUR", "AE": "AED",
}

def _resolve_currency(currency: str | None, region: str | None) -> str:
    if currency:
        currency = currency.upper()
        if currency not in CURRENCY_PLANS:
            raise HTTPException(400, f"Unsupported currency '{currency}'. Supported: {', '.join(sorted(CURRENCY_PLANS))}")
        return currency
    if region:
        mapped = REGION_CURRENCY.get(region.upper())
        if mapped:
            return mapped
    return DEFAULT_CURRENCY

def _credentials():
    key_id=os.getenv("RAZORPAY_KEY_ID",""); key_secret=os.getenv("RAZORPAY_KEY_SECRET","")
    if not key_id or not key_secret: raise HTTPException(503,"Payments are not configured on this deployment yet. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.")
    return key_id,key_secret

def _webhook_secret():
    secret=os.getenv("RAZORPAY_WEBHOOK_SECRET","")
    if not secret: raise HTTPException(503,"Webhook secret is not configured.")
    return secret

@router.get('/plans')
def plans(currency: str | None = None, region: str | None = None):
    cur = _resolve_currency(currency, region)
    amounts = CURRENCY_PLANS[cur]
    return {"currency":cur,"plans":[
        {"id":"premium_monthly","name":"Premium Monthly","amount_minor":amounts["premium_monthly"],"duration_days":31},
        {"id":"premium_yearly","name":"Premium Yearly","amount_minor":amounts["premium_yearly"],"duration_days":366}],
        "features":["unlimited_learning_time","all_core_learning_features","premium_analytics","advanced_ai_limits"],
        "supported_currencies": sorted(CURRENCY_PLANS)}

@router.post("/create-order")
def create_order(payload: RazorpayCreateOrderRequest, user=Depends(get_current_user)):
    currency = _resolve_currency(getattr(payload, "currency", None), None)
    if currency not in SUPPORTED_RAZORPAY_CURRENCIES:
        raise HTTPException(400, f"This deployment's payment gateway is not enabled for {currency} yet. Supported: {', '.join(sorted(SUPPORTED_RAZORPAY_CURRENCIES))}")
    if payload.plan not in PLAN_DURATION_DAYS: raise HTTPException(400,"Unknown plan.")
    amount = CURRENCY_PLANS[currency].get(payload.plan)
    if amount is None: raise HTTPException(400,"Unknown plan.")
    key_id,key_secret=_credentials()
    receipt=f"lyceum_{user['user_id']}_{payload.plan}_{int(datetime.now(timezone.utc).timestamp())}"[:40]
    try:
        resp=requests.post('https://api.razorpay.com/v1/orders',auth=(key_id,key_secret),json={"amount":amount,"currency":currency,"receipt":receipt,"notes":{"user_id":user['user_id'],"plan":payload.plan}},timeout=15)
        resp.raise_for_status(); order=resp.json()
    except Exception as exc:
        raise HTTPException(502,"Could not create payment order. Please try again.") from exc
    return {"order_id":order["id"],"amount":amount,"currency":currency,"key_id":key_id,"plan":payload.plan}

@router.post("/verify")
def verify_payment(payload: RazorpayVerifyRequest, user=Depends(get_current_user)):
    if payload.plan not in PLAN_DURATION_DAYS: raise HTTPException(400,"Unknown plan.")
    currency = _resolve_currency(payload.currency, None)
    amount = CURRENCY_PLANS[currency].get(payload.plan)
    if amount is None: raise HTTPException(400,"Unknown plan.")
    _key_id,key_secret=_credentials(); body=f"{payload.razorpay_order_id}|{payload.razorpay_payment_id}"
    expected=hmac.new(key_secret.encode(),body.encode(),hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected,payload.razorpay_signature): raise HTTPException(400,"Payment verification failed.")
    now=datetime.now(timezone.utc); expires=now+timedelta(days=PLAN_DURATION_DAYS[payload.plan])
    database.set_subscription(user["user_id"],"premium","active","razorpay",now.isoformat(),expires.isoformat())
    database.record_payment(user_id=user["user_id"],plan=payload.plan,amount_paise=amount,currency=currency,razorpay_order_id=payload.razorpay_order_id,razorpay_payment_id=payload.razorpay_payment_id,status="paid",created_at=now.isoformat())
    return {"message":"Payment verified. Premium activated.","plan":payload.plan,"currency":currency,"expires_at":expires.isoformat()}

@router.post('/webhook')
async def webhook(request:Request):
    secret=_webhook_secret(); raw=await request.body(); sig=request.headers.get('X-Razorpay-Signature','')
    expected=hmac.new(secret.encode(),raw,hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected,sig): raise HTTPException(400,'Invalid webhook signature.')
    payload=await request.json(); event=payload.get('event',''); entity=((payload.get('payload') or {}).get('payment') or {}).get('entity') or {}
    payment_id = str(entity.get('id') or '')
    if payment_id:
        existing = [p for p in database.list_payments_for_user(str((entity.get('notes') or {}).get('user_id') or ''), 100) if str(p.get('razorpay_payment_id') or '') == payment_id]
        if existing:
            return JSONResponse({"received":True,"event":event,"duplicate":True})
    notes=entity.get('notes') or {}; user_id=notes.get('user_id'); plan=notes.get('plan')
    currency = (entity.get('currency') or DEFAULT_CURRENCY).upper()
    if currency not in CURRENCY_PLANS: currency = DEFAULT_CURRENCY
    if user_id and plan in PLAN_DURATION_DAYS and event in {'payment.captured','payment.authorized'}:
        now=datetime.now(timezone.utc); expires=now+timedelta(days=PLAN_DURATION_DAYS[plan])
        amount = CURRENCY_PLANS[currency].get(plan, CURRENCY_PLANS[DEFAULT_CURRENCY][plan])
        database.set_subscription(user_id,'premium','active','razorpay_webhook',now.isoformat(),expires.isoformat())
        database.record_payment(user_id,plan,amount,entity.get('order_id',''),entity.get('id',''),event,now.isoformat(),currency=currency)
    return JSONResponse({"received":True,"event":event})

@router.post('/cancel')
def cancel(user=Depends(get_current_user)):
    now=datetime.now(timezone.utc)
    database.set_subscription(user['user_id'],'free','cancelled','user',now.isoformat(),now.isoformat())
    return {"cancelled":True,"effective_at":now.isoformat()}

@router.post('/restore')
def restore(user=Depends(get_current_user)):
    payments=database.list_payments_for_user(user['user_id'],100)
    now=datetime.now(timezone.utc)
    for p in payments:
        if p.get('status') not in {'paid','payment.captured','payment.authorized'}: continue
        days=PLAN_DURATION_DAYS.get(p.get('plan'))
        if not days: continue
        created=p.get('created_at');
        try: expires=datetime.fromisoformat(str(created).replace('Z','+00:00'))+timedelta(days=days)
        except Exception: continue
        if expires>now:
            database.set_subscription(user['user_id'],'premium','active','restore',str(created),expires.isoformat())
            return {"restored":True,"plan":p['plan'],"expires_at":expires.isoformat()}
    return {"restored":False,"message":"No active paid purchase was found for this account."}
