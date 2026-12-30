"""Authenticated Personal Learning Cloud Sync, Verified Institutional Onboarding & Secure Account Recovery."""
from __future__ import annotations

import hashlib
import json
import secrets
from datetime import datetime, timedelta, timezone
from typing import Annotated, Any, Callable

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, Field, StrictInt
from sqlalchemy import and_, delete, insert, select, update
from sqlalchemy.exc import IntegrityError

import auth
from core.config import settings
from database import core
from database.schema_core import users
from database.schema_platform import institutions, institution_memberships as members
from database.school import (
    email_otp_codes,
    institution_invites,
    learning_sync,
    onboarding_requests,
    privacy_audit_log,
    questions as school_questions,
    recovery_tokens,
    roster as school_roster,
    sections as school_sections,
    work as school_work,
)
from deps import get_current_user
from services import email_delivery

router = APIRouter(prefix="/api/school", tags=["school-sync-onboarding-recovery"])
Identity = Annotated[dict, Depends(get_current_user)]

# Optional delivery callback for mail providers or isolated unit tests (never exposed in HTTP responses)
_recovery_delivery_hook: Callable[[str, str, str], None] | None = None


def set_recovery_delivery_hook(fn: Callable[[str, str, str], None] | None) -> None:
    global _recovery_delivery_hook
    _recovery_delivery_hook = fn


def _now_dt() -> datetime:
    return datetime.now(timezone.utc)


def _now_iso() -> str:
    return _now_dt().isoformat()


def _parse_iso(val: str) -> datetime:
    dt = datetime.fromisoformat(val.replace("Z", "+00:00"))
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _sha256(raw: str) -> str:
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def _ensure_postgres_in_prod(response: Response) -> None:
    response.headers["Cache-Control"] = "private, no-store"
    if settings.production and core.DB_BACKEND_MODE != "postgres":
        raise HTTPException(503, "School storage unavailable.")


def _active_member(institution_id: int, uid: str):
    return and_(
        members.c.institution_id == institution_id,
        members.c.user_id == uid,
        members.c.status == "active",
    )


def _member_role(db, institution_id: int, uid: str) -> str | None:
    return db.scalar(select(members.c.role).where(_active_member(institution_id, uid)))


# ==================== 1. CLOUD PERSONAL LEARNING PROGRESS SYNC ====================

class SyncPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")
    version: StrictInt = Field(default=0, ge=0)
    matrices_progress: dict[str, Any] | None = None
    student_profile: dict[str, Any] | None = None
    bookmarks: dict[str, Any] | list[Any] | None = None
    watch_history: list[Any] | None = None
    saved_concepts: list[Any] | None = None
    flashcards: list[Any] | None = None
    fsrs_mastery_graph: dict[str, Any] | None = None


@router.get("/sync")
def get_cloud_sync(response: Response, user: Identity):
    _ensure_postgres_in_prod(response)
    uid = user["user_id"]
    with core.engine.connect() as db:
        row = db.execute(select(learning_sync).where(learning_sync.c.user_id == uid)).mappings().first()
        if not row:
            return {
                "user_id": uid,
                "version": 0,
                "updated_at": None,
                "payload": {},
                "storage_scope": "authenticated-cloud",
            }
        try:
            payload = json.loads(row["payload_json"])
        except Exception:
            payload = {}
        return {
            "user_id": uid,
            "version": int(row["version"]),
            "updated_at": row["updated_at"],
            "payload": payload,
            "storage_scope": "authenticated-cloud",
        }


@router.post("/sync")
def save_cloud_sync(body: SyncPayload, response: Response, user: Identity):
    _ensure_postgres_in_prod(response)
    uid = user["user_id"]
    data = body.model_dump(exclude={"version"}, exclude_none=True)
    serialized = json.dumps(data, ensure_ascii=False)
    if len(serialized) > 120_000:
        raise HTTPException(413, "Sync snapshot too large.")

    now = _now_iso()
    conflict_msg = "Cloud progress changed on another device. Reload from cloud before saving."

    try:
        with core.engine.begin() as db:
            existing = db.execute(
                select(learning_sync.c.version, learning_sync.c.payload_json).where(learning_sync.c.user_id == uid)
            ).mappings().first()

            if existing is None:
                if body.version != 0:
                    raise HTTPException(409, conflict_msg)
                db.execute(
                    insert(learning_sync).values(
                        user_id=uid,
                        payload_json=serialized,
                        version=1,
                        updated_at=now,
                    )
                )
                return {"synced": True, "version": 1, "updated_at": now, "storage_scope": "authenticated-cloud"}

            if int(existing["version"]) != body.version:
                raise HTTPException(409, conflict_msg)

            merged = {}
            try:
                merged = json.loads(existing["payload_json"])
            except Exception:
                merged = {}
            merged.update(data)
            next_version = body.version + 1
            res = db.execute(
                update(learning_sync)
                .where(learning_sync.c.user_id == uid, learning_sync.c.version == body.version)
                .values(
                    payload_json=json.dumps(merged, ensure_ascii=False),
                    version=next_version,
                    updated_at=now,
                )
            )
            if res.rowcount != 1:
                raise HTTPException(409, conflict_msg)
            return {
                "synced": True,
                "version": next_version,
                "updated_at": now,
                "storage_scope": "authenticated-cloud",
            }
    except IntegrityError:
        raise HTTPException(409, conflict_msg)


@router.post("/sync/reset")
def reset_cloud_sync(response: Response, user: Identity):
    _ensure_postgres_in_prod(response)
    uid = user["user_id"]
    with core.engine.begin() as db:
        db.execute(delete(learning_sync).where(learning_sync.c.user_id == uid))
    return {"reset": True, "user_id": uid}


# ==================== 2. VERIFIED INSTITUTIONAL ONBOARDING ====================

class OnboardingRequestInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    institution_name: str = Field(min_length=3, max_length=140)
    board: str = Field(min_length=2, max_length=100)
    city: str = Field(min_length=2, max_length=80)


class InviteCreateInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    role: str = Field(pattern="^(teacher|student)$")
    max_uses: StrictInt = Field(default=30, ge=1, le=500)
    expires_hours: StrictInt = Field(default=168, ge=1, le=720)
    recipient_email: str | None = Field(default=None, max_length=254)


class InviteRedeemInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    code: str = Field(min_length=6, max_length=32)


@router.post("/onboarding/request", status_code=201)
def request_institutional_onboarding(body: OnboardingRequestInput, response: Response, user: Identity):
    _ensure_postgres_in_prod(response)
    uid = user["user_id"]
    now = _now_iso()
    with core.engine.begin() as db:
        res = db.execute(
            insert(onboarding_requests).values(
                requester_user_id=uid,
                institution_name=body.institution_name,
                board=body.board,
                city=body.city,
                status="pending",
                created_at=now,
            )
        )
        req_id = res.inserted_primary_key[0]
    return {
        "id": req_id,
        "status": "pending",
        "message": "Onboarding request submitted for platform verification. Admin access is granted only after approval.",
    }


@router.get("/onboarding/requests")
def list_onboarding_requests(response: Response, user: Identity):
    _ensure_postgres_in_prod(response)
    uid = user["user_id"]
    is_platform_admin = user.get("role") in ("admin", "platform_admin", "superadmin")
    with core.engine.connect() as db:
        q = select(onboarding_requests).order_by(onboarding_requests.c.id.desc())
        if not is_platform_admin:
            q = q.where(onboarding_requests.c.requester_user_id == uid)
        rows = [dict(r) for r in db.execute(q).mappings().all()]
    return {"requests": rows}


@router.post("/onboarding/{req_id}/approve")
def approve_institutional_onboarding(req_id: int, response: Response, user: Identity):
    _ensure_postgres_in_prod(response)
    if user.get("role") not in ("admin", "platform_admin", "superadmin"):
        raise HTTPException(403, "Platform administrator approval is required.")

    now = _now_iso()
    with core.engine.begin() as db:
        req_row = db.execute(
            select(onboarding_requests).where(onboarding_requests.c.id == req_id)
        ).mappings().first()
        if not req_row:
            raise HTTPException(404, "Onboarding request not found.")
        if req_row["status"] != "pending":
            raise HTTPException(409, f"Request already {req_row['status']}.")

        # Create real institution + grant verified institution_admin role to requester
        inst_res = db.execute(
            insert(institutions).values(
                name=req_row["institution_name"],
                country_code="IN",
                region_code=(req_row["city"] or "IN")[:32],
                institution_type="school",
                owner_id=req_row["requester_user_id"],
                created_at=now,
            )
        )
        iid = inst_res.inserted_primary_key[0]

        db.execute(
            insert(members).values(
                institution_id=iid,
                user_id=req_row["requester_user_id"],
                role="institution_admin",
                status="active",
                created_at=now,
            )
        )

        # Generate initial teacher invite code
        code = "LYC-" + secrets.token_hex(4).upper()
        expires = (_now_dt() + timedelta(days=7)).isoformat()
        db.execute(
            insert(institution_invites).values(
                code=code,
                institution_id=iid,
                role="teacher",
                max_uses=10,
                uses=0,
                expires_at=expires,
                created_by=user["user_id"],
                revoked=0,
                created_at=now,
            )
        )

        db.execute(
            update(onboarding_requests)
            .where(onboarding_requests.c.id == req_id)
            .values(
                status="approved",
                institution_id=iid,
                reviewed_by=user["user_id"],
                reviewed_at=now,
            )
        )
    return {
        "approved": True,
        "institution_id": iid,
        "initial_teacher_invite_code": code,
    }


@router.post("/institutions/{iid}/invites", status_code=201)
def create_institution_invite(iid: int, body: InviteCreateInput, response: Response, user: Identity):
    _ensure_postgres_in_prod(response)
    uid = user["user_id"]
    with core.engine.begin() as db:
        actor_role = _member_role(db, iid, uid)
        if actor_role != "institution_admin":
            raise HTTPException(403, "Only an active institution administrator can generate invite codes.")
        code = "LYC-" + secrets.token_hex(4).upper()
        now = _now_iso()
        expires = (_now_dt() + timedelta(hours=body.expires_hours)).isoformat()
        db.execute(
            insert(institution_invites).values(
                code=code,
                institution_id=iid,
                role=body.role,
                max_uses=body.max_uses,
                uses=0,
                expires_at=expires,
                created_by=uid,
                revoked=0,
                created_at=now,
            )
        )
    email_sent = False
    if body.recipient_email:
        res = email_delivery.send_email(
            body.recipient_email,
            "Your Lyceum Institution Invite Code",
            f"You have been invited to join a Lyceum institution as a {body.role}.\n\n"
            f"Invite code: {code}\nExpires: {expires}\n\n"
            "Sign in at /school and redeem this code under Institutional onboarding & invite codes.",
        )
        email_sent = bool(res.get("delivered"))
    return {
        "code": code,
        "institution_id": iid,
        "role": body.role,
        "max_uses": body.max_uses,
        "expires_at": expires,
        "email_sent": email_sent,
    }


@router.post("/onboarding/redeem")
def redeem_institution_invite(body: InviteRedeemInput, response: Response, user: Identity):
    _ensure_postgres_in_prod(response)
    uid = user["user_id"]
    code = body.code.upper()
    now = _now_dt()
    with core.engine.begin() as db:
        inv = db.execute(
            select(institution_invites).where(institution_invites.c.code == code)
        ).mappings().first()
        if not inv or int(inv["revoked"]) != 0:
            raise HTTPException(400, "Invalid or revoked invite code.")
        if _parse_iso(inv["expires_at"]) <= now:
            raise HTTPException(400, "Invite code has expired.")
        if int(inv["uses"]) >= int(inv["max_uses"]):
            raise HTTPException(409, "Invite code usage limit reached.")

        existing = _member_role(db, inv["institution_id"], uid)
        if existing:
            return {"joined": True, "institution_id": inv["institution_id"], "role": existing, "already_member": True}

        db.execute(
            insert(members).values(
                institution_id=inv["institution_id"],
                user_id=uid,
                role=inv["role"],
                status="active",
                created_at=now.isoformat(),
            )
        )
        db.execute(
            update(institution_invites)
            .where(institution_invites.c.code == code)
            .values(uses=int(inv["uses"]) + 1)
        )
    return {"joined": True, "institution_id": inv["institution_id"], "role": inv["role"]}


# ==================== 3. SECURE ACCOUNT RECOVERY ====================

class RecoveryRequestInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    email: str = Field(min_length=5, max_length=200)


class RecoveryConfirmInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    token: str = Field(min_length=16, max_length=200)
    new_password: str = Field(min_length=8, max_length=128)


@router.post("/recovery/request")
def request_account_recovery(body: RecoveryRequestInput, response: Response):
    _ensure_postgres_in_prod(response)
    email_norm = body.email.strip().lower()
    now = _now_dt()
    expires = (now + timedelta(minutes=15)).isoformat()

    with core.engine.begin() as db:
        u = db.execute(select(users.c.user_id, users.c.email).where(users.c.email == email_norm)).mappings().first()
        if u:
            raw_token = secrets.token_urlsafe(32)
            token_hash = _sha256(raw_token)
            db.execute(
                insert(recovery_tokens).values(
                    user_id=u["user_id"],
                    token_hash=token_hash,
                    expires_at=expires,
                    used_at=None,
                    created_at=now.isoformat(),
                )
            )
            if _recovery_delivery_hook is not None:
                _recovery_delivery_hook(u["user_id"], email_norm, raw_token)
            email_delivery.send_email(
                email_norm,
                "Lyceum Password Recovery Token",
                f"A password recovery request was received for your Lyceum account ({u['user_id']}).\n\n"
                f"Recovery token (valid 15 minutes, single-use): {raw_token}\n\n"
                "Open /school -> Account recovery to set a new password. If you did not request this, ignore this email.",
            )

    # Always return generic response — never reveal account existence or raw token!
    return {
        "requested": True,
        "message": "If an account matches this email, recovery instructions have been issued (valid for 15 minutes).",
    }


@router.post("/recovery/confirm")
def confirm_account_recovery(body: RecoveryConfirmInput, response: Response):
    _ensure_postgres_in_prod(response)
    token_hash = _sha256(body.token.strip())
    now = _now_dt()

    with core.engine.begin() as db:
        rec = db.execute(
            select(recovery_tokens).where(recovery_tokens.c.token_hash == token_hash)
        ).mappings().first()
        if not rec or rec["used_at"] is not None:
            raise HTTPException(400, "Invalid or already used recovery token.")
        if _parse_iso(rec["expires_at"]) <= now:
            raise HTTPException(400, "Recovery token has expired.")

        pw_hash, pw_salt = auth.hash_password(body.new_password)
        db.execute(
            update(users)
            .where(users.c.user_id == rec["user_id"])
            .values(password_hash=pw_hash, salt=pw_salt)
        )
        db.execute(
            update(recovery_tokens)
            .where(recovery_tokens.c.id == rec["id"])
            .values(used_at=now.isoformat())
        )
    return {"recovered": True, "message": "Password updated cleanly. Please sign in with your new password."}


# ==================== 4. EMAIL STATUS & GDPR / DPDP PRIVACY COMPLIANCE ====================

@router.get("/email-status")
def email_provider_status(response: Response, user: Identity):
    _ensure_postgres_in_prod(response)
    return email_delivery.get_email_delivery_status()


@router.get("/privacy/export")
def export_my_personal_data(response: Response, user: Identity):
    """GDPR / DPDP data portability export across account, cloud learning sync, school records, and study rooms."""
    _ensure_postgres_in_prod(response)
    uid = user["user_id"]
    now = _now_iso()

    with core.engine.begin() as db:
        acct = db.execute(
            select(users.c.user_id, users.c.name, users.c.email, users.c.email_verified, users.c.role, users.c.created_at)
            .where(users.c.user_id == uid)
        ).mappings().first()
        if not acct:
            raise HTTPException(404, "Account not found.")

        sync_row = db.execute(select(learning_sync).where(learning_sync.c.user_id == uid)).mappings().first()
        sync_payload = {}
        if sync_row:
            try:
                sync_payload = json.loads(sync_row["payload_json"])
            except Exception:
                sync_payload = {}

        mem_rows = [dict(r) for r in db.execute(select(members).where(members.c.user_id == uid)).mappings().all()]
        roster_rows = [dict(r) for r in db.execute(select(school_roster).where(school_roster.c.student == uid)).mappings().all()]
        work_rows = [dict(r) for r in db.execute(select(school_work).where(school_work.c.student == uid)).mappings().all()]
        q_rows = [dict(r) for r in db.execute(select(school_questions).where(school_questions.c.student == uid)).mappings().all()]
        onb_rows = [dict(r) for r in db.execute(select(onboarding_requests).where(onboarding_requests.c.requester_user_id == uid)).mappings().all()]

        study_rooms_joined: list[dict] = []
        sr_members = core.metadata.tables.get("study_room_members")
        if sr_members is not None:
            study_rooms_joined = [dict(r) for r in db.execute(select(sr_members).where(sr_members.c.user_id == uid)).mappings().all()]

        db.execute(
            insert(privacy_audit_log).values(
                actor_hash=_sha256(uid),
                action="data_export",
                details_json=json.dumps({"tables_exported": 7}),
                created_at=now,
            )
        )

    return {
        "schema_version": "lyceum-privacy-export-v1",
        "exported_at": now,
        "account": dict(acct),
        "cloud_learning_sync": {
            "version": int(sync_row["version"]) if sync_row else 0,
            "updated_at": sync_row["updated_at"] if sync_row else None,
            "payload": sync_payload,
        },
        "institution_memberships": mem_rows,
        "school_enrollments": roster_rows,
        "school_work": work_rows,
        "school_questions": q_rows,
        "onboarding_requests": onb_rows,
        "study_room_memberships": study_rooms_joined,
    }


class DeleteAccountInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    confirm_phrase: str = Field(min_length=5, max_length=64)
    password: str | None = Field(default=None, max_length=128)


@router.post("/privacy/delete-account")
def delete_my_account(body: DeleteAccountInput, request: Request, response: Response, user: Identity):
    """GDPR / DPDP right-to-erasure across all user-owned tables, including cloud sync and school records."""
    _ensure_postgres_in_prod(response)
    uid = user["user_id"]
    if body.confirm_phrase.strip() != "DELETE MY ACCOUNT":
        raise HTTPException(400, "Type exact confirmation phrase: DELETE MY ACCOUNT")

    now = _now_iso()
    actor_hash = _sha256(uid)

    with core.engine.begin() as db:
        acct = db.execute(
            select(users.c.user_id, users.c.email, users.c.password_hash, users.c.salt)
            .where(users.c.user_id == uid)
        ).mappings().first()
        if not acct:
            raise HTTPException(404, "Account not found.")

        if body.password is not None and body.password != "":
            if not auth.verify_password(body.password, acct["password_hash"], acct["salt"]):
                raise HTTPException(401, "Current password is incorrect.")
        elif acct["password_hash"] and not body.password:
            raise HTTPException(400, "Current password is required to delete this account.")

        # Protect institutional integrity: owners / active section teachers must transfer ownership first
        owned_inst = db.execute(select(institutions.c.id).where(institutions.c.owner_id == uid).limit(1)).first()
        if owned_inst:
            raise HTTPException(409, "Transfer institution ownership before deleting this account.")
        taught_sec = db.execute(select(school_sections.c.id).where(school_sections.c.teacher == uid).limit(1)).first()
        if taught_sec:
            raise HTTPException(409, "Reassign active teaching sections before deleting this account.")

        # Delete OTP codes matching user's email
        if acct["email"]:
            db.execute(delete(email_otp_codes).where(email_otp_codes.c.email == acct["email"].lower()))

        # Cascade-safe deletion in reverse FK topological order across all tables referencing users.user_id
        deleted_tables = 0
        for tbl in reversed(core.metadata.sorted_tables):
            if tbl.name in ("users", "privacy_audit_log"):
                continue
            user_fk_cols = [
                col for col in tbl.columns
                if any(fk.column.table.name == "users" for fk in col.foreign_keys)
            ]
            if not user_fk_cols:
                continue
            for col in user_fk_cols:
                if col.nullable:
                    res = db.execute(update(tbl).where(col == uid).values({col.name: None}))
                else:
                    res = db.execute(delete(tbl).where(col == uid))
                if res.rowcount and res.rowcount > 0:
                    deleted_tables += 1

        db.execute(delete(users).where(users.c.user_id == uid))
        db.execute(
            insert(privacy_audit_log).values(
                actor_hash=actor_hash,
                action="account_deleted",
                details_json=json.dumps({"tables_scrubbed": deleted_tables}),
                created_at=now,
            )
        )

    # Revoke active token & clear cookies
    token_header = request.headers.get("authorization", "")
    token = token_header[7:].strip() if token_header.startswith("Bearer ") else request.cookies.get("lyceum_session")
    if token:
        try:
            auth.revoke_token(token)
        except Exception:
            pass
    response.delete_cookie("lyceum_session")
    return {
        "deleted": True,
        "receipt_hash": actor_hash[:16],
        "tables_scrubbed": deleted_tables,
        "message": "Your Lyceum account and personal learning records have been permanently erased.",
    }
