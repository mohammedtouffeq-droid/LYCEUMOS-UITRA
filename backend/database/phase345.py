"""Lyceum Phase 3-5 canonical learning-core, classroom and search services.
Preserves legacy tables/APIs and adds production-grade persistent state around them.
"""
from __future__ import annotations
import hashlib, json, math, re
from datetime import datetime, timezone, timedelta
from difflib import SequenceMatcher
from sqlalchemy import Table, Column, Integer, String, Text, Float, ForeignKey, UniqueConstraint, Index, select, insert, update, delete, and_, or_, func
from .core import metadata, engine
from .schema_core import users, courses, notes, flashcards, assignments, assignment_submissions, enrollments, learner_skill_mastery, knowledge_concepts
from .schema_platform import resources, search_documents, course_translations
from .production_features import media_assets, conversation_chunks

review_items = Table(
    "review_items", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("note_id", Integer, ForeignKey("notes.id")),
    Column("source_type", String(40), nullable=False, server_default="note"),
    Column("source_id", Integer),
    Column("prompt", Text, nullable=False),
    Column("answer", Text, nullable=False),
    Column("difficulty", Float, nullable=False, server_default="0.5"),
    Column("active", Integer, nullable=False, server_default="1"),
    Column("created_at", String, nullable=False),
    Column("updated_at", String, nullable=False),
    UniqueConstraint("student_id", "source_type", "source_id", "prompt", name="uq_review_item_source"),
)

schedule_state = Table(
    "schedule_state", metadata,
    Column("review_item_id", Integer, ForeignKey("review_items.id"), primary_key=True),
    Column("memory_strength", Float, nullable=False, server_default="0.3"),
    Column("ease_factor", Float, nullable=False, server_default="2.5"),
    Column("interval", Integer, nullable=False, server_default="0"),
    Column("repetitions", Integer, nullable=False, server_default="0"),
    Column("lapses", Integer, nullable=False, server_default="0"),
    Column("due_at", String, nullable=False),
    Column("last_reviewed_at", String),
    Column("last_quality", Integer),
    Column("updated_at", String, nullable=False),
)

review_attempts = Table(
    "review_attempts", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("review_item_id", Integer, ForeignKey("review_items.id"), nullable=False),
    Column("student_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("confidence", Float, nullable=False),
    Column("correctness", Integer, nullable=False),
    Column("difficulty", Float, nullable=False),
    Column("quality", Integer, nullable=False),
    Column("response_seconds", Integer, nullable=False, server_default="0"),
    Column("mastery_before", Float, nullable=False),
    Column("mastery_after", Float, nullable=False),
    Column("due_before", String),
    Column("due_after", String, nullable=False),
    Column("created_at", String, nullable=False),
)

assignment_rubrics = Table(
    "assignment_rubrics", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("assignment_id", Integer, ForeignKey("assignments.id"), nullable=False),
    Column("criteria_json", Text, nullable=False),
    Column("max_score", Integer, nullable=False, server_default="100"),
    Column("version", Integer, nullable=False, server_default="1"),
    Column("created_at", String, nullable=False),
    Column("updated_at", String, nullable=False),
    UniqueConstraint("assignment_id", "version", name="uq_assignment_rubric_version"),
)

assignment_configs = Table(
    "assignment_configs", metadata,
    Column("assignment_id", Integer, ForeignKey("assignments.id"), primary_key=True),
    Column("attachment_required", Integer, nullable=False, server_default="0"),
    Column("allowed_extensions", String(500), nullable=False, server_default=""),
    Column("max_file_mb", Integer, nullable=False, server_default="25"),
    Column("allow_late", Integer, nullable=False, server_default="1"),
    Column("updated_at", String, nullable=False),
)

submission_versions = Table(
    "submission_versions", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("submission_id", Integer, ForeignKey("assignment_submissions.id"), nullable=False),
    Column("version_no", Integer, nullable=False),
    Column("content", Text, nullable=False),
    Column("submitted_at", String, nullable=False),
    Column("late", Integer, nullable=False, server_default="0"),
    Column("content_hash", String(64), nullable=False),
    UniqueConstraint("submission_id", "version_no", name="uq_submission_version"),
)

ai_grade_suggestions = Table(
    "ai_grade_suggestions", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("submission_id", Integer, ForeignKey("assignment_submissions.id"), nullable=False),
    Column("rubric_version", Integer),
    Column("suggested_score", Integer, nullable=False),
    Column("confidence", Float, nullable=False),
    Column("evidence_json", Text, nullable=False, server_default="[]"),
    Column("model", String(120), nullable=False, server_default="deterministic-rubric-v1"),
    Column("status", String(30), nullable=False, server_default="pending"),
    Column("created_at", String, nullable=False),
)

assignment_grade_history = Table(
    "assignment_grade_history", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("submission_id", Integer, ForeignKey("assignment_submissions.id"), nullable=False),
    Column("teacher_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("score", Integer),
    Column("feedback", Text),
    Column("source", String(30), nullable=False, server_default="teacher"),
    Column("created_at", String, nullable=False),
)

similarity_reports = Table(
    "similarity_reports", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("submission_id", Integer, ForeignKey("assignment_submissions.id"), nullable=False),
    Column("similarity_score", Float, nullable=False),
    Column("match_count", Integer, nullable=False, server_default="0"),
    Column("matches_json", Text, nullable=False, server_default="[]"),
    Column("status", String(30), nullable=False, server_default="completed"),
    Column("engine", String(80), nullable=False, server_default="deterministic-similarity-v1"),
    Column("created_at", String, nullable=False),
)

assignment_attachments = Table(
    "assignment_attachments", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("assignment_id", Integer, ForeignKey("assignments.id"), nullable=False),
    Column("submission_id", Integer, ForeignKey("assignment_submissions.id")),
    Column("filename", String(255), nullable=False),
    Column("storage_key", String(500), nullable=False),
    Column("content_type", String(150)),
    Column("size_bytes", Integer, nullable=False, server_default="0"),
    Column("sha256", String(64), nullable=False),
    Column("created_at", String, nullable=False),
)

Index("ix_review_student", review_items.c.student_id, review_items.c.active)
Index("ix_review_due", schedule_state.c.due_at)
Index("ix_review_attempts_student", review_attempts.c.student_id, review_attempts.c.created_at)
Index("ix_submission_versions_submission", submission_versions.c.submission_id, submission_versions.c.version_no)
Index("ix_similarity_submission", similarity_reports.c.submission_id, similarity_reports.c.created_at)

search_index_runs = Table(
    "search_index_runs", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("status", String(30), nullable=False),
    Column("indexed_count", Integer, nullable=False, server_default="0"),
    Column("error_count", Integer, nullable=False, server_default="0"),
    Column("started_at", String, nullable=False),
    Column("finished_at", String),
)


STOPWORDS = {"the","a","an","is","of","to","in","on","for","and","or","with","from","what","why","how"}
Index("ix_search_runs_status", search_index_runs.c.status, search_index_runs.c.started_at)

# Media uses string IDs, so it intentionally has a parallel index instead of
# coercing existing integer search_documents.entity_id.
search_media_documents = Table(
    "search_media_documents", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("entity_type", String(40), nullable=False),
    Column("entity_id", String(255), nullable=False),
    Column("owner_id", String, nullable=False),
    Column("title", String(500), nullable=False),
    Column("body", Text, nullable=False, server_default=""),
    Column("language", String(20), nullable=False, server_default="en"),
    Column("metadata_json", Text, nullable=False, server_default="{}"),
    Column("updated_at", String, nullable=False),
    UniqueConstraint("entity_type", "entity_id", name="uq_search_media_document"),
)
Index("ix_search_media_owner", search_media_documents.c.owner_id, search_media_documents.c.updated_at)

def _p345_now(): return datetime.now(timezone.utc)
def _iso(dt=None): return (dt or _p345_now()).isoformat()
def _tokens(text): return [t for t in re.findall(r"[\w-]{2,}", (text or "").casefold()) if t not in STOPWORDS]

def _quality(correct: bool, confidence: float, difficulty: float) -> int:
    q = (4 if correct else 1) + round((confidence - 0.5) * 2) - round((difficulty - 0.5))
    return max(0, min(5, int(q)))

def _next_schedule(interval, reps, ef, quality, difficulty, strength):
    ef = max(1.3, min(3.0, ef + (0.1 - (5-quality)*(0.08 + difficulty*0.02))))
    if quality < 3:
        reps = 0; interval = 1; strength = max(0.05, strength * 0.55)
    else:
        reps += 1
        if reps == 1: interval = 1
        elif reps == 2: interval = 3
        else: interval = max(1, round(interval * ef * (0.85 + strength * 0.35)))
        strength = min(1.0, strength + 0.12 + (0.06 * confidence_scale(quality)))
    return interval, reps, ef, strength

def confidence_scale(q): return max(0.0, min(1.0, (q-1)/4))


def create_review_item(student_id, prompt, answer, note_id=None, source_type="note", source_id=None, difficulty=0.5):
    now=_iso()
    difficulty=max(0.0,min(1.0,float(difficulty)))
    with engine.begin() as conn:
        existing=conn.execute(select(review_items.c.id).where(review_items.c.student_id==student_id,review_items.c.source_type==source_type,review_items.c.source_id==source_id,review_items.c.prompt==prompt)).scalar_one_or_none()
        if existing:
            conn.execute(update(review_items).where(review_items.c.id==existing).values(answer=answer,note_id=note_id,difficulty=difficulty,active=1,updated_at=now))
            state_exists=conn.execute(select(schedule_state.c.review_item_id).where(schedule_state.c.review_item_id==existing)).scalar_one_or_none()
            if not state_exists:
                conn.execute(insert(schedule_state).values(review_item_id=existing,memory_strength=0.30,ease_factor=2.5,interval=0,repetitions=0,lapses=0,due_at=now,updated_at=now))
            return int(existing)
        r=conn.execute(insert(review_items).values(student_id=student_id,note_id=note_id,source_type=source_type,source_id=source_id,prompt=prompt,answer=answer,difficulty=difficulty,created_at=now,updated_at=now))
        item_id=r.inserted_primary_key[0]
        # Defensive recovery for SQLite/test environments where an old orphaned
        # schedule row can reuse an integer primary key. In production PostgreSQL
        # sequences normally avoid this, but the invariant must still be safe.
        if conn.execute(select(schedule_state.c.review_item_id).where(schedule_state.c.review_item_id==item_id)).scalar_one_or_none() is not None:
            conn.execute(update(schedule_state).where(schedule_state.c.review_item_id==item_id).values(memory_strength=0.30,ease_factor=2.5,interval=0,repetitions=0,lapses=0,due_at=now,updated_at=now,last_reviewed_at=None,last_quality=None))
        else:
            conn.execute(insert(schedule_state).values(review_item_id=item_id,memory_strength=0.30,ease_factor=2.5,interval=0,repetitions=0,lapses=0,due_at=now,updated_at=now))
        return item_id

def list_due_reviews(student_id, limit=20):
    now=_iso(); limit=max(1,min(int(limit),100))
    with engine.connect() as conn:
        rows=conn.execute(select(review_items,schedule_state).join(schedule_state,schedule_state.c.review_item_id==review_items.c.id).where(review_items.c.student_id==student_id,review_items.c.active==1,schedule_state.c.due_at<=now).order_by(schedule_state.c.due_at.asc()).limit(limit)).mappings().all()
    return [dict(r) for r in rows]

def review_item(student_id,item_id,confidence,correct,difficulty=None,response_seconds=0):
    now=_p345_now(); now_s=now.isoformat(); confidence=max(0.0,min(1.0,float(confidence))); response_seconds=max(0,min(int(response_seconds),86400))
    with engine.begin() as conn:
        item=conn.execute(select(review_items).where(review_items.c.id==item_id,review_items.c.student_id==student_id,review_items.c.active==1)).mappings().first()
        state=conn.execute(select(schedule_state).where(schedule_state.c.review_item_id==item_id)).mappings().first()
        if not item or not state: return None
        diff=item["difficulty"] if difficulty is None else max(0.0,min(1.0,float(difficulty)))
        quality=_quality(bool(correct),confidence,diff)
        before=float(state["memory_strength"]); before_mastery=before
        interval,reps,ef,strength=_next_schedule(int(state["interval"]),int(state["repetitions"]),float(state["ease_factor"]),quality,diff,before)
        due=(now + timedelta(days=interval, hours=(0 if interval>0 else 1))).isoformat()
        conn.execute(update(schedule_state).where(schedule_state.c.review_item_id==item_id).values(memory_strength=strength,ease_factor=ef,interval=interval,repetitions=reps,lapses=int(state["lapses"])+(0 if correct else 1),due_at=due,last_reviewed_at=now_s,last_quality=quality,updated_at=now_s))
        r=conn.execute(insert(review_attempts).values(review_item_id=item_id,student_id=student_id,confidence=confidence,correctness=1 if correct else 0,difficulty=diff,quality=quality,response_seconds=response_seconds,mastery_before=before_mastery,mastery_after=strength,due_before=state["due_at"],due_after=due,created_at=now_s))
        # Feed the existing Learning Graph mastery store using the same evidence signal.
        skill_key=f"note:{item.get('note_id') or item.get('source_id') or item_id}"
        existing=conn.execute(select(learner_skill_mastery).where(learner_skill_mastery.c.student_id==student_id,learner_skill_mastery.c.skill_key==skill_key)).mappings().first()
        attempts=(int(existing["attempts"])+1) if existing else 1
        correct_count=(int(existing["correct_count"])+(1 if correct else 0)) if existing else (1 if correct else 0)
        mastery=(float(existing["mastery"]) if existing else 0.3)*0.5 + strength*0.5
        vals=dict(label=item["prompt"][:200],syllabus_path="",p_known=f"{strength:.4f}",mastery=f"{mastery:.4f}",attempts=attempts,correct_count=correct_count,avg_response_seconds=str(response_seconds),last_seen=now_s,next_review_at=due,half_life_days=str(max(1,interval)),updated_at=now_s)
        if existing: conn.execute(update(learner_skill_mastery).where(learner_skill_mastery.c.student_id==student_id,learner_skill_mastery.c.skill_key==skill_key).values(**vals))
        else: conn.execute(insert(learner_skill_mastery).values(student_id=student_id,skill_key=skill_key,**vals))
    repair = None
    if not correct and item.get("note_id"):
        try:
            from services.learning_graph import build_graph
            graph = build_graph(student_id)
            target = str(item["note_id"])
            for edge in graph.get("edges", []):
                if edge.get("to") == target and edge.get("relation") == "prerequisite" and edge.get("blocking"):
                    source = next((n for n in graph.get("nodes", []) if str(n.get("id")) == str(edge.get("from"))), None)
                    if source:
                        repair = {"action":"repair-prerequisite","note_id":source.get("note_id"),"topic":source.get("topic"),"mastery":source.get("mastery"),"reason":f"{source.get('topic')} is a blocking prerequisite."}
                        break
        except Exception:
            repair = None
    return {"item_id":item_id,"quality":quality,"mastery_before":before_mastery,"mastery_after":strength,"memory_strength":strength,"ease_factor":ef,"interval":interval,"repetitions":reps,"due_at":due,"repair_recommendation":repair}


def create_assignment_rubric(assignment_id, teacher_id, criteria, max_score=100):
    now=_iso(); max_score=max(1,min(int(max_score),1000))
    criteria=json.loads(json.dumps(criteria))
    with engine.begin() as conn:
        owned=conn.execute(select(assignments.c.id).where(assignments.c.id==assignment_id,assignments.c.teacher_id==teacher_id)).first()
        if not owned: return None
        latest=conn.execute(select(func.max(assignment_rubrics.c.version)).where(assignment_rubrics.c.assignment_id==assignment_id)).scalar() or 0
        version=int(latest)+1
        r=conn.execute(insert(assignment_rubrics).values(assignment_id=assignment_id,criteria_json=json.dumps(criteria,ensure_ascii=False),max_score=max_score,version=version,created_at=now,updated_at=now))
        return int(r.inserted_primary_key[0])

def set_assignment_config(assignment_id, teacher_id, attachment_required=False, allowed_extensions="", max_file_mb=25, allow_late=True):
    now=_iso(); vals=dict(attachment_required=int(bool(attachment_required)),allowed_extensions=allowed_extensions[:500],max_file_mb=max(1,min(int(max_file_mb),200)),allow_late=int(bool(allow_late)),updated_at=now)
    with engine.begin() as conn:
        if not conn.execute(select(assignments.c.id).where(assignments.c.id==assignment_id,assignments.c.teacher_id==teacher_id)).first(): return False
        ex=conn.execute(select(assignment_configs.c.assignment_id).where(assignment_configs.c.assignment_id==assignment_id)).scalar_one_or_none()
        if ex: conn.execute(update(assignment_configs).where(assignment_configs.c.assignment_id==assignment_id).values(**vals))
        else: conn.execute(insert(assignment_configs).values(assignment_id=assignment_id,**vals))
        return True

def submit_assignment_v2(assignment_id, student_id, content):
    now=_p345_now(); now_s=now.isoformat(); assignment=None
    with engine.begin() as conn:
        assignment=conn.execute(select(assignments).where(assignments.c.id==assignment_id)).mappings().first()
        if not assignment or not conn.execute(select(enrollments.c.id).where(enrollments.c.course_id==assignment["course_id"],enrollments.c.student_id==student_id,enrollments.c.status=="active")).first(): return None
        sub=conn.execute(select(assignment_submissions).where(assignment_submissions.c.assignment_id==assignment_id,assignment_submissions.c.student_id==student_id)).mappings().first()
        
        try:
            due_raw=str(assignment.get("due_date") or "").replace("Z","+00:00")
            due_dt=datetime.fromisoformat(due_raw) if due_raw else None
            if due_dt and due_dt.tzinfo is None: due_dt=due_dt.replace(tzinfo=timezone.utc)
            late=bool(due_dt and now > due_dt)
        except ValueError:
            late=False
        cfg=conn.execute(select(assignment_configs).where(assignment_configs.c.assignment_id==assignment_id)).mappings().first()
        if late and cfg and not bool(cfg["allow_late"]):
            raise ValueError("This assignment no longer accepts late submissions.")
        if sub:
            sid=int(sub["id"]); version=(conn.execute(select(func.max(submission_versions.c.version_no)).where(submission_versions.c.submission_id==sid)).scalar() or 0)+1
            conn.execute(update(assignment_submissions).where(assignment_submissions.c.id==sid).values(content=content,status="submitted",submitted_at=now_s,graded_at=None,score=None,feedback=None))
        else:
            r=conn.execute(insert(assignment_submissions).values(assignment_id=assignment_id,student_id=student_id,content=content,status="submitted",submitted_at=now_s)); sid=int(r.inserted_primary_key[0]); version=1
        conn.execute(insert(submission_versions).values(submission_id=sid,version_no=version,content=content,submitted_at=now_s,late=int(late),content_hash=hashlib.sha256(content.encode()).hexdigest()))
        needs_attachment=bool(cfg and cfg["attachment_required"])
        attachment_count=conn.execute(select(func.count()).select_from(assignment_attachments).where(assignment_attachments.c.submission_id==sid)).scalar_one()
        status="awaiting_attachment" if needs_attachment and attachment_count==0 else "submitted"
        if status != "submitted": conn.execute(update(assignment_submissions).where(assignment_submissions.c.id==sid).values(status=status))
        return {"submission_id":sid,"version":version,"late":bool(late),"status":status,"attachment_required":needs_attachment,"attachment_count":attachment_count}

def similarity_check(submission_id, student_id):
    with engine.begin() as conn:
        q=select(assignment_submissions, assignments.c.course_id.label("course_id"), assignments.c.title.label("assignment_title")).join(assignments,assignment_submissions.c.assignment_id==assignments.c.id).where(assignment_submissions.c.id==submission_id,assignment_submissions.c.student_id==student_id)
        sub=conn.execute(q).mappings().first()
        if not sub: return None
        corpus=conn.execute(
            select(assignment_submissions.c.id,assignment_submissions.c.student_id,assignment_submissions.c.content)
            .join(assignments,assignment_submissions.c.assignment_id==assignments.c.id)
            .where(assignment_submissions.c.assignment_id==sub["assignment_id"], assignment_submissions.c.id!=submission_id, assignment_submissions.c.student_id!=student_id)
        ).mappings().all()
        text_tokens=_tokens(sub["content"]); text=" ".join(text_tokens); matches=[]
        for row in corpus:
            other_tokens=_tokens(row["content"]); other=" ".join(other_tokens)
            ratio=SequenceMatcher(None,text,other).ratio() if text and other else 0.0
            blocks=SequenceMatcher(None,text_tokens,other_tokens).get_matching_blocks() if text_tokens and other_tokens else []
            passages=[]
            for b in blocks:
                if b.size>=8: passages.append(" ".join(text_tokens[b.a:b.a+b.size])[:600])
            if ratio>=0.45:
                matches.append({"submission_id":row["id"],"student_id":row["student_id"],"similarity":round(ratio,4),"matching_passages":passages[:5]})
        matches.sort(key=lambda x:-x["similarity"]); score=max([m["similarity"] for m in matches] or [0.0])
        r=conn.execute(insert(similarity_reports).values(submission_id=submission_id,similarity_score=score,match_count=len(matches),matches_json=json.dumps(matches[:20],ensure_ascii=False),created_at=_iso()))
        return {"report_id":r.inserted_primary_key[0],"similarity_score":score,"match_count":len(matches),"matches":matches[:20],"scope":"same-assignment, excluding the submitting student"}

def ai_grade(submission_id, teacher_id=None):
    now=_iso()
    with engine.begin() as conn:
        q=select(assignment_submissions, assignments.c.teacher_id, assignments.c.id.label("assignment_ref_id")).join(assignments,assignment_submissions.c.assignment_id==assignments.c.id).where(assignment_submissions.c.id==submission_id)
        row=conn.execute(q).mappings().first()
        if not row or (teacher_id and row["teacher_id"]!=teacher_id): return None
        rubric=conn.execute(select(assignment_rubrics).where(assignment_rubrics.c.assignment_id==row["assignment_ref_id"]).order_by(assignment_rubrics.c.version.desc())).mappings().first()
        # Optional hosted AI can enrich the pre-grade; the deterministic rubric remains the safe offline fallback.
        try:
            from services.ai_provider import get_provider
            provider=get_provider()
            if provider.name != "unconfigured":
                criteria_text=rubric["criteria_json"] if rubric else "[]"
                raw=provider.generate(
                    f"Return ONLY JSON with keys score (0-100), confidence (0-1), evidence (array of short strings). Rubric: {criteria_text}. Submission: {row['content'][:12000]}",
                    system="You are an educational pre-grading assistant. Suggest, never finalize, a grade. Be evidence-based and conservative.", max_tokens=700
                )
                try:
                    data=json.loads(raw)
                except Exception:
                    cleaned=str(raw).strip().replace("```json","").replace("```","").strip()
                    start, end = cleaned.find("{"), cleaned.rfind("}")
                    data=json.loads(cleaned[start:end+1]) if start >= 0 and end > start else {}
                score=max(0,min(100,int(data.get("score",0)))); conf=max(0.0,min(1.0,float(data.get("confidence",0.5)))); evidence=[{"criterion":"ai-evidence","signal":str(x)[:500]} for x in (data.get("evidence") or [])]
                r=conn.execute(insert(ai_grade_suggestions).values(submission_id=submission_id,rubric_version=rubric["version"] if rubric else None,suggested_score=score,confidence=conf,evidence_json=json.dumps(evidence),model=provider.name,status="pending",created_at=now))
                return {"suggestion_id":r.inserted_primary_key[0],"suggested_score":score,"confidence":conf,"evidence":evidence,"model":provider.name,"finalized":False}
        except Exception:
            pass
        if rubric:
            criteria=json.loads(rubric["criteria_json"]); max_score=int(rubric["max_score"])
            evidence=[]; earned=0.0; text=row["content"].casefold()
            for c in criteria:
                weight=float(c.get("weight",1)); keywords=[str(x).casefold() for x in c.get("keywords",[])]; hit=sum(1 for k in keywords if k and k in text)
                criterion_score=(hit/max(1,len(keywords))) if keywords else min(1.0,len(text)/1000)
                earned+=criterion_score*weight; evidence.append({"criterion":c.get("name","criterion"),"signal":round(criterion_score,3)})
            total_weight=sum(float(c.get("weight",1)) for c in criteria) or 1
            score=int(round(max_score*(earned/total_weight))); conf=min(0.95,max(0.25,0.5+min(0.45,len(text)/2000)))
        else:
            score=max(0,min(100,round(min(1.0,len(row["content"])/1500)*100))); conf=min(0.7,0.35+len(row["content"])/5000); evidence=[{"criterion":"submission completeness","signal":round(min(1.0,len(row["content"])/1500),3)}]; rubric=None
        r=conn.execute(insert(ai_grade_suggestions).values(submission_id=submission_id,rubric_version=rubric["version"] if rubric else None,suggested_score=score,confidence=conf,evidence_json=json.dumps(evidence),created_at=now))
        return {"suggestion_id":r.inserted_primary_key[0],"suggested_score":score,"confidence":conf,"evidence":evidence,"finalized":False}

def grade_assignment_v2(submission_id, teacher_id, score, feedback):
    now=_iso(); score=max(0,min(100,int(score)))
    student_id=None; assignment_id=None; assignment_title="Assignment"
    with engine.begin() as conn:
        row=conn.execute(select(assignment_submissions,assignments.c.teacher_id,assignments.c.course_id,assignments.c.title.label("assignment_title")).join(assignments,assignment_submissions.c.assignment_id==assignments.c.id).where(assignment_submissions.c.id==submission_id)).mappings().first()
        if not row or row["teacher_id"]!=teacher_id: return None
        student_id=row["student_id"]; assignment_id=row["assignment_id"]; assignment_title=row.get("assignment_title") or assignment_title
        conn.execute(insert(assignment_grade_history).values(submission_id=submission_id,teacher_id=teacher_id,score=score,feedback=feedback[:10000],source="teacher",created_at=now))
        conn.execute(update(assignment_submissions).where(assignment_submissions.c.id==submission_id).values(score=score,feedback=feedback,status="graded",graded_at=now))
    try:
        database = __import__("database")
        database.record_learning_answer(student_id, assignment_title, score >= 60, 0, source="assignment")
        database.log_learning_event(student_id, "assignment_graded", "assignment", assignment_id, {"score":score,"teacher_id":teacher_id})
        database.audit(teacher_id, "assignment_final_grade", "assignment_submission", submission_id, metadata_json=json.dumps({"score":score,"student_id":student_id}), after={"score":score,"feedback":feedback[:10000]})
    except Exception:
        pass
    return {"submission_id":submission_id,"score":score,"feedback":feedback,"source":"teacher","teacher_final":True}

def get_assignment_details(assignment_id, actor_id, role):
    with engine.connect() as conn:
        a=conn.execute(select(assignments).where(assignments.c.id==assignment_id)).mappings().first()
        if not a: return None
        allowed = role=="teacher" and a["teacher_id"]==actor_id or (role=="student" and conn.execute(select(enrollments.c.id).where(enrollments.c.course_id==a["course_id"],enrollments.c.student_id==actor_id,enrollments.c.status=="active")).first())
        if not allowed: return None
        rubrics=conn.execute(select(assignment_rubrics).where(assignment_rubrics.c.assignment_id==assignment_id).order_by(assignment_rubrics.c.version.desc())).mappings().all()
        subs=conn.execute(select(assignment_submissions).where(assignment_submissions.c.assignment_id==assignment_id).order_by(assignment_submissions.c.id.desc())).mappings().all()
        return {"assignment":dict(a),"rubric":dict(rubrics[0]) if rubrics else None,"submissions":[dict(s) for s in subs] if role=="teacher" else [dict(s) for s in subs if s["student_id"]==actor_id]}


def rebuild_search_index_v2():
    started=_iso(); count=errors=0
    with engine.begin() as conn:
        r=conn.execute(insert(search_index_runs).values(status="running",started_at=started)); run_id=r.inserted_primary_key[0]
        try:
            conn.execute(delete(search_documents).where(search_documents.c.source.like("phase5:%")))
            conn.execute(delete(search_media_documents))
            rows=[]
            for c in conn.execute(select(courses)).mappings():
                rows.append(("course",c["id"],c["title"],c.get("subject") or "","en","phase5:course",{"subject":c.get("subject") or "","course_id":c["id"],"level":c.get("level")}))
            for tr in conn.execute(select(course_translations, courses.c.subject.label("subject")).join(courses, courses.c.id == course_translations.c.course_id)).mappings():
                rows.append(("course",tr["course_id"],tr["title"],f"{tr.get('description') or ''} {tr.get('subject') or ''}",str(tr["language"]),"phase5:course-translation",{"subject":tr.get("subject") or "","course_id":tr["course_id"],"level":None}))
            for n in conn.execute(select(notes,courses.c.title.label("course_title"),courses.c.subject.label("subject")).join(courses,courses.c.id==notes.c.course_id)).mappings():
                rows.append(("note",n["id"],n["title"],f"{n['content']} {n['course_title']} {n['subject']}","en","phase5:note",{"subject":n.get("subject") or "","course_id":n["course_id"],"level":n.get("level")}))
            for x in conn.execute(select(resources,courses.c.title.label("course_title"),courses.c.subject.label("subject")).join(courses,courses.c.id==resources.c.course_id)).mappings():
                rows.append(("resource",x["id"],x["title"],f"{x.get('description') or ''} {x.get('kind') or ''} {x.get('course_title') or ''}","en","phase5:resource",{"subject":x.get("subject") or "","course_id":x["course_id"],"level":x.get("level")}))
            for a in conn.execute(select(assignments,courses.c.title.label("course_title"),courses.c.subject.label("subject")).join(courses,courses.c.id==assignments.c.course_id)).mappings():
                rows.append(("assignment",a["id"],a["title"],f"{a['instructions']} {a['course_title']} {a['subject']}","en","phase5:assignment",{"subject":a.get("subject") or "","course_id":a["course_id"],"level":a.get("level")}))
            for f in conn.execute(select(flashcards)).mappings():
                nid=f.get("note_id"); cid=None; subj=""
                if nid:
                    cid=conn.execute(select(notes.c.course_id).where(notes.c.id==nid)).scalar_one_or_none()
                    if cid: subj=conn.execute(select(courses.c.subject).where(courses.c.id==cid)).scalar_one_or_none() or ""
                rows.append(("flashcard",f["id"],f["question"],f["answer"],"en","phase5:flashcard",{"subject":subj,"course_id":cid,"level":None}))
            for k in conn.execute(select(knowledge_concepts,notes.c.title.label("note_title"),notes.c.course_id,courses.c.subject).join(notes,notes.c.id==knowledge_concepts.c.note_id).join(courses,courses.c.id==notes.c.course_id)).mappings():
                rows.append(("topic",k["id"],k["name"],f"{k.get('keywords') or ''} {k['note_title']}","en","phase5:topic",{"subject":k.get("subject") or "","course_id":k["course_id"],"level":None}))
            if rows:
                conn.execute(insert(search_documents),[{"entity_type":t,"entity_id":eid,"title":title,"body":body,"language":lang,"source":src,"metadata_json":json.dumps(meta or {},ensure_ascii=False),"updated_at":_iso()} for t,eid,title,body,lang,src,meta in rows])
                count += len(rows)
            media_rows=[]
            for c in conn.execute(select(conversation_chunks)).mappings():
                media_rows.append({"entity_type":"transcript","entity_id":str(c["id"]),"owner_id":c["user_id"],"title":f"Conversation {c['session_id']} · {c['chunk_index']}","body":c["summary"],"language":"en","metadata_json":json.dumps({"session_id":c["session_id"],"chunk_index":c["chunk_index"]}),"updated_at":c["created_at"]})
            for m in conn.execute(select(media_assets).where(media_assets.c.mime_type.ilike("audio/%"))).mappings():
                media_rows.append({"entity_type":"audio_note","entity_id":str(m["id"]),"owner_id":m["owner_id"],"title":str(m.get("source_key") or m["id"]),"body":f"{m.get('mime_type') or ''} duration {m.get('duration_seconds') or 0}s", "language":"en","metadata_json":json.dumps({"mime_type":m.get("mime_type"),"duration_seconds":m.get("duration_seconds"),"status":m.get("status")}),"updated_at":m["updated_at"]})
            if media_rows:
                conn.execute(insert(search_media_documents),media_rows); count += len(media_rows)
            conn.execute(update(search_index_runs).where(search_index_runs.c.id==run_id).values(status="completed",indexed_count=count,error_count=errors,finished_at=_iso()))
        except Exception:
            errors+=1
            conn.execute(update(search_index_runs).where(search_index_runs.c.id==run_id).values(status="failed",indexed_count=count,error_count=errors,finished_at=_iso()))
            raise
    return {"run_id":run_id,"status":"completed","indexed_count":count,"error_count":errors}

def _accessible_entity_ids(conn, user_id, role):
    course_ids={r[0] for r in conn.execute(select(courses.c.id).where(courses.c.teacher_id==user_id)).all()}
    course_ids |= {r[0] for r in conn.execute(select(enrollments.c.course_id).where(enrollments.c.student_id==user_id,enrollments.c.status=="active")).all()}
    return course_ids

def _metadata(d):
    try: return json.loads(d.get("metadata_json") or "{}")
    except Exception: return {}

def _search_score(title, body, query, tokens):
    title_l=str(title or "").casefold(); text=f"{title_l} {body or ''}".casefold();
    if not any(tok in text for tok in tokens): return 0.0
    score=sum(1 for tok in tokens if tok in text)/max(1,len(tokens))
    phrase=query.casefold()
    if phrase in text: score += 1.0
    if phrase in title_l: score += 1.0
    score += sum(0.25 for tok in tokens if tok in title_l)
    return score

def search_global_v2(user_id, role, query, language=None, entity_type=None, subject=None, course_id=None, level=None, date_from=None, date_to=None, limit=30, offset=0):
    query=(query or "").strip(); limit=max(1,min(int(limit),100)); offset=max(0,int(offset))
    if not query: return {"query":"","results":[],"total":0,"filters":{}}
    tokens=_tokens(query); language=language.casefold().strip() if language else None; entity_type=entity_type.casefold().strip() if entity_type else None; subject=subject.casefold().strip() if subject else None; level=level.casefold().strip() if level else None
    with engine.connect() as conn:
        course_ids=_accessible_entity_ids(conn,user_id,role); scored=[]
        docs=conn.execute(select(search_documents)).mappings().all()
        for d in docs:
            t=str(d["entity_type"]).casefold(); meta=_metadata(d); allowed=False; parent_course=meta.get("course_id")
            if t=="course": allowed=d["entity_id"] in course_ids or role in {"institution_admin","platform_admin"}; parent_course=d["entity_id"]
            elif t in {"note","resource","assignment"}: allowed=parent_course in course_ids
            elif t=="flashcard": allowed=parent_course in course_ids
            elif t=="topic": allowed=parent_course in course_ids
            else: allowed=role in {"institution_admin","platform_admin"}
            if not allowed: continue
            if language and str(d.get("language") or "").casefold()!=language: continue
            if entity_type and t!=entity_type: continue
            if course_id and parent_course!=course_id: continue
            if level and str(meta.get("level") or "").casefold()!=level: continue
            if subject and subject not in str(meta.get("subject") or "").casefold(): continue
            updated=str(d.get("updated_at") or "")
            if date_from and updated < date_from: continue
            if date_to and updated > date_to: continue
            score=_search_score(d["title"],d["body"],query,tokens)
            if score<=0: continue
            x=dict(d); x["relevance"]=round(score,4); x["snippet"]=_snippet(str(d["body"] or d["title"]),tokens); x["group"]=t; scored.append(x)
        media=conn.execute(select(search_media_documents)).mappings().all()
        for d in media:
            t=str(d["entity_type"]).casefold(); allowed=(d["owner_id"]==user_id or role in {"institution_admin","platform_admin"})
            if not allowed: continue
            if language and str(d.get("language") or "").casefold()!=language: continue
            if entity_type and t!=entity_type: continue
            if date_from and str(d.get("updated_at") or "")<date_from: continue
            if date_to and str(d.get("updated_at") or "")>date_to: continue
            meta=_metadata(d)
            if subject and subject not in str(meta.get("subject") or "").casefold(): continue
            score=_search_score(d["title"],d["body"],query,tokens)
            if score<=0: continue
            x=dict(d); x["relevance"]=round(score,4); x["snippet"]=_snippet(str(d["body"] or d["title"]),tokens); x["group"]=t; scored.append(x)
        scored.sort(key=lambda x:(-x["relevance"],str(x.get("updated_at") or "")), reverse=False)
        total=len(scored); return {"query":query,"results":scored[offset:offset+limit],"total":total,"filters":{"entity_type":entity_type,"language":language,"subject":subject,"course_id":course_id,"level":level,"date_from":date_from,"date_to":date_to}}

def _snippet(text,tokens):
    raw=str(text or "")[:800]
    for tok in tokens:
        i=raw.casefold().find(tok)
        if i>=0: return raw[max(0,i-100):i+300]
    return raw[:300]
