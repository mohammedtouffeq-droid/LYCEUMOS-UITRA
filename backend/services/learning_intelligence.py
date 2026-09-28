"""EduCore V7 — Unified Learning Intelligence foundation.

Rule-based, deterministic foundation for recommendations, knowledge mapping,
learning events, universal search, and learner preferences. It deliberately
uses no extra runtime dependency so V1-V6 remain portable.
"""
from datetime import datetime, timezone, date
from collections import defaultdict
import re


def normalize(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").strip()).lower()


def tokenize(text: str):
    return set(re.findall(r"[a-zA-Z0-9]{3,}", normalize(text)))


def overlap(a: str, b: str) -> float:
    ta, tb = tokenize(a), tokenize(b)
    if not ta or not tb:
        return 0.0
    return len(ta & tb) / max(1, len(ta | tb))


def build_recommendations(db, student_id: str, limit: int = 8):
    """Rank available learning actions from multiple evidence sources."""
    analytics = db.get_topic_analytics(student_id)
    revisions = db.get_due_revisions(student_id)
    mastery = db.get_mastery_map(student_id)
    goals = db.list_study_goals(student_id)

    items = []
    seen = set()
    for bucket, priority, reason in [
        (revisions.get("due_today", []), 100, "Due for revision today"),
        (revisions.get("due_tomorrow", []), 80, "Revision is due tomorrow"),
        (revisions.get("upcoming", []), 50, "Upcoming revision"),
    ]:
        for r in bucket:
            key = f"rev:{r['note_id']}"
            if key not in seen:
                items.append({"type":"revision", "note_id":r["note_id"], "title":f"Revise {r['topic']}", "priority":priority, "reason":reason})
                seen.add(key)

    for t in analytics.get("topics", []):
        if t.get("level") == "weak":
            key = f"practice:{t['note_id']}"
            if key not in seen:
                items.append({"type":"practice", "note_id":t["note_id"], "title":f"Practice {t['topic']}", "priority":90, "reason":f"Current accuracy is {t['accuracy']}%"})
                seen.add(key)

    for m in mastery:
        if m.get("priority") == "high":
            key = f"mastery:{m['note_id']}"
            if key not in seen:
                items.append({"type":"mastery", "note_id":m["note_id"], "title":f"Strengthen {m['topic']}", "priority":85, "reason":f"Mastery is {m['mastery']}%"})
                seen.add(key)

    active_goals = [g for g in goals if g.get("status") == "active"]
    if active_goals:
        items.append({"type":"goal", "goal_id":active_goals[0]["id"], "title":f"Work toward: {active_goals[0]['title']}", "priority":70, "reason":f"Target date: {active_goals[0]['target_date']}"})

    if not items:
        items.append({"type":"explore", "title":"Start a lesson or quiz", "priority":30, "reason":"Build learning evidence so EduCore can personalize your next steps"})

    items.sort(key=lambda x: (-x["priority"], x["title"]))
    return {"generated_at": datetime.now(timezone.utc).isoformat(), "tasks": items[:limit]}
