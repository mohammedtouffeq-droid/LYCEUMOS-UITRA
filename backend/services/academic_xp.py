"""
Lyceum Tier 3 — Healthy Verified Academic XP & Seasonal League Engine.

Anti-Click-Farming Guarantee:
- XP can ONLY be earned from verified academic proof events:
  * doubt_accepted (+40 XP)
  * doubt_teacher_verified (+60 XP)
  * independent_retry_mastered (+35 XP)
  * timed_exam_passed (+50 XP)
- Deduplicated by unique (user_id, source_key) in PostgreSQL so repeating or spam-clicking yields 0 XP.
"""
from __future__ import annotations

from datetime import datetime, timezone
from sqlalchemy import func, insert, select
from sqlalchemy.exc import IntegrityError

from database import core
from database.schema_platform import institution_memberships as members
from database.tier3 import academic_xp_ledger

XP_BY_EVENT: dict[str, int] = {
    "doubt_accepted": 40,
    "doubt_teacher_verified": 60,
    "independent_retry_mastered": 35,
    "timed_exam_passed": 50,
}

LEAGUES = [
    {"tier": "Bronze Scholar", "min_xp": 0, "next_xp": 250},
    {"tier": "Silver Analyst", "min_xp": 250, "next_xp": 700},
    {"tier": "Gold Strategist", "min_xp": 700, "next_xp": 1500},
    {"tier": "Platinum Mentor", "min_xp": 1500, "next_xp": 3000},
    {"tier": "Diamond Fellow", "min_xp": 3000, "next_xp": 6000},
    {"tier": "Grandmaster Polymath", "min_xp": 6000, "next_xp": None},
]


def current_season_week(now: datetime | None = None) -> str:
    dt = now or datetime.now(timezone.utc)
    iso = dt.isocalendar()
    return f"{iso.year}-W{iso.week:02d}"


def resolve_league(total_xp: int) -> dict:
    current = LEAGUES[0]
    for item in LEAGUES:
        if total_xp >= item["min_xp"]:
            current = item
    next_xp = current["next_xp"]
    pct = 100 if next_xp is None else min(100, int(((total_xp - current["min_xp"]) / max(1, next_xp - current["min_xp"])) * 100))
    return {
        "league": current["tier"],
        "total_xp": total_xp,
        "tier_min_xp": current["min_xp"],
        "next_tier_xp": next_xp,
        "progress_percent": pct,
    }


def award_verified_xp(user_id: str, event_type: str, source_key: str) -> dict:
    """Idempotently award verified XP; duplicate (user_id, source_key) returns awarded_xp=0."""
    if event_type not in XP_BY_EVENT:
        raise ValueError(f"Unsupported verified XP event type: {event_type}")
    xp_amount = XP_BY_EVENT[event_type]
    now = datetime.now(timezone.utc)
    week = current_season_week(now)

    with core.engine.begin() as db:
        inst_id = db.scalar(
            select(members.c.institution_id)
            .where(members.c.user_id == user_id, members.c.status == "active")
            .limit(1)
        )
        try:
            db.execute(
                insert(academic_xp_ledger).values(
                    user_id=user_id,
                    institution_id=inst_id,
                    event_type=event_type,
                    source_key=source_key[:160],
                    xp_awarded=xp_amount,
                    season_week=week,
                    created_at=now.isoformat(),
                )
            )
            awarded = xp_amount
            duplicate = False
        except IntegrityError:
            awarded = 0
            duplicate = True

    total = get_user_verified_xp(user_id)
    return {"awarded_xp": awarded, "duplicate": duplicate, **resolve_league(total)}


def get_user_verified_xp(user_id: str) -> int:
    with core.engine.connect() as db:
        total = db.scalar(
            select(func.coalesce(func.sum(academic_xp_ledger.c.xp_awarded), 0))
            .where(academic_xp_ledger.c.user_id == user_id)
        )
    return int(total or 0)
