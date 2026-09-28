"""Personal Learning Graph for Lyceum Phase 2.

The graph is evidence-driven and explainable. It derives learner state from
quiz answers, learning answers, revision history, profile interests and study
goals. No personality inference is performed.
"""
from __future__ import annotations
from collections import defaultdict
from datetime import datetime, timezone, date
import re
import database


def _tokens(text: str) -> set[str]:
    return set(re.findall(r"[a-zA-Z0-9]{3,}", (text or "").lower()))


def _clamp(v, lo=0.0, hi=100.0):
    return max(lo, min(hi, float(v)))


def _answer_signals(student_id: str):
    """Return normalized evidence rows across quiz and direct learning answers."""
    rows = []
    with database.engine.connect() as conn:
        from sqlalchemy import select
        # Quiz evidence with note/course metadata.
        qrows = conn.execute(
            select(
                database.attempt_answers.c.note_id,
                database.notes.c.title.label("topic"),
                database.courses.c.title.label("subject"),
                database.attempt_answers.c.is_correct,
                database.attempts.c.taken_at.label("created_at"),
            )
            .join(database.notes, database.attempt_answers.c.note_id == database.notes.c.id)
            .join(database.courses, database.notes.c.course_id == database.courses.c.id)
            .join(database.attempts, database.attempt_answers.c.attempt_id == database.attempts.c.id)
            .where(database.attempts.c.student_id == student_id)
        ).mappings().all()
        for r in qrows:
            rows.append({**dict(r), "time_spent_seconds": None, "source": "quiz"})

        # Direct learning answers may have no note_id. Keep topic-level evidence.
        arows = conn.execute(
            select(database.learning_answer_records)
            .where(database.learning_answer_records.c.student_id == student_id)
        ).mappings().all()
        for r in arows:
            note = None
            subject = ""
            if r.get("topic_id"):
                note = conn.execute(select(database.notes).where(database.notes.c.id == r["topic_id"])).mappings().first()
                if note:
                    course = conn.execute(select(database.courses).where(database.courses.c.id == note["course_id"])).mappings().first()
                    subject = course["title"] if course else ""
            rows.append({
                "note_id": r.get("topic_id"),
                "topic": r.get("topic") or "Unknown topic",
                "subject": subject,
                "is_correct": int(r.get("is_correct") or 0),
                "created_at": r.get("created_at"),
                "time_spent_seconds": r.get("time_spent_seconds"),
                "source": r.get("source") or "learning",
            })

        # Phase 3 spaced-repetition evidence is additive to the legacy learning graph.
        # Each recall becomes a real mastery signal, so a failed recall can drive
        # the existing prerequisite/repair recommendation machinery.
        try:
            from database.phase345 import review_items, review_attempts
            rrows = conn.execute(
                select(
                    review_items.c.note_id,
                    review_items.c.prompt.label("topic"),
                    review_attempts.c.correctness,
                    review_attempts.c.created_at,
                    review_attempts.c.response_seconds,
                )
                .join(review_attempts, review_attempts.c.review_item_id == review_items.c.id)
                .where(review_attempts.c.student_id == student_id)
            ).mappings().all()
            for r in rrows:
                note = None
                subject = ""
                if r.get("note_id"):
                    note = conn.execute(select(database.notes).where(database.notes.c.id == r["note_id"])).mappings().first()
                    if note:
                        course = conn.execute(select(database.courses).where(database.courses.c.id == note["course_id"])).mappings().first()
                        subject = course["title"] if course else ""
                rows.append({
                    "note_id": r.get("note_id"),
                    "topic": (note["title"] if note else (r.get("topic") or "Memory Review")),
                    "subject": subject,
                    "is_correct": int(r.get("correctness") or 0),
                    "created_at": r.get("created_at"),
                    "time_spent_seconds": r.get("response_seconds"),
                    "source": "spaced-repetition",
                })
        except Exception:
            # The graph must remain backward-compatible when Phase 3 tables are
            # unavailable during an older migration/bootstrap operation.
            pass
    return rows


def _profile_signals(student_id: str):
    interests = []
    try:
        p = database.get_advanced_profile(student_id)
        import json
        raw = p.get("learning_interests_json")
        if raw:
            interests = json.loads(raw) if isinstance(raw, str) else raw
    except Exception:
        interests = []
    goals = []
    try:
        goals = database.list_study_goals(student_id)
    except Exception:
        goals = []
    return [str(x).strip() for x in interests if str(x).strip()], goals


def build_graph(student_id: str) -> dict:
    evidence = _answer_signals(student_id)
    interests, goals = _profile_signals(student_id)

    topic_map: dict[str, dict] = {}
    note_ids = set()
    for r in evidence:
        key = int(r["note_id"]) if r.get("note_id") else f"topic:{str(r['topic']).strip().lower()}"
        note_ids.add(r.get("note_id"))
        t = topic_map.setdefault(key, {
            "id": str(key), "note_id": r.get("note_id"), "topic": r["topic"], "subject": r.get("subject") or "",
            "correct": 0, "total": 0, "recent_correct": 0, "recent_total": 0,
            "times": [], "last_seen": None,
        })
        t["correct"] += int(r.get("is_correct") or 0); t["total"] += 1
        if r.get("time_spent_seconds") is not None:
            t["times"].append(max(0, int(r["time_spent_seconds"] or 0)))
        created = r.get("created_at") or ""
        if created > (t.get("last_seen") or ""):
            t["last_seen"] = created

    # Recent evidence is the last 5 signals per topic, an interpretable trend measure.
    by_key = defaultdict(list)
    for r in evidence:
        key = int(r["note_id"]) if r.get("note_id") else f"topic:{str(r['topic']).strip().lower()}"
        by_key[key].append(r)
    for key, rs in by_key.items():
        rs = sorted(rs, key=lambda x: x.get("created_at") or "")[-5:]
        t = topic_map[key]
        t["recent_correct"] = sum(int(x.get("is_correct") or 0) for x in rs)
        t["recent_total"] = len(rs)

    # Include notes with no evidence so the graph can recommend a first step.
    with database.engine.connect() as conn:
        from sqlalchemy import select
        if note_ids or not topic_map:
            nrows = conn.execute(
                select(database.notes, database.courses.c.title.label("subject"))
                .join(database.courses, database.notes.c.course_id == database.courses.c.id)
                .order_by(database.notes.c.id.asc())
            ).mappings().all()
            # Keep the graph useful without exploding on a huge catalog.
            for r in nrows[:150]:
                if r["id"] not in note_ids:
                    topic_map.setdefault(r["id"], {
                        "id": str(r["id"]), "note_id": r["id"], "topic": r["title"], "subject": r["subject"],
                        "correct": 0, "total": 0, "recent_correct": 0, "recent_total": 0,
                        "times": [], "last_seen": None,
                    })

        # Course/notes become the learner's concept layer. Note order is used only
        # as a weak prerequisite prior; textual overlap strengthens the relation.
        note_rows = conn.execute(select(database.notes).order_by(database.notes.c.course_id, database.notes.c.id)).mappings().all()

    nodes = []
    mastered = []
    weak = []
    gaps = []
    for t in topic_map.values():
        attempts = t["total"]
        accuracy = round((t["correct"] / attempts) * 100, 1) if attempts else None
        recent_acc = round((t["recent_correct"] / t["recent_total"]) * 100, 1) if t["recent_total"] else None
        evidence_conf = round(min(1.0, attempts / 8.0) * 100, 1)
        mastery = None if accuracy is None else round(_clamp(accuracy * 0.75 + (recent_acc or accuracy) * 0.15 + evidence_conf * 0.10), 1)
        avg_time = round(sum(t["times"]) / len(t["times"]), 1) if t["times"] else None
        status = "unseen" if mastery is None else ("mastered" if mastery >= 80 else ("developing" if mastery >= 55 else "gap"))
        item = {
            "id": t["id"], "note_id": t["note_id"], "topic": t["topic"], "subject": t["subject"],
            "mastery": mastery, "accuracy": accuracy, "recent_accuracy": recent_acc,
            "attempts": attempts, "confidence": evidence_conf, "average_time_seconds": avg_time,
            "status": status, "last_seen": t["last_seen"],
        }
        nodes.append(item)
        if status == "mastered": mastered.append(item)
        elif status == "gap": weak.append(item)
        if status == "gap" and attempts > 0: gaps.append(item)

    # Interest alignment is lexical and transparent; it never infers sensitive traits.
    for n in nodes:
        hay = _tokens(f"{n['topic']} {n['subject']}")
        hits = sum(bool(hay & _tokens(i)) for i in interests)
        n["interest_alignment"] = round(min(1.0, hits / max(1, len(interests))), 2) if interests else 0.0

    nodes.sort(key=lambda x: ((x["mastery"] is not None), x["mastery"] if x["mastery"] is not None else -1, -x["attempts"]))

    edges = []
    by_note = {n["note_id"]: n for n in nodes if n["note_id"]}
    prev_by_course = {}
    for n in note_rows:
        current = by_note.get(n["id"])
        if not current: continue
        prior = prev_by_course.get(n["course_id"])
        if prior and prior["id"] != current["id"]:
            a = _tokens(str(prior.get("topic", ""))); b = _tokens(str(current.get("topic", "")))
            overlap = len(a & b) / max(1, len(a | b))
            confidence = round(min(0.95, 0.45 + overlap * 0.75), 2)
            relation = "prerequisite" if overlap >= 0.10 else "sequence"
            prior_mastery = by_note.get(prior["id"], {}).get("mastery")
            current_mastery = current.get("mastery")
            edges.append({
                "from": str(prior["id"]), "to": str(current["id"]), "relation": relation,
                "confidence": confidence, "blocking": bool((prior_mastery is not None and prior_mastery < 55) and (current_mastery is None or current_mastery < 80)),
            })
        prev_by_course[n["course_id"]] = {"id": n["id"], "topic": n["title"]}

    # Goals and interests become graph annotations, not inferred psychology.
    goal_items = [{"id": g["id"], "title": g["title"], "target_date": g["target_date"], "status": g["status"]} for g in goals]

    # Recommendations: fix blocking prerequisites first, then repair weakest topics,
    # then revisit due items, then explore interest-aligned unseen topics.
    recs = []
    seen = set()
    for e in edges:
        if e["blocking"]:
            target = by_note.get(int(e["to"]))
            source = by_note.get(int(e["from"]))
            if source and source["mastery"] is not None and source["mastery"] < 55:
                key = f"repair:{source['id']}"
                if key not in seen:
                    recs.append({"action":"repair-prerequisite","note_id":source["note_id"],"topic":source["topic"],"reason":f"{source['topic']} is blocking the next concept.","priority":100})
                    seen.add(key)
    for n in sorted(weak, key=lambda x: (x["mastery"], -x["attempts"])):
        key = f"repair:{n['id']}"
        if key not in seen:
            recs.append({"action":"repair-topic","note_id":n["note_id"],"topic":n["topic"],"reason":f"Mastery is {n['mastery']}% with {n['attempts']} attempts.","priority":90})
            seen.add(key)
    for n in sorted(nodes, key=lambda x: (-x["interest_alignment"], x["attempts"], x["topic"])):
        if n["status"] == "unseen":
            key = f"learn:{n['id']}"
            if key not in seen:
                recs.append({"action":"learn-new","note_id":n["note_id"],"topic":n["topic"],"reason":"New topic; build evidence before adaptive routing.","priority":60})
                seen.add(key)
    recs = recs[:12]

    return {
        "version": "2.0",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "nodes": nodes[:150], "edges": edges[:250],
        "weak_topics": weak[:12], "mastered_topics": list(reversed(mastered))[:12],
        "gaps": gaps[:12], "interests": interests[:20], "goals": goal_items[:20],
        "recommendations": recs,
        "learning_loop": ["learn", "practice", "detect-gap", "repair", "retest", "master"],
        "explanation": "Mastery is evidence-based. Recent performance and evidence volume adjust confidence; prerequisite links are explainable curriculum-sequence signals.",
    }
