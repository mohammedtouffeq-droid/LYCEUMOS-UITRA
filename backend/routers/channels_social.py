"""
Lyceum Tier 3 — Safe Peer Messaging, Mutual-Follow Gating, Minor Safety & Slack-Style Study Channels.

Strict Safety Guarantees:
1. ZERO stranger DMs: Direct messages require accepted mutual follow in BOTH directions.
2. Instant Block / Mute / Report: Blocked or muted users are immediately filtered from DMs and channels.
3. Slack-style structured channels (#matrices-doubts, #physics-formulae, #exam-sprint) with safe note attachments
   and strict institution isolation for school-private channels.
"""
from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import and_, delete, insert, or_, select, update
from sqlalchemy.exc import IntegrityError

from database import core
from database.schema_core import users
from database.schema_platform import institution_memberships as members
from database.tier3 import (
    safe_follows,
    safe_peer_controls,
    safe_peer_dms,
    study_channel_messages,
    study_channels,
)
from deps import get_current_user

router = APIRouter(prefix="/api/channels", tags=["safe-channels-and-dms"])
Identity = Annotated[dict, Depends(get_current_user)]

DEFAULT_GLOBAL_CHANNELS = [
    ("matrices-doubts", "#matrices-doubts", "Matrices, determinants, inverses & linear systems"),
    ("physics-formulae", "#physics-formulae", "Kinematics, Newton's laws, SI unit traps & electromagnetism"),
    ("exam-sprint", "#exam-sprint", "TSBIE, SSC, CBSE, JEE & NEET timed mock exam prep"),
]


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _user_inst_ids(db, uid: str) -> list[int]:
    return [
        int(x)
        for x in db.execute(
            select(members.c.institution_id).where(members.c.user_id == uid, members.c.status == "active")
        ).scalars().all()
    ]


def _blocked_or_muted_ids(db, uid: str) -> set[str]:
    rows = db.execute(
        select(safe_peer_controls.c.actor_user_id, safe_peer_controls.c.target_user_id, safe_peer_controls.c.action)
        .where(
            or_(
                and_(safe_peer_controls.c.actor_user_id == uid, safe_peer_controls.c.action.in_(["block", "mute"])),
                and_(safe_peer_controls.c.target_user_id == uid, safe_peer_controls.c.action == "block"),
            )
        )
    ).mappings().all()
    out: set[str] = set()
    for r in rows:
        other = r["target_user_id"] if r["actor_user_id"] == uid else r["actor_user_id"]
        out.add(other)
    return out


def _is_mutual_follow(db, a: str, b: str) -> bool:
    ab = db.execute(
        select(safe_follows.c.status).where(
            safe_follows.c.follower_id == a, safe_follows.c.following_id == b, safe_follows.c.status == "accepted"
        )
    ).first()
    ba = db.execute(
        select(safe_follows.c.status).where(
            safe_follows.c.follower_id == b, safe_follows.c.following_id == a, safe_follows.c.status == "accepted"
        )
    ).first()
    return bool(ab and ba)


# --- 1. SLACK-STYLE STUDY CHANNELS ---

class ChannelCreateIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    slug: str = Field(min_length=2, max_length=60)
    topic: str = Field(min_length=3, max_length=240)
    institution_id: int | None = None


class ChannelMessageIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    body_markdown: str = Field(min_length=1, max_length=4000)
    attachment_name: str | None = Field(default=None, max_length=140)
    attachment_kind: str | None = Field(default=None, pattern="^(note|formula|pdf_ref|link)$")
    attachment_ref: str | None = Field(default=None, max_length=500)


@router.get("")
def list_channels(user: Identity):
    uid = user["user_id"]
    now = _now()
    with core.engine.begin() as db:
        # Ensure default structured academic channels exist
        existing_slugs = set(
            db.execute(select(study_channels.c.slug).where(study_channels.c.institution_id.is_(None))).scalars().all()
        )
        for slug, name, topic in DEFAULT_GLOBAL_CHANNELS:
            if slug not in existing_slugs:
                db.execute(
                    insert(study_channels).values(
                        slug=slug, name=name, topic=topic, institution_id=None, created_by=uid, created_at=now
                    )
                )
        inst_ids = _user_inst_ids(db, uid)
        vis = (
            or_(study_channels.c.institution_id.is_(None), study_channels.c.institution_id.in_(inst_ids))
            if inst_ids
            else study_channels.c.institution_id.is_(None)
        )
        rows = [dict(r) for r in db.execute(select(study_channels).where(vis).order_by(study_channels.c.id)).mappings().all()]
    return {"channels": rows}


@router.post("", status_code=201)
def create_channel(body: ChannelCreateIn, user: Identity):
    uid = user["user_id"]
    slug = re.sub(r"[^a-z0-9-]", "-", body.slug.lower().lstrip("#")).strip("-")
    if len(slug) < 2:
        raise HTTPException(400, "Channel name must contain letters or numbers.")
    now = _now()
    with core.engine.begin() as db:
        if body.institution_id is not None and body.institution_id not in _user_inst_ids(db, uid):
            raise HTTPException(403, "You are not a member of this institution.")
        res = db.execute(
            insert(study_channels).values(
                slug=slug,
                name=f"#{slug}",
                topic=body.topic,
                institution_id=body.institution_id,
                created_by=uid,
                created_at=now,
            )
        )
        cid = res.inserted_primary_key[0]
    return {"id": cid, "slug": slug, "name": f"#{slug}", "topic": body.topic, "institution_id": body.institution_id}


@router.get("/{channel_id}/messages")
def list_channel_messages(channel_id: int, user: Identity):
    uid = user["user_id"]
    with core.engine.connect() as db:
        chan = db.execute(select(study_channels).where(study_channels.c.id == channel_id)).mappings().first()
        if not chan:
            raise HTTPException(404, "Channel not found.")
        if chan["institution_id"] is not None and chan["institution_id"] not in _user_inst_ids(db, uid):
            raise HTTPException(403, "This channel is restricted to its institution.")
        hidden_users = _blocked_or_muted_ids(db, uid)
        rows = db.execute(
            select(study_channel_messages, users.c.name.label("author_name"))
            .join(users, users.c.user_id == study_channel_messages.c.user_id)
            .where(study_channel_messages.c.channel_id == channel_id)
            .order_by(study_channel_messages.c.id)
            .limit(200)
        ).mappings().all()
    msgs = []
    for r in rows:
        if r["user_id"] in hidden_users:
            continue
        item = dict(r)
        if item.get("attachment_json"):
            try:
                item["attachment"] = json.loads(item["attachment_json"])
            except Exception:
                item["attachment"] = None
        msgs.append(item)
    return {"channel": dict(chan), "messages": msgs}


@router.post("/{channel_id}/messages", status_code=201)
def post_channel_message(channel_id: int, body: ChannelMessageIn, user: Identity):
    uid = user["user_id"]
    now = _now()
    attachment_json = None
    if body.attachment_name and body.attachment_kind:
        if body.attachment_ref and body.attachment_kind == "link" and not body.attachment_ref.startswith("https://"):
            raise HTTPException(400, "Shared links must use HTTPS.")
        attachment_json = json.dumps(
            {"name": body.attachment_name, "kind": body.attachment_kind, "ref": body.attachment_ref or ""}
        )
    with core.engine.begin() as db:
        chan = db.execute(select(study_channels).where(study_channels.c.id == channel_id)).mappings().first()
        if not chan:
            raise HTTPException(404, "Channel not found.")
        if chan["institution_id"] is not None and chan["institution_id"] not in _user_inst_ids(db, uid):
            raise HTTPException(403, "This channel is restricted to its institution.")
        res = db.execute(
            insert(study_channel_messages).values(
                channel_id=channel_id,
                user_id=uid,
                body_markdown=body.body_markdown,
                attachment_json=attachment_json,
                created_at=now,
            )
        )
        mid = res.inserted_primary_key[0]
    return {"id": mid, "channel_id": channel_id, "created_at": now}


# --- 2. MUTUAL-FOLLOW SYSTEM & STRICT ZERO-STRANGER DMS ---

@router.post("/follow/{target_user_id}")
def request_follow(target_user_id: str, user: Identity):
    uid = user["user_id"]
    if uid == target_user_id:
        raise HTTPException(400, "Cannot follow yourself.")
    now = _now()
    with core.engine.begin() as db:
        if not db.execute(select(users.c.user_id).where(users.c.user_id == target_user_id)).first():
            raise HTTPException(404, "Scholar not found.")
        if target_user_id in _blocked_or_muted_ids(db, uid):
            raise HTTPException(403, "Follow request blocked by safety controls.")
        try:
            db.execute(
                insert(safe_follows).values(
                    follower_id=uid, following_id=target_user_id, status="pending", created_at=now
                )
            )
        except IntegrityError:
            pass
    return {"requested": True, "following_id": target_user_id, "status": "pending"}


@router.post("/follow/{follower_id}/accept")
def accept_follow(follower_id: str, user: Identity):
    uid = user["user_id"]
    with core.engine.begin() as db:
        res = db.execute(
            update(safe_follows)
            .where(safe_follows.c.follower_id == follower_id, safe_follows.c.following_id == uid)
            .values(status="accepted")
        )
        if not res.rowcount:
            raise HTTPException(404, "Pending follow request not found.")
        mutual = _is_mutual_follow(db, uid, follower_id)
    return {"accepted": True, "follower_id": follower_id, "mutual_dm_unlocked": mutual}


@router.delete("/follow/{target_user_id}")
def unfollow(target_user_id: str, user: Identity):
    uid = user["user_id"]
    with core.engine.begin() as db:
        db.execute(
            delete(safe_follows).where(
                or_(
                    and_(safe_follows.c.follower_id == uid, safe_follows.c.following_id == target_user_id),
                    and_(safe_follows.c.follower_id == target_user_id, safe_follows.c.following_id == uid),
                )
            )
        )
    return {"unfollowed": True, "target_user_id": target_user_id}


class DirectMessageIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    body: str = Field(min_length=1, max_length=2000)


@router.get("/dm/{peer_user_id}")
def list_direct_messages(peer_user_id: str, user: Identity):
    uid = user["user_id"]
    with core.engine.connect() as db:
        if peer_user_id in _blocked_or_muted_ids(db, uid):
            raise HTTPException(403, "Direct messaging is blocked by safety controls.")
        if not _is_mutual_follow(db, uid, peer_user_id):
            raise HTTPException(403, "Minor-safety policy: direct messages require an accepted mutual follow from both scholars.")
        rows = [
            dict(r)
            for r in db.execute(
                select(safe_peer_dms)
                .where(
                    or_(
                        and_(safe_peer_dms.c.sender_id == uid, safe_peer_dms.c.receiver_id == peer_user_id),
                        and_(safe_peer_dms.c.sender_id == peer_user_id, safe_peer_dms.c.receiver_id == uid),
                    )
                )
                .order_by(safe_peer_dms.c.id)
                .limit(200)
            ).mappings().all()
        ]
    return {"peer_user_id": peer_user_id, "messages": rows}


@router.post("/dm/{peer_user_id}", status_code=201)
def send_direct_message(peer_user_id: str, payload: DirectMessageIn, user: Identity):
    uid = user["user_id"]
    now = _now()
    with core.engine.begin() as db:
        if peer_user_id in _blocked_or_muted_ids(db, uid):
            raise HTTPException(403, "Direct messaging is blocked by safety controls.")
        if not _is_mutual_follow(db, uid, peer_user_id):
            raise HTTPException(403, "Minor-safety policy: direct messages require an accepted mutual follow from both scholars.")
        res = db.execute(
            insert(safe_peer_dms).values(sender_id=uid, receiver_id=peer_user_id, body=payload.body, created_at=now)
        )
        mid = res.inserted_primary_key[0]
    return {"id": mid, "sender_id": uid, "receiver_id": peer_user_id, "created_at": now}


# --- 3. SAFETY CONTROLS (BLOCK / UNBLOCK / MUTE / UNMUTE / REPORT) ---

class PeerSafetyIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    target_user_id: str = Field(min_length=1, max_length=150)
    action: str = Field(pattern="^(block|unblock|mute|unmute|report)$")
    reason: str = Field(default="", max_length=400)


@router.post("/safety")
def peer_safety_action(body: PeerSafetyIn, user: Identity):
    uid = user["user_id"]
    if uid == body.target_user_id:
        raise HTTPException(400, "Cannot apply safety action to yourself.")
    now = _now()
    with core.engine.begin() as db:
        if body.action in ("unblock", "unmute"):
            target_act = "block" if body.action == "unblock" else "mute"
            db.execute(
                delete(safe_peer_controls).where(
                    safe_peer_controls.c.actor_user_id == uid,
                    safe_peer_controls.c.target_user_id == body.target_user_id,
                    safe_peer_controls.c.action == target_act,
                )
            )
            return {"updated": True, "action": body.action}

        # Block also removes any mutual follow immediately
        if body.action == "block":
            db.execute(
                delete(safe_follows).where(
                    or_(
                        and_(safe_follows.c.follower_id == uid, safe_follows.c.following_id == body.target_user_id),
                        and_(safe_follows.c.follower_id == body.target_user_id, safe_follows.c.following_id == uid),
                    )
                )
            )
        try:
            db.execute(
                insert(safe_peer_controls).values(
                    actor_user_id=uid,
                    target_user_id=body.target_user_id,
                    action=body.action,
                    reason=body.reason,
                    created_at=now,
                )
            )
        except IntegrityError:
            db.execute(
                update(safe_peer_controls)
                .where(
                    safe_peer_controls.c.actor_user_id == uid,
                    safe_peer_controls.c.target_user_id == body.target_user_id,
                    safe_peer_controls.c.action == body.action,
                )
                .values(reason=body.reason, created_at=now)
            )
    return {"applied": True, "action": body.action, "target_user_id": body.target_user_id}
