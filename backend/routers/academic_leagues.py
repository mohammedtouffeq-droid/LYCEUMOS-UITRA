"""
Lyceum Tier 3 — Healthy Gamification: PUBG-Style Academic Leagues & School-vs-School Weekly Challenges.

Zero click-farming: ranks increase ONLY from deduplicated verified learning events
(accepted doubts, teacher-verified answers, independent mastery retries, and passed timed exams).
"""
from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import desc, func, select

from database import core
from database.schema_core import users
from database.schema_platform import institutions
from database.tier3 import academic_xp_ledger
from deps import get_current_user
from services.academic_xp import (
    LEAGUES,
    award_verified_xp,
    current_season_week,
    get_user_verified_xp,
    resolve_league,
)

router = APIRouter(prefix="/api/leagues", tags=["academic-leagues"])
Identity = Annotated[dict, Depends(get_current_user)]


class VerifiedEventIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    event_type: str = Field(pattern="^(independent_retry_mastered|timed_exam_passed)$")
    source_key: str = Field(min_length=4, max_length=160)


@router.get("/me")
def my_league_standing(user: Identity):
    uid = user["user_id"]
    total_xp = get_user_verified_xp(uid)
    week = current_season_week()
    with core.engine.connect() as db:
        counts = dict(
            db.execute(
                select(academic_xp_ledger.c.event_type, func.count())
                .where(academic_xp_ledger.c.user_id == uid)
                .group_by(academic_xp_ledger.c.event_type)
            ).all()
        )
        weekly_xp = int(
            db.scalar(
                select(func.coalesce(func.sum(academic_xp_ledger.c.xp_awarded), 0))
                .where(academic_xp_ledger.c.user_id == uid, academic_xp_ledger.c.season_week == week)
            )
            or 0
        )
    return {
        "user_id": uid,
        "season_week": week,
        "weekly_xp": weekly_xp,
        "verified_doubt_solves": int(counts.get("doubt_accepted", 0)) + int(counts.get("doubt_teacher_verified", 0)),
        "independent_retries_mastered": int(counts.get("independent_retry_mastered", 0)),
        "timed_exams_passed": int(counts.get("timed_exam_passed", 0)),
        "tiers": LEAGUES,
        **resolve_league(total_xp),
    }


@router.post("/record-verified-event")
def record_verified_learning_event(body: VerifiedEventIn, user: Identity):
    return award_verified_xp(user["user_id"], body.event_type, body.source_key)


@router.get("/leaderboard")
def seasonal_leaderboard(user: Identity, week: str = ""):
    target_week = week.strip() or current_season_week()
    with core.engine.connect() as db:
        indiv_rows = db.execute(
            select(
                academic_xp_ledger.c.user_id,
                users.c.name,
                func.sum(academic_xp_ledger.c.xp_awarded).label("xp"),
                func.count().label("verified_events"),
            )
            .join(users, users.c.user_id == academic_xp_ledger.c.user_id)
            .where(academic_xp_ledger.c.season_week == target_week)
            .group_by(academic_xp_ledger.c.user_id, users.c.name)
            .order_by(desc("xp"))
            .limit(25)
        ).mappings().all()

        school_rows = db.execute(
            select(
                academic_xp_ledger.c.institution_id,
                institutions.c.name.label("institution_name"),
                func.sum(academic_xp_ledger.c.xp_awarded).label("total_xp"),
                func.count(func.distinct(academic_xp_ledger.c.user_id)).label("active_learners"),
            )
            .join(institutions, institutions.c.id == academic_xp_ledger.c.institution_id)
            .where(
                academic_xp_ledger.c.season_week == target_week,
                academic_xp_ledger.c.institution_id.is_not(None),
            )
            .group_by(academic_xp_ledger.c.institution_id, institutions.c.name)
            .order_by(desc("total_xp"))
            .limit(25)
        ).mappings().all()

    return {
        "season_week": target_week,
        "anti_click_farm_policy": "Only verified doubt solves, teacher badges, independent retries & passed timed exams award XP.",
        "scholars": [
            {
                "rank": idx + 1,
                "user_id": r["user_id"],
                "name": r["name"],
                "weekly_xp": int(r["xp"]),
                "verified_events": int(r["verified_events"]),
                "league": resolve_league(int(r["xp"]))["league"],
            }
            for idx, r in enumerate(indiv_rows)
        ],
        "school_challenge": [
            {
                "rank": idx + 1,
                "institution_id": int(r["institution_id"]),
                "institution_name": r["institution_name"],
                "weekly_xp": int(r["total_xp"]),
                "active_learners": int(r["active_learners"]),
            }
            for idx, r in enumerate(school_rows)
        ],
    }
