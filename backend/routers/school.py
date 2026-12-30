"""Section-scoped school work. Identities always come from a backend session."""
from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, Field, StrictInt, StringConstraints
from sqlalchemy import and_, delete, insert, select, update
from sqlalchemy.exc import IntegrityError

from core.config import settings
from database import core
from database.schema_core import users
from database.schema_platform import institutions, institution_memberships as members
from database.school import sections, roster, tasks, work, questions
from deps import get_current_user
from .school_matrix import templates, summaries


def storage_ready(request: Request, response: Response, user=Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    expected = request.headers.get("x-school-actor")
    if expected is not None and expected != user["user_id"]:
        raise HTTPException(409, "Account changed. Reload before continuing.")
    if settings.production and core.DB_BACKEND_MODE != "postgres":
        raise HTTPException(503, "School storage unavailable.")


router = APIRouter(prefix="/api/school", tags=["school"], dependencies=[Depends(storage_ready)])
Identity = Annotated[dict, Depends(get_current_user)]
Identifier = Annotated[str, StringConstraints(min_length=1, max_length=150)]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Section(Input):
    name: str = Field(min_length=1, max_length=90)
    subject: str = Field(min_length=1, max_length=80)
    teacher: Identifier | None = None


class Student(Input):
    student: Identifier


class Activity(Input):
    title: str = Field(min_length=1, max_length=140)
    prompt: str = Field(min_length=1, max_length=4000)


class Answer(Input):
    answer: str = Field(min_length=1, max_length=8000)
    version: StrictInt = Field(default=0, ge=0)


class Grade(Student):
    score: StrictInt = Field(ge=0, le=100)
    feedback: str = Field(min_length=1, max_length=2500)


class Message(Input):
    text: str = Field(min_length=1, max_length=1500)


def now():
    return datetime.now(timezone.utc).isoformat()


def active(institution, uid):
    return and_(members.c.institution_id == institution, members.c.user_id == uid,
                members.c.status == "active")


def role(db, institution, uid):
    return db.scalar(select(members.c.role).where(active(institution, uid)))


def require(ok, status=403, message="You do not have access to this section."):
    if not ok:
        raise HTTPException(status, message)


def section_access(db, sid, uid, only=None):
    group = db.execute(select(sections).where(sections.c.id == sid)).mappings().first()
    require(group)
    actor = role(db, group["institution_id"], uid)
    if actor == "teacher":
        require(group["teacher"] == uid)
    else:
        require(actor == "student" and db.scalar(select(roster.c.student).where(
            roster.c.section_id == sid, roster.c.student == uid)))
    require(only is None or only == actor)
    return group, actor


def enrolled(db, group):
    return db.execute(select(roster.c.student, users.c.name)
        .join(users, users.c.user_id == roster.c.student)
        .join(members, active(group["institution_id"], roster.c.student))
        .where(roster.c.section_id == group["id"], members.c.role == "student")
        .order_by(users.c.name, roster.c.student)).mappings().all()


@router.get("/me")
def home(user: Identity):
    uid = user["user_id"]
    with core.engine.connect() as db:
        schools = db.execute(select(institutions.c.id, institutions.c.name, members.c.role)
            .join(members, active(institutions.c.id, uid))
            .where(members.c.role.in_(["teacher", "institution_admin", "student"]))
            .order_by(institutions.c.id)).mappings().all()
        teaching = and_(members.c.role == "teacher", sections.c.teacher == uid)
        learning = and_(members.c.role == "student", sections.c.id.in_(
            select(roster.c.section_id).where(roster.c.student == uid)))
        groups = db.execute(select(sections.c.id, sections.c.name, sections.c.subject,
            sections.c.institution_id, members.c.role)
            .join(members, active(sections.c.institution_id, uid))
            .where(teaching | learning).order_by(sections.c.id.desc())).mappings().all()
        return {"user": uid, "name": user["name"], "schools": schools, "sections": groups}


@router.post("/institutions/{iid}/sections", status_code=201)
def new_section(iid: int, body: Section, user: Identity):
    with core.engine.begin() as db:
        uid = user["user_id"]
        actor = role(db, iid, uid)
        teacher = body.teacher or uid
        require(actor == "institution_admin" or (actor == "teacher" and teacher == uid))
        require(role(db, iid, teacher) == "teacher", 422, "Choose an active teacher in this institution.")
        result = db.execute(insert(sections).values(institution_id=iid, teacher=teacher,
                                                    name=body.name, subject=body.subject))
        return {"id": result.inserted_primary_key[0]}


@router.post("/sections/{sid}/enroll")
def enroll(sid: int, body: Student, user: Identity):
    try:
        with core.engine.begin() as db:
            group, _ = section_access(db, sid, user["user_id"], "teacher")
            require(role(db, group["institution_id"], body.student) == "student",
                    422, "Use an active student ID from this institution.")
            db.execute(insert(roster).values(section_id=sid, student=body.student))
    except IntegrityError:
        raise HTTPException(409, "Student already enrolled or no longer available.")
    return {"enrolled": True}


@router.post("/sections/{sid}/remove")
def remove(sid: int, body: Student, user: Identity):
    with core.engine.begin() as db:
        section_access(db, sid, user["user_id"], "teacher")
        db.execute(delete(roster).where(roster.c.section_id == sid, roster.c.student == body.student))
        return {"enrolled": False}


@router.get("/sections/{sid}")
def workspace(sid: int, user: Identity):
    uid = user["user_id"]
    with core.engine.connect() as db:
        group, actor = section_access(db, sid, uid)
        teacher = actor == "teacher"
        people = enrolled(db, group) if teacher else []
        allowed = [row["student"] for row in people] if teacher else [uid]
        activities = db.execute(select(tasks).where(tasks.c.section_id == sid)
                                .order_by(tasks.c.id.desc())).mappings().all()
        submissions = db.execute(select(work).join(tasks, tasks.c.id == work.c.task_id)
            .where(tasks.c.section_id == sid, work.c.student.in_(allowed), work.c.submitted.is_not(None))).mappings().all()
        drafts = [] if teacher else db.execute(select(work.c.task_id, work.c.version, work.c.answer)
            .join(tasks, tasks.c.id == work.c.task_id).where(tasks.c.section_id == sid,
                work.c.student == uid, work.c.submitted.is_(None))).mappings().all()
        messages = db.execute(select(questions).where(questions.c.section_id == sid,
            questions.c.student.in_(allowed)).order_by(questions.c.id.desc())).mappings().all()
        scores = [row["score"] for row in submissions if row["score"] is not None]
        return {"templates": templates() if teacher else [],
                "diagnostics": summaries(activities, submissions, len(people)) if teacher else [],
                "id": sid, "role": actor, "roster": people, "tasks": activities,
                "work": submissions, "drafts": drafts, "questions": messages,
                "report": {"assigned": len(activities) * len(allowed), "submitted": len(submissions),
                           "graded": len(scores), "mean": round(sum(scores)/len(scores), 1) if scores else None}}


@router.post("/sections/{sid}/tasks", status_code=201)
def publish(sid: int, body: Activity, user: Identity):
    with core.engine.begin() as db:
        section_access(db, sid, user["user_id"], "teacher")
        result = db.execute(insert(tasks).values(section_id=sid, created=now(), **body.model_dump()))
        return {"id": result.inserted_primary_key[0]}


def write_answer(sid, tid, body, uid, final):
    conflict = "This work changed on another device or was submitted. Copy your text before reloading."
    try:
        with core.engine.begin() as db:
            section_access(db, sid, uid, "student")
            require(db.scalar(select(tasks.c.id).where(tasks.c.id == tid, tasks.c.section_id == sid)),
                    404, "Assignment unavailable.")
            values = dict(answer=body.answer, submitted=now() if final else None, version=body.version + 1)
            if body.version == 0:
                db.execute(insert(work).values(task_id=tid, student=uid, **values))
            else:
                saved = db.execute(update(work).where(work.c.task_id == tid, work.c.student == uid,
                    work.c.version == body.version, work.c.submitted.is_(None)).values(**values))
                require(saved.rowcount == 1, 409, conflict)
    except IntegrityError:
        raise HTTPException(409, conflict)
    return {"submitted": final, "version": body.version + 1}


@router.post("/sections/{sid}/tasks/{tid}/submit", status_code=201)
def submit(sid: int, tid: int, body: Answer, user: Identity):
    return write_answer(sid, tid, body, user["user_id"], True)


@router.post("/sections/{sid}/tasks/{tid}/draft")
def draft(sid: int, tid: int, body: Answer, user: Identity):
    return write_answer(sid, tid, body, user["user_id"], False)


@router.post("/sections/{sid}/tasks/{tid}/grade")
def grade(sid: int, tid: int, body: Grade, user: Identity):
    with core.engine.begin() as db:
        group, _ = section_access(db, sid, user["user_id"], "teacher")
        require(body.student in {p["student"] for p in enrolled(db, group)})
        result = db.execute(update(work).where(work.c.student == body.student, work.c.task_id == tid,
            work.c.task_id.in_(select(tasks.c.id).where(tasks.c.section_id == sid)), work.c.graded.is_(None),
            work.c.submitted.is_not(None))
            .values(score=body.score, feedback=body.feedback, graded=now()))
        require(result.rowcount == 1, 409, "Work unavailable or already graded. Refresh the report.")
        return {"graded": True}


@router.post("/sections/{sid}/questions", status_code=201)
def ask(sid: int, body: Message, user: Identity):
    with core.engine.begin() as db:
        section_access(db, sid, user["user_id"], "student")
        result = db.execute(insert(questions).values(student=user["user_id"], section_id=sid,
                                                     question=body.text, created=now()))
        return {"id": result.inserted_primary_key[0]}


@router.post("/sections/{sid}/questions/{qid}/reply")
def reply(sid: int, qid: int, body: Message, user: Identity):
    with core.engine.begin() as db:
        group, _ = section_access(db, sid, user["user_id"], "teacher")
        result = db.execute(update(questions).where(questions.c.section_id == sid, questions.c.id == qid,
            questions.c.student.in_([p["student"] for p in enrolled(db, group)]),
            questions.c.reply.is_(None)).values(reply=body.text))
        require(result.rowcount == 1, 409, "Question unavailable or already answered.")
        return {"replied": True}
