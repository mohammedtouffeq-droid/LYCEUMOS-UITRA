"""
database.learning_intelligence
------------------------------
[V5-V9] Multimodal sessions, goals & mastery tracking, the unified
learning-intelligence engine, personalized learning paths, and classroom
enrollment/assignment workflows.
"""

import json
from .learning_refs import public_record, split_reference
from .core import datetime, engine, func, insert, select, timedelta, timezone, update
from .lms_core import get_due_revisions, get_topic_analytics
from .schema_core import assignment_submissions, assignments, attempt_answers, attempts, concept_edges, courses, enrollments, knowledge_concepts, learner_preferences, learning_events, learning_paths, notes, notifications, path_steps, study_goals, study_sessions, study_sessions_v8, users

# ---------------- [V5] Multimodal sessions ----------------
def log_study_session(student_id, mode, topic=None):
    with engine.begin() as conn:
        r=conn.execute(insert(study_sessions).values(student_id=student_id, mode=mode, topic=(topic or "")[:150], created_at=datetime.now(timezone.utc).isoformat()))
        return r.inserted_primary_key[0]

def get_study_session_stats(student_id, days=30):
    cutoff=(datetime.now(timezone.utc)-timedelta(days=days)).isoformat()
    with engine.connect() as conn:
        rows=conn.execute(select(study_sessions).where(study_sessions.c.student_id==student_id, study_sessions.c.created_at>=cutoff)).mappings().all()
    by_mode={}
    for r in rows: by_mode[r["mode"]]=by_mode.get(r["mode"],0)+1
    return {"sessions":len(rows),"by_mode":by_mode,"days":days}

# ---------------- [V6] Goals / mastery / study intelligence ----------------
def create_study_goal(student_id,title,target_date):
    with engine.begin() as conn:
        r=conn.execute(insert(study_goals).values(student_id=student_id,title=title.strip(),target_date=target_date,status="active",created_at=datetime.now(timezone.utc).isoformat()))
        return r.inserted_primary_key[0]

def list_study_goals(student_id):
    with engine.connect() as conn:
        rows=conn.execute(select(study_goals).where(study_goals.c.student_id==student_id).order_by(study_goals.c.target_date)).mappings().all()
    return [dict(r) for r in rows]

def complete_study_goal(student_id,goal_id):
    with engine.begin() as conn:
        r=conn.execute(update(study_goals).where(study_goals.c.id==goal_id,study_goals.c.student_id==student_id).values(status="completed"))
        success = r.rowcount>0
    if success:
        try:
            from .product_state import get_product_state, set_product_state
            curr = get_product_state(student_id, "learning_goal", {})
            if curr and (str(curr.get("id")) == str(goal_id) or not curr.get("id")):
                curr["status"] = "completed"
                set_product_state(student_id, "learning_goal", curr)
        except Exception:
            pass
    return success


def get_mastery_map(student_id):
    analytics=get_topic_analytics(student_id)
    out=[]
    for t in analytics["topics"]:
        attempts_count=0
        with engine.connect() as conn:
            attempts_count=conn.execute(select(func.count(func.distinct(attempt_answers.c.attempt_id))).join(attempts,attempt_answers.c.attempt_id==attempts.c.id).where(attempts.c.student_id==student_id,attempt_answers.c.note_id==t["note_id"])).scalar() or 0
        # Confidence grows with repeated evidence; cap at 100.
        evidence=min(1.0, attempts_count/5)
        mastery=round(t["accuracy"]*0.7 + evidence*100*0.3)
        out.append({**t,"attempts":attempts_count,"mastery":mastery,"priority":"high" if mastery<50 else ("medium" if mastery<75 else "low")})
    return sorted(out,key=lambda x:x["mastery"])

def get_smart_study_plan(student_id):
    mastery=get_mastery_map(student_id)
    due=get_due_revisions(student_id)
    goals=list_study_goals(student_id)
    tasks=[]
    for item in due["due_today"][:3]: tasks.append({"type":"revision","priority":"high","title":f"Revise {item['topic']}","note_id":item["note_id"],"reason":"Due today"})
    for item in mastery[:3]:
        if item["mastery"]<75 and not any(t.get("note_id")==item["note_id"] for t in tasks):
            tasks.append({"type":"practice","priority":"high" if item["mastery"]<50 else "medium","title":f"Practice {item['topic']}","note_id":item["note_id"],"reason":f"Mastery is {item['mastery']}%"})
    if goals:
        tasks.append({"type":"goal","priority":"medium","title":goals[0]["title"],"reason":f"Target: {goals[0]['target_date']}","goal_id":goals[0]["id"]})
    if not tasks: tasks.append({"type":"explore","priority":"low","title":"Take a quiz to build your learning profile","reason":"More evidence improves recommendations."})
    return {"tasks":tasks[:6],"mastery":mastery[:10],"goals":goals[:10]}


# ---------------- [V7] Unified Learning Intelligence ----------------

def log_learning_event(student_id, event_type, entity_type=None, entity_id=None, metadata_json=None):
    entity_id, entity_ref = split_reference(entity_id)
    if metadata_json is not None and not isinstance(metadata_json, str):
        metadata_json = json.dumps(metadata_json, ensure_ascii=False)
    with engine.begin() as conn:
        result = conn.execute(insert(learning_events).values(
            student_id=student_id, event_type=event_type, entity_type=entity_type,
            entity_id=entity_id, entity_ref=entity_ref, metadata_json=metadata_json,
            created_at=datetime.now(timezone.utc).isoformat()
        ))
        return result.inserted_primary_key[0]


def get_learning_events(student_id, limit=50):
    with engine.connect() as conn:
        rows = conn.execute(select(learning_events).where(learning_events.c.student_id == student_id)
                            .order_by(learning_events.c.id.desc()).limit(limit)).mappings().all()
        return [public_record(r, "entity") for r in rows]


def get_or_create_preferences(student_id):
    with engine.begin() as conn:
        row = conn.execute(select(learner_preferences).where(learner_preferences.c.student_id == student_id)).mappings().first()
        if row:
            return dict(row)
        conn.execute(insert(learner_preferences).values(student_id=student_id, preferred_level="intermediate", daily_minutes=30, language="en", updated_at=datetime.now(timezone.utc).isoformat()))
        return {"student_id":student_id,"preferred_level":"intermediate","daily_minutes":30,"language":"en","updated_at":datetime.now(timezone.utc).isoformat()}


def update_preferences(student_id, preferred_level=None, daily_minutes=None, language=None):
    current = get_or_create_preferences(student_id)
    values = {"updated_at": datetime.now(timezone.utc).isoformat()}
    if preferred_level is not None: values["preferred_level"] = preferred_level
    if daily_minutes is not None: values["daily_minutes"] = daily_minutes
    if language is not None: values["language"] = language
    with engine.begin() as conn:
        conn.execute(update(learner_preferences).where(learner_preferences.c.student_id == student_id).values(**values))
    return {**current, **values}


def upsert_concept(note_id, name, keywords=""):
    with engine.begin() as conn:
        existing = conn.execute(select(knowledge_concepts).where(knowledge_concepts.c.note_id == note_id, knowledge_concepts.c.name == name)).mappings().first()
        if existing:
            return existing["id"]
        result = conn.execute(insert(knowledge_concepts).values(note_id=note_id, name=name, keywords=keywords, created_at=datetime.now(timezone.utc).isoformat()))
        return result.inserted_primary_key[0]


def list_concepts(note_id=None):
    with engine.connect() as conn:
        q = select(knowledge_concepts)
        if note_id is not None: q = q.where(knowledge_concepts.c.note_id == note_id)
        return [dict(r) for r in conn.execute(q.order_by(knowledge_concepts.c.id)).mappings().all()]


def add_concept_edge(from_concept_id, to_concept_id, relation="related"):
    if from_concept_id == to_concept_id:
        return False
    with engine.begin() as conn:
        exists = conn.execute(select(concept_edges.c.id).where(
            concept_edges.c.from_concept_id == from_concept_id,
            concept_edges.c.to_concept_id == to_concept_id,
            concept_edges.c.relation == relation)).first()
        if exists: return False
        conn.execute(insert(concept_edges).values(from_concept_id=from_concept_id, to_concept_id=to_concept_id, relation=relation))
        return True


def get_knowledge_graph(note_id=None):
    with engine.connect() as conn:
        q = select(knowledge_concepts)
        if note_id is not None: q = q.where(knowledge_concepts.c.note_id == note_id)
        nodes = [dict(r) for r in conn.execute(q).mappings().all()]
        ids = {n["id"] for n in nodes}
        edge_rows = conn.execute(select(concept_edges)).mappings().all()
        edges = [dict(r) for r in edge_rows if r["from_concept_id"] in ids or r["to_concept_id"] in ids] if note_id is not None else [dict(r) for r in edge_rows]
        return {"nodes": nodes, "edges": edges}


def search_learning_content(query, limit=20):
    q = f"%{query.strip()}%"
    with engine.connect() as conn:
        course_rows = conn.execute(select(courses).where((courses.c.title.ilike(q)) | (courses.c.subject.ilike(q)))).mappings().all()
        note_rows = conn.execute(select(notes, courses.c.title.label("course_title"), courses.c.subject.label("subject"))
            .join(courses, notes.c.course_id == courses.c.id)
            .where((notes.c.title.ilike(q)) | (notes.c.content.ilike(q)))).mappings().all()
    out = [{"type":"course", "id":r["id"], "title":r["title"], "subject":r["subject"]} for r in course_rows]
    out += [{"type":"note", "id":r["id"], "title":r["title"], "subject":r["subject"], "course_title":r["course_title"]} for r in note_rows]
    return out[:limit]


def create_notification(user_id, title, message, kind="info", call_id=None):
    with engine.begin() as conn:
        result = conn.execute(insert(notifications).values(user_id=user_id,title=title,message=message,kind=kind,call_id=call_id,created_at=datetime.now(timezone.utc).isoformat()))
        return result.inserted_primary_key[0]


def list_notifications(user_id, unread_only=False, limit=30):
    with engine.connect() as conn:
        q = select(notifications).where(notifications.c.user_id == user_id)
        if unread_only: q = q.where(notifications.c.read_at.is_(None))
        rows = conn.execute(q.order_by(notifications.c.id.desc()).limit(limit)).mappings().all()
        return [dict(r) for r in rows]


def mark_notification_read(user_id, notification_id):
    with engine.begin() as conn:
        result = conn.execute(update(notifications).where(notifications.c.id == notification_id, notifications.c.user_id == user_id)
                             .values(read_at=datetime.now(timezone.utc).isoformat()))
        return result.rowcount > 0


# ---------------- V8 Personalized paths ----------------

def get_smart_learning_actions(student_id, limit=12):
    actions = []
    seen = set()
    plan = get_smart_study_plan(student_id)
    for item in plan.get("tasks", []):
        key=(item.get("type"), item.get("note_id"), item.get("goal_id"))
        if key not in seen:
            actions.append(item); seen.add(key)
    try:
        due = get_due_revisions(student_id)
        for bucket in ("due_today", "due_tomorrow", "upcoming"):
            for r in due.get(bucket, []):
                key=("revision", r.get("note_id"), None)
                if key not in seen:
                    actions.append({"type":"revision","note_id":r.get("note_id"),"title":f"Revise {r.get('topic','topic')}","reason":f"Scheduled {bucket.replace('_',' ')}"})
                    seen.add(key)
    except Exception:
        pass
    return actions[:limit]

def create_learning_path(student_id, title, steps):
    now=datetime.now(timezone.utc).isoformat()
    with engine.begin() as conn:
        result=conn.execute(insert(learning_paths).values(student_id=student_id,title=title,status="active",created_at=now,updated_at=now))
        path_id=result.inserted_primary_key[0]
        for pos, step in enumerate(steps,1):
            conn.execute(insert(path_steps).values(path_id=path_id,position=pos,action_type=step.get("type","study"),note_id=step.get("note_id"),title=step.get("title","Study"),reason=step.get("reason",""),status="pending"))
    return path_id

def list_learning_paths(student_id):
    with engine.connect() as conn:
        rows=conn.execute(select(learning_paths).where(learning_paths.c.student_id==student_id).order_by(learning_paths.c.updated_at.desc())).mappings().all()
        out=[]
        for r in rows:
            d=dict(r)
            steps=conn.execute(select(path_steps).where(path_steps.c.path_id==d["id"]).order_by(path_steps.c.position)).mappings().all()
            d["steps"]=[dict(x) for x in steps]
            out.append(d)
        return out

def complete_path_step(student_id, path_id, step_id):
    with engine.begin() as conn:
        owner=conn.execute(select(learning_paths.c.id).where(learning_paths.c.id==path_id,learning_paths.c.student_id==student_id)).first()
        if not owner: return False
        result=conn.execute(update(path_steps).where(path_steps.c.id==step_id,path_steps.c.path_id==path_id).values(status="completed"))
        conn.execute(update(learning_paths).where(learning_paths.c.id==path_id).values(updated_at=datetime.now(timezone.utc).isoformat()))
        return result.rowcount > 0

def start_classroom_learning_session(student_id, planned_minutes=30):
    """Start a teacher-assigned/classroom study session.

    Kept separate from the server-enforced free-learning usage session so the
    two concepts cannot accidentally overwrite each other.
    """
    with engine.begin() as conn:
        result=conn.execute(insert(study_sessions_v8).values(student_id=student_id,started_at=datetime.now(timezone.utc).isoformat(),planned_minutes=planned_minutes,status="active"))
        return result.inserted_primary_key[0]

def end_learning_session(student_id, session_id, actual_minutes, focus_score):
    with engine.begin() as conn:
        row=conn.execute(select(study_sessions_v8).where(study_sessions_v8.c.id==session_id,study_sessions_v8.c.student_id==student_id)).first()
        if not row: return False
        conn.execute(update(study_sessions_v8).where(study_sessions_v8.c.id==session_id).values(ended_at=datetime.now(timezone.utc).isoformat(),actual_minutes=actual_minutes,focus_score=focus_score,status="completed"))
        return True

def get_learning_session_summary(student_id):
    with engine.connect() as conn:
        rows=conn.execute(select(study_sessions_v8).where(study_sessions_v8.c.student_id==student_id)).mappings().all()
    completed=[dict(r) for r in rows if r["status"]=="completed"]
    return {"total_sessions":len(completed),"total_minutes":sum((r["actual_minutes"] or 0) for r in completed),"average_focus":round(sum((r["focus_score"] or 0) for r in completed)/len(completed),1) if completed else 0}

# ---------------- V9 Classroom ----------------

def enroll_student(course_id, student_id):
    with engine.begin() as conn:
        exists=conn.execute(select(enrollments.c.id).where(enrollments.c.course_id==course_id,enrollments.c.student_id==student_id)).first()
        if exists: return exists[0]
        result=conn.execute(insert(enrollments).values(course_id=course_id,student_id=student_id,status="active",created_at=datetime.now(timezone.utc).isoformat()))
        return result.inserted_primary_key[0]

def is_enrolled(course_id, student_id):
    with engine.connect() as conn:
        return conn.execute(select(enrollments.c.id).where(enrollments.c.course_id==course_id,enrollments.c.student_id==student_id,enrollments.c.status=="active")).first() is not None

def list_course_enrollments(course_id, teacher_id):
    with engine.connect() as conn:
        own=conn.execute(select(courses.c.id).where(courses.c.id==course_id,courses.c.teacher_id==teacher_id)).first()
        if not own: return None
        rows=conn.execute(select(users.c.user_id,users.c.name,enrollments.c.status,enrollments.c.created_at).join(enrollments,users.c.user_id==enrollments.c.student_id).where(enrollments.c.course_id==course_id)).mappings().all()
        return [dict(r) for r in rows]

def create_assignment(course_id, teacher_id, title, instructions, due_date):
    now=datetime.now(timezone.utc).isoformat()
    with engine.begin() as conn:
        result=conn.execute(insert(assignments).values(course_id=course_id,teacher_id=teacher_id,title=title,instructions=instructions,due_date=due_date,created_at=now))
        return result.inserted_primary_key[0]

def get_assignment(assignment_id):
    with engine.connect() as conn:
        row=conn.execute(select(assignments).where(assignments.c.id==assignment_id)).mappings().first()
        return dict(row) if row else None

def list_assignments(course_id):
    with engine.connect() as conn:
        rows=conn.execute(select(assignments).where(assignments.c.course_id==course_id).order_by(assignments.c.due_date)).mappings().all()
        return [dict(r) for r in rows]

def submit_assignment(assignment_id, student_id, content):
    with engine.begin() as conn:
        existing=conn.execute(select(assignment_submissions.c.id).where(assignment_submissions.c.assignment_id==assignment_id,assignment_submissions.c.student_id==student_id)).mappings().first()
        now=datetime.now(timezone.utc).isoformat()
        if existing:
            conn.execute(update(assignment_submissions).where(assignment_submissions.c.id==existing["id"]).values(content=content,status="submitted",submitted_at=now,graded_at=None,score=None,feedback=None))
            return existing["id"]
        result=conn.execute(insert(assignment_submissions).values(assignment_id=assignment_id,student_id=student_id,content=content,status="submitted",submitted_at=now))
        return result.inserted_primary_key[0]

def list_my_submissions(student_id):
    with engine.connect() as conn:
        rows=conn.execute(select(assignment_submissions,assignments.c.title,assignments.c.course_id,assignments.c.due_date).join(assignments,assignment_submissions.c.assignment_id==assignments.c.id).where(assignment_submissions.c.student_id==student_id).order_by(assignment_submissions.c.submitted_at.desc())).mappings().all()
        return [dict(r) for r in rows]

def grade_assignment(assignment_id, submission_id, teacher_id, score, feedback):
    with engine.begin() as conn:
        assignment=conn.execute(select(assignments).where(assignments.c.id==assignment_id,assignments.c.teacher_id==teacher_id)).mappings().first()
        if not assignment: return False
        result=conn.execute(update(assignment_submissions).where(assignment_submissions.c.id==submission_id,assignment_submissions.c.assignment_id==assignment_id).values(score=score,feedback=feedback,status="graded",graded_at=datetime.now(timezone.utc).isoformat()))
        return result.rowcount > 0

def teacher_assignment_dashboard(teacher_id, course_id):
    with engine.connect() as conn:
        own=conn.execute(select(courses.c.id).where(courses.c.id==course_id,courses.c.teacher_id==teacher_id)).first()
        if not own: return None
        assignments_rows=conn.execute(select(assignments).where(assignments.c.course_id==course_id)).mappings().all()
        out=[]
        for a in assignments_rows:
            submissions=conn.execute(select(assignment_submissions).where(assignment_submissions.c.assignment_id==a["id"])).mappings().all()
            scores=[r["score"] for r in submissions if r["score"] is not None]
            out.append({"assignment":dict(a),"submission_count":len(submissions),"graded_count":len(scores),"average_score":round(sum(scores)/len(scores),1) if scores else None})
        return out


# ---------------- [Home Cockpit Core] Active Lesson Session & Today's Plan Lifecycle ----------------

def get_active_lesson_session(student_id: str) -> dict | None:
    from .product_state import get_product_state
    session = get_product_state(student_id, "active_lesson_session", None)
    if not session or not isinstance(session, dict):
        return None
    # Ensure completed lessons are not falsely presented as unfinished
    completed_state = get_product_state(student_id, "completed_topics", {"topics": []})
    completed_topics = set(completed_state.get("topics", []))
    full_id = f"{session.get('pack_id')}:{session.get('topic_slug')}"
    if full_id in completed_topics or session.get("topic_slug") in completed_topics:
        session["status"] = "completed"
        session["progress_percent"] = 100
        session["current_step"] = session.get("total_steps", 4)
    return session


def save_active_lesson_session(
    student_id: str,
    pack_id: str,
    topic_slug: str,
    topic_title: str | None = None,
    current_step: int = 1,
    total_steps: int = 4,
    status: str = "in_progress",
) -> dict:
    from .product_state import get_product_state, set_product_state
    total_steps = max(1, int(total_steps or 4))
    current_step = max(1, min(int(current_step or 1), total_steps))
    progress_percent = round((current_step / total_steps) * 100)
    now = datetime.now(timezone.utc).isoformat()

    # Check if already completed in completed_topics
    completed_state = get_product_state(student_id, "completed_topics", {"topics": []})
    completed_topics = set(completed_state.get("topics", []))
    full_id = f"{pack_id}:{topic_slug}"
    if full_id in completed_topics or topic_slug in completed_topics:
        status = "completed"
        progress_percent = 100
        current_step = total_steps

    payload = {
        "student_id": student_id,
        "pack_id": pack_id,
        "topic_slug": topic_slug,
        "topic_title": topic_title or topic_slug.replace("-", " ").title(),
        "current_step": current_step,
        "total_steps": total_steps,
        "progress_percent": progress_percent,
        "status": status,
        "last_accessed_at": now,
    }
    set_product_state(student_id, "active_lesson_session", payload)
    return payload


def clear_active_lesson_session(student_id: str):
    from .product_state import delete_product_state
    delete_product_state(student_id, "active_lesson_session")


def get_or_create_today_plan(student_id: str, user_date: str | None = None) -> dict:
    from .product_state import get_product_state, set_product_state
    today_str = user_date or datetime.now(timezone.utc).strftime("%Y-%m-%d")
    stored = get_product_state(student_id, "today_plan", None)

    # If plan exists and is for today, return with freshly computed summary
    if stored and isinstance(stored, dict) and stored.get("date") == today_str and stored.get("tasks"):
        tasks = stored.get("tasks", [])
        total = len(tasks)
        completed = sum(1 for t in tasks if t.get("status") == "COMPLETED")
        in_progress = sum(1 for t in tasks if t.get("status") == "IN_PROGRESS")
        skipped = sum(1 for t in tasks if t.get("status") == "SKIPPED")
        remaining = total - completed - skipped
        percent = round((completed / max(1, total)) * 100)
        stored["summary"] = {
            "total": total,
            "completed": completed,
            "in_progress": in_progress,
            "skipped": skipped,
            "remaining": max(0, remaining),
            "percent": percent,
        }
        return stored

    # Day rollover or initial generation:
    overdue_tasks = []
    if stored and isinstance(stored, dict) and stored.get("date") != today_str:
        # Carry over unfinished tasks as OVERDUE (max 2)
        for t in stored.get("tasks", []):
            if t.get("status") in {"NOT_STARTED", "IN_PROGRESS"}:
                t_overdue = dict(t)
                t_overdue["status"] = "OVERDUE"
                overdue_tasks.append(t_overdue)
                if len(overdue_tasks) >= 2:
                    break

    tasks = list(overdue_tasks)
    seen_keys = {t.get("id") for t in tasks}

    # 1. Authoritative Next Action from deterministic loop engine
    next_action = None
    try:
        from domains.learning.vertical_slice import get_learner_loop_state
        loop_state = get_learner_loop_state(student_id)
        next_action = loop_state.get("next_action")
        if next_action and next_action.get("type") != "curriculum_mastered":
            task_id = f"task-action-{next_action.get('slug') or next_action.get('type')}"
            if task_id not in seen_keys:
                route = (
                    f"/learning-os?pack={next_action.get('pack_id')}&topic={next_action.get('slug')}"
                    if next_action.get("type") == "start_lesson"
                    else "/practice"
                )
                tasks.append({
                    "id": task_id,
                    "type": "lesson" if next_action.get("type") == "start_lesson" else "practice",
                    "title": next_action.get("title"),
                    "reason": next_action.get("reason"),
                    "status": "NOT_STARTED",
                    "priority": next_action.get("priority", 70),
                    "target_route": route,
                    "pack_id": next_action.get("pack_id"),
                    "topic_slug": next_action.get("slug"),
                    "estimated_minutes": 15,
                    "completed_at": None,
                    "blocked_reason": None,
                })
                seen_keys.add(task_id)
    except Exception:
        next_action = None

    # 2. Spaced retrieval due
    try:
        due = get_due_revisions(student_id)
        for rev in due.get("due_today", [])[:2]:
            t_id = f"task-rev-{rev.get('note_id') or rev.get('topic')}"
            if t_id not in seen_keys:
                tasks.append({
                    "id": t_id,
                    "type": "revision",
                    "title": f"Revise: {rev.get('topic')}",
                    "reason": "Scheduled spaced repetition due today",
                    "status": "NOT_STARTED",
                    "priority": 90,
                    "target_route": f"/practice?topic={rev.get('topic')}",
                    "pack_id": None,
                    "topic_slug": None,
                    "estimated_minutes": 10,
                    "completed_at": None,
                    "blocked_reason": None,
                })
                seen_keys.add(t_id)
    except Exception:
        pass

    # 3. Weakness consolidation
    try:
        mastery_map = get_mastery_map(student_id)
        for m in mastery_map:
            if m.get("mastery", 100) < 65:
                t_id = f"task-weak-{m.get('note_id') or m.get('topic')}"
                if t_id not in seen_keys:
                    tasks.append({
                        "id": t_id,
                        "type": "practice",
                        "title": f"Practice Weakness: {m.get('topic')}",
                        "reason": f"Current mastery {m.get('mastery')}% is below threshold",
                        "status": "NOT_STARTED",
                        "priority": 80,
                        "target_route": f"/practice?topic={m.get('topic')}",
                        "pack_id": None,
                        "topic_slug": None,
                        "estimated_minutes": 15,
                        "completed_at": None,
                        "blocked_reason": None,
                    })
                    seen_keys.add(t_id)
                    break
    except Exception:
        pass

    # 4. Target study goal
    try:
        goals = list_study_goals(student_id)
        active_goals = [g for g in goals if g.get("status", "active") == "active"]
        if active_goals:
            g = active_goals[0]
            t_id = f"task-goal-{g.get('id')}"
            if t_id not in seen_keys:
                tasks.append({
                    "id": t_id,
                    "type": "goal",
                    "title": f"Goal Milestone: {g.get('title')}",
                    "reason": f"Target milestone: {g.get('target_date') or 'Active term'}",
                    "status": "NOT_STARTED",
                    "priority": 60,
                    "target_route": "/learning-os",
                    "pack_id": None,
                    "topic_slug": None,
                    "estimated_minutes": 20,
                    "completed_at": None,
                    "blocked_reason": None,
                })
                seen_keys.add(t_id)
    except Exception:
        pass

    # Default starter task if list is empty
    if not tasks:
        tasks.append({
            "id": "task-starter-orientation",
            "type": "lesson",
            "title": "Begin Diagnostic Learning Path",
            "reason": "Complete your first lesson to calibrate adaptive recommendations.",
            "status": "NOT_STARTED",
            "priority": 50,
            "target_route": "/learning-os",
            "pack_id": "in-cbse-10",
            "topic_slug": "real-numbers",
            "estimated_minutes": 15,
            "completed_at": None,
            "blocked_reason": None,
        })

    # Rule 10: Deterministic Conflict Resolution with Next Best Action
    # If next action is a blocking prerequisite repair (priority 100),
    # mark any progression lesson task as BLOCKED.
    if next_action and next_action.get("type") == "repair_prerequisite":
        for t in tasks:
            if t.get("type") == "lesson" and t.get("topic_slug") != next_action.get("slug"):
                t["status"] = "BLOCKED"
                t["blocked_reason"] = f"Prerequisite '{next_action.get('topic')}' requires repair first"

    total = len(tasks)
    completed = sum(1 for t in tasks if t.get("status") == "COMPLETED")
    in_progress = sum(1 for t in tasks if t.get("status") == "IN_PROGRESS")
    skipped = sum(1 for t in tasks if t.get("status") == "SKIPPED")
    remaining = total - completed - skipped

    new_plan = {
        "date": today_str,
        "tasks": tasks[:6],
        "summary": {
            "total": total,
            "completed": completed,
            "in_progress": in_progress,
            "skipped": skipped,
            "remaining": max(0, remaining),
            "percent": round((completed / max(1, total)) * 100),
        },
    }
    set_product_state(student_id, "today_plan", new_plan)
    return new_plan


def update_today_task_status(student_id: str, task_id: str, new_status: str, failure_reason: str | None = None) -> dict:
    from .product_state import set_product_state
    valid_statuses = {"NOT_STARTED", "IN_PROGRESS", "COMPLETED", "SKIPPED", "RESCHEDULED", "OVERDUE", "BLOCKED"}
    if new_status not in valid_statuses:
        raise ValueError(f"Invalid task status: '{new_status}'. Must be one of {valid_statuses}")

    plan = get_or_create_today_plan(student_id)
    tasks = plan.get("tasks", [])
    found = False
    now = datetime.now(timezone.utc).isoformat()

    for t in tasks:
        if str(t.get("id")) == str(task_id):
            t["status"] = new_status
            if new_status == "COMPLETED":
                t["completed_at"] = now
                log_learning_event(student_id, "plan_task_completed", "today_plan", str(task_id), json.dumps({"title": t.get("title"), "type": t.get("type")}))
            elif new_status == "IN_PROGRESS":
                t["started_at"] = now
            if failure_reason:
                t["blocked_reason"] = failure_reason
            found = True
            break

    if not found:
        raise ValueError(f"Task with id '{task_id}' was not found in today's plan.")

    total = len(tasks)
    completed = sum(1 for t in tasks if t.get("status") == "COMPLETED")
    in_progress = sum(1 for t in tasks if t.get("status") == "IN_PROGRESS")
    skipped = sum(1 for t in tasks if t.get("status") == "SKIPPED")
    remaining = total - completed - skipped

    plan["summary"] = {
        "total": total,
        "completed": completed,
        "in_progress": in_progress,
        "skipped": skipped,
        "remaining": max(0, remaining),
        "percent": round((completed / max(1, total)) * 100),
    }
    set_product_state(student_id, "today_plan", plan)
    return plan


