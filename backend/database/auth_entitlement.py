"""
database.auth_entitlement
-------------------------
Authentication, identity, subscriptions, entitlement/usage-limit
enforcement for the free tier, and VIP full-access accounts.
"""

from .core import datetime, engine, func, insert, os, secrets, select, timedelta, timezone, update
from .lms_core import get_user_auth
from .schema_core import courses, enrollments, notes, profiles, users
from .learning_refs import public_record
from .schema_platform import _now, auth_identities, certificates, credentials, learning_answer_records, learning_usage_sessions, payments, premium_grants, subscriptions

# ---------------- Authentication / entitlement ----------------
def find_user_by_email(email):
    with engine.connect() as conn:
        row=conn.execute(select(users).where(func.lower(users.c.email)==email.strip().lower())).mappings().first()
        return dict(row) if row else None

def create_oauth_user(email, name, provider, subject, role="student"):
    email=email.strip().lower()
    existing=find_user_by_email(email)
    if existing:
        with engine.begin() as conn:
            conn.execute(update(users).where(users.c.user_id==existing["user_id"]).values(email_verified=1, name=name or existing["name"]))
        link_auth_identity(existing["user_id"], provider, subject)
        return get_user_auth(existing["user_id"])
    import re
    base_user = re.sub(r'[^a-zA-Z0-9_]', '', (email.split("@")[0] or name or "user").lower())
    uid = base_user or f"user_{secrets.token_hex(4)}"
    counter = 1
    with engine.connect() as conn:
        while conn.execute(select(users.c.user_id).where(users.c.user_id == uid)).first():
            uid = f"{base_user}_{counter}"
            counter += 1
    now=_now()
    with engine.begin() as conn:
        conn.execute(insert(users).values(user_id=uid,email=email,email_verified=1,name=name or email.split("@")[0],role=role,password_hash="",salt="",created_at=now))
    link_auth_identity(uid,provider,subject)
    ensure_subscription(uid)
    return get_user_auth(uid)

def link_auth_identity(user_id, provider, subject):
    with engine.begin() as conn:
        exists=conn.execute(select(auth_identities.c.id).where(auth_identities.c.provider==provider,auth_identities.c.provider_subject==subject)).first()
        if not exists:
            conn.execute(insert(auth_identities).values(user_id=user_id,provider=provider,provider_subject=subject,created_at=_now()))

def get_user_by_identity(provider, subject):
    with engine.connect() as conn:
        row=conn.execute(select(users).join(auth_identities,users.c.user_id==auth_identities.c.user_id).where(auth_identities.c.provider==provider,auth_identities.c.provider_subject==subject)).mappings().first()
        return dict(row) if row else None

def set_user_email(user_id,email,verified=False):
    with engine.begin() as conn:
        conn.execute(update(users).where(users.c.user_id==user_id).values(email=email.strip().lower(),email_verified=1 if verified else 0))


# ---------------- Identity: profile, password, discovery ----------------

def get_profile(user_id):
    with engine.connect() as conn:
        row = conn.execute(select(profiles).where(profiles.c.user_id == user_id)).mappings().first()
    if row:
        return dict(row)
    return {"user_id": user_id, "display_name": None, "bio": None, "avatar_url": None,
            "education": None, "institution": None, "profile_visible": 1, "updated_at": None}


def set_profile(user_id, fields):
    allowed = {"display_name", "bio", "avatar_url", "education", "institution", "profile_visible", "preferred_language", "language_medium", "language_style", "language_script", "language_region", "language_code_switching"}
    values = {k: v for k, v in (fields or {}).items() if k in allowed}
    now = _now()
    with engine.begin() as conn:
        existing = conn.execute(select(profiles.c.user_id).where(profiles.c.user_id == user_id)).first()
        if existing:
            if values:
                conn.execute(update(profiles).where(profiles.c.user_id == user_id).values(**values, updated_at=now))
        else:
            conn.execute(insert(profiles).values(user_id=user_id, updated_at=now, **values))
    return get_profile(user_id)


def update_password(user_id, password_hash, salt):
    with engine.begin() as conn:
        result = conn.execute(update(users).where(users.c.user_id == user_id).values(password_hash=password_hash, salt=salt))
        return result.rowcount > 0


def search_users(query, exclude_user_id=None, limit=10):
    q = (query or "").strip()
    if len(q) < 2:
        return []
    with engine.connect() as conn:
        stmt = (
            select(users.c.user_id, users.c.name, profiles.c.display_name, profiles.c.bio,
                   profiles.c.avatar_url, profiles.c.profile_visible)
            .select_from(users.outerjoin(profiles, profiles.c.user_id == users.c.user_id))
            .where((users.c.user_id.ilike(f"%{q}%")) | (users.c.name.ilike(f"%{q}%")))
            .limit(max(1, min(int(limit), 25)))
        )
        if exclude_user_id:
            stmt = stmt.where(users.c.user_id != exclude_user_id)
        rows = conn.execute(stmt).mappings().all()
    results = []
    for r in rows:
        if r["profile_visible"] is not None and r["profile_visible"] == 0:
            continue
        results.append({
            "user_id": r["user_id"], "name": r["name"],
            "display_name": r["display_name"], "bio": r["bio"], "avatar_url": r["avatar_url"],
        })
    return results


def list_recent_notes_for_student(student_id, limit=8):
    with engine.connect() as conn:
        q = (
            select(notes.c.id, notes.c.title, notes.c.created_at,
                   courses.c.id.label("course_id"), courses.c.title.label("course_title"), courses.c.subject)
            .join(courses, notes.c.course_id == courses.c.id)
            .join(enrollments, enrollments.c.course_id == courses.c.id)
            .where(enrollments.c.student_id == student_id, enrollments.c.status == "active")
            .order_by(notes.c.id.desc())
            .limit(max(1, min(int(limit), 30)))
        )
        rows = conn.execute(q).mappings().all()
        return [dict(r) for r in rows]

def ensure_subscription(user_id):
    now=_now()
    with engine.begin() as conn:
        row=conn.execute(select(subscriptions.c.user_id).where(subscriptions.c.user_id==user_id)).first()
        if not row: conn.execute(insert(subscriptions).values(user_id=user_id,plan="free",status="active",source="system",starts_at=now,expires_at=None,updated_at=now))

def set_subscription(user_id,plan,status,source,starts_at,expires_at=None):
    ensure_subscription(user_id)
    with engine.begin() as conn:
        conn.execute(update(subscriptions).where(subscriptions.c.user_id==user_id).values(plan=plan,status=status,source=source,starts_at=starts_at,expires_at=expires_at,updated_at=_now()))

def add_premium_grant(email,granted_by,starts_at,expires_at=None,reason="admin_grant"):
    email=email.strip().lower()
    with engine.begin() as conn:
        result=conn.execute(insert(premium_grants).values(email=email,granted_by=granted_by,starts_at=starts_at,expires_at=expires_at,reason=reason,created_at=_now()))
    user=find_user_by_email(email)
    if user: set_subscription(user["user_id"],"premium","active","admin_grant",starts_at,expires_at)
    return int(result.inserted_primary_key[0])

def record_payment(user_id, plan, amount_paise, razorpay_order_id, razorpay_payment_id, status, created_at, currency="INR"):
    with engine.begin() as conn:
        result = conn.execute(insert(payments).values(
            user_id=user_id, plan=plan, amount_paise=amount_paise, currency=currency,
            razorpay_order_id=razorpay_order_id, razorpay_payment_id=razorpay_payment_id,
            status=status, created_at=created_at,
        ))
    return int(result.inserted_primary_key[0])

def list_payments_for_user(user_id, limit=50):
    with engine.connect() as conn:
        rows = conn.execute(select(payments).where(payments.c.user_id == user_id).order_by(payments.c.id.desc()).limit(limit)).mappings().all()
    return [dict(r) for r in rows]

def get_active_grant(email):
    if not email: return None
    now=datetime.now(timezone.utc)
    with engine.connect() as conn:
        rows=conn.execute(select(premium_grants).where(func.lower(premium_grants.c.email)==email.strip().lower()).order_by(premium_grants.c.id.desc())).mappings().all()
    for r in rows:
        try:
            start=datetime.fromisoformat(r["starts_at"].replace("Z","+00:00"))
            if start>now: continue
            if not r["expires_at"]: return dict(r)
            if datetime.fromisoformat(r["expires_at"].replace("Z","+00:00"))>now: return dict(r)
        except Exception: continue
    return None

def _load_vip_emails_from_env():
    """VIP lifetime-grant emails must come from the environment, never from
    source. Set LYCEUM_VIP_EMAILS as a comma-separated list on the deployment
    platform's secret/config manager. Empty by default."""
    raw = os.environ.get("LYCEUM_VIP_EMAILS", "")
    return [e.strip().lower() for e in raw.split(",") if e.strip()]

def ensure_lyceum_vip_accounts():
    """Idempotently seed operator-approved lifetime VIP grants.

    No payment data or secrets are stored here. The grant is an entitlement
    record keyed by normalized email and is safe to run on every startup.
    The email list is environment-controlled (LYCEUM_VIP_EMAILS) so no real
    personal accounts are ever committed to source control.
    """
    vip_emails = _load_vip_emails_from_env()
    if not vip_emails:
        return
    now = _now()
    with engine.connect() as conn:
        existing = {
            r["email"].strip().lower()
            for r in conn.execute(select(premium_grants.c.email)).mappings().all()
        }
    missing = [email for email in vip_emails if email not in existing]
    for email in missing:
        add_premium_grant(email, "system:lyceum-owner-vip", now, None, "owner_vip_lifetime")


FREE_DAILY_LIMIT_SECONDS = 3 * 60 * 60
FREE_MAX_SESSION_SECONDS = 60 * 60
FREE_MAX_SESSIONS_PER_DAY = 4
FREE_SESSION_COOLDOWN_SECONDS = 3 * 60 * 60

def _parse_dt(value):
    return datetime.fromisoformat(value.replace("Z", "+00:00"))

def _usage_day_key(now=None):
    now = now or datetime.now(timezone.utc)
    try:
        from zoneinfo import ZoneInfo
        tz = ZoneInfo(os.getenv("LYCEUM_USAGE_TIMEZONE", "Asia/Kolkata"))
        return now.astimezone(tz).date().isoformat()
    except Exception:
        return now.date().isoformat()

def _usage_snapshot(conn, user_id, day_key):
    rows = conn.execute(select(learning_usage_sessions).where(learning_usage_sessions.c.user_id==user_id, learning_usage_sessions.c.day_key==day_key)).mappings().all()
    total = sum(int(r["used_seconds"] or 0) for r in rows)
    count = len(rows)
    active = next((dict(r) for r in rows if r["status"] == "active"), None)
    last_end = None
    last_ended_exhausted = False
    for r in rows:
        if r["ended_at"]:
            dt=_parse_dt(r["ended_at"])
            if last_end is None or dt > last_end:
                last_end=dt
                last_ended_exhausted = int(r["used_seconds"] or 0) >= FREE_MAX_SESSION_SECONDS
    return rows,total,count,active,last_end,last_ended_exhausted

def get_learning_usage(user_id):
    now=datetime.now(timezone.utc); day=_usage_day_key(now)
    with engine.begin() as conn:
        rows,total,count,active,last_end,last_ended_exhausted=_usage_snapshot(conn,user_id,day)
        if active:
            last_seen=_parse_dt(active["last_seen_at"])
            idle=int((now-last_seen).total_seconds())
            delta=max(0,min(idle,60))
            session_total=int(active["used_seconds"] or 0)+delta
            # If the client has stopped heartbeating, close the session after the
            # last observed minute. This prevents a closed tab from staying active.
            stale = idle > 90
            if session_total >= FREE_MAX_SESSION_SECONDS or stale:
                session_total=min(FREE_MAX_SESSION_SECONDS,session_total)
                ended=last_seen+timedelta(seconds=delta)
                conn.execute(update(learning_usage_sessions).where(learning_usage_sessions.c.id==active["id"]).values(used_seconds=session_total,last_seen_at=ended.isoformat(),ended_at=ended.isoformat(),status="ended"))
                rows,total,count,active,last_end,last_ended_exhausted=_usage_snapshot(conn,user_id,day)
            else:
                conn.execute(update(learning_usage_sessions).where(learning_usage_sessions.c.id==active["id"]).values(used_seconds=session_total,last_seen_at=now.isoformat()))
                total=sum(int(r["used_seconds"] or 0) for r in rows if r["id"]!=active["id"])+session_total
        remaining=max(0,FREE_DAILY_LIMIT_SECONDS-total)
        cooldown_until=(last_end+timedelta(seconds=FREE_SESSION_COOLDOWN_SECONDS)).isoformat() if (last_ended_exhausted and last_end) else None
        return {"day_key":day,"used_seconds":total,"remaining_seconds":remaining,"session_count":count,"max_sessions":FREE_MAX_SESSIONS_PER_DAY,"daily_limit_seconds":FREE_DAILY_LIMIT_SECONDS,"max_continuous_seconds":FREE_MAX_SESSION_SECONDS,"cooldown_seconds":FREE_SESSION_COOLDOWN_SECONDS,"active":bool(active),"active_session_id":active["id"] if active else None,"cooldown_until":cooldown_until}

def start_learning_session(user_id):
    now=datetime.now(timezone.utc); day=_usage_day_key(now)
    with engine.begin() as conn:
        rows,total,count,active,last_end,last_ended_exhausted=_usage_snapshot(conn,user_id,day)
        if active:
            last_seen=_parse_dt(active["last_seen_at"])
            idle=int((now-last_seen).total_seconds())
            if idle > 90:
                delta=max(0,min(idle,60))
                used=min(FREE_MAX_SESSION_SECONDS,int(active["used_seconds"] or 0)+delta)
                if used < FREE_MAX_SESSION_SECONDS:
                    conn.execute(update(learning_usage_sessions).where(learning_usage_sessions.c.id==active["id"]).values(used_seconds=used,last_seen_at=now.isoformat()))
                    return {"ok":True,"session_id":active["id"],"started_at":active["started_at"],"message":"Learning session resumed."}
                else:
                    ended=last_seen+timedelta(seconds=delta)
                    conn.execute(update(learning_usage_sessions).where(learning_usage_sessions.c.id==active["id"]).values(used_seconds=used,last_seen_at=ended.isoformat(),ended_at=ended.isoformat(),status="ended"))
                    rows,total,count,active,last_end,last_ended_exhausted=_usage_snapshot(conn,user_id,day)
            else:
                return {"ok":True,"session_id":active["id"],"started_at":active["started_at"],"message":"Learning session already active."}
        if count >= FREE_MAX_SESSIONS_PER_DAY:
            raise ValueError("Daily session limit reached. You have used all 4 learning sessions today.")
        if total >= FREE_DAILY_LIMIT_SECONDS:
            raise ValueError("Daily learning limit reached. You can learn again tomorrow.")
        if last_ended_exhausted and last_end and (now-last_end).total_seconds() < FREE_SESSION_COOLDOWN_SECONDS:
            until=last_end+timedelta(seconds=FREE_SESSION_COOLDOWN_SECONDS)
            raise ValueError(f"You cannot start another session until {until.isoformat()}.")
        result=conn.execute(insert(learning_usage_sessions).values(user_id=user_id,day_key=day,started_at=now.isoformat(),last_seen_at=now.isoformat(),used_seconds=0,status="active"))
        sid=int(result.inserted_primary_key[0])
        return {"ok":True,"session_id":sid,"started_at":now.isoformat(),"message":"Learning session started. Free access allows up to 1 continuous hour per session."}

def heartbeat_learning_session(user_id, session_id):
    now=datetime.now(timezone.utc)
    with engine.begin() as conn:
        row=conn.execute(select(learning_usage_sessions).where(learning_usage_sessions.c.id==session_id,learning_usage_sessions.c.user_id==user_id)).mappings().first()
        if not row or row["status"]!="active": raise ValueError("Learning session is no longer active.")
        last_seen=_parse_dt(row["last_seen_at"]); delta=max(0,min(int((now-last_seen).total_seconds()),60))
        used=int(row["used_seconds"] or 0)+delta
        if used>=FREE_MAX_SESSION_SECONDS:
            end=last_seen+timedelta(seconds=FREE_MAX_SESSION_SECONDS-int(row["used_seconds"] or 0))
            conn.execute(update(learning_usage_sessions).where(learning_usage_sessions.c.id==session_id).values(used_seconds=FREE_MAX_SESSION_SECONDS,last_seen_at=end.isoformat(),ended_at=end.isoformat(),status="ended"))
            return {"active":False,"used_seconds":FREE_MAX_SESSION_SECONDS,"message":"Your 1-hour continuous learning session has ended. Please wait 3 hours before starting another session."}
        conn.execute(update(learning_usage_sessions).where(learning_usage_sessions.c.id==session_id).values(used_seconds=used,last_seen_at=now.isoformat()))
        return {"active":True,"used_seconds":used,"remaining_session_seconds":FREE_MAX_SESSION_SECONDS-used}

def stop_learning_session(user_id, session_id):
    now=datetime.now(timezone.utc)
    with engine.begin() as conn:
        row=conn.execute(select(learning_usage_sessions).where(learning_usage_sessions.c.id==session_id,learning_usage_sessions.c.user_id==user_id)).mappings().first()
        if not row or row["status"]!="active": return {"active":False,"message":"Session already ended."}
        last_seen=_parse_dt(row["last_seen_at"]); delta=max(0,min(int((now-last_seen).total_seconds()),60))
        used=min(FREE_MAX_SESSION_SECONDS,int(row["used_seconds"] or 0)+delta)
        conn.execute(update(learning_usage_sessions).where(learning_usage_sessions.c.id==session_id).values(used_seconds=used,last_seen_at=now.isoformat(),ended_at=now.isoformat(),status="ended"))
        return {"active":False,"used_seconds":used,"message":"Session ended. The next session becomes available after a 3-hour cooldown."}

def get_entitlement(user_id):
    user=get_user_auth(user_id)
    if not user: return {"plan":"free","percent":100,"premium":False,"features":["all_learning_features"],"daily_limit_minutes":180}
    grant=get_active_grant(user.get("email"))
    if grant:
        return {"plan":"premium","percent":100,"premium":True,"source":"admin_grant","expires_at":grant["expires_at"]}
    ensure_subscription(user_id)
    with engine.connect() as conn:
        sub=conn.execute(select(subscriptions).where(subscriptions.c.user_id==user_id)).mappings().first()
    if sub and sub["plan"]=="premium" and sub["status"]=="active":
        if sub["expires_at"]:
            try:
                if datetime.fromisoformat(sub["expires_at"].replace("Z","+00:00")) <= datetime.now(timezone.utc):
                    set_subscription(user_id,"free","active","system",_now(),None)
                else: return {"plan":"premium","percent":100,"premium":True,"source":sub["source"],"expires_at":sub["expires_at"]}
            except Exception: pass
        else: return {"plan":"premium","percent":100,"premium":True,"source":sub["source"],"expires_at":None}
    return {"plan":"free","percent":100,"premium":False,"source":"free","expires_at":None,"daily_limit_minutes":180}

# ---------------- Future Learning helpers ----------------
def get_learning_answer_records(student_id, limit=500):
    with engine.connect() as conn:
        rows = conn.execute(select(learning_answer_records).where(learning_answer_records.c.student_id == student_id).order_by(learning_answer_records.c.id.desc()).limit(limit)).mappings().all()
        return [public_record(r, "question") for r in rows]

def list_user_credentials(user_id):
    q = select(credentials, certificates.c.title, certificates.c.certificate_code).join(certificates, certificates.c.id == credentials.c.certificate_id).where(certificates.c.user_id == user_id).order_by(credentials.c.id.desc())
    with engine.connect() as conn:
        return [dict(r) for r in conn.execute(q).mappings().all()]

