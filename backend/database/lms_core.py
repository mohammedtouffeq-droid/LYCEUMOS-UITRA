"""
database.lms_core
-----------------
Core day-one LMS surface: user/course/note CRUD, quiz generation & grading,
attempts, topic analytics, AI tutor chat history, spaced-repetition
scheduling, and (legacy) flashcard helpers superseded in self_study_tools.
"""

from .core import date, datetime, engine, insert, select, timedelta, timezone, update
from .schema_core import attempt_answers, attempts, courses, flashcards, notes, questions, quizzes, revision_schedule, tutor_messages, users

# ---------------- Users ----------------

def create_user(user_id, name, role, password_hash, salt, email=None):
    try:
        with engine.begin() as conn:
            conn.execute(insert(users).values(
                user_id=user_id, email=email, name=name, role=role,
                password_hash=password_hash, salt=salt,
                created_at=datetime.now(timezone.utc).isoformat()
            ))
        return True
    except Exception:
        return False


def get_user_auth(identifier):
    from sqlalchemy import or_
    clean = str(identifier).strip()
    if clean.startswith('@'):
        clean = clean[1:]
    with engine.connect() as conn:
        row = conn.execute(
            select(users).where(or_(users.c.user_id == clean, users.c.email == clean))
        ).mappings().first()
        return dict(row) if row else None


def get_user(identifier):
    from sqlalchemy import or_
    clean = str(identifier).strip()
    if clean.startswith('@'):
        clean = clean[1:]
    with engine.connect() as conn:
        row = conn.execute(
            select(users.c.user_id, users.c.name, users.c.role).where(
                or_(users.c.user_id == clean, users.c.email == clean)
            )
        ).mappings().first()
        return dict(row) if row else None


# ---------------- Courses ----------------

def create_course(teacher_id, title, subject):
    with engine.begin() as conn:
        result = conn.execute(insert(courses).values(
            teacher_id=teacher_id, title=title, subject=subject,
            created_at=datetime.now(timezone.utc).isoformat()
        ))
        return result.inserted_primary_key[0]


def list_curriculum_packs():
    """Return versioned curriculum packs from the curriculum engine when available."""
    try:
        from curriculum_engine import list_packs
        return list_packs()
    except Exception:
        return []


def list_courses():
    with engine.connect() as conn:
        rows = conn.execute(select(courses)).mappings().all()
        return [dict(r) for r in rows]


def get_course(course_id):
    with engine.connect() as conn:
        row = conn.execute(select(courses).where(courses.c.id == course_id)).mappings().first()
        return dict(row) if row else None


def teacher_owns_course(teacher_id, course_id):
    with engine.connect() as conn:
        return conn.execute(
            select(courses.c.id).where(
                courses.c.id == course_id, courses.c.teacher_id == teacher_id
            )
        ).first() is not None


def teacher_owns_note(teacher_id, note_id):
    with engine.connect() as conn:
        return conn.execute(
            select(notes.c.id)
            .join(courses, notes.c.course_id == courses.c.id)
            .where(notes.c.id == note_id, courses.c.teacher_id == teacher_id)
        ).first() is not None


def teacher_owns_quiz(teacher_id, quiz_id):
    with engine.connect() as conn:
        return conn.execute(
            select(quizzes.c.id)
            .join(notes, quizzes.c.note_id == notes.c.id)
            .join(courses, notes.c.course_id == courses.c.id)
            .where(quizzes.c.id == quiz_id, courses.c.teacher_id == teacher_id)
        ).first() is not None


# ---------------- Notes ----------------

def add_note(course_id, title, content):
    with engine.begin() as conn:
        result = conn.execute(insert(notes).values(
            course_id=course_id, title=title, content=content,
            created_at=datetime.now(timezone.utc).isoformat()
        ))
        return result.inserted_primary_key[0]


def list_notes(course_id):
    with engine.connect() as conn:
        rows = conn.execute(select(notes).where(notes.c.course_id == course_id)).mappings().all()
        return [dict(r) for r in rows]


def get_note(note_id):
    with engine.connect() as conn:
        row = conn.execute(select(notes).where(notes.c.id == note_id)).mappings().first()
        return dict(row) if row else None


# ---------------- Quizzes / Questions ----------------

def create_quiz(note_id, title, question_list, difficulty="medium"):
    """Create a quiz only from structurally valid MCQs."""
    if difficulty not in ("easy", "medium", "hard"):
        raise ValueError("Invalid difficulty")
    if not question_list or len(question_list) > 20:
        raise ValueError("Quiz must contain between 1 and 20 questions")
    required = ("question_text", "option_a", "option_b", "option_c", "option_d", "correct_option")
    clean_questions = []
    for q in question_list:
        if not isinstance(q, dict) or any(not isinstance(q.get(k), str) or not q[k].strip() for k in required):
            raise ValueError("Invalid quiz question")
        correct = q["correct_option"].strip().upper()
        if correct not in {"A", "B", "C", "D"}:
            raise ValueError("Invalid correct option")
        clean_questions.append({
            "question_text": q["question_text"].strip(),
            "option_a": q["option_a"].strip(), "option_b": q["option_b"].strip(),
            "option_c": q["option_c"].strip(), "option_d": q["option_d"].strip(),
            "correct_option": correct, "explanation": str(q.get("explanation", "")).strip(),
        })
    with engine.begin() as conn:
        result = conn.execute(insert(quizzes).values(
            note_id=note_id, title=title, difficulty=difficulty,
            created_at=datetime.now(timezone.utc).isoformat()
        ))
        quiz_id = result.inserted_primary_key[0]

        conn.execute(insert(questions), [
            {
                "quiz_id": quiz_id,
                "question_text": q["question_text"],
                "option_a": q["option_a"],
                "option_b": q["option_b"],
                "option_c": q["option_c"],
                "option_d": q["option_d"],
                "correct_option": q["correct_option"],
                "explanation": q["explanation"],
            }
            for q in clean_questions
        ])
        return quiz_id


def get_quiz_with_questions(quiz_id, include_answers=False):
    with engine.connect() as conn:
        quiz = conn.execute(select(quizzes).where(quizzes.c.id == quiz_id)).mappings().first()
        if not quiz:
            return None
        q_rows = conn.execute(select(questions).where(questions.c.quiz_id == quiz_id)).mappings().all()

        q_list = []
        for q in q_rows:
            item = {
                "id": q["id"],
                "question_text": q["question_text"],
                "option_a": q["option_a"],
                "option_b": q["option_b"],
                "option_c": q["option_c"],
                "option_d": q["option_d"],
            }
            if include_answers:
                item["correct_option"] = q["correct_option"]
                item["explanation"] = q["explanation"]
            q_list.append(item)

        return {"id": quiz["id"], "title": quiz["title"], "note_id": quiz["note_id"], "questions": q_list}


def list_quizzes_for_note(note_id):
    with engine.connect() as conn:
        rows = conn.execute(select(quizzes).where(quizzes.c.note_id == note_id)).mappings().all()
        return [dict(r) for r in rows]


# ---------------- Attempts / Results ----------------

def save_attempt(student_id, quiz_id, score, total, per_question_results=None):
    """
    per_question_results = list of {"question_id": int, "note_id": int, "is_correct": bool}
    [V2] Also saves per-question rows so analytics can compute weak/strong topics.
    """
    with engine.begin() as conn:
        result = conn.execute(insert(attempts).values(
            student_id=student_id, quiz_id=quiz_id, score=score, total=total,
            taken_at=datetime.now(timezone.utc).isoformat()
        ))
        attempt_id = result.inserted_primary_key[0]

        if per_question_results:
            conn.execute(insert(attempt_answers), [
                {
                    "attempt_id": attempt_id,
                    "question_id": r["question_id"],
                    "note_id": r["note_id"],
                    "is_correct": 1 if r["is_correct"] else 0,
                }
                for r in per_question_results
            ])
        return attempt_id


def get_student_attempts(student_id):
    with engine.connect() as conn:
        rows = conn.execute(
            select(attempts, quizzes.c.title, quizzes.c.difficulty)
            .join(quizzes, attempts.c.quiz_id == quizzes.c.id)
            .where(attempts.c.student_id == student_id)
            .order_by(attempts.c.id.desc())
        ).mappings().all()
        return [dict(r) for r in rows]


# ---------------- [V2] Analytics ----------------

def get_topic_analytics(student_id):
    """
    Groups every answered question by its note (topic), and by the note's
    course (subject), to find strong/weak areas — feature #6 from the roadmap.
    Returns: {"subjects": [...], "topics": [...]}
    """
    with engine.connect() as conn:
        rows = conn.execute(
            select(
                attempt_answers.c.is_correct,
                notes.c.id.label("note_id"),
                notes.c.title.label("topic"),
                courses.c.id.label("course_id"),
                courses.c.title.label("subject"),
            )
            .join(notes, attempt_answers.c.note_id == notes.c.id)
            .join(courses, notes.c.course_id == courses.c.id)
            .join(attempts, attempt_answers.c.attempt_id == attempts.c.id)
            .where(attempts.c.student_id == student_id)
        ).mappings().all()

    topic_stats = {}
    subject_stats = {}
    for r in rows:
        t = topic_stats.setdefault(
            r["note_id"],
            {"note_id": r["note_id"], "topic": r["topic"], "subject": r["subject"], "correct": 0, "total": 0},
        )
        t["correct"] += int(r["is_correct"])
        t["total"] += 1

        s = subject_stats.setdefault(
            r["course_id"],
            {"course_id": r["course_id"], "subject": r["subject"], "correct": 0, "total": 0},
        )
        s["correct"] += int(r["is_correct"])
        s["total"] += 1

    def finalize(stats_dict):
        out = []
        for v in stats_dict.values():
            pct = round(100 * v["correct"] / v["total"]) if v["total"] else 0
            level = "weak" if pct < 50 else ("average" if pct < 75 else "strong")
            out.append({**v, "accuracy": pct, "level": level})
        return sorted(out, key=lambda x: x["accuracy"])

    return {"subjects": finalize(subject_stats), "topics": finalize(topic_stats)}


# ---------------- [V2] AI Tutor chat ----------------

def save_tutor_message(student_id, role, content, explain_level=None):
    with engine.begin() as conn:
        conn.execute(insert(tutor_messages).values(
            student_id=student_id, role=role, content=content,
            explain_level=explain_level, created_at=datetime.now(timezone.utc).isoformat()
        ))


def get_tutor_history(student_id, limit=20):
    """Most recent `limit` messages, oldest-first (ready to feed back as chat context)."""
    with engine.connect() as conn:
        rows = conn.execute(
            select(tutor_messages)
            .where(tutor_messages.c.student_id == student_id)
            .order_by(tutor_messages.c.id.desc())
            .limit(limit)
        ).mappings().all()
        return [dict(r) for r in reversed(rows)]


# ---------------- [V3] Spaced Repetition / Revision ----------------

def _level_from_accuracy(accuracy_pct):
    if accuracy_pct < 50:
        return "weak"
    if accuracy_pct < 75:
        return "average"
    return "strong"


def upsert_revision_schedule(student_id, note_id, accuracy_pct):
    """
    Called whenever a student finishes a quiz on a topic. Uses a simple
    spaced-repetition rule (lighter than full SM-2, but same idea):
      weak    -> revise again TODAY (interval resets to 0)
      average -> revise in 2 days
      strong  -> interval doubles each time it stays strong (caps at 30 days)
    """
    level = _level_from_accuracy(accuracy_pct)
    today = date.today()

    with engine.begin() as conn:
        existing = conn.execute(
            select(revision_schedule)
            .where(revision_schedule.c.student_id == student_id, revision_schedule.c.note_id == note_id)
        ).mappings().first()

        prev_interval = existing["interval_days"] if existing else 0
        if level == "weak":
            new_interval = 0
        elif level == "average":
            new_interval = 2
        else:  # strong
            new_interval = min(prev_interval * 2, 30) if prev_interval > 0 else 3

        next_review = (today + timedelta(days=new_interval)).isoformat()

        if existing:
            conn.execute(
                update(revision_schedule)
                .where(revision_schedule.c.id == existing["id"])
                .values(interval_days=new_interval, next_review_date=next_review,
                        last_result=level, updated_at=datetime.now(timezone.utc).isoformat())
            )
        else:
            conn.execute(insert(revision_schedule).values(
                student_id=student_id, note_id=note_id, interval_days=new_interval,
                next_review_date=next_review, last_result=level,
                updated_at=datetime.now(timezone.utc).isoformat()
            ))
    return {"level": level, "next_review_date": next_review, "interval_days": new_interval}


def self_rate_revision(student_id, note_id, rating):
    """Student reviewed flashcards without a quiz and self-rated recall (easy/medium/hard)."""
    accuracy_map = {"easy": 90, "medium": 60, "hard": 20}
    accuracy_pct = accuracy_map.get(rating, 60)
    return upsert_revision_schedule(student_id, note_id, accuracy_pct)


def get_due_revisions(student_id):
    """
    Returns topics grouped by urgency for the "Revise today" screen —
    feature #8 from the roadmap.
    """
    today = date.today()
    with engine.connect() as conn:
        rows = conn.execute(
            select(revision_schedule, notes.c.title.label("topic"), courses.c.title.label("subject"), notes.c.id.label("note_id_ref"))
            .join(notes, revision_schedule.c.note_id == notes.c.id)
            .join(courses, notes.c.course_id == courses.c.id)
            .where(revision_schedule.c.student_id == student_id)
        ).mappings().all()

    due_today, due_tomorrow, upcoming = [], [], []
    for r in rows:
        review_date = date.fromisoformat(r["next_review_date"])
        days_away = (review_date - today).days
        item = {
            "note_id": r["note_id_ref"], "topic": r["topic"], "subject": r["subject"],
            "next_review_date": r["next_review_date"], "last_result": r["last_result"],
        }
        if days_away <= 0:
            due_today.append(item)
        elif days_away == 1:
            due_tomorrow.append(item)
        elif days_away <= 7:
            upcoming.append(item)
    return {"due_today": due_today, "due_tomorrow": due_tomorrow, "upcoming": upcoming}


# ---------------- [V3] Flashcards ----------------

def create_flashcards(note_id, card_list):
    with engine.begin() as conn:
        conn.execute(insert(flashcards), [
            {"note_id": note_id, "question": c["question"], "answer": c["answer"],
             "created_at": datetime.now(timezone.utc).isoformat()}
            for c in card_list
        ])


def _legacy_list_flashcards_by_note(note_id):
    # NOTE (found during the Sept 2026 monolith split, kept byte-identical
    # otherwise): this function used to be named `list_flashcards`, same as
    # a second, unrelated `list_flashcards(user_id, subject=None, due_only=False)`
    # defined later in the original database.py (now in self_study_tools.py).
    # In a single flat module, the later definition silently wins at import
    # time, so `database.list_flashcards` has ALWAYS resolved to the
    # self_study_tools version in production -- this note-scoped function has
    # been dead code. routers/flashcards.py still calls
    # `database.list_flashcards(note_id)` expecting *this* behavior, so that
    # endpoint is almost certainly returning wrong results today (it ends up
    # calling the other function with note_id misinterpreted as user_id).
    # Renamed here (not deleted, not rewired) so the split doesn't change
    # runtime behavior -- flagging this as a pre-existing bug for a human
    # decision rather than silently changing what a live endpoint does.
    with engine.connect() as conn:
        rows = conn.execute(select(flashcards).where(flashcards.c.note_id == note_id)).mappings().all()
        return [dict(r) for r in rows]


# ---------------- [V3] Adaptive practice ----------------

def get_weakest_topic(student_id):
    """
    Picks the single weakest attempted topic for the "Practice weak topics"
    button — the core of feature #7 (Adaptive Learning).
    Returns None if the student hasn't attempted any quiz yet.
    """
    analytics = get_topic_analytics(student_id)
    if not analytics["topics"]:
        return None
    return analytics["topics"][0]  # already sorted ascending by accuracy


