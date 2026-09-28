"""
database.gamification
---------------------
[V4] XP, levels, streaks, badges, and the teacher class-insights dashboard.
"""

from .core import date, datetime, engine, func, insert, select, timedelta, timezone, update
from .lms_core import get_topic_analytics
from .schema_core import attempt_answers, attempts, badges, courses, notes, users, xp_table

# ---------------- [V4] Gamification ----------------

XP_BADGE_RULES = {
    "first_quiz": lambda ctx: ctx["quiz_count"] == 1,
    "high_scorer": lambda ctx: ctx.get("last_accuracy", 0) >= 90,
    "streak_3": lambda ctx: ctx["current_streak"] == 3,
    "streak_7": lambda ctx: ctx["current_streak"] == 7,
    "century_xp": lambda ctx: ctx["total_xp"] >= 100,
    "topic_master": lambda ctx: ctx.get("has_strong_topic", False),
}

BADGE_LABELS = {
    "first_quiz": ("🎯", "First Quiz Completed"),
    "high_scorer": ("🌟", "Scored 90%+ on a quiz"),
    "streak_3": ("🔥", "3-Day Streak"),
    "streak_7": ("🔥🔥", "7-Day Streak"),
    "century_xp": ("💯", "Earned 100 XP"),
    "topic_master": ("🏆", "Mastered a Topic"),
}


def _get_or_create_xp_row(conn, user_id):
    row = conn.execute(select(xp_table).where(xp_table.c.user_id == user_id)).mappings().first()
    if row:
        return dict(row)
    conn.execute(insert(xp_table).values(user_id=user_id, total_xp=0, current_streak=0, longest_streak=0))
    return {"user_id": user_id, "total_xp": 0, "current_streak": 0, "longest_streak": 0, "last_activity_date": None}


def _award_badges(conn, user_id, ctx):
    existing = {r["badge_code"] for r in conn.execute(
        select(badges.c.badge_code).where(badges.c.user_id == user_id)
    ).mappings().all()}
    newly_awarded = []
    for code, rule in XP_BADGE_RULES.items():
        if code not in existing and rule(ctx):
            conn.execute(insert(badges).values(user_id=user_id, badge_code=code, awarded_at=datetime.now(timezone.utc).isoformat()))
            newly_awarded.append(code)
    return newly_awarded


def award_quiz_xp(student_id, score, total):
    """
    Called after every quiz submission. Awards XP, updates the daily streak,
    and checks for newly-earned badges — feature #9 (Gamification).
    """
    accuracy = round(100 * score / total) if total else 0
    xp_gained = 5 + round(15 * score / total) if total else 5
    today = date.today()

    with engine.begin() as conn:
        row = _get_or_create_xp_row(conn, student_id)

        last_date = date.fromisoformat(row["last_activity_date"]) if row["last_activity_date"] else None
        if last_date == today:
            new_streak = row["current_streak"] or 1
        elif last_date == today - timedelta(days=1):
            new_streak = (row["current_streak"] or 0) + 1
        else:
            new_streak = 1

        new_total_xp = row["total_xp"] + xp_gained
        new_longest = max(row["longest_streak"], new_streak)

        conn.execute(
            update(xp_table).where(xp_table.c.user_id == student_id).values(
                total_xp=new_total_xp, current_streak=new_streak,
                longest_streak=new_longest, last_activity_date=today.isoformat()
            )
        )

        quiz_count = conn.execute(
            select(func.count()).select_from(attempts).where(attempts.c.student_id == student_id)
        ).scalar()
        has_strong_topic = any(t["level"] == "strong" for t in get_topic_analytics(student_id)["topics"])

        ctx = {
            "quiz_count": quiz_count, "last_accuracy": accuracy, "current_streak": new_streak,
            "total_xp": new_total_xp, "has_strong_topic": has_strong_topic,
        }
        new_badges = _award_badges(conn, student_id, ctx)

    return {"xp_gained": xp_gained, "total_xp": new_total_xp, "current_streak": new_streak, "new_badges": new_badges}


def award_activity_xp(user_id, xp, activity="activity"):
    """Award XP for any verified learning activity while preserving the canonical XP/streak model."""
    xp = max(0, min(int(xp), 500))
    today = date.today()
    with engine.begin() as conn:
        row = _get_or_create_xp_row(conn, user_id)
        last_date = date.fromisoformat(row["last_activity_date"]) if row["last_activity_date"] else None
        if last_date == today:
            streak = row["current_streak"] or 1
        elif last_date == today - timedelta(days=1):
            streak = (row["current_streak"] or 0) + 1
        else:
            streak = 1
        total = int(row["total_xp"]) + xp
        longest = max(int(row["longest_streak"]), streak)
        conn.execute(update(xp_table).where(xp_table.c.user_id == user_id).values(
            total_xp=total, current_streak=streak, longest_streak=longest, last_activity_date=today.isoformat()
        ))
    return {"xp_gained": xp, "total_xp": total, "level": total // 100 + 1, "current_streak": streak, "activity": activity}


def get_gamification(user_id):
    with engine.begin() as conn:
        row = _get_or_create_xp_row(conn, user_id)
        badge_rows = conn.execute(
            select(badges).where(badges.c.user_id == user_id).order_by(badges.c.id.desc())
        ).mappings().all()
    level = row["total_xp"] // 100 + 1
    badge_list = [{"code": b["badge_code"], "emoji": BADGE_LABELS[b["badge_code"]][0],
                   "label": BADGE_LABELS[b["badge_code"]][1], "awarded_at": b["awarded_at"]} for b in badge_rows]
    return {
        "total_xp": row["total_xp"], "level": level, "current_streak": row["current_streak"],
        "longest_streak": row["longest_streak"], "badges": badge_list,
    }


def get_leaderboard(limit=10):
    with engine.connect() as conn:
        rows = conn.execute(
            select(xp_table.c.user_id, xp_table.c.total_xp, xp_table.c.current_streak, users.c.name)
            .join(users, xp_table.c.user_id == users.c.user_id)
            .where(users.c.role == "student")
            .order_by(xp_table.c.total_xp.desc())
            .limit(limit)
        ).mappings().all()
        return [{"name": r["name"], "total_xp": r["total_xp"], "current_streak": r["current_streak"]} for r in rows]


# ---------------- [V4] Teacher Class Insights ----------------

def get_teacher_dashboard(teacher_id):
    """
    Per-topic class averages, plus a list of students who are struggling
    (below 50% average) across this teacher's content — feature #10.
    """
    with engine.connect() as conn:
        rows = conn.execute(
            select(
                attempt_answers.c.is_correct,
                attempts.c.student_id,
                users.c.name.label("student_name"),
                notes.c.id.label("note_id"),
                notes.c.title.label("topic"),
                courses.c.title.label("subject"),
            )
            .join(notes, attempt_answers.c.note_id == notes.c.id)
            .join(courses, notes.c.course_id == courses.c.id)
            .join(attempts, attempt_answers.c.attempt_id == attempts.c.id)
            .join(users, attempts.c.student_id == users.c.user_id)
            .where(courses.c.teacher_id == teacher_id)
        ).mappings().all()

    topic_stats = {}
    student_stats = {}
    for r in rows:
        t = topic_stats.setdefault(r["note_id"], {"topic": r["topic"], "subject": r["subject"], "correct": 0, "total": 0})
        t["correct"] += r["is_correct"]; t["total"] += 1

        s = student_stats.setdefault(r["student_id"], {"name": r["student_name"], "correct": 0, "total": 0})
        s["correct"] += r["is_correct"]; s["total"] += 1

    def pct(v):
        return round(100 * v["correct"] / v["total"]) if v["total"] else 0

    topics_out = sorted(
        [{"topic": v["topic"], "subject": v["subject"], "accuracy": pct(v), "attempts": v["total"]} for v in topic_stats.values()],
        key=lambda x: x["accuracy"]
    )
    students_out = sorted(
        [{"student_id": k, "name": v["name"], "accuracy": pct(v), "attempts": v["total"]} for k, v in student_stats.items()],
        key=lambda x: x["accuracy"]
    )
    struggling_students = [s for s in students_out if s["accuracy"] < 50]

    return {"topics": topics_out, "students": students_out, "struggling_students": struggling_students}


