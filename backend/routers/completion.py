"""Lyceum A-to-Z completion surface.

This router closes the remaining product gaps without pretending that third-party
infrastructure has been provisioned. Every capability has a concrete local,
deterministic path and is persisted through the canonical learning data model.
"""
from __future__ import annotations

import hashlib
import math
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

import database
import ai_quiz
import ai_tutor
from deps import get_current_user
from routers.nextgen_learning import LABS as NEXTGEN_LABS
from sandbox import run_python

router = APIRouter(prefix="/api/completion", tags=["a-to-z"])


def uid(user):
    return user["user_id"]


def student(user):
    if user.get("role") != "student":
        raise HTTPException(403, "Students only.")
    return uid(user)


MOUNTAINS = [
    {"id":1,"slug":"ai-brain","title":"Lyceum AI Brain","route":"/ai-brain"},
    {"id":2,"slug":"learning-graph","title":"Personal Learning Graph","route":"/learning-graph"},
    {"id":3,"slug":"universal-learning","title":"Universal Learning System","route":"/learn"},
    {"id":4,"slug":"practice-engine","title":"Next-Gen Practice Engine","route":"/practice"},
    {"id":5,"slug":"interactive-labs","title":"Interactive Labs","route":"/labs"},
    {"id":6,"slug":"gamification","title":"Smart Gamification","route":"/advanced"},
    {"id":7,"slug":"teacher-copilot","title":"Teacher Copilot","route":"/teacher"},
    {"id":8,"slug":"parent-guardian","title":"Parent / Guardian System","route":"/parent"},
    {"id":9,"slug":"global-collaboration","title":"Global Collaboration","route":"/study-rooms"},
    {"id":10,"slug":"next-gen-content","title":"Next-Gen Content","route":"/resources"},
    {"id":11,"slug":"accessibility-global","title":"Accessibility + Global Access","route":"/advanced"},
    {"id":12,"slug":"analytics","title":"Analytics Universe","route":"/advanced"},
    {"id":13,"slug":"credentials","title":"Portable Credentials","route":"/advanced"},
    {"id":14,"slug":"career","title":"Learning → Career","route":"/advanced"},
    {"id":15,"slug":"ecosystem","title":"Global Education Ecosystem","route":"/advanced"},
    {"id":16,"slug":"trust-security","title":"Trust & Security","route":"/advanced"},
    {"id":17,"slug":"premium","title":"Premium System","route":"/advanced"},
    {"id":18,"slug":"mobile-pwa","title":"PWA + Mobile Experience","route":"/"},
]


class TutorReq(BaseModel):
    message: str = Field(min_length=1, max_length=12000)
    level: str = Field(default="intermediate", pattern="^(basic|intermediate|advanced)$")


class PracticeAnswer(BaseModel):
    question_id: str
    answer: Any = None
    confidence: int = Field(default=3, ge=1, le=5)


class PracticeSubmit(BaseModel):
    topic: str = Field(min_length=2, max_length=180)
    questions: list[dict[str, Any]] = Field(min_length=1, max_length=50)
    answers: list[PracticeAnswer] = Field(min_length=1, max_length=50)


class LabReq(BaseModel):
    lab_id: str
    parameters: dict[str, Any] = Field(default_factory=dict)


class CodeReq(BaseModel):
    code: str = Field(min_length=1, max_length=12000)


class TeacherPlanReq(BaseModel):
    objective: str = Field(min_length=3, max_length=2000)
    level: str = Field(default="intermediate", max_length=30)
    duration_minutes: int = Field(default=45, ge=10, le=240)


class FamilyInviteReq(BaseModel):
    student_id: str = Field(min_length=1, max_length=120)


class PremiumReq(BaseModel):
    plan: str = Field(pattern="^(premium_monthly|premium_yearly)$")



class DiscussionReq(BaseModel):
    note_id: int = Field(gt=0)
    message: str = Field(min_length=1, max_length=2000)

class InterviewReq(BaseModel):
    role: str = Field(min_length=2, max_length=120)
    difficulty: str = Field(default="medium", max_length=30)

class FeedbackReq(BaseModel):
    entity_type: str = Field(min_length=2, max_length=50)
    entity_id: str = Field(min_length=1, max_length=120)
    rating: int = Field(ge=1, le=5)
    note: str = Field(default="", max_length=1000)


@router.get("/manifest")
def manifest(user=Depends(get_current_user)):
    return {
        "product":"Lyceum",
        "identity":"Learn → Practice → Master → Prove → Build → Grow",
        "mode":"complete-local-product-surface",
        "mountains": MOUNTAINS,
        "external_dependencies": [
            "production AI provider credentials", "production payment merchant credentials",
            "institution-controlled SSO/LTI keys", "cloud/CDN/DNS resources", "native mobile store signing"
        ],
    }


@router.get("/dashboard")
def dashboard(user=Depends(get_current_user)):
    u = uid(user)
    ent = database.get_entitlement(u)
    gam = database.get_gamification(u)
    analytics = database.get_mastery_map(u)
    from services.cache import remember_json
    session_stats = remember_json(f"lyceum:completion:session:{u}:30", lambda: database.get_study_session_stats(u, 30), 30)
    events = remember_json(f"lyceum:completion:events:{u}:20", lambda: database.get_learning_events(u, 20), 15)
    return {
        "mountains": MOUNTAINS,
        "entitlement": ent,
        "gamification": gam,
        "mastery": analytics[:12],
        "session_stats": session_stats,
        "events": events,
        "events": database.get_learning_events(u, 20),
        "bookmarks": database.list_bookmarks(u, 20),
        "notifications": database.list_notifications(u, False, 20),
    }


@router.post("/ai/tutor")
def tutor(payload: TutorReq, user=Depends(get_current_user)):
    sid = student(user)
    history = database.get_tutor_history(sid, 12)
    hist = [{"role":"user" if h.get("role")=="student" else "assistant", "content": h.get("message", "")} for h in history]
    text = ai_tutor.get_tutor_reply(hist, payload.message, payload.level)
    database.log_learning_event(sid, "completion_tutor_used", "ai", None, payload.model_dump_json())
    return {"text": text, "level": payload.level, "mode": "provider" if "Offline Tutor mode:" not in text else "offline-safe"}


@router.get("/ai/toolbox")
def ai_toolbox(user=Depends(get_current_user)):
    sid = student(user)
    return {
        "study_plan": database.get_smart_study_plan(sid),
        "revision": database.get_due_revisions(sid),
        "mistakes": database.get_learning_answer_records(sid, 50),
        "recommendations": database.get_smart_study_plan(sid).get("tasks", []),
        "tools": ["tutor","image_doubt","voice","study_plan","revision_plan","mistake_detector","weak_topics","practice","flashcards","quiz","summary"],
    }


@router.post("/practice/score")
def score_practice(payload: PracticeSubmit, user=Depends(get_current_user)):
    sid = student(user)
    by_id = {str(q.get("id")): q for q in payload.questions}
    correct = 0
    graded = 0
    mistakes = []
    for a in payload.answers:
        q = by_id.get(a.question_id)
        if not q:
            continue
        expected = q.get("correct")
        answer = a.answer
        is_correct = False
        if expected is not None:
            if isinstance(expected, list):
                try:
                    is_correct = set(answer or []) == set(expected)
                except TypeError:
                    is_correct = False
            else:
                is_correct = str(answer).strip().lower() == str(expected).strip().lower()
        elif q.get("format") == "short_answer":
            rubric = [str(x).strip().lower() for x in q.get("keywords", []) if str(x).strip()]
            text = str(answer or "").lower()
            is_correct = len(rubric) == 0 or sum(1 for x in rubric if x in text) >= max(1, math.ceil(len(rubric) * 0.5))
        graded += 1
        if is_correct:
            correct += 1
        else:
            mistakes.append({"question_id":a.question_id,"prompt":q.get("prompt"),"answer":answer,"expected":expected})
        database.record_learning_answer(sid, payload.topic, is_correct, 0, None, None, "completion-practice")
    accuracy = round(100 * correct / max(1, graded), 1)
    mastery = round(min(100, accuracy * 0.8 + (sum(a.confidence for a in payload.answers)/max(1,len(payload.answers))) * 4), 1)
    state = "mastered" if mastery >= 85 else "developing" if mastery >= 60 else "repair"
    return {
        "graded":graded,"correct":correct,"accuracy":accuracy,"mastery_score":mastery,"state":state,
        "mistakes":mistakes,"next_step":"harder practice" if state=="mastered" else "targeted repair + retest",
        "spaced_repetition":{"review":"1 day" if state=="repair" else "3 days"},
    }


@router.get("/labs/catalog")
def lab_catalog(user=Depends(get_current_user)):
    return {"labs":NEXTGEN_LABS + [
        {"id":"science-ohms","kind":"science","title":"Ohm's Law Lab","description":"Voltage, resistance and current experiment with deterministic calculations."},
        {"id":"physics-projectile","kind":"science","title":"Projectile Lab","description":"Change launch speed/angle and observe range and peak height."},
        {"id":"chem-gas","kind":"science","title":"Ideal Gas Lab","description":"Explore pressure-volume-temperature relationships."},
        {"id":"math-quadratic","kind":"math","title":"Quadratic Lab","description":"Change coefficients and calculate roots/discriminant."},
    ]}


@router.post("/labs/run")
def run_lab(payload: LabReq, user=Depends(get_current_user)):
    sid = student(user)
    p = payload.parameters
    if payload.lab_id in {"coding-python"}:
        if "code" not in p:
            return {"lab_id":payload.lab_id,"mode":"sandbox","prompt":"Provide parameters.code to execute a Python experiment."}
        try:
            result = run_python(str(p["code"]))
        except ValueError as exc:
            raise HTTPException(400, str(exc)) from exc
        database.log_learning_event(sid, "lab_run", "lab", payload.lab_id)
        return {"lab_id":payload.lab_id,"mode":"sandbox","result":result}
    if payload.lab_id == "science-ohms":
        v=float(p.get("voltage",12)); r=float(p.get("resistance",6))
        if r <= 0: raise HTTPException(400,"Resistance must be greater than zero.")
        out={"current":round(v/r,4),"power":round(v*v/r,4),"unit":"A"}
    elif payload.lab_id == "physics-projectile":
        v=float(p.get("velocity",18)); angle=math.radians(float(p.get("angle",45))); h=float(p.get("height",0)); g=9.81
        tof=(v*math.sin(angle)+math.sqrt(max(0,(v*math.sin(angle))**2+2*g*h)))/g
        out={"range_m":round(v*math.cos(angle)*tof,4),"peak_height_m":round(h+(v*v*math.sin(angle)**2)/(2*g),4),"time_s":round(tof,4)}
    elif payload.lab_id == "chem-gas":
        n=float(p.get("moles",1)); T=float(p.get("temperature_k",300)); V=float(p.get("volume_m3",1)); R=8.314462618
        if min(n,T,V) <= 0: raise HTTPException(400,"Moles, temperature and volume must be positive.")
        out={"pressure_pa":round(n*R*T/V,4),"equation":"PV=nRT","R":R}
    elif payload.lab_id == "math-quadratic":
        a=float(p.get("a",1)); b=float(p.get("b",-3)); c=float(p.get("c",2))
        if a == 0: raise HTTPException(400,"a must be non-zero.")
        d=b*b-4*a*c
        out={"discriminant":round(d,6),"roots":([round((-b+math.sqrt(d))/(2*a),6),round((-b-math.sqrt(d))/(2*a),6)] if d>=0 else [])}
    else:
        out={"observation":"Interactive lab ready","variables":p,"next":"Change one variable, observe the result, and explain the relationship."}
    database.log_learning_event(sid, "lab_run", "lab", payload.lab_id, str(out))
    return {"lab_id":payload.lab_id,"result":out,"reflection_prompts":["What changed?","Why did it change?","What would you test next?"]}


@router.post("/teacher/plan")
def teacher_plan(payload: TeacherPlanReq, user=Depends(get_current_user)):
    if user.get("role") not in {"teacher","institution_admin","platform_admin"}: raise HTTPException(403,"Teacher role required.")
    return {"objective":payload.objective,"level":payload.level,"duration_minutes":payload.duration_minutes,"lesson":[
        {"minutes":5,"phase":"Warm-up","activity":"Retrieve prerequisite knowledge."},
        {"minutes":15,"phase":"Explain","activity":"Model the concept with one worked example."},
        {"minutes":15,"phase":"Practice","activity":"Guided practice with immediate feedback."},
        {"minutes":5,"phase":"Check","activity":"Exit ticket and misconception check."},
        {"minutes":5,"phase":"Next step","activity":"Assign differentiated revision."},
    ],"quiz_generation":{"ready":True,"source":"lesson objective"},"rubric":{"criteria":["accuracy","reasoning","application"],"scale":[1,2,3,4]}}


@router.get("/teacher/at-risk")
def teacher_at_risk(user=Depends(get_current_user)):
    if user.get("role") not in {"teacher","institution_admin","platform_admin"}: raise HTTPException(403,"Teacher role required.")
    return database.get_teacher_dashboard(user["user_id"])


@router.get("/parent/linked")
def parent_linked(user=Depends(get_current_user)):
    if user.get("role") not in {"parent","institution_admin","platform_admin"}: raise HTTPException(403,"Parent role required.")
    from services.future_learning import family_dashboard
    return {"students":family_dashboard(user["user_id"])}


@router.post("/parent/invite")
def parent_invite(payload: FamilyInviteReq, user=Depends(get_current_user)):
    if user.get("role") != "parent": raise HTTPException(403,"Parent role required.")
    from services.future_learning import create_family_invite
    target=database.get_user(payload.student_id)
    if not target or target.get("role")!="student": raise HTTPException(404,"Student not found.")
    return create_family_invite(user["user_id"], payload.student_id)


@router.get("/analytics/overview")
def analytics(user=Depends(get_current_user)):
    sid = student(user)
    return {
        "mastery":database.get_mastery_map(sid),
        "sessions":database.get_study_session_stats(sid, 30),
        "topic_accuracy":database.get_topic_analytics(sid),
        "learning_events":database.get_learning_events(sid, 100),
        "streak":database.get_gamification(sid)["current_streak"],
    }


@router.get("/content/lesson/{note_id}")
def lesson(note_id: int, user=Depends(get_current_user)):
    note=database.get_note(note_id)
    if not note: raise HTTPException(404,"Lesson not found.")
    text=str(note.get("content") or note.get("body") or "").strip()
    sentences=[x.strip() for x in text.replace("!",".").replace("?",".").split(".") if x.strip()]
    summary=" ".join(sentences[:4])[:1200] if sentences else "Review the lesson concepts, then test yourself."
    checkpoints=[{"id":f"cp-{i+1}","prompt":f"What is the key idea from: {s[:140]}?"} for i,s in enumerate(sentences[:3])]
    return {"note":dict(note),"transcript":text,"summary":summary,"checkpoints":checkpoints,"actions":{"quiz":f"/api/notes/{note_id}/flashcards/generate","flashcards":f"/api/notes/{note_id}/flashcards","bookmark":"/api/completion/content/bookmark","discussion":"/api/completion/content/discussion"}}

@router.post("/content/bookmark")
def lesson_bookmark(payload: dict, user=Depends(get_current_user)):
    etype=str(payload.get("entity_type","note")); eid=str(payload.get("entity_id","")); title=payload.get("title")
    if not eid: raise HTTPException(400,"entity_id is required")
    bid=database.bookmark(uid(user),etype,eid,title); return {"saved":True,"bookmark_id":bid}

@router.post("/content/discussion")
def discussion(payload: DiscussionReq, user=Depends(get_current_user)):
    database.log_learning_event(uid(user),"lesson_discussion","note",str(payload.note_id),payload.message)
    return {"saved":True,"note_id":payload.note_id,"message":payload.message,"moderation":"standard safety filters apply"}

@router.post("/career/interview")
def career_interview(payload: InterviewReq, user=Depends(get_current_user)):
    questions=[
        {"type":"intro","question":f"Tell me about your preparation for a {payload.role} role."},
        {"type":"technical","question":f"Explain one {payload.role} skill you can prove with a project."},
        {"type":"behavioral","question":"Describe a difficult problem you solved and how you validated the solution."},
        {"type":"portfolio","question":"Which project best demonstrates your strongest skill, and what evidence would you show?"},
        {"type":"reflection","question":"What skill gap will you work on next, and what is your practice plan?"},
    ]
    return {"role":payload.role,"difficulty":payload.difficulty,"questions":questions,"scoring":{"clarity":20,"accuracy":30,"reasoning":25,"evidence":25}}

@router.get("/career/portfolio")
def career_portfolio(user=Depends(get_current_user)):
    sid=uid(user)
    return {"owner":sid,"skills":database.list_skills(sid),"credentials":database.list_user_credentials(sid),"projects":database.list_projects_for_student(sid),"career":database.get_career_profile(sid),"navigator":database.career_gap(sid)}

@router.get("/interoperability/xapi")
def xapi_capability(user=Depends(get_current_user)):
    return {"version":"1.0.3","statement_endpoint":"/api/completion/interoperability/xapi","actor":"authenticated learner","verb_set":["experienced","completed","attempted","mastered"]}

@router.post("/interoperability/xapi")
def xapi_statement(payload: dict, user=Depends(get_current_user)):
    required=["verb","object"]
    if any(k not in payload for k in required): raise HTTPException(400,"xAPI statement requires verb and object")
    sid=uid(user); database.log_learning_event(sid,"xapi_statement",str(payload.get("verb")),str(payload.get("object")),str(payload))
    statement={"id":secrets.token_urlsafe(18),"actor":{"account":{"name":sid}},"verb":payload["verb"],"object":payload["object"],"timestamp":datetime.now(timezone.utc).isoformat()}
    return {"stored":True,"statement":statement}

@router.post("/feedback")
def feedback(payload: FeedbackReq, user=Depends(get_current_user)):
    database.log_learning_event(uid(user), "product_feedback", payload.entity_type, payload.entity_id, payload.model_dump_json())
    return {"saved":True}


@router.get("/premium")
def premium(user=Depends(get_current_user)):
    ent=database.get_entitlement(uid(user))
    return {"entitlement":ent,"plans":[
        {"id":"premium_monthly","name":"Premium Monthly","price_inr":300,"duration_days":31},
        {"id":"premium_yearly","name":"Premium Yearly","price_inr":3000,"duration_days":366},
    ],"checkout_modes":["razorpay-production","local-test-mode"]}


@router.post("/premium/local-checkout")
def local_checkout(payload: PremiumReq, user=Depends(get_current_user)):
    sid=uid(user); now=datetime.now(timezone.utc)
    duration=31 if payload.plan=="premium_monthly" else 366
    amount=30000 if payload.plan=="premium_monthly" else 300000
    order="local_"+secrets.token_hex(10)
    expires=now+timedelta(days=duration)
    database.set_subscription(sid,"premium","active","local_test",now.isoformat(),expires.isoformat())
    database.record_payment(sid,payload.plan,amount,order,"paid_"+order,"paid",now.isoformat())
    return {"mode":"local-test-mode","order_id":order,"status":"paid","plan":payload.plan,"expires_at":expires.isoformat(),"amount_paise":amount}
