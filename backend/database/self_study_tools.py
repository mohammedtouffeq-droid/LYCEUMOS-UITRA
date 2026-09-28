"""
database.self_study_tools
-------------------------
Self-study toolkit: manual flashcards (current, canonical implementation),
formula sheets, topic-confidence checklist, chapter progress tracker,
previous-year-question bank, custom quiz builder + timed mock tests,
mistake notebook, note tags, and the Pomodoro session log.
"""

from .core import Column, DATABASE_URL, ForeignKey, Integer, String, Table, Text, UniqueConstraint, datetime, delete, engine, insert, json, metadata, select, timedelta, timezone, update
from .schema_core import courses, enrollments, notes
from .schema_platform import _now
from .social_calls_security import pomodoro_sessions

flashcards_deck = Table(
    "flashcards_deck", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("subject", String, nullable=False),
    Column("front", Text, nullable=False),
    Column("back", Text, nullable=False),
    Column("created_at", String, nullable=False),
    # Simplified SM-2 spaced-repetition state, stored on the card itself.
    Column("ease_factor", Integer, nullable=False, server_default="250"),  # x100, e.g. 250 = 2.50
    Column("interval_days", Integer, nullable=False, server_default="0"),
    Column("reps", Integer, nullable=False, server_default="0"),
    Column("next_due", String, nullable=False),
)

formula_sheets = Table(
    "formula_sheets", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("subject", String, nullable=False),
    Column("formula", Text, nullable=False),
    Column("description", Text, nullable=True),
    Column("created_at", String, nullable=False),
)

topic_checklist = Table(
    "topic_checklist", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("subject", String, nullable=False),
    Column("topic", String, nullable=False),
    Column("confidence", Integer, nullable=False, server_default="1"),  # 1-5 self-rated
    Column("updated_at", String, nullable=False),
    UniqueConstraint("user_id", "subject", "topic", name="uq_topic_checklist_item"),
)

chapter_progress = Table(
    "chapter_progress", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("subject", String, nullable=False),
    Column("chapter", String, nullable=False),
    Column("status", String, nullable=False, server_default="not_started"),  # not_started/in_progress/done
    Column("updated_at", String, nullable=False),
    UniqueConstraint("user_id", "subject", "chapter", name="uq_chapter_progress_item"),
)

pyq_bank = Table(
    "pyq_bank", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("subject", String, nullable=False),
    Column("year", Integer, nullable=True),
    Column("topic", String, nullable=False),
    Column("question_text", Text, nullable=False),
    Column("answer_text", Text, nullable=True),
    Column("created_by", String, ForeignKey("users.user_id"), nullable=False),
    Column("created_at", String, nullable=False),
)

custom_quizzes = Table(
    "custom_quizzes", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("created_by", String, ForeignKey("users.user_id"), nullable=False),
    Column("title", String, nullable=False),
    Column("subject", String, nullable=True),
    Column("time_limit_minutes", Integer, nullable=True),  # null = untimed
    Column("created_at", String, nullable=False),
)

custom_quiz_questions = Table(
    "custom_quiz_questions", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("quiz_id", Integer, ForeignKey("custom_quizzes.id"), nullable=False),
    Column("question_text", Text, nullable=False),
    Column("options_json", Text, nullable=False),   # JSON list of option strings
    Column("correct_index", Integer, nullable=False),
    Column("order_index", Integer, nullable=False, server_default="0"),
)

custom_quiz_attempts = Table(
    "custom_quiz_attempts", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("quiz_id", Integer, ForeignKey("custom_quizzes.id"), nullable=False),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("started_at", String, nullable=False),
    Column("submitted_at", String, nullable=True),
    Column("score", Integer, nullable=True),
    Column("total", Integer, nullable=True),
    Column("answers_json", Text, nullable=True),  # JSON list of selected option indices
)

mistake_notebook = Table(
    "mistake_notebook", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("subject", String, nullable=True),
    Column("question_text", Text, nullable=False),
    Column("your_answer", Text, nullable=True),
    Column("correct_answer", Text, nullable=True),
    Column("source", String, nullable=True),  # e.g. "custom_quiz:14"
    Column("created_at", String, nullable=False),
    Column("resolved", Integer, nullable=False, server_default="0"),  # marked as "learned it"
)

note_tags = Table(
    "note_tags", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("note_id", Integer, ForeignKey("notes.id"), nullable=False),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("tag", String, nullable=False),
    UniqueConstraint("note_id", "user_id", "tag", name="uq_note_tag"),
)


# ---------------- Flashcards (manual, spaced repetition) ----------------

def create_flashcard(user_id, subject, front, back):
    now = _now()
    with engine.begin() as conn:
        r = conn.execute(insert(flashcards_deck).values(
            user_id=user_id, subject=subject, front=front, back=back,
            created_at=now, ease_factor=250, interval_days=0, reps=0, next_due=now,
        ))
        return {"id": r.inserted_primary_key[0]}

def list_flashcards(user_id, subject=None, due_only=False):
    with engine.connect() as conn:
        q = select(flashcards_deck).where(flashcards_deck.c.user_id == user_id)
        if subject:
            q = q.where(flashcards_deck.c.subject == subject)
        if due_only:
            q = q.where(flashcards_deck.c.next_due <= _now())
        rows = conn.execute(q.order_by(flashcards_deck.c.next_due)).mappings().all()
        return [dict(r) for r in rows]

def delete_flashcard(user_id, card_id):
    with engine.begin() as conn:
        conn.execute(delete(flashcards_deck).where(
            flashcards_deck.c.id == card_id, flashcards_deck.c.user_id == user_id,
        ))

def review_flashcard(user_id, card_id, quality):
    """quality: 0-5 (SM-2 self-grade — 0/1 = forgot, 5 = perfect recall).
    Simplified SM-2 algorithm — pure arithmetic, no AI/API call involved."""
    with engine.begin() as conn:
        row = conn.execute(select(flashcards_deck).where(
            flashcards_deck.c.id == card_id, flashcards_deck.c.user_id == user_id,
        )).mappings().first()
        if not row:
            return None
        ef = row["ease_factor"]
        reps = row["reps"]
        interval = row["interval_days"]
        if quality < 3:
            reps = 0
            interval = 1
        else:
            reps += 1
            if reps == 1:
                interval = 1
            elif reps == 2:
                interval = 6
            else:
                interval = round(interval * (ef / 100))
            ef = ef + (10 - (5 - quality) * (8 + (5 - quality) * 2))
            ef = max(130, ef)  # ease factor floor of 1.30
        from datetime import timedelta
        next_due = (datetime.now(timezone.utc) + timedelta(days=interval)).isoformat()
        conn.execute(update(flashcards_deck).where(flashcards_deck.c.id == card_id).values(
            ease_factor=ef, interval_days=interval, reps=reps, next_due=next_due,
        ))
        return {"id": card_id, "interval_days": interval, "next_due": next_due, "reps": reps}


# ---------------- Formula sheets ----------------

def add_formula(user_id, subject, formula, description=None):
    with engine.begin() as conn:
        r = conn.execute(insert(formula_sheets).values(
            user_id=user_id, subject=subject, formula=formula, description=description, created_at=_now(),
        ))
        return {"id": r.inserted_primary_key[0]}

def list_formulas(user_id, subject=None, q=None):
    with engine.connect() as conn:
        query = select(formula_sheets).where(formula_sheets.c.user_id == user_id)
        if subject:
            query = query.where(formula_sheets.c.subject == subject)
        if q:
            like = f"%{q}%"
            query = query.where(formula_sheets.c.formula.ilike(like) if not DATABASE_URL.startswith("sqlite") else formula_sheets.c.formula.like(like))
        rows = conn.execute(query.order_by(formula_sheets.c.subject)).mappings().all()
        return [dict(r) for r in rows]

def delete_formula(user_id, formula_id):
    with engine.begin() as conn:
        conn.execute(delete(formula_sheets).where(
            formula_sheets.c.id == formula_id, formula_sheets.c.user_id == user_id,
        ))


# ---------------- Topic checklist (self-rated confidence) ----------------

def set_topic_confidence(user_id, subject, topic, confidence):
    confidence = max(1, min(5, int(confidence)))
    now = _now()
    with engine.begin() as conn:
        existing = conn.execute(select(topic_checklist.c.id).where(
            topic_checklist.c.user_id == user_id, topic_checklist.c.subject == subject,
            topic_checklist.c.topic == topic,
        )).first()
        if existing:
            conn.execute(update(topic_checklist).where(topic_checklist.c.id == existing[0]).values(
                confidence=confidence, updated_at=now,
            ))
            return {"id": existing[0], "confidence": confidence}
        r = conn.execute(insert(topic_checklist).values(
            user_id=user_id, subject=subject, topic=topic, confidence=confidence, updated_at=now,
        ))
        return {"id": r.inserted_primary_key[0], "confidence": confidence}

def list_topic_checklist(user_id, subject=None):
    with engine.connect() as conn:
        q = select(topic_checklist).where(topic_checklist.c.user_id == user_id)
        if subject:
            q = q.where(topic_checklist.c.subject == subject)
        rows = conn.execute(q.order_by(topic_checklist.c.subject, topic_checklist.c.confidence)).mappings().all()
        return [dict(r) for r in rows]


# ---------------- Chapter-wise progress tracker ----------------

def set_chapter_status(user_id, subject, chapter, status):
    if status not in ("not_started", "in_progress", "done"):
        raise ValueError("status must be not_started, in_progress, or done")
    now = _now()
    with engine.begin() as conn:
        existing = conn.execute(select(chapter_progress.c.id).where(
            chapter_progress.c.user_id == user_id, chapter_progress.c.subject == subject,
            chapter_progress.c.chapter == chapter,
        )).first()
        if existing:
            conn.execute(update(chapter_progress).where(chapter_progress.c.id == existing[0]).values(
                status=status, updated_at=now,
            ))
            return {"id": existing[0], "status": status}
        r = conn.execute(insert(chapter_progress).values(
            user_id=user_id, subject=subject, chapter=chapter, status=status, updated_at=now,
        ))
        return {"id": r.inserted_primary_key[0], "status": status}

def list_chapter_progress(user_id, subject=None):
    with engine.connect() as conn:
        q = select(chapter_progress).where(chapter_progress.c.user_id == user_id)
        if subject:
            q = q.where(chapter_progress.c.subject == subject)
        rows = conn.execute(q.order_by(chapter_progress.c.subject)).mappings().all()
        out = [dict(r) for r in rows]
        total = len(out)
        done = sum(1 for r in out if r["status"] == "done")
        return {"items": out, "total": total, "done": done, "percent": round(100 * done / total) if total else 0}


# ---------------- Previous-year-question bank (searchable) ----------------

def add_pyq(created_by, subject, topic, question_text, answer_text=None, year=None):
    with engine.begin() as conn:
        r = conn.execute(insert(pyq_bank).values(
            subject=subject, year=year, topic=topic, question_text=question_text,
            answer_text=answer_text, created_by=created_by, created_at=_now(),
        ))
        return {"id": r.inserted_primary_key[0]}

def search_pyq(q="", subject=None, topic=None, limit=30):
    with engine.connect() as conn:
        query = select(pyq_bank)
        if subject:
            query = query.where(pyq_bank.c.subject == subject)
        if topic:
            query = query.where(pyq_bank.c.topic == topic)
        if q:
            like = f"%{q}%"
            like_col = pyq_bank.c.question_text.ilike(like) if not DATABASE_URL.startswith("sqlite") else pyq_bank.c.question_text.like(like)
            query = query.where(like_col)
        rows = conn.execute(query.order_by(pyq_bank.c.year.desc()).limit(limit)).mappings().all()
        return [dict(r) for r in rows]


# ---------------- Custom quiz builder + timed mock tests ----------------

def create_custom_quiz(created_by, title, subject, time_limit_minutes, questions):
    """questions: list of {question_text, options: [...], correct_index}"""
    now = _now()
    with engine.begin() as conn:
        r = conn.execute(insert(custom_quizzes).values(
            created_by=created_by, title=title, subject=subject,
            time_limit_minutes=time_limit_minutes, created_at=now,
        ))
        quiz_id = r.inserted_primary_key[0]
        for i, q in enumerate(questions):
            conn.execute(insert(custom_quiz_questions).values(
                quiz_id=quiz_id, question_text=q["question_text"],
                options_json=json.dumps(q["options"]), correct_index=q["correct_index"],
                order_index=i,
            ))
        return {"id": quiz_id}

def get_custom_quiz(quiz_id, include_answers=False):
    with engine.connect() as conn:
        quiz = conn.execute(select(custom_quizzes).where(custom_quizzes.c.id == quiz_id)).mappings().first()
        if not quiz:
            return None
        qs = conn.execute(select(custom_quiz_questions).where(
            custom_quiz_questions.c.quiz_id == quiz_id,
        ).order_by(custom_quiz_questions.c.order_index)).mappings().all()
        out_qs = []
        for q in qs:
            item = {"id": q["id"], "question_text": q["question_text"], "options": json.loads(q["options_json"])}
            if include_answers:
                item["correct_index"] = q["correct_index"]
            out_qs.append(item)
        return {**dict(quiz), "questions": out_qs}

def list_custom_quizzes(subject=None, created_by=None, limit=30):
    with engine.connect() as conn:
        q = select(custom_quizzes)
        if subject:
            q = q.where(custom_quizzes.c.subject == subject)
        if created_by:
            q = q.where(custom_quizzes.c.created_by == created_by)
        rows = conn.execute(q.order_by(custom_quizzes.c.created_at.desc()).limit(limit)).mappings().all()
        return [dict(r) for r in rows]

def start_custom_quiz_attempt(quiz_id, user_id):
    with engine.begin() as conn:
        r = conn.execute(insert(custom_quiz_attempts).values(
            quiz_id=quiz_id, user_id=user_id, started_at=_now(),
        ))
        return {"attempt_id": r.inserted_primary_key[0]}

def submit_custom_quiz_attempt(attempt_id, user_id, answers):
    """answers: list of selected option indices, same order as questions.
    Auto-scores by comparing to correct_index, and drops any wrong answers
    straight into the mistake notebook — this is what wires feature #10
    (mistake notebook) onto feature #8/#9 (quiz builder / mock test)."""
    with engine.begin() as conn:
        attempt = conn.execute(select(custom_quiz_attempts).where(
            custom_quiz_attempts.c.id == attempt_id, custom_quiz_attempts.c.user_id == user_id,
        )).mappings().first()
        if not attempt:
            return None
        quiz = conn.execute(select(custom_quizzes).where(custom_quizzes.c.id == attempt["quiz_id"])).mappings().first()
        qs = conn.execute(select(custom_quiz_questions).where(
            custom_quiz_questions.c.quiz_id == attempt["quiz_id"],
        ).order_by(custom_quiz_questions.c.order_index)).mappings().all()

        score = 0
        for i, q in enumerate(qs):
            given = answers[i] if i < len(answers) else None
            if given == q["correct_index"]:
                score += 1
            else:
                options = json.loads(q["options_json"])
                conn.execute(insert(mistake_notebook).values(
                    user_id=user_id, subject=quiz["subject"] if quiz else None,
                    question_text=q["question_text"],
                    your_answer=(options[given] if given is not None and 0 <= given < len(options) else "(no answer)"),
                    correct_answer=options[q["correct_index"]],
                    source=f"custom_quiz:{attempt['quiz_id']}", created_at=_now(), resolved=0,
                ))
        conn.execute(update(custom_quiz_attempts).where(custom_quiz_attempts.c.id == attempt_id).values(
            submitted_at=_now(), score=score, total=len(qs), answers_json=json.dumps(answers),
        ))
        return {"attempt_id": attempt_id, "score": score, "total": len(qs)}


# ---------------- Mistake notebook ----------------

def list_mistakes(user_id, subject=None, resolved=None, limit=50):
    with engine.connect() as conn:
        q = select(mistake_notebook).where(mistake_notebook.c.user_id == user_id)
        if subject:
            q = q.where(mistake_notebook.c.subject == subject)
        if resolved is not None:
            q = q.where(mistake_notebook.c.resolved == (1 if resolved else 0))
        rows = conn.execute(q.order_by(mistake_notebook.c.created_at.desc()).limit(limit)).mappings().all()
        return [dict(r) for r in rows]

def add_mistake(user_id, question_text, your_answer=None, correct_answer=None, subject=None, source="manual"):
    with engine.begin() as conn:
        r = conn.execute(insert(mistake_notebook).values(
            user_id=user_id, subject=subject, question_text=question_text,
            your_answer=your_answer, correct_answer=correct_answer, source=source,
            created_at=_now(), resolved=0,
        ))
        return {"id": r.inserted_primary_key[0]}

def resolve_mistake(user_id, mistake_id, resolved=True):
    with engine.begin() as conn:
        conn.execute(update(mistake_notebook).where(
            mistake_notebook.c.id == mistake_id, mistake_notebook.c.user_id == user_id,
        ).values(resolved=1 if resolved else 0))


# ---------------- Note tags (typed-notes organizer) ----------------

def tag_note(user_id, note_id, tag):
    with engine.begin() as conn:
        try:
            conn.execute(insert(note_tags).values(note_id=note_id, user_id=user_id, tag=tag.strip().lower()))
        except Exception:
            pass  # tag already exists — fine, idempotent

def untag_note(user_id, note_id, tag):
    with engine.begin() as conn:
        conn.execute(delete(note_tags).where(
            note_tags.c.note_id == note_id, note_tags.c.user_id == user_id, note_tags.c.tag == tag.strip().lower(),
        ))

def search_notes_by_tag_or_text(user_id, q=""):
    """Typed-notes organizer: search the student's own notes by title/content
    text or by tag, across every course they're enrolled in."""
    with engine.connect() as conn:
        tagged_note_ids = {r[0] for r in conn.execute(
            select(note_tags.c.note_id).where(note_tags.c.user_id == user_id, note_tags.c.tag == q.strip().lower())
        ).all()} if q else set()

        base = (
            select(notes.c.id, notes.c.title, notes.c.content, notes.c.course_id, notes.c.created_at, courses.c.title.label("course_title"), courses.c.subject)
            .select_from(notes.join(courses, notes.c.course_id == courses.c.id))
            .join(enrollments, enrollments.c.course_id == notes.c.course_id)
            .where(enrollments.c.student_id == user_id, enrollments.c.status == "active")
        )
        if q:
            like = f"%{q}%"
            like_cond = notes.c.title.ilike(like) if not DATABASE_URL.startswith("sqlite") else notes.c.title.like(like)
            base = base.where(like_cond | notes.c.id.in_(tagged_note_ids) if tagged_note_ids else like_cond)
        rows = conn.execute(base.order_by(notes.c.created_at.desc()).limit(50)).mappings().all()
        out = []
        for r in rows:
            tags = [t[0] for t in conn.execute(select(note_tags.c.tag).where(note_tags.c.note_id == r["id"], note_tags.c.user_id == user_id)).all()]
            out.append({**dict(r), "tags": tags})
        return out


# ---------------- Pomodoro session log (reads the existing table) ----------------

def list_pomodoro_sessions(user_id, limit=30):
    with engine.connect() as conn:
        rows = conn.execute(
            select(pomodoro_sessions).where(pomodoro_sessions.c.user_id == user_id)
            .order_by(pomodoro_sessions.c.id.desc()).limit(limit)
        ).mappings().all()
        return [dict(r) for r in rows]

# [V21] Level G public API gateway persistence.
