"""
Lyceum Tier 3 — Live PostgreSQL-Persisted Doubt World with Moderation,
School-Private vs Global Toggle, Teacher-Verified Badges, LaTeX/Image Support,
and Verified Academic XP Integration.
"""
from __future__ import annotations

import re
from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import and_, desc, insert, or_, select, update
from sqlalchemy.exc import IntegrityError

from database import core
from database.schema_core import users
from database.schema_platform import institution_memberships as members
from database.tier3 import (
    doubt_answers,
    doubt_moderation_reports,
    doubt_questions,
    doubt_votes,
)
from deps import get_current_user
from services.academic_xp import award_verified_xp

router = APIRouter(prefix="/api/doubt-world", tags=["doubt-world"])
Identity = Annotated[dict, Depends(get_current_user)]

SPAM_PATTERNS = [
    re.compile(r"(free\s+crypto|whatsapp\s*\+?\d{8,}|telegram\.me/|t\.me/|bit\.ly/|click\s+here\s+to\s+win)", re.I),
]
SAFE_IMAGE_PREFIXES = (
    "data:image/png;base64,",
    "data:image/jpeg;base64,",
    "data:image/webp;base64,",
    "https://",
)
AUTO_HIDE_REPORT_THRESHOLD = 3


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _check_spam(text: str) -> None:
    for pat in SPAM_PATTERNS:
        if pat.search(text or ""):
            raise HTTPException(400, "Content flagged by Lyceum anti-spam moderation. Keep posts academic.")


def _validate_image(img: str | None) -> str | None:
    if not img:
        return None
    s = img.strip()
    if len(s) > 650_000:
        raise HTTPException(413, "Image attachment exceeds safe 500 KB limit.")
    if not s.startswith(SAFE_IMAGE_PREFIXES):
        raise HTTPException(400, "Only PNG, JPEG, WEBP data URLs or HTTPS image links are permitted.")
    return s


def _user_institution_ids(db, uid: str) -> list[int]:
    rows = db.execute(
        select(members.c.institution_id).where(members.c.user_id == uid, members.c.status == "active")
    ).scalars().all()
    return [int(r) for r in rows]


def _is_verified_teacher(db, user: dict, institution_id: int | None) -> bool:
    if user.get("role") in ("teacher", "institution_admin", "admin"):
        if institution_id is None:
            return True
        role = db.scalar(
            select(members.c.role).where(
                members.c.institution_id == institution_id,
                members.c.user_id == user["user_id"],
                members.c.status == "active",
            )
        )
        return role in ("teacher", "institution_admin") or user.get("role") == "admin"
    return False


class DoubtCreateIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    subject: str = Field(min_length=2, max_length=80)
    chapter: str = Field(min_length=2, max_length=120)
    title: str = Field(min_length=5, max_length=200)
    body_markdown: str = Field(min_length=10, max_length=8000)
    visibility: str = Field(default="school_private", pattern="^(school_private|global)$")
    institution_id: int | None = None
    image_url: str | None = None


class AnswerCreateIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    body_markdown: str = Field(min_length=8, max_length=8000)


class VoteIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    target_type: str = Field(pattern="^(doubt|answer)$")
    target_id: int = Field(ge=1)


class ReportIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    target_type: str = Field(pattern="^(doubt|answer)$")
    target_id: int = Field(ge=1)
    reason: str = Field(min_length=4, max_length=500)


@router.get("/questions")
def list_doubts(
    user: Identity,
    subject: str = "",
    visibility: str = "all",
    status: str = "all",
    q: str = "",
):
    uid = user["user_id"]
    with core.engine.connect() as db:
        inst_ids = _user_institution_ids(db, uid)
        vis_clause = (
            or_(
                doubt_questions.c.visibility == "global",
                and_(doubt_questions.c.visibility == "school_private", doubt_questions.c.institution_id.in_(inst_ids)),
                doubt_questions.c.author_user_id == uid,
            )
            if inst_ids
            else or_(doubt_questions.c.visibility == "global", doubt_questions.c.author_user_id == uid)
        )
        stmt = (
            select(doubt_questions, users.c.name.label("author_name"), users.c.role.label("author_role"))
            .join(users, users.c.user_id == doubt_questions.c.author_user_id)
            .where(doubt_questions.c.status != "hidden_by_mod", vis_clause)
            .order_by(desc(doubt_questions.c.id))
            .limit(100)
        )
        if subject.strip():
            stmt = stmt.where(doubt_questions.c.subject == subject.strip())
        if visibility in ("school_private", "global"):
            stmt = stmt.where(doubt_questions.c.visibility == visibility)
        if status in ("open", "resolved"):
            stmt = stmt.where(doubt_questions.c.status == status)
        rows = [dict(r) for r in db.execute(stmt).mappings().all()]
        if q.strip():
            ql = q.strip().lower()
            rows = [r for r in rows if ql in r["title"].lower() or ql in r["body_markdown"].lower() or ql in r["chapter"].lower()]
    return {"doubts": rows, "storage": "server-persisted"}


@router.post("/questions", status_code=201)
def create_doubt(body: DoubtCreateIn, user: Identity):
    uid = user["user_id"]
    _check_spam(f"{body.title}\n{body.body_markdown}")
    img = _validate_image(body.image_url)
    now = _now()

    with core.engine.begin() as db:
        inst_ids = _user_institution_ids(db, uid)
        chosen_inst: int | None = None
        if body.visibility == "school_private":
            if body.institution_id is not None:
                if body.institution_id not in inst_ids:
                    raise HTTPException(403, "You are not an active member of this institution.")
                chosen_inst = body.institution_id
            elif inst_ids:
                chosen_inst = inst_ids[0]
            else:
                # Learner without institution falls back cleanly to global visibility if they didn't join a school
                chosen_inst = None

        # Anti-spam duplicate flood protection (identical title by same author within last 15s)
        latest = db.execute(
            select(doubt_questions.c.title, doubt_questions.c.created_at)
            .where(doubt_questions.c.author_user_id == uid)
            .order_by(desc(doubt_questions.c.id))
            .limit(1)
        ).mappings().first()
        if latest and latest["title"].lower() == body.title.lower():
            age = (datetime.now(timezone.utc) - datetime.fromisoformat(latest["created_at"].replace("Z", "+00:00"))).total_seconds()
            if age < 15:
                raise HTTPException(429, "Duplicate doubt submitted too quickly. Wait 15 seconds.")

        effective_visibility = "school_private" if (body.visibility == "school_private" and chosen_inst is not None) else "global"
        res = db.execute(
            insert(doubt_questions).values(
                author_user_id=uid,
                institution_id=chosen_inst,
                visibility=effective_visibility,
                subject=body.subject,
                chapter=body.chapter,
                title=body.title,
                body_markdown=body.body_markdown,
                image_url=img,
                status="open",
                upvotes=0,
                report_count=0,
                created_at=now,
                updated_at=now,
            )
        )
        doubt_id = res.inserted_primary_key[0]
    return {"id": doubt_id, "visibility": effective_visibility, "institution_id": chosen_inst, "status": "open"}


@router.get("/questions/{doubt_id}")
def get_doubt_detail(doubt_id: int, user: Identity):
    uid = user["user_id"]
    with core.engine.connect() as db:
        qrow = db.execute(
            select(doubt_questions, users.c.name.label("author_name"), users.c.role.label("author_role"))
            .join(users, users.c.user_id == doubt_questions.c.author_user_id)
            .where(doubt_questions.c.id == doubt_id)
        ).mappings().first()
        if not qrow or qrow["status"] == "hidden_by_mod":
            raise HTTPException(404, "Doubt not found.")
        if qrow["visibility"] == "school_private" and qrow["institution_id"] is not None:
            inst_ids = _user_institution_ids(db, uid)
            if qrow["institution_id"] not in inst_ids and qrow["author_user_id"] != uid:
                raise HTTPException(403, "This school-private doubt is restricted to members of its institution.")

        answers = [
            dict(r)
            for r in db.execute(
                select(doubt_answers, users.c.name.label("author_name"), users.c.role.label("author_role"))
                .join(users, users.c.user_id == doubt_answers.c.author_user_id)
                .where(doubt_answers.c.doubt_id == doubt_id, doubt_answers.c.hidden == 0)
                .order_by(desc(doubt_answers.c.teacher_verified), desc(doubt_answers.c.is_accepted), desc(doubt_answers.c.upvotes), doubt_answers.c.id)
            ).mappings().all()
        ]
    return {"doubt": dict(qrow), "answers": answers}


@router.post("/questions/{doubt_id}/answers", status_code=201)
def post_doubt_answer(doubt_id: int, body: AnswerCreateIn, user: Identity):
    uid = user["user_id"]
    _check_spam(body.body_markdown)
    now = _now()
    with core.engine.begin() as db:
        qrow = db.execute(select(doubt_questions).where(doubt_questions.c.id == doubt_id)).mappings().first()
        if not qrow or qrow["status"] == "hidden_by_mod":
            raise HTTPException(404, "Doubt not found.")
        if qrow["visibility"] == "school_private" and qrow["institution_id"] is not None:
            if qrow["institution_id"] not in _user_institution_ids(db, uid):
                raise HTTPException(403, "Only members of this institution can answer school-private doubts.")
        res = db.execute(
            insert(doubt_answers).values(
                doubt_id=doubt_id,
                author_user_id=uid,
                body_markdown=body.body_markdown,
                is_accepted=0,
                teacher_verified=0,
                upvotes=0,
                report_count=0,
                hidden=0,
                created_at=now,
            )
        )
        ans_id = res.inserted_primary_key[0]
    return {"id": ans_id, "doubt_id": doubt_id}


@router.post("/questions/{doubt_id}/accept/{answer_id}")
def accept_doubt_answer(doubt_id: int, answer_id: int, user: Identity):
    uid = user["user_id"]
    now = _now()
    solver_id = None
    with core.engine.begin() as db:
        qrow = db.execute(select(doubt_questions).where(doubt_questions.c.id == doubt_id)).mappings().first()
        if not qrow:
            raise HTTPException(404, "Doubt not found.")
        if qrow["author_user_id"] != uid:
            raise HTTPException(403, "Only the question author can accept a solution.")
        ans = db.execute(
            select(doubt_answers).where(doubt_answers.c.id == answer_id, doubt_answers.c.doubt_id == doubt_id)
        ).mappings().first()
        if not ans:
            raise HTTPException(404, "Answer not found.")
        db.execute(update(doubt_answers).where(doubt_answers.c.doubt_id == doubt_id).values(is_accepted=0))
        db.execute(update(doubt_answers).where(doubt_answers.c.id == answer_id).values(is_accepted=1))
        db.execute(
            update(doubt_questions)
            .where(doubt_questions.c.id == doubt_id)
            .values(status="resolved", accepted_answer_id=answer_id, updated_at=now)
        )
        solver_id = ans["author_user_id"]

    xp_result = None
    if solver_id and solver_id != uid:
        xp_result = award_verified_xp(solver_id, "doubt_accepted", f"doubt_accepted:{doubt_id}:{answer_id}")
    return {"accepted": True, "doubt_id": doubt_id, "answer_id": answer_id, "solver_xp": xp_result}


@router.post("/answers/{answer_id}/teacher-verify")
def teacher_verify_answer(answer_id: int, user: Identity):
    uid = user["user_id"]
    solver_id = None
    with core.engine.begin() as db:
        ans = db.execute(select(doubt_answers).where(doubt_answers.c.id == answer_id)).mappings().first()
        if not ans:
            raise HTTPException(404, "Answer not found.")
        qrow = db.execute(select(doubt_questions).where(doubt_questions.c.id == ans["doubt_id"])).mappings().first()
        if not _is_verified_teacher(db, user, qrow["institution_id"] if qrow else None):
            raise HTTPException(403, "Only verified teachers or institution admins can award a Teacher-Verified badge.")
        db.execute(
            update(doubt_answers)
            .where(doubt_answers.c.id == answer_id)
            .values(teacher_verified=1, teacher_verified_by=uid)
        )
        solver_id = ans["author_user_id"]

    xp_result = None
    if solver_id and solver_id != uid:
        xp_result = award_verified_xp(solver_id, "doubt_teacher_verified", f"doubt_teacher_verified:{answer_id}")
    return {"teacher_verified": True, "answer_id": answer_id, "verified_by": uid, "solver_xp": xp_result}


@router.post("/vote")
def vote_doubt_or_answer(body: VoteIn, user: Identity):
    uid = user["user_id"]
    now = _now()
    with core.engine.begin() as db:
        tbl = doubt_questions if body.target_type == "doubt" else doubt_answers
        target = db.execute(select(tbl.c.id, tbl.c.upvotes).where(tbl.c.id == body.target_id)).mappings().first()
        if not target:
            raise HTTPException(404, "Item not found.")
        try:
            db.execute(
                insert(doubt_votes).values(
                    user_id=uid,
                    target_type=body.target_type,
                    target_id=body.target_id,
                    created_at=now,
                )
            )
            new_count = int(target["upvotes"]) + 1
            db.execute(update(tbl).where(tbl.c.id == body.target_id).values(upvotes=new_count))
            return {"voted": True, "upvotes": new_count}
        except IntegrityError:
            return {"voted": False, "already_voted": True, "upvotes": int(target["upvotes"])}


@router.post("/report")
def report_content(body: ReportIn, user: Identity):
    uid = user["user_id"]
    now = _now()
    with core.engine.begin() as db:
        tbl = doubt_questions if body.target_type == "doubt" else doubt_answers
        target = db.execute(select(tbl.c.id, tbl.c.report_count).where(tbl.c.id == body.target_id)).mappings().first()
        if not target:
            raise HTTPException(404, "Item not found.")
        try:
            db.execute(
                insert(doubt_moderation_reports).values(
                    reporter_user_id=uid,
                    target_type=body.target_type,
                    target_id=body.target_id,
                    reason=body.reason,
                    status="open",
                    created_at=now,
                )
            )
        except IntegrityError:
            return {"reported": True, "duplicate": True}

        new_reports = int(target["report_count"]) + 1
        auto_hidden = new_reports >= AUTO_HIDE_REPORT_THRESHOLD
        if body.target_type == "doubt":
            vals = {"report_count": new_reports}
            if auto_hidden:
                vals["status"] = "hidden_by_mod"
            db.execute(update(doubt_questions).where(doubt_questions.c.id == body.target_id).values(**vals))
        else:
            vals = {"report_count": new_reports}
            if auto_hidden:
                vals["hidden"] = 1
            db.execute(update(doubt_answers).where(doubt_answers.c.id == body.target_id).values(**vals))

    return {"reported": True, "report_count": new_reports, "auto_hidden": auto_hidden}
