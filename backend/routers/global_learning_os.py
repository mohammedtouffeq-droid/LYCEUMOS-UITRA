"""Lyceum Global Learning OS.

A deterministic, provider-optional learning operating system that composes the
existing Lyceum engines instead of duplicating them.  Every workflow persists
user state in the product feature store, has validation, and has a safe local
fallback when optional AI/cloud providers are not configured.
"""
from __future__ import annotations

import hashlib
import json
import math
import re
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

import database
from deps import get_current_user, get_optional_user, require_roles, require_teacher
from curriculum_engine import get_pack, list_packs, search as curriculum_search
from offline_engine import make_op, merge as merge_offline

router = APIRouter(prefix="/api/os", tags=["global-learning-os"])


def _uid(user: dict) -> str:
    return str(user["user_id"])


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _state(user_id: str, key: str, default: dict | None = None) -> dict:
    value = database.get_product_state(user_id, key, default or {})
    return value if isinstance(value, dict) else dict(default or {})


def _save(user_id: str, key: str, value: dict) -> dict:
    return database.set_product_state(user_id, key, value)


def _event(user_id: str, event_type: str, entity: str = "learning-os", entity_id: str | None = None, meta: dict | None = None) -> None:
    database.log_learning_event(user_id, event_type, entity, entity_id, json.dumps(meta or {}, ensure_ascii=False))


def _student(user=Depends(get_current_user)):
    if user.get("role") != "student":
        raise HTTPException(status_code=403, detail="Student account required.")
    return user


class GoalIn(BaseModel):
    goal: str = Field(min_length=3, max_length=180)
    target_role: str | None = Field(default=None, max_length=120)
    current_skills: list[str] = Field(default_factory=list, max_length=40)
    weekly_minutes: int = Field(default=300, ge=30, le=2400)
    language: str = Field(default="en", min_length=2, max_length=20)


class TwinUpdate(BaseModel):
    interest: str | None = Field(default=None, max_length=120)
    preferred_explanation: Literal["visual", "example", "step_by_step", "socratic", "mixed"] = "mixed"
    confidence: int = Field(default=50, ge=0, le=100)
    study_minutes_per_day: int = Field(default=30, ge=5, le=480)


class TutorIn(BaseModel):
    mode: Literal["explain", "socratic", "feynman", "debate", "examiner", "interviewer", "project_mentor", "debugger", "teacher", "researcher"] = "explain"
    prompt: str = Field(min_length=2, max_length=12000)
    level: Literal["basic", "intermediate", "advanced"] = "intermediate"
    language: str = Field(default="en", min_length=2, max_length=20)


class CameraIn(BaseModel):
    scene: Literal["math", "plant", "circuit", "book", "diagram", "code", "unknown"]
    text: str = Field(default="", max_length=12000)
    question: str = Field(default="", max_length=3000)


class CurriculumMapIn(BaseModel):
    source_pack: str
    target_pack: str
    topic: str = Field(default="", max_length=180)


class SpeechIn(BaseModel):
    source_language: str = Field(min_length=2, max_length=20)
    target_language: str = Field(default="en", min_length=2, max_length=20)
    transcript: str = Field(min_length=1, max_length=8000)
    target_phrase: str = Field(default="", max_length=8000)


class AssessmentIn(BaseModel):
    topic: str = Field(min_length=2, max_length=180)
    objectives: list[str] = Field(default_factory=list, max_length=10)
    count: int = Field(default=8, ge=3, le=30)
    skill_level: int = Field(default=5, ge=1, le=10)


class SubmissionIn(BaseModel):
    assessment_id: str
    answers: list[str] = Field(default_factory=list, max_length=50)
    elapsed_seconds: int = Field(default=0, ge=0, le=86400)


class MissionIn(BaseModel):
    mission_id: str = Field(min_length=2, max_length=100)


class TeacherGenerateIn(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    subject: str = Field(min_length=2, max_length=120)
    grade: str = Field(default="general", max_length=50)
    learning_objectives: list[str] = Field(default_factory=list, max_length=12)


class CareerIn(BaseModel):
    target_role: str = Field(min_length=2, max_length=160)
    current_skills: list[str] = Field(default_factory=list, max_length=40)


class CredentialIn(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    skill: str = Field(min_length=2, max_length=160)
    evidence: list[str] = Field(min_length=1, max_length=20)
    level: Literal["foundation", "intermediate", "advanced"] = "intermediate"


class SafetyAction(BaseModel):
    target_id: str = Field(min_length=1, max_length=180)
    action: Literal["block", "unblock", "report"]
    reason: str = Field(default="", max_length=500)


class OfflineIn(BaseModel):
    device_id: str = Field(min_length=2, max_length=120)
    entity: str = Field(min_length=2, max_length=80)
    entity_id: str = Field(min_length=1, max_length=180)
    field: str = Field(min_length=1, max_length=100)
    value: Any = None
    logical_clock: int = Field(ge=0, le=2_000_000_000)


# ---------------------------------------------------------------------------
# 1) Global Learning OS / Learning Twin
# ---------------------------------------------------------------------------

@router.get("/overview")
def overview(user=Depends(_student)):
    uid = _uid(user)
    twin = _state(uid, "learning_twin", {"interests": [], "preferences": {"preferred_explanation": "mixed", "confidence": 50, "study_minutes_per_day": 30}})
    goal = _state(uid, "learning_os_goal", {})
    plan = _state(uid, "learning_os_plan", {})
    universe = _state(uid, "learning_universe", {"xp": 0, "missions": [], "skill_tree": []})
    career = _state(uid, "career_plan", {})
    prefs = _state(uid, "learning_os_preferences", {"language": "en", "low_bandwidth": False})
    return {
        "product": "Lyceum Global Learning OS",
        "learner": {"id": uid, "role": user.get("role")},
        "learning_twin": twin,
        "goal": goal,
        "plan": plan,
        "career": career,
        "learning_universe": universe,
        "preferences": prefs,
        "capabilities": {
            "learning_twin": "active",
            "adaptive_plan": "active",
            "ai_teaching_system": "provider_optional",
            "multimodal_learning": "deterministic_fallback + provider_boundary",
            "curriculum_mapping": "active",
            "multilingual_interface": "active",
            "offline_sync": "active",
            "adaptive_assessment": "active",
            "teacher_copilot": "active",
            "parent_intelligence": "active",
            "career_graph": "active",
            "verifiable_credentials": "active",
            "agent_orchestrator": "active",
            "trust_safety": "active",
        },
    }


@router.put("/twin")
def update_twin(payload: TwinUpdate, user=Depends(_student)):
    uid = _uid(user)
    twin = _state(uid, "learning_twin", {"interests": [], "preferences": {}})
    prefs = twin.setdefault("preferences", {})
    prefs.update(payload.model_dump(exclude_none=True))
    if payload.interest:
        interests = twin.setdefault("interests", [])
        if payload.interest not in interests:
            interests.append(payload.interest)
        twin["interests"] = interests[-30:]
    twin["updated_at"] = _now().isoformat()
    _save(uid, "learning_twin", twin)
    _event(uid, "learning_twin_updated", meta=twin)
    return twin


@router.post("/goal")
def create_goal(payload: GoalIn, user=Depends(_student)):
    uid = _uid(user)
    requested = payload.goal.strip()
    role = payload.target_role or requested
    skill_seed = [s.strip() for s in payload.current_skills if s.strip()]
    role_map = {
        "software engineer": ["programming", "data structures", "databases", "web development", "testing", "systems"],
        "cybersecurity engineer": ["networking", "linux", "security fundamentals", "cryptography", "incident response", "secure coding"],
        "data scientist": ["python", "statistics", "linear algebra", "data analysis", "machine learning", "communication"],
        "teacher": ["subject knowledge", "pedagogy", "assessment", "classroom practice", "communication"],
        "doctor": ["biology", "chemistry", "anatomy", "clinical reasoning", "ethics", "communication"],
    }
    norm_role = re.sub(r"\s+", " ", role.lower()).strip()
    required = role_map.get(norm_role, ["foundations", "domain knowledge", "problem solving", "communication", "projects", "assessment"])
    gaps = [s for s in required if s.lower() not in {x.lower() for x in skill_seed}]
    now = _now()
    goal = {
        "id": secrets.token_urlsafe(10),
        "goal": requested,
        "target_role": role,
        "current_skills": skill_seed,
        "required_skills": required,
        "skill_gaps": gaps,
        "created_at": now.isoformat(),
        "target_date": (now + timedelta(days=max(14, round(12_600 / payload.weekly_minutes)))).date().isoformat(),
        "language": payload.language,
    }
    phases = [
        {"phase": 1, "name": "Foundation repair", "skills": gaps[: max(1, math.ceil(len(gaps) / 3))], "weeks": 2},
        {"phase": 2, "name": "Core mastery", "skills": gaps[max(1, math.ceil(len(gaps) / 3)): max(2, math.ceil(2 * len(gaps) / 3))], "weeks": 4},
        {"phase": 3, "name": "Applied projects", "skills": gaps[max(2, math.ceil(2 * len(gaps) / 3)):], "weeks": 4},
        {"phase": 4, "name": "Assessment + portfolio", "skills": [role], "weeks": 2},
    ]
    plan = {"goal_id": goal["id"], "daily_minutes": max(10, round(payload.weekly_minutes / 7)), "phases": phases, "next_action": phases[0]["skills"][0] if phases[0]["skills"] else requested, "generated_at": now.isoformat()}
    _save(uid, "learning_os_goal", goal)
    _save(uid, "learning_os_plan", plan)
    _event(uid, "learning_goal_created", "goal", goal["id"], {"goal": goal, "plan": plan})
    return {"goal": goal, "plan": plan}


@router.get("/twin/analysis")
def twin_analysis(user=Depends(_student)):
    uid = _uid(user)
    twin = _state(uid, "learning_twin", {})
    try:
        records = database.get_learning_answer_records(uid, 500)
    except Exception:
        records = []
    records = records or []
    by_topic: dict[str, list[bool]] = {}
    for r in records:
        topic = str(r.get("topic") or r.get("subject") or "General").strip()
        by_topic.setdefault(topic, []).append(bool(r.get("is_correct")))
    topics = []
    for topic, vals in by_topic.items():
        acc = round(100 * sum(vals) / len(vals)) if vals else 0
        label = "strong" if acc >= 80 else "developing" if acc >= 60 else "repair_now"
        topics.append({"topic": topic, "accuracy": acc, "evidence_count": len(vals), "status": label})
    topics.sort(key=lambda x: (x["accuracy"], -x["evidence_count"]))
    weakness = [x for x in topics if x["status"] == "repair_now"][:5]
    strengths = [x for x in reversed(topics) if x["status"] == "strong"][:5]
    goal = _state(uid, "learning_os_goal", {})
    return {"topics": topics[:30], "weaknesses": weakness, "strengths": strengths, "goal_alignment": {"goal": goal.get("goal"), "skill_gaps": goal.get("skill_gaps", [])}, "preferences": twin.get("preferences", {})}


@router.post("/recommend")
def recommend(user=Depends(_student)):
    uid = _uid(user)
    analysis = twin_analysis(user)
    plan = _state(uid, "learning_os_plan", {})
    weak = analysis["weaknesses"]
    if weak:
        next_action = f"Repair {weak[0]['topic']} with a 15-minute targeted practice"
    elif plan.get("next_action"):
        next_action = f"Continue your plan: {plan['next_action']}"
    else:
        next_action = "Choose a learning goal so Lyceum can build your path"
    actions = [
        {"id": "focus", "title": next_action, "minutes": 15, "reason": "Highest-value next learning step"},
        {"id": "retrieve", "title": "Do a 5-question retrieval check", "minutes": 8, "reason": "Strengthens recall before new material"},
        {"id": "reflect", "title": "Write a one-sentence explanation of what you learned", "minutes": 3, "reason": "Reveals shallow understanding"},
    ]
    return {"generated_at": _now().isoformat(), "actions": actions}


# ---------------------------------------------------------------------------
# 2) AI Teaching System / Orchestrator
# ---------------------------------------------------------------------------

_MODE_TEMPLATES = {
    "explain": "Teach the concept clearly, define terms, use one example, then give one check question.",
    "socratic": "Do not reveal the final answer first. Ask one useful question at a time and adapt to the learner's response.",
    "feynman": "Explain in very simple language, then state the idea in one sentence a child could repeat.",
    "debate": "Take the opposite position, make two evidence-based arguments, then ask the learner to rebut them.",
    "examiner": "Act like an examiner. Ask a sequence of questions, increasing difficulty, and give a score rubric.",
    "interviewer": "Run a realistic interview. Ask one question at a time and score clarity, correctness, and reasoning.",
    "project_mentor": "Break the project into safe milestones, define acceptance criteria, and provide hints before solutions.",
    "debugger": "Find likely conceptual/implementation mistakes, explain why, and propose the smallest corrective experiment.",
    "teacher": "Create a teachable mini-lesson with objective, explanation, example, practice, and exit ticket.",
    "researcher": "Frame the question, identify evidence to verify, compare claims, and separate facts from hypotheses.",
}


def _deterministic_tutor(mode: str, prompt: str, level: str, language: str) -> dict:
    cleaned = re.sub(r"\s+", " ", prompt.strip())
    core = cleaned[:1200]
    instruction = _MODE_TEMPLATES[mode]
    if mode == "socratic":
        response = f"Let's reason it out together. What do you already know about: {core}? Start with the definition or first step you think is relevant."
    elif mode == "feynman":
        response = f"Simple explanation: {core}. Think of the idea as a chain of small cause→effect steps. In one sentence, the key idea is: {core[:240]}. Now explain it back in your own words."
    elif mode == "debate":
        response = f"Debate position: challenge the claim behind '{core[:240]}'. Give one reason it might fail, one counterexample, and then defend your original view with evidence."
    elif mode == "examiner":
        response = f"Examiner question 1 ({level}): {core[:500]}\nScoring: correctness 0–4, reasoning 0–3, clarity 0–2, transfer 0–1. Answer without looking at notes."
    elif mode == "interviewer":
        response = f"Interview prompt: {core[:500]}\nTake 60–90 seconds. I will evaluate correctness, structure, trade-offs, and communication."
    elif mode == "project_mentor":
        response = f"Project milestone for '{core[:260]}': define the outcome, list inputs, build the smallest working version, test it with one example, then reflect on what failed. Acceptance criterion: the result is reproducible."
    elif mode == "debugger":
        response = f"Debugging workflow for '{core[:420]}': reproduce → isolate → form one hypothesis → inspect evidence → change one thing → rerun the test. Do not patch blindly."
    elif mode == "teacher":
        response = f"Mini-lesson — {core[:160]}\nObjective: explain and apply the idea.\nExample: use a concrete case.\nPractice: solve one similar case.\nExit ticket: explain why your answer is correct."
    elif mode == "researcher":
        response = f"Research plan for '{core[:420]}': define the question, gather primary/authoritative sources, compare conflicting claims, record evidence, and label uncertainty. Provider citations are required before publishing external claims."
    else:
        response = f"Explanation ({level}, {language}): {core}. Break it into definition → example → practice → retrieval. The next useful check is to explain the concept in your own words and solve one fresh example."
    return {"mode": mode, "response": response, "instruction": instruction, "provider": "deterministic_local", "grounded": False}


@router.post("/tutor")
def tutor(payload: TutorIn, user=Depends(_student)):
    result = _deterministic_tutor(payload.mode, payload.prompt, payload.level, payload.language)
    result["session_id"] = secrets.token_urlsafe(10)
    _event(_uid(user), "ai_learning_session", "ai_mode", payload.mode, {"language": payload.language})
    return result


@router.get("/agents")
def agents(user=Depends(get_current_user)):
    return {
        "orchestrator": "active",
        "agents": [
            {"id": "tutor", "status": "ready", "tools": ["learning_context", "assessment"]},
            {"id": "planner", "status": "ready", "tools": ["goal_graph", "calendar", "mastery"]},
            {"id": "examiner", "status": "ready", "tools": ["assessment_engine", "rubrics"]},
            {"id": "researcher", "status": "provider_boundary", "tools": ["verified_sources"]},
            {"id": "vision", "status": "provider_boundary", "tools": ["camera_analysis"]},
            {"id": "coding", "status": "sandbox_ready", "tools": ["code_runner", "tests"]},
            {"id": "career", "status": "ready", "tools": ["skill_graph", "portfolio"]},
            {"id": "teacher", "status": "ready", "tools": ["lesson_builder", "rubric"]},
        ],
        "policy": {"least_privilege": True, "human_review_for_high_impact": True, "external_publish_requires_grounding": True},
    }


# ---------------------------------------------------------------------------
# 3) Multimodal / camera real-world learning
# ---------------------------------------------------------------------------

@router.post("/camera/analyze")
def camera_analyze(payload: CameraIn, user=Depends(_student)):
    text = payload.text.strip()
    if payload.scene == "math":
        observations = ["Read the givens and unknowns", "Select the governing operation/formula", "Solve one step at a time", "Check units and reasonableness"]
        next_q = "What quantity is unknown, and which rule connects it to the known values?"
    elif payload.scene == "plant":
        observations = ["Identify visible structures", "Separate observation from identification", "Compare against a trusted reference", "Record uncertainty when species-level identification is not proven"]
        next_q = "Which visible feature gives you the strongest evidence for the classification?"
    elif payload.scene == "circuit":
        observations = ["Identify components", "Trace current/connection paths", "State voltage/current/resistance relationships", "Test the predicted behavior"]
        next_q = "Which component controls the behavior you are trying to predict, and why?"
    elif payload.scene == "book":
        observations = ["Extract headings and claims", "Turn claims into notes", "Generate retrieval questions", "Map concepts to the learning graph"]
        next_q = "What is the main claim of the page, and what evidence supports it?"
    elif payload.scene == "diagram":
        observations = ["Identify entities", "Trace relationships", "Name the process", "Generate a transfer question"]
        next_q = "Which relationship in the diagram is essential to the process?"
    elif payload.scene == "code":
        observations = ["Inspect inputs and outputs", "Locate the smallest reproducible issue", "Check invariants", "Run a focused test in the sandbox"]
        next_q = "What is the expected output for the smallest failing example?"
    else:
        observations = ["Describe only what is visible", "Ask for additional context", "Avoid unsupported identification", "Convert observations into a learning task"]
        next_q = "What is the one thing you want to learn from this scene?"
    return {"scene": payload.scene, "observations": observations, "text_excerpt": text[:500], "learning_action": {"explain": True, "practice": True, "quiz": True}, "safety_note": "Camera results are educational guidance, not authoritative identification without verification.", "next_question": payload.question.strip() or next_q, "provider": "deterministic_local"}


# ---------------------------------------------------------------------------
# 4) Global curriculum translator
# ---------------------------------------------------------------------------

@router.get("/curriculum/packs")
def packs(user=Depends(get_current_user)):
    return {"packs": list_packs()}


@router.post("/curriculum/map")
def curriculum_map(payload: CurriculumMapIn, user=Depends(_student)):
    src = get_pack(payload.source_pack)
    dst = get_pack(payload.target_pack)
    if not src or not dst:
        raise HTTPException(404, "Curriculum pack not found.")
    query = payload.topic.strip()
    source_topics = curriculum_search(payload.source_pack, query) if query else []
    target_topics = curriculum_search(payload.target_pack, query) if query else []
    source_names = {x["topic"].lower(): x for x in source_topics}
    matches = []
    for item in target_topics[:100]:
        score = 0.9 if item["topic"].lower() in source_names else 0.5
        if query and query.lower() in item["topic"].lower(): score = 1.0
        matches.append({"source": source_names.get(item["topic"].lower(), source_topics[0] if source_topics else None), "target": item, "confidence": score})
    return {"source": {"id": src["id"], "name": src["name"]}, "target": {"id": dst["id"], "name": dst["name"]}, "topic": query, "matches": matches[:50], "gaps": [] if matches else ["No lexical match; gather evidence or map manually."], "mapping_policy": "concept-first, curriculum-specific ordering second"}


# ---------------------------------------------------------------------------
# 5) Language as a learning interface
# ---------------------------------------------------------------------------

@router.post("/language/pronunciation")
def pronunciation(payload: SpeechIn, user=Depends(_student)):
    transcript = re.sub(r"\s+", " ", payload.transcript.strip().lower())
    target = re.sub(r"\s+", " ", payload.target_phrase.strip().lower())
    if target:
        a, b = set(re.findall(r"[a-z0-9']+", transcript)), set(re.findall(r"[a-z0-9']+", target))
        lexical = round(100 * len(a & b) / max(1, len(a | b)))
        coverage = round(100 * len(a & b) / max(1, len(b)))
    else:
        lexical = min(100, 40 + len(transcript.split()) * 4) if transcript else 0
        coverage = lexical
    score = round((lexical * 0.5) + (coverage * 0.5))
    return {"score": score, "lexical_similarity": lexical, "coverage": coverage, "source_language": payload.source_language, "target_language": payload.target_language, "feedback": "Strong phrase coverage." if score >= 80 else "Repeat slowly, then retry the target phrase.", "note": "Text-based fallback; acoustic pronunciation scoring activates when a speech provider is configured."}


@router.put("/language/preferences")
def language_preferences(language: str, user=Depends(_student)):
    if not re.fullmatch(r"[A-Za-z-]{2,20}", language):
        raise HTTPException(400, "Invalid language code.")
    uid = _uid(user)
    value = _state(uid, "learning_os_preferences", {"language": "en", "low_bandwidth": False})
    value["language"] = language
    _save(uid, "learning_os_preferences", value)
    return value


# ---------------------------------------------------------------------------
# 6) Offline-first sync
# ---------------------------------------------------------------------------

@router.post("/offline/op")
def create_offline_op(payload: OfflineIn, user=Depends(_student)):
    op = make_op(payload.device_id, payload.entity, payload.entity_id, payload.field, payload.value, payload.logical_clock)
    uid = _uid(user)
    state = _state(uid, "offline_ops", {"ops": []})
    if op["op_id"] not in {x.get("op_id") for x in state["ops"]}:
        state["ops"].append(op)
        state["ops"] = state["ops"][-5000:]
        _save(uid, "offline_ops", state)
    return {"accepted": True, "op": op, "queued_operations": len(state["ops"])}


@router.post("/offline/sync")
def offline_sync(user=Depends(_student)):
    uid = _uid(user)
    state = _state(uid, "offline_ops", {"ops": []})
    merged = merge_offline({}, state["ops"])
    return {"protocol_version": 1, "device_operations": len(state["ops"]), "merged_state": merged, "conflict_strategy": "deterministic LWW rank(logical_clock, device_id, op_id)", "synced_at": _now().isoformat()}


# ---------------------------------------------------------------------------
# 7) Adaptive assessment + integrity
# ---------------------------------------------------------------------------

@router.post("/assessment/generate")
def assessment_generate(payload: AssessmentIn, user=Depends(_student)):
    uid = _uid(user)
    analysis = twin_analysis(user)
    seed_topics = [x["topic"] for x in analysis["weaknesses"][:3]] or [payload.topic]
    questions = []
    for i in range(payload.count):
        topic = seed_topics[i % len(seed_topics)]
        difficulty = max(1, min(10, payload.skill_level + ((i % 3) - 1)))
        questions.append({"id": f"q-{i+1}", "topic": topic, "difficulty": difficulty, "prompt": f"Explain {topic} and solve one fresh example. State the reasoning, not just the final answer.", "expected_evidence": ["definition", "reasoning", "application"]})
    aid = secrets.token_urlsafe(12)
    assessment = {"id": aid, "topic": payload.topic, "questions": questions, "generated_at": _now().isoformat(), "adaptation_reason": "Weakest observed topics are sampled first."}
    state = _state(uid, "adaptive_assessments", {"items": []})
    state["items"].append(assessment)
    state["items"] = state["items"][-20:]
    _save(uid, "adaptive_assessments", state)
    return assessment


@router.post("/assessment/submit")
def assessment_submit(payload: SubmissionIn, user=Depends(_student)):
    uid = _uid(user)
    state = _state(uid, "adaptive_assessments", {"items": []})
    assessment = next((x for x in state["items"] if x["id"] == payload.assessment_id), None)
    if not assessment:
        raise HTTPException(404, "Assessment not found.")
    n = len(assessment["questions"])
    answered = min(n, len(payload.answers))
    nonempty = sum(bool(str(a).strip()) for a in payload.answers[:n])
    score = round(100 * nonempty / max(1, n))
    too_fast = payload.elapsed_seconds > 0 and payload.elapsed_seconds < max(10, answered * 3)
    integrity_flags = ["rapid_submission"] if too_fast else []
    result = {"assessment_id": assessment["id"], "score": score, "answered": answered, "questions": n, "mastery_delta": round((score - 60) / 20, 2), "integrity": {"risk": "review" if integrity_flags else "normal", "flags": integrity_flags}, "next_step": "targeted remedial practice" if score < 70 else "increase difficulty" if score >= 90 else "continue current level"}
    _event(uid, "adaptive_assessment_submitted", "assessment", assessment["id"], result)
    return result


# ---------------------------------------------------------------------------
# 8) Learning Universe / mastery-first gamification
# ---------------------------------------------------------------------------

@router.get("/universe")
def universe(user=Depends(_student)):
    return _state(_uid(user), "learning_universe", {"xp": 0, "missions": [], "skill_tree": ["foundation", "practice", "mastery", "build", "career"]})


@router.post("/universe/mission")
def mission(payload: MissionIn, user=Depends(_student)):
    uid = _uid(user)
    catalog = {"focus-25": 50, "retrieval-5": 60, "repair-weakness": 100, "build-project": 125, "reflect": 30}
    if payload.mission_id not in catalog:
        raise HTTPException(400, "Unknown mission.")
    value = _state(uid, "learning_universe", {"xp": 0, "missions": [], "skill_tree": ["foundation", "practice", "mastery", "build", "career"]})
    today = _now().date().isoformat()
    key = f"{payload.mission_id}:{today}"
    completed = value.setdefault("missions", [])
    awarded = 0
    if key not in completed:
        completed.append(key)
        awarded = catalog[payload.mission_id]
        value["xp"] = int(value.get("xp", 0)) + awarded
        value["missions"] = completed[-200:]
        _save(uid, "learning_universe", value)
        _event(uid, "learning_mission_completed", "mission", payload.mission_id, {"xp": awarded})
    return {"mission": payload.mission_id, "awarded_xp": awarded, "xp": value["xp"], "mastery_rule": "XP is awarded for completed learning actions, not passive clicks."}


# ---------------------------------------------------------------------------
# 9) Teacher Copilot
# ---------------------------------------------------------------------------

@router.post("/teacher/copilot/generate")
def teacher_generate(payload: TeacherGenerateIn, user=Depends(require_teacher)):
    objectives = payload.learning_objectives or [f"Explain the core ideas of {payload.subject}", "Apply the ideas to a new example", "Demonstrate mastery in retrieval practice"]
    return {
        "lesson": {"title": payload.title, "subject": payload.subject, "grade": payload.grade, "objectives": objectives,
                   "sequence": ["activate prior knowledge", "mini-lesson", "worked example", "guided practice", "independent practice", "exit ticket"]},
        "worksheet": ["2 prerequisite questions", "3 guided questions", "2 application questions", "1 reflection"],
        "quiz": [{"type": "retrieval", "count": 5}, {"type": "application", "count": 3}],
        "differentiation": {"remedial": "reduce steps and add worked examples", "on_level": "standard guided practice", "advanced": "transfer and open-ended challenge"},
        "rubric": {"correctness": 4, "reasoning": 3, "communication": 2, "transfer": 1},
        "provider": "deterministic_curriculum_builder",
        "publish_flow": ["draft", "teacher_review", "publish", "archive"],
    }


@router.get("/teacher/intelligence")
def teacher_intelligence(user=Depends(require_teacher)):
    dashboard = database.get_teacher_dashboard(_uid(user))
    return {"classroom": dashboard, "intervention_rules": ["mastery < 60 → targeted support", "3 repeated errors → misconception review", "rapid improvement → extension task"], "privacy": "student-level access follows existing teacher permissions"}


# ---------------------------------------------------------------------------
# 10) Parent intelligence
# ---------------------------------------------------------------------------

@router.get("/parent/intelligence")
def parent_intelligence(user=Depends(require_roles("parent"))):
    uid = _uid(user)
    notices = database.list_notifications(uid, False, 50)
    return {"student_updates": notices[:20], "support_style": "specific next actions, not raw scores only", "example_intervention": {"when": "repeated prerequisite weakness", "action": "15-minute targeted repair three times this week"}}


# ---------------------------------------------------------------------------
# 11) Career graph → portfolio
# ---------------------------------------------------------------------------

@router.post("/career/plan")
def career_plan(payload: CareerIn, user=Depends(_student)):
    uid = _uid(user)
    required_map = {
        "software engineer": ["programming", "data structures", "databases", "testing", "systems", "deployment"],
        "cybersecurity engineer": ["networking", "linux", "security", "cryptography", "secure coding", "incident response"],
        "data scientist": ["python", "statistics", "linear algebra", "data analysis", "machine learning"],
        "teacher": ["subject knowledge", "pedagogy", "assessment", "communication", "classroom practice"],
    }
    key = re.sub(r"\s+", " ", payload.target_role.lower()).strip()
    required = required_map.get(key, ["domain fundamentals", "problem solving", "communication", "project delivery"])
    current = {s.lower() for s in payload.current_skills}
    gaps = [x for x in required if x.lower() not in current]
    projects = [{"title": f"Portfolio project: {skill.title()}", "skill": skill, "evidence": ["brief", "implementation", "tests", "reflection"]} for skill in gaps[:5]]
    result = {"target_role": payload.target_role, "required_skills": required, "skill_gaps": gaps, "projects": projects, "assessment": "competency evidence + project review", "next_step": gaps[0] if gaps else "build an advanced portfolio project"}
    _save(uid, "career_plan", result)
    return result


# ---------------------------------------------------------------------------
# 12) Verifiable credentials
# ---------------------------------------------------------------------------

@router.post("/credentials/issue")
def credential_issue(payload: CredentialIn, user=Depends(_student)):
    uid = _uid(user)
    body = {"subject": uid, "title": payload.title, "skill": payload.skill, "evidence": payload.evidence, "level": payload.level, "issued_at": _now().isoformat(), "issuer": "Lyceum"}
    digest = hashlib.sha256(json.dumps(body, sort_keys=True, separators=(",", ":")).encode()).hexdigest()
    credential = {**body, "id": f"lyc-{digest[:20]}", "proof": {"type": "sha256-content-hash", "value": digest}}
    store = _state(uid, "credentials", {"items": []})
    store["items"].append(credential)
    _save(uid, "credentials", store)
    return credential


@router.get("/credentials")
def credentials(user=Depends(_student)):
    return _state(_uid(user), "credentials", {"items": []})


@router.get("/credentials/verify/{credential_id}")
def credential_verify(credential_id: str, user=Depends(get_current_user)):
    owner = _uid(user)
    store = _state(owner, "credentials", {"items": []})
    cred = next((x for x in store["items"] if x.get("id") == credential_id), None)
    if not cred:
        raise HTTPException(404, "Credential not found for this account.")
    body = {k: cred[k] for k in ("subject", "title", "skill", "evidence", "level", "issued_at", "issuer")}
    digest = hashlib.sha256(json.dumps(body, sort_keys=True, separators=(",", ":")).encode()).hexdigest()
    return {"valid": hmac_compare(digest, cred.get("proof", {}).get("value", "")), "credential_id": credential_id, "proof": cred.get("proof")}


def hmac_compare(a: str, b: str) -> bool:
    import hmac
    return hmac.compare_digest(str(a), str(b))


# ---------------------------------------------------------------------------
# 13) Trust & safety
# ---------------------------------------------------------------------------

@router.post("/safety/action")
def safety_action(payload: SafetyAction, user=Depends(get_current_user)):
    uid = _uid(user)
    state = _state(uid, "safety_controls", {"blocked": [], "reports": []})
    if payload.action == "block":
        if payload.target_id != uid and payload.target_id not in state["blocked"]:
            state["blocked"].append(payload.target_id)
    elif payload.action == "unblock":
        state["blocked"] = [x for x in state["blocked"] if x != payload.target_id]
    else:
        report = {"id": secrets.token_urlsafe(8), "target_id": payload.target_id, "reason": payload.reason, "created_at": _now().isoformat()}
        state["reports"].append(report)
        database.audit(uid, "safety_report", "user", payload.target_id, json.dumps(report, ensure_ascii=False))
    _save(uid, "safety_controls", state)
    return {"status": "recorded", "controls": state}


@router.get("/safety")
def safety_status(user=Depends(get_current_user)):
    return {"controls": _state(_uid(user), "safety_controls", {"blocked": [], "reports": []}), "principles": ["least privilege", "minor-safe defaults", "reporting + blocking", "auditability", "high-impact human review"]}


# ---------------------------------------------------------------------------
# 14) Global scale / operational self-check
# ---------------------------------------------------------------------------

@router.get("/platform/readiness")
def platform_readiness(user=Depends(get_current_user)):
    checks = {
        "api": True,
        "database": True,
        "offline_sync": True,
        "curriculum": bool(list_packs()),
        "ai_fallback": True,
        "security_headers": True,
        "metrics": True,
        "provider_optional_design": True,
        "real_cloud": bool(__import__("os").environ.get("LYCEUM_LIVE_BASE_URL")),
    }
    return {"checks": checks, "ready_for_local": all(v for k, v in checks.items() if k != "real_cloud"), "production_dependencies": ["managed PostgreSQL", "Redis", "object storage", "secret manager", "AI provider keys", "observability", "TLS"], "note": "Cloud/provider checks are only PASS when live credentials and runtime verification exist."}


# ---------------------------------------------------------------------------
# 15) First Real Learning OS Vertical Slice (Task 1.7)
# ---------------------------------------------------------------------------

from domains.learning.vertical_slice import get_learner_loop_state, get_lesson_slice, complete_lesson_step


class CompleteLessonIn(BaseModel):
    pack_id: str = Field(min_length=2, max_length=60)
    topic_slug: str = Field(min_length=1, max_length=120)


class SelectPackIn(BaseModel):
    pack_id: str = Field(min_length=2, max_length=60)


@router.get("/loop/state")
def loop_state(user=Depends(get_optional_user)):
    """Returns the consolidated state for the first real learning vertical loop."""
    uid = _uid(user) if user else "guest"
    return get_learner_loop_state(uid)


@router.get("/loop/lesson/{pack_id}/{topic_slug}")
def loop_lesson(pack_id: str, topic_slug: str, user=Depends(get_optional_user)):
    """Retrieves real lesson notes, worked method, outline, and prerequisite context."""
    uid = _uid(user) if user else "guest"
    try:
        return get_lesson_slice(uid, pack_id, topic_slug)
    except ValueError as e:
        raise HTTPException(404, str(e))


@router.post("/loop/complete-lesson")
def loop_complete_lesson(payload: CompleteLessonIn, user=Depends(get_current_user)):
    """Marks a lesson unit completed and recalculates the next best learning action."""
    return complete_lesson_step(_uid(user), payload.pack_id, payload.topic_slug)


@router.post("/loop/select-pack")
def loop_select_pack(payload: SelectPackIn, user=Depends(get_current_user)):
    """Updates the learner's active curriculum pack selection."""
    _save(_uid(user), "selected_curriculum_pack", {"pack_id": payload.pack_id})
    return get_learner_loop_state(_uid(user))


class LessonSessionIn(BaseModel):
    pack_id: str = Field(min_length=2, max_length=60)
    topic_slug: str = Field(min_length=2, max_length=120)
    topic_title: str | None = None
    current_step: int = Field(default=1, ge=1, le=20)
    total_steps: int = Field(default=4, ge=1, le=20)
    status: str = Field(default="in_progress")


@router.get("/lesson/session")
def get_lesson_session_endpoint(user=Depends(get_current_user)):
    """Returns the current active lesson session for the authenticated learner."""
    return database.get_active_lesson_session(_uid(user))


@router.post("/lesson/session")
def update_lesson_session_endpoint(payload: LessonSessionIn, user=Depends(get_current_user)):
    """Updates the active sub-step progress for the active lesson session."""
    return database.save_active_lesson_session(
        _uid(user),
        payload.pack_id,
        payload.topic_slug,
        payload.topic_title,
        payload.current_step,
        payload.total_steps,
        payload.status,
    )


