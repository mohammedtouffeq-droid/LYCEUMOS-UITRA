"""
Lyceum Master Blueprint Core Router (Dec 30, 2026):
1. Today Screen (10/20/45-min daily plan, 1 clear task & why, rest-day weekly goal, opt-in leagues, low-data & dyslexia modes)
2. Galti Notebook (exact wrong step + independent no-help retest)
3. Knowledge World (Skill Map, Boss Battles [no-hint enforced], 2-day Defend challenges, Squad Quests, Class Raids, 1v1 Institution Duels)
4. Teacher & School ERP (5-min Reteach Plan + Printable Worksheet, Attendance separated from 0 grades, Grade Amendment Audit Log, Bulk CSV Roster Import, Institution Pilot/School/College Plans)
5. Parent Weekly Digest ("Bina Jasoosi Ke" — zero private doubts/chats)
6. Child Safety & Privacy Laws (India DPDP <18, USA COPPA <13, Australia <15) + AI "Galat Lag Raha Hai" Teacher Review Queue
"""
from __future__ import annotations

import csv
import io
import secrets
from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field, StrictInt
from sqlalchemy import and_, desc, func, insert, select, update

import auth
from database import core
from database.blueprint import (
    ai_answer_flags,
    child_safety_consents,
    galti_notebook,
    institution_plans,
    knowledge_quest_members,
    knowledge_squad_quests,
    knowledge_world_progress,
    learner_wellbeing_prefs,
    school_grade_amendments,
    section_attendance,
)
from database.schema_core import users
from database.schema_platform import institution_memberships as members
from database.school import roster as school_roster, sections as school_sections, tasks as school_tasks, work as school_work
from deps import get_current_user
from services.academic_xp import award_verified_xp

router = APIRouter(prefix="/api/blueprint", tags=["master-blueprint"])
Identity = Annotated[dict, Depends(get_current_user)]

SKILL_WORLD_MAP = [
    {
        "chapter_id": "matrices",
        "continent": "Mathematics",
        "area_name": "Matrices ka Darwaza",
        "boss_prompt": "Boss Challenge (No Hints): Find det([[5, 3], [2, 4]]) + det([[1, 0], [0, 3]]).",
        "boss_expected": "17",
        "defend_prompt": "2-Day Defend Check: Find det([[6, 2], [3, 5]]).",
        "defend_expected": "24",
    },
    {
        "chapter_id": "quadratics",
        "continent": "Mathematics",
        "area_name": "Quadratics Citadel",
        "boss_prompt": "Boss Challenge (No Hints): Find the discriminant D = b^2 - 4ac of 2x^2 - 7x + 3 = 0.",
        "boss_expected": "25",
        "defend_prompt": "2-Day Defend Check: Sum of roots of 3x^2 - 12x + 5 = 0.",
        "defend_expected": "4",
    },
    {
        "chapter_id": "vectors",
        "continent": "Mathematics",
        "area_name": "Vectors Bridge",
        "boss_prompt": "Boss Challenge (No Hints): Compute A . B for A = (3, -2, 5) and B = (4, 1, -2).",
        "boss_expected": "0",
        "defend_prompt": "2-Day Defend Check: Compute A . B for A = (2, 3, 1) and B = (1, 2, 4).",
        "defend_expected": "12",
    },
    {
        "chapter_id": "differentiation",
        "continent": "Mathematics",
        "area_name": "Differentiation Peak",
        "boss_prompt": "Boss Challenge (No Hints): Find f'(2) for f(x) = x^3 - 2x + 5.",
        "boss_expected": "10",
        "defend_prompt": "2-Day Defend Check: Max value of 3 cos x + 4 sin x + 6.",
        "defend_expected": "11",
    },
    {
        "chapter_id": "kinematics",
        "continent": "Physics",
        "area_name": "Kinematics Track",
        "boss_prompt": "Boss Challenge (No Hints): Find KE in Joules of a 4 kg block moving at 36 km/h (number only).",
        "boss_expected": "200",
        "defend_prompt": "2-Day Defend Check: Force (N) on a 500 g mass accelerating at 6 m/s^2 (number only).",
        "defend_expected": "3",
    },
    {
        "chapter_id": "stoichiometry",
        "continent": "Chemistry",
        "area_name": "Stoichiometry Lab",
        "boss_prompt": "Boss Challenge (No Hints): Find pH of 10^-2 M NaOH at 25C (number only).",
        "boss_expected": "12",
        "defend_prompt": "2-Day Defend Check: Moles in 88 g of CO2 (molar mass 44 g/mol, number only).",
        "defend_expected": "2",
    },
    {
        "chapter_id": "cell-biology",
        "continent": "Biology",
        "area_name": "Cell Biology Sanctuary",
        "boss_prompt": "Boss Challenge (No Hints): Diploid cell has 2n=24 chromosomes. How many chromosomes in each daughter cell after mitosis?",
        "boss_expected": "24",
        "defend_prompt": "2-Day Defend Check: Which interphase stage replicates DNA? (G1, S, or G2)",
        "defend_expected": "S",
    },
]
SKILL_BY_ID = {s["chapter_id"]: s for s in SKILL_WORLD_MAP}

CONSENT_AGE_BY_COUNTRY = {"IN": 18, "US": 13, "AU": 15, "OTHER": 16}


def _now_dt() -> datetime:
    return datetime.now(timezone.utc)


def _now_iso() -> str:
    return _now_dt().isoformat()


def _norm(s: str) -> str:
    return (s or "").strip().lower().replace(" ", "")


def _inst_role(db, iid: int, uid: str) -> str | None:
    return db.scalar(
        select(members.c.role).where(
            members.c.institution_id == iid, members.c.user_id == uid, members.c.status == "active"
        )
    )


def _user_inst_ids(db, uid: str) -> list[int]:
    return [
        int(x)
        for x in db.execute(
            select(members.c.institution_id).where(members.c.user_id == uid, members.c.status == "active")
        ).scalars().all()
    ]


# ==================== 1. TODAY SCREEN & WELLBEING PREFS ====================

class WellbeingPrefsIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    daily_minutes_plan: StrictInt = Field(default=20)  # 10 | 20 | 45
    weekly_goal_days: StrictInt = Field(default=4, ge=1, le=7)
    opt_in_league: bool = False
    low_data_mode: bool = False
    dyslexia_font: bool = False


@router.post("/prefs")
def update_wellbeing_prefs(body: WellbeingPrefsIn, user: Identity):
    if body.daily_minutes_plan not in (10, 20, 45):
        raise HTTPException(400, "Daily plan must be 10, 20, or 45 minutes.")
    uid = user["user_id"]
    now = _now_iso()
    vals = {
        "daily_minutes_plan": body.daily_minutes_plan,
        "weekly_goal_days": body.weekly_goal_days,
        "opt_in_league": 1 if body.opt_in_league else 0,
        "low_data_mode": 1 if body.low_data_mode else 0,
        "dyslexia_font": 1 if body.dyslexia_font else 0,
        "updated_at": now,
    }
    with core.engine.begin() as db:
        exists = db.execute(select(learner_wellbeing_prefs.c.user_id).where(learner_wellbeing_prefs.c.user_id == uid)).first()
        if exists:
            db.execute(update(learner_wellbeing_prefs).where(learner_wellbeing_prefs.c.user_id == uid).values(**vals))
        else:
            db.execute(insert(learner_wellbeing_prefs).values(user_id=uid, active_days_this_week=1, **vals))
    return {"saved": True, **vals}


@router.get("/today")
def get_today_plan(user: Identity):
    """Wada ek line mein: Aaj kya padhna hai, kahan galti ho rahi hai, aur ab kitna aata hai."""
    uid = user["user_id"]
    now = _now_dt()
    with core.engine.connect() as db:
        pref = db.execute(select(learner_wellbeing_prefs).where(learner_wellbeing_prefs.c.user_id == uid)).mappings().first()
        open_galti = [
            dict(r)
            for r in db.execute(
                select(galti_notebook)
                .where(galti_notebook.c.user_id == uid, galti_notebook.c.mastered_independently == 0)
                .order_by(desc(galti_notebook.c.id))
                .limit(5)
            ).mappings().all()
        ]
        world_rows = [
            dict(r)
            for r in db.execute(select(knowledge_world_progress).where(knowledge_world_progress.c.user_id == uid)).mappings().all()
        ]

    plan_mins = int(pref["daily_minutes_plan"]) if pref else 20
    unlocked_count = sum(1 for r in world_rows if int(r["unlocked"]) == 1)
    due_defends = [
        r for r in world_rows
        if r.get("defend_due_at") and datetime.fromisoformat(r["defend_due_at"].replace("Z", "+00:00")) <= now
    ]

    if open_galti:
        top = open_galti[0]
        main_mission = {
            "kind": "fix_galti",
            "title": f"Fix your mistake in {top['chapter']} ({top['misconception_tag']})",
            "why": f"You previously missed a step here ('{top['wrong_step'][:80]}'). Passing an independent no-help retest locks it into memory.",
            "href": "/today#galti-notebook",
            "estimated_minutes": min(plan_mins, 10),
        }
    elif due_defends:
        d = due_defends[0]
        main_mission = {
            "kind": "defend_territory",
            "title": f"Defend {d['area_name']} (2-Day Recall Check)",
            "why": "2 days have passed since your Boss Battle. Quick independent recall prevents forgetting.",
            "href": "/knowledge-world",
            "estimated_minutes": min(plan_mins, 10),
        }
    else:
        unlocked_ids = {r["chapter_id"] for r in world_rows if int(r["unlocked"]) == 1}
        next_area = next((s for s in SKILL_WORLD_MAP if s["chapter_id"] not in unlocked_ids), SKILL_WORLD_MAP[0])
        main_mission = {
            "kind": "unlock_area",
            "title": f"Mission: {next_area['area_name']} kholo ({next_area['continent']})",
            "why": f"Complete a {plan_mins}-minute focused sprint: attempt without help → fix mistake → pass the no-hint Boss Battle.",
            "href": f"/learn/{next_area['chapter_id']}",
            "estimated_minutes": plan_mins,
        }

    return {
        "promise": "Aaj kya padhna hai, kahan galti ho rahi hai, aur ab kitna aata hai.",
        "daily_minutes_plan": plan_mins,
        "weekly_goal_days": int(pref["weekly_goal_days"]) if pref else 4,
        "active_days_this_week": int(pref["active_days_this_week"]) if pref else 0,
        "rest_days_allowed": True,
        "opt_in_league": bool(pref["opt_in_league"]) if pref else False,
        "low_data_mode": bool(pref["low_data_mode"]) if pref else False,
        "dyslexia_font": bool(pref["dyslexia_font"]) if pref else False,
        "main_mission": main_mission,
        "open_galti_count": len(open_galti),
        "unlocked_areas": unlocked_count,
        "total_areas": len(SKILL_WORLD_MAP),
        "due_defend_count": len(due_defends),
    }


# ==================== 2. GALTI NOTEBOOK (MISTAKE LOG + INDEPENDENT RETEST) ====================

class GaltiCreateIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    subject: str = Field(min_length=2, max_length=80)
    chapter: str = Field(min_length=2, max_length=120)
    question_text: str = Field(min_length=4, max_length=2000)
    wrong_step: str = Field(min_length=2, max_length=1000)
    misconception_tag: str = Field(min_length=2, max_length=120)
    correct_rule: str = Field(min_length=4, max_length=1000)
    retest_prompt: str = Field(min_length=4, max_length=1000)
    retest_expected: str = Field(min_length=1, max_length=200)


class GaltiRetestIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    answer: str = Field(min_length=1, max_length=200)
    used_hint: bool = False


@router.get("/galti")
def list_galti_notebook(user: Identity):
    uid = user["user_id"]
    with core.engine.connect() as db:
        rows = [
            dict(r)
            for r in db.execute(
                select(galti_notebook).where(galti_notebook.c.user_id == uid).order_by(desc(galti_notebook.c.id)).limit(100)
            ).mappings().all()
        ]
    return {"entries": rows, "open_count": sum(1 for r in rows if int(r["mastered_independently"]) == 0)}


@router.post("/galti", status_code=201)
def add_galti_entry(body: GaltiCreateIn, user: Identity):
    uid = user["user_id"]
    now = _now_iso()
    with core.engine.begin() as db:
        res = db.execute(
            insert(galti_notebook).values(
                user_id=uid,
                subject=body.subject,
                chapter=body.chapter,
                question_text=body.question_text,
                wrong_step=body.wrong_step,
                misconception_tag=body.misconception_tag,
                correct_rule=body.correct_rule,
                retest_prompt=body.retest_prompt,
                retest_expected=body.retest_expected,
                mastered_independently=0,
                retest_attempts=0,
                created_at=now,
            )
        )
        gid = res.inserted_primary_key[0]
    return {"id": gid, "saved": True}


@router.post("/galti/{galti_id}/retest")
def retest_galti_entry(galti_id: int, body: GaltiRetestIn, user: Identity):
    uid = user["user_id"]
    if body.used_hint:
        raise HTTPException(400, "Galti Notebook retest must be solved independently without hints to mark mastered.")
    now = _now_iso()
    with core.engine.begin() as db:
        row = db.execute(
            select(galti_notebook).where(galti_notebook.c.id == galti_id, galti_notebook.c.user_id == uid)
        ).mappings().first()
        if not row:
            raise HTTPException(404, "Galti entry not found.")
        correct = _norm(body.answer) == _norm(row["retest_expected"])
        attempts = int(row["retest_attempts"]) + 1
        vals = {"retest_attempts": attempts}
        if correct:
            vals["mastered_independently"] = 1
            vals["mastered_at"] = now
        db.execute(update(galti_notebook).where(galti_notebook.c.id == galti_id).values(**vals))

    xp = award_verified_xp(uid, "independent_retry_mastered", f"galti_retest:{galti_id}") if correct else None
    return {
        "correct": correct,
        "mastered_independently": correct,
        "retest_attempts": attempts,
        "feedback": "Mistake conquered independently!" if correct else f"Review the rule and retry: {row['correct_rule']}",
        "xp": xp,
    }


# ==================== 3. KNOWLEDGE WORLD (SKILL MAP, BOSS BATTLES, SQUADS, RAIDS, 1V1 DUELS) ====================

class BossAttemptIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    chapter_id: str = Field(min_length=2, max_length=64)
    answer: str = Field(min_length=1, max_length=200)
    used_hint: bool = False


class QuestCreateIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    kind: str = Field(pattern="^(squad_quest|class_raid|duel_1v1)$")
    title: str = Field(min_length=4, max_length=160)
    chapter_id: str = Field(min_length=2, max_length=64)
    target_goal: StrictInt = Field(default=5, ge=2, le=200)
    institution_id: int | None = None
    assigned_part: str = Field(default="Core Skill", max_length=120)


class QuestContributeIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    accuracy_pct: StrictInt = Field(ge=0, le=100)


@router.get("/world")
def get_knowledge_world(user: Identity):
    uid = user["user_id"]
    with core.engine.connect() as db:
        prog_map = {
            r["chapter_id"]: dict(r)
            for r in db.execute(select(knowledge_world_progress).where(knowledge_world_progress.c.user_id == uid)).mappings().all()
        }
    areas = []
    total_coins = 0
    for spec in SKILL_WORLD_MAP:
        p = prog_map.get(spec["chapter_id"])
        coins = int(p["earned_coins"]) if p else 0
        total_coins += coins
        areas.append({
            **spec,
            "unlocked": bool(p["unlocked"]) if p else False,
            "boss_passed": bool(p["boss_passed"]) if p else False,
            "defend_due_at": p["defend_due_at"] if p else None,
            "defend_passed_count": int(p["defend_passed_count"]) if p else 0,
            "earned_coins": coins,
        })
    return {
        "areas": areas,
        "total_earned_coins": total_coins,
        "monetization_guard": "Zero loot boxes, zero real-money coins, zero public shaming. Coins are earned strictly by independent mastery.",
    }


@router.post("/world/boss-attempt")
def attempt_boss_battle(body: BossAttemptIn, user: Identity):
    uid = user["user_id"]
    if body.used_hint:
        raise HTTPException(400, "Boss Battle rule: hints are disabled. Solve independently to unlock this map area.")
    spec = SKILL_BY_ID.get(body.chapter_id.lower())
    if not spec:
        raise HTTPException(404, "Unknown Knowledge World territory.")
    passed = _norm(body.answer) == _norm(spec["boss_expected"])
    now = _now_dt()
    defend_due = (now + timedelta(days=2)).isoformat()

    if passed:
        delta = 50
        with core.engine.begin() as db:
            existing = db.execute(
                select(knowledge_world_progress).where(
                    knowledge_world_progress.c.user_id == uid,
                    knowledge_world_progress.c.chapter_id == spec["chapter_id"],
                )
            ).mappings().first()
            if existing and existing["boss_passed"]:
                delta = 0
                defend_due = existing["defend_due_at"]
            elif existing:
                new_coins = int(existing["earned_coins"]) + delta
                db.execute(
                    update(knowledge_world_progress)
                    .where(
                        knowledge_world_progress.c.user_id == uid,
                        knowledge_world_progress.c.chapter_id == spec["chapter_id"],
                    )
                    .values(unlocked=1, boss_passed=1, defend_due_at=defend_due, earned_coins=new_coins, updated_at=now.isoformat())
                )
            else:
                db.execute(
                    insert(knowledge_world_progress).values(
                        user_id=uid,
                        chapter_id=spec["chapter_id"],
                        area_name=spec["area_name"],
                        unlocked=1,
                        boss_passed=1,
                        defend_due_at=defend_due,
                        defend_passed_count=0,
                        earned_coins=50,
                        updated_at=now.isoformat(),
                    )
                )
        xp = award_verified_xp(uid, "independent_retry_mastered", f"boss:{spec['chapter_id']}")
        return {
            "passed": True,
            "area_unlocked": spec["area_name"],
            "earned_coins_delta": delta,
            "defend_due_at": defend_due,
            "xp": xp,
        }

    return {"passed": False, "area_unlocked": None, "message": "Boss Battle not cleared yet. Review your steps in /learn and retry without hints!"}


@router.post("/world/defend")
def defend_territory(body: BossAttemptIn, user: Identity):
    uid = user["user_id"]
    if body.used_hint:
        raise HTTPException(400, "Territory Defend check must be solved without hints.")
    spec = SKILL_BY_ID.get(body.chapter_id.lower())
    if not spec:
        raise HTTPException(404, "Unknown territory.")
    passed = _norm(body.answer) == _norm(spec["defend_expected"])
    now = _now_dt()
    if passed:
        next_due = (now + timedelta(days=6)).isoformat()
        with core.engine.begin() as db:
            row = db.execute(
                select(knowledge_world_progress).where(
                    knowledge_world_progress.c.user_id == uid,
                    knowledge_world_progress.c.chapter_id == spec["chapter_id"],
                )
            ).mappings().first()
            if not row or int(row["unlocked"]) != 1:
                raise HTTPException(400, "Unlock this area via Boss Battle before defending it.")
            # Repeat practice is allowed, but only one reward per review interval.
            if row["defend_passed_count"] and row["defend_due_at"] and datetime.fromisoformat(row["defend_due_at"]) > now:
                return {"defended": True, "next_defend_due_at": row["defend_due_at"], "earned_coins_delta": 0}
            result = db.execute(
                update(knowledge_world_progress)
                .where(
                    knowledge_world_progress.c.defend_passed_count == row["defend_passed_count"],
                    knowledge_world_progress.c.user_id == uid,
                    knowledge_world_progress.c.chapter_id == spec["chapter_id"],
                )
                .values(
                    defend_passed_count=int(row["defend_passed_count"]) + 1,
                    defend_due_at=next_due,
                    earned_coins=int(row["earned_coins"]) + 25,
                    updated_at=now.isoformat(),
                )
            )
            if result.rowcount != 1:
                raise HTTPException(409, "Progress changed. Refresh your chapter.")
        return {"defended": True, "next_defend_due_at": next_due, "earned_coins_delta": 25}
    return {"defended": False, "message": "Defend check missed — review the chapter concept and defend again."}


@router.post("/world/quests", status_code=201)
def create_squad_or_raid_or_duel(body: QuestCreateIn, user: Identity):
    uid = user["user_id"]
    now = _now_iso()
    with core.engine.begin() as db:
        inst_ids = _user_inst_ids(db, uid)
        if body.kind == "duel_1v1":
            # Blueprint rule: 1v1 quiz duel is strictly institution-only!
            chosen_inst = body.institution_id if body.institution_id is not None else (inst_ids[0] if inst_ids else None)
            if chosen_inst is None or chosen_inst not in inst_ids:
                raise HTTPException(403, "1v1 Quiz Duels are restricted to active members of the same institution.")
        else:
            chosen_inst = body.institution_id
            if chosen_inst is not None and chosen_inst not in inst_ids:
                raise HTTPException(403, "You are not a member of this institution.")

        res = db.execute(
            insert(knowledge_squad_quests).values(
                institution_id=chosen_inst,
                kind=body.kind,
                title=body.title,
                chapter_id=body.chapter_id,
                target_goal=body.target_goal,
                current_progress=0,
                status="active",
                created_by=uid,
                created_at=now,
            )
        )
        qid = res.inserted_primary_key[0]
        db.execute(
            insert(knowledge_quest_members).values(
                quest_id=qid, user_id=uid, assigned_part=body.assigned_part, accuracy_pct=0, completed=0, joined_at=now
            )
        )
    return {"id": qid, "kind": body.kind, "institution_id": chosen_inst, "status": "active"}


@router.post("/world/quests/{quest_id}/contribute")
def contribute_to_quest(quest_id: int, body: QuestContributeIn, user: Identity):
    uid = user["user_id"]
    now = _now_iso()
    with core.engine.begin() as db:
        q = db.execute(select(knowledge_squad_quests).where(knowledge_squad_quests.c.id == quest_id)).mappings().first()
        if not q:
            raise HTTPException(404, "Quest not found.")
        if q["institution_id"] is not None and q["institution_id"] not in _user_inst_ids(db, uid):
            raise HTTPException(403, "This institution quest/duel is restricted to its institution members.")
        member = db.execute(
            select(knowledge_quest_members).where(
                knowledge_quest_members.c.quest_id == quest_id, knowledge_quest_members.c.user_id == uid
            )
        ).mappings().first()
        completed_flag = 1 if body.accuracy_pct >= 70 else 0
        if member:
            was_done = int(member["completed"])
            db.execute(
                update(knowledge_quest_members)
                .where(knowledge_quest_members.c.quest_id == quest_id, knowledge_quest_members.c.user_id == uid)
                .values(accuracy_pct=max(int(member["accuracy_pct"]), body.accuracy_pct), completed=max(was_done, completed_flag))
            )
            delta = 1 if (completed_flag == 1 and was_done == 0) else 0
        else:
            db.execute(
                insert(knowledge_quest_members).values(
                    quest_id=quest_id, user_id=uid, assigned_part="Teammate Part", accuracy_pct=body.accuracy_pct, completed=completed_flag, joined_at=now
                )
            )
            delta = completed_flag
        new_prog = int(q["current_progress"]) + delta
        new_status = "completed" if new_prog >= int(q["target_goal"]) else "active"
        db.execute(
            update(knowledge_squad_quests)
            .where(knowledge_squad_quests.c.id == quest_id)
            .values(current_progress=new_prog, status=new_status)
        )
    return {"quest_id": quest_id, "current_progress": new_prog, "target_goal": int(q["target_goal"]), "status": new_status}


# ==================== 4. TEACHER & SCHOOL ERP (RETEACH PLAN, ATTENDANCE, GRADE AMENDMENTS, CSV IMPORT, PLANS) ====================

class AttendanceIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    student_id: str = Field(min_length=1, max_length=150)
    session_date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    status: str = Field(pattern="^(present|late|absent|excused)$")
    note: str = Field(default="", max_length=240)


class GradeAmendIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    new_score: StrictInt = Field(ge=0, le=100)
    reason: str = Field(min_length=5, max_length=400)


class CsvImportIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    csv_text: str = Field(min_length=5, max_length=100_000)


class InstitutionPlanIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    plan_tier: str = Field(pattern="^(pilot|school|college_quote|international)$")
    seat_limit: StrictInt = Field(ge=10, le=50_000)
    price_inr_per_student_year: StrictInt = Field(ge=0, le=100_000)
    discount_pct: StrictInt = Field(default=0, ge=0, le=50)


@router.get("/sections/{section_id}/reteach-plan")
def teacher_five_minute_reteach_plan(section_id: int, user: Identity):
    """Generates tomorrow's 5-minute reteach plan & printable worksheet from real section gaps."""
    uid = user["user_id"]
    with core.engine.connect() as db:
        sec = db.execute(select(school_sections).where(school_sections.c.id == section_id)).mappings().first()
        if not sec:
            raise HTTPException(404, "Section not found.")
        role = _inst_role(db, sec["institution_id"], uid)
        if sec["teacher"] != uid and role != "institution_admin":
            raise HTTPException(403, "Only the assigned teacher or institution admin can view the class gap report.")

        student_ids = list(
            db.execute(select(school_roster.c.student).where(school_roster.c.section_id == section_id)).scalars().all()
        )
        if not student_ids:
            return {
                "section_id": section_id,
                "section_name": sec["name"],
                "student_count": 0,
                "top_gaps": [],
                "five_minute_plan": ["Enroll students to generate real misconception-based reteach plans."],
                "printable_worksheet": [],
            }

        galti_rows = db.execute(
            select(
                galti_notebook.c.misconception_tag,
                galti_notebook.c.chapter,
                galti_notebook.c.correct_rule,
                galti_notebook.c.retest_prompt,
                func.count().label("hits"),
            )
            .where(
                galti_notebook.c.user_id.in_(student_ids),
                galti_notebook.c.mastered_independently == 0,
            )
            .group_by(
                galti_notebook.c.misconception_tag,
                galti_notebook.c.chapter,
                galti_notebook.c.correct_rule,
                galti_notebook.c.retest_prompt,
            )
            .order_by(desc("hits"))
            .limit(5)
        ).mappings().all()

    top_gaps = [
        {
            "misconception": r["misconception_tag"],
            "chapter": r["chapter"],
            "affected_entries": int(r["hits"]),
            "reteach_rule": r["correct_rule"],
        }
        for r in galti_rows
    ]
    plan_steps = (
        [
            f"Minute 1–2: Address top gap '{top_gaps[0]['misconception']}' ({top_gaps[0]['chapter']}) — {top_gaps[0]['reteach_rule']}",
            "Minute 3–4: Walk through 1 worked counter-example on the board highlighting the exact wrong step.",
            "Minute 5: 1-minute silent exit ticket (printable question below) with zero hints.",
        ]
        if top_gaps
        else ["No unresolved misconceptions logged by enrolled students yet."]
    )
    worksheet = [
        {"q_no": idx + 1, "chapter": r["chapter"], "prompt": r["retest_prompt"], "focus": r["misconception_tag"]}
        for idx, r in enumerate(galti_rows[:3])
    ]
    return {
        "section_id": section_id,
        "section_name": sec["name"],
        "student_count": len(student_ids),
        "top_gaps": top_gaps,
        "five_minute_plan": plan_steps,
        "printable_worksheet": worksheet,
    }


@router.post("/sections/{section_id}/attendance")
def mark_section_attendance(section_id: int, body: AttendanceIn, user: Identity):
    """Attendance kept strictly separate from academic 0 scores."""
    uid = user["user_id"]
    now = _now_iso()
    with core.engine.begin() as db:
        sec = db.execute(select(school_sections).where(school_sections.c.id == section_id)).mappings().first()
        if not sec:
            raise HTTPException(404, "Section not found.")
        if sec["teacher"] != uid and _inst_role(db, sec["institution_id"], uid) != "institution_admin":
            raise HTTPException(403, "Only the assigned teacher or admin can mark attendance.")
        enrolled = db.execute(
            select(school_roster.c.student).where(
                school_roster.c.section_id == section_id, school_roster.c.student == body.student_id
            )
        ).first()
        if not enrolled:
            raise HTTPException(422, "Student is not enrolled in this section.")

        existing = db.execute(
            select(section_attendance.c.status).where(
                section_attendance.c.section_id == section_id,
                section_attendance.c.student_id == body.student_id,
                section_attendance.c.session_date == body.session_date,
            )
        ).first()
        if existing:
            db.execute(
                update(section_attendance)
                .where(
                    section_attendance.c.section_id == section_id,
                    section_attendance.c.student_id == body.student_id,
                    section_attendance.c.session_date == body.session_date,
                )
                .values(status=body.status, note=body.note, marked_by=uid, updated_at=now)
            )
        else:
            db.execute(
                insert(section_attendance).values(
                    section_id=section_id,
                    student_id=body.student_id,
                    session_date=body.session_date,
                    status=body.status,
                    marked_by=uid,
                    note=body.note,
                    updated_at=now,
                )
            )
    return {"marked": True, "status": body.status, "separate_from_zero_grades": True}


@router.get("/sections/{section_id}/attendance")
def list_section_attendance(section_id: int, user: Identity):
    uid = user["user_id"]
    with core.engine.connect() as db:
        sec = db.execute(select(school_sections).where(school_sections.c.id == section_id)).mappings().first()
        if not sec:
            raise HTTPException(404, "Section not found.")
        if sec["teacher"] != uid and _inst_role(db, sec["institution_id"], uid) != "institution_admin":
            raise HTTPException(403, "Not authorized for section attendance.")
        rows = [
            dict(r)
            for r in db.execute(
                select(section_attendance).where(section_attendance.c.section_id == section_id).order_by(desc(section_attendance.c.session_date))
            ).mappings().all()
        ]
    return {"section_id": section_id, "records": rows}


@router.post("/work/{task_id}/{student_id}/amend-grade")
def amend_student_grade(task_id: int, student_id: str, body: GradeAmendIn, user: Identity):
    """Audited grade amendment preserving immutable change reason and actor."""
    uid = user["user_id"]
    now = _now_iso()
    with core.engine.begin() as db:
        t = db.execute(select(school_tasks).where(school_tasks.c.id == task_id)).mappings().first()
        if not t:
            raise HTTPException(404, "Assignment not found.")
        sec = db.execute(select(school_sections).where(school_sections.c.id == t["section_id"])).mappings().first()
        if sec["teacher"] != uid and _inst_role(db, sec["institution_id"], uid) != "institution_admin":
            raise HTTPException(403, "Only the assigned teacher or institution admin can amend grades.")
        w = db.execute(
            select(school_work).where(school_work.c.task_id == task_id, school_work.c.student == student_id)
        ).mappings().first()
        if not w or w["submitted"] is None:
            raise HTTPException(404, "Submitted student work not found.")

        old_score = w["score"]
        db.execute(
            update(school_work)
            .where(school_work.c.task_id == task_id, school_work.c.student == student_id)
            .values(score=body.new_score, graded=now)
        )
        res = db.execute(
            insert(school_grade_amendments).values(
                task_id=task_id,
                student_id=student_id,
                old_score=old_score,
                new_score=body.new_score,
                reason=body.reason,
                amended_by=uid,
                created_at=now,
            )
        )
        audit_id = res.inserted_primary_key[0]
    return {"amended": True, "audit_id": audit_id, "old_score": old_score, "new_score": body.new_score}


@router.post("/institutions/{iid}/csv-import")
def bulk_csv_roster_import(iid: int, body: CsvImportIn, user: Identity):
    """Bulk CSV roster import for school/college admins: columns user_id,name,email,role,section_id(optional)."""
    uid = user["user_id"]
    now = _now_iso()
    reader = csv.DictReader(io.StringIO(body.csv_text.strip()))
    required_cols = {"user_id", "name", "email", "role"}
    if not reader.fieldnames or not required_cols.issubset({c.strip().lower() for c in reader.fieldnames}):
        raise HTTPException(400, "CSV header must include: user_id,name,email,role (optional: section_id).")

    created_users = 0
    added_members = 0
    enrolled_sections = 0
    errors: list[str] = []

    with core.engine.begin() as db:
        if _inst_role(db, iid, uid) != "institution_admin":
            raise HTTPException(403, "Only institution admins can run bulk CSV roster imports.")

        valid_sec_ids = set(
            db.execute(select(school_sections.c.id).where(school_sections.c.institution_id == iid)).scalars().all()
        )
        for line_no, raw_row in enumerate(reader, start=2):
            row = {k.strip().lower(): (v or "").strip() for k, v in raw_row.items() if k}
            u_id = row.get("user_id", "")
            u_name = row.get("name", "")
            u_email = row.get("email", "").lower()
            u_role = row.get("role", "student").lower()
            if not u_id or not u_name or "@" not in u_email or u_role not in ("student", "teacher"):
                errors.append(f"Row {line_no}: invalid user_id/name/email/role")
                continue

            if not db.execute(select(users.c.user_id).where(users.c.user_id == u_id)).first():
                pw_h, pw_s = auth.hash_password(secrets.token_urlsafe(20))
                db.execute(
                    insert(users).values(
                        user_id=u_id, name=u_name[:80], email=u_email[:200], email_verified=0,
                        role=u_role, password_hash=pw_h, salt=pw_s, created_at=now
                    )
                )
                created_users += 1

            if not _inst_role(db, iid, u_id):
                db.execute(
                    insert(members).values(institution_id=iid, user_id=u_id, role=u_role, status="active", created_at=now)
                )
                added_members += 1

            sec_raw = row.get("section_id", "")
            if sec_raw and sec_raw.isdigit() and int(sec_raw) in valid_sec_ids and u_role == "student":
                sid = int(sec_raw)
                if not db.execute(
                    select(school_roster.c.student).where(school_roster.c.section_id == sid, school_roster.c.student == u_id)
                ).first():
                    db.execute(insert(school_roster).values(section_id=sid, student=u_id))
                    enrolled_sections += 1

    return {
        "imported": True,
        "created_users": created_users,
        "added_members": added_members,
        "enrolled_sections": enrolled_sections,
        "errors": errors,
    }


@router.post("/institutions/{iid}/plan")
def set_institution_plan(iid: int, body: InstitutionPlanIn, user: Identity):
    uid = user["user_id"]
    now = _now_iso()
    with core.engine.begin() as db:
        if _inst_role(db, iid, uid) != "institution_admin":
            raise HTTPException(403, "Only institution admins can manage institution billing plans.")
        vals = {
            "plan_tier": body.plan_tier,
            "seat_limit": body.seat_limit,
            "price_inr_per_student_year": body.price_inr_per_student_year,
            "discount_pct": body.discount_pct,
            "status": "active",
            "updated_by": uid,
            "updated_at": now,
        }
        if db.execute(select(institution_plans.c.institution_id).where(institution_plans.c.institution_id == iid)).first():
            db.execute(update(institution_plans).where(institution_plans.c.institution_id == iid).values(**vals))
        else:
            db.execute(insert(institution_plans).values(institution_id=iid, **vals))
    effective_price = round(body.price_inr_per_student_year * (100 - body.discount_pct) / 100)
    return {
        "institution_id": iid,
        **vals,
        "effective_inr_per_student_year": effective_price,
        "student_in_app_purchases": False,
    }


# ==================== 5. CHILD SAFETY CONSENT (DPDP / COPPA / AU) & ZERO-SURVEILLANCE PARENT DIGEST ====================

class SafetyConsentIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    country_code: str = Field(default="IN", pattern="^(IN|US|AU|OTHER)$")
    birth_year: StrictInt = Field(ge=1920, le=2025)
    parent_user_id: str | None = Field(default=None, max_length=150)


@router.post("/safety/consent")
def register_age_and_consent(body: SafetyConsentIn, user: Identity):
    """Evaluates DPDP (<18 IN), COPPA (<13 US), Australia (<15 AU) parental consent requirement."""
    uid = user["user_id"]
    if body.parent_user_id and body.parent_user_id.strip() == uid:
        raise HTTPException(422, "Choose a separate parent account.")
    age = _now_dt().year - body.birth_year
    threshold = CONSENT_AGE_BY_COUNTRY.get(body.country_code, 16)
    needs_parent = age < threshold
    now = _now_iso()
    vals = {
        "country_code": body.country_code,
        "birth_year": body.birth_year,
        "requires_parent_consent": 1 if needs_parent else 0,
        "consent_status": "pending" if needs_parent else "not_required",
        "consent_verified_at": None,
        "parent_user_id": body.parent_user_id.strip() if body.parent_user_id else None,
        "updated_at": now,
    }
    with core.engine.begin() as db:
        if db.execute(select(child_safety_consents.c.user_id).where(child_safety_consents.c.user_id == uid)).first():
            db.execute(update(child_safety_consents).where(child_safety_consents.c.user_id == uid).values(**vals))
        else:
            db.execute(insert(child_safety_consents).values(user_id=uid, **vals))
    return {
        "user_id": uid,
        "country_code": body.country_code,
        "legal_threshold_age": threshold,
        "requires_parent_consent": needs_parent,
        "consent_status": vals["consent_status"],
        "ads_enabled": False,
        "data_selling_enabled": False,
    }


@router.post("/safety/verify-parent/{student_id}")
def verify_parent_consent(student_id: str, user: Identity):
    """Linked parent verifies consent for their child account."""
    parent_uid = user["user_id"]
    if parent_uid == student_id or user.get("role") != "parent":
        raise HTTPException(403, "A separate parent account is required.")
    now = _now_iso()
    with core.engine.begin() as db:
        row = db.execute(select(child_safety_consents).where(child_safety_consents.c.user_id == student_id)).mappings().first()
        if not row or row["parent_user_id"] != parent_uid or not row["requires_parent_consent"]:
            raise HTTPException(403, "Only the designated parent account can verify consent for this student.")
        result = db.execute(
            update(child_safety_consents)
            .where(child_safety_consents.c.user_id == student_id,
                   child_safety_consents.c.parent_user_id == parent_uid,
                   child_safety_consents.c.updated_at == row["updated_at"])
            .values(consent_status="verified", consent_verified_at=now, updated_at=now)
        )
        if result.rowcount != 1:
            raise HTTPException(409, "Consent request changed. Refresh before verifying.")
    return {"verified": True, "student_id": student_id, "parent_user_id": parent_uid}


@router.get("/parent/weekly-digest/{student_id}")
def parent_weekly_digest_no_surveillance(student_id: str, user: Identity):
    """Weekly simple parent report ('bina jasoosi ke'): progress & pending work ONLY — ZERO private doubts or chats."""
    parent_uid = user["user_id"]
    if parent_uid == student_id or user.get("role") != "parent":
        raise HTTPException(403, "A separate parent account is required.")
    with core.engine.connect() as db:
        link = db.execute(
            select(child_safety_consents).where(
                child_safety_consents.c.user_id == student_id,
                child_safety_consents.c.parent_user_id == parent_uid,
                child_safety_consents.c.consent_status == "verified",
            )
        ).mappings().first()
        if not link:
            raise HTTPException(403, "Verified parent link required to view this student's weekly summary.")

        student_name = db.scalar(select(users.c.name).where(users.c.user_id == student_id)) or student_id
        unlocked_areas = int(
            db.scalar(
                select(func.count()).where(
                    knowledge_world_progress.c.user_id == student_id, knowledge_world_progress.c.unlocked == 1
                )
            )
            or 0
        )
        open_galti = int(
            db.scalar(
                select(func.count()).where(
                    galti_notebook.c.user_id == student_id, galti_notebook.c.mastered_independently == 0
                )
            )
            or 0
        )
        mastered_galti = int(
            db.scalar(
                select(func.count()).where(
                    galti_notebook.c.user_id == student_id, galti_notebook.c.mastered_independently == 1
                )
            )
            or 0
        )
        enrolled_sections = list(
            db.execute(select(school_roster.c.section_id).where(school_roster.c.student == student_id)).scalars().all()
        )
        assigned_count = (
            int(db.scalar(select(func.count()).where(school_tasks.c.section_id.in_(enrolled_sections))) or 0)
            if enrolled_sections
            else 0
        )
        submitted_count = int(
            db.scalar(
                select(func.count()).where(school_work.c.student == student_id, school_work.c.submitted.is_not(None))
            )
            or 0
        )

    return {
        "student_name": student_name,
        "privacy_guarantee": "Bina Jasoosi Report: Private doubts, study room chats, and peer messages are intentionally excluded.",
        "unlocked_skill_areas": unlocked_areas,
        "mistakes_conquered_independently": mastered_galti,
        "mistakes_in_revision": open_galti,
        "assignments_submitted": submitted_count,
        "assignments_pending": max(0, assigned_count - submitted_count),
    }


# ==================== 6. AI ANSWER "GALAT LAG RAHA HAI" -> TEACHER REVIEW QUEUE ====================

class AiFlagCreateIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    subject: str = Field(min_length=2, max_length=80)
    question_text: str = Field(min_length=4, max_length=2000)
    ai_response_excerpt: str = Field(min_length=4, max_length=2000)
    student_note: str = Field(min_length=4, max_length=500)


class AiFlagReviewIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    review_status: str = Field(pattern="^(confirmed_error|verified_correct)$")
    teacher_correction: str = Field(min_length=4, max_length=2000)


@router.post("/ai-flags", status_code=201)
def flag_ai_answer(body: AiFlagCreateIn, user: Identity):
    uid = user["user_id"]
    now = _now_iso()
    with core.engine.begin() as db:
        inst_ids = _user_inst_ids(db, uid)
        res = db.execute(
            insert(ai_answer_flags).values(
                reporter_user_id=uid,
                institution_id=inst_ids[0] if inst_ids else None,
                subject=body.subject,
                question_text=body.question_text,
                ai_response_excerpt=body.ai_response_excerpt,
                student_note=body.student_note,
                review_status="pending_teacher",
                created_at=now,
            )
        )
        fid = res.inserted_primary_key[0]
    return {"id": fid, "review_status": "pending_teacher", "message": "Flagged for teacher review ('Galat lag raha hai')."}


@router.post("/ai-flags/{flag_id}/review")
def review_ai_flag(flag_id: int, body: AiFlagReviewIn, user: Identity):
    uid = user["user_id"]
    if user.get("role") not in ("teacher", "institution_admin", "admin"):
        raise HTTPException(403, "Only verified teachers can review flagged AI answers.")
    now = _now_iso()
    with core.engine.begin() as db:
        row = db.execute(select(ai_answer_flags).where(ai_answer_flags.c.id == flag_id)).mappings().first()
        if not row:
            raise HTTPException(404, "Flag not found.")
        reporter = row["reporter_user_id"]
        if reporter == uid or (user.get("role") != "admin" and not any(
            _inst_role(db, iid, uid) in ("teacher", "institution_admin")
            for iid in _user_inst_ids(db, reporter)
        )):
            raise HTTPException(403, "Review requires a shared active school membership.")
        db.execute(
            update(ai_answer_flags)
            .where(ai_answer_flags.c.id == flag_id)
            .values(
                review_status=body.review_status,
                teacher_correction=body.teacher_correction,
                reviewed_by=uid,
                reviewed_at=now,
            )
        )
    return {"reviewed": True, "id": flag_id, "review_status": body.review_status}
