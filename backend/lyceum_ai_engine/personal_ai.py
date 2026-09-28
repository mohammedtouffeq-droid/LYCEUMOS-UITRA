"""Level F Personal AI: deterministic learner state aggregation over durable Level 4 memory."""
from __future__ import annotations
import json, math, os
from datetime import datetime, timezone
from sqlalchemy import select, insert, update, func
import database
from lyceum_ai_engine.memory.level4 import journey, get_profile, update_profile

STYLE_KEYS = ("analogy", "proof", "steps", "visual", "direct", "socratic")

def _now(): return datetime.now(timezone.utc).isoformat()

def _json(v, default):
    try: return json.loads(v or "{}")
    except Exception: return default

def _student_profile(student_id):
    with database.engine.begin() as conn:
        row = conn.execute(select(database.learner_personal_profile).where(database.learner_personal_profile.c.student_id==student_id)).mappings().first()
        if not row:
            vals={"student_id":student_id,"preferred_name":None,"language":"en","timezone":"UTC","metadata_json":"{}","privacy_json":json.dumps({"personalization":True,"memory":True}),"updated_at":_now()}
            conn.execute(insert(database.learner_personal_profile).values(**vals)); return vals
        return dict(row)

def set_profile(student_id, preferred_name=None, language=None, timezone_name=None, metadata=None, privacy=None):
    cur=_student_profile(student_id)
    vals={"preferred_name":preferred_name if preferred_name is not None else cur.get("preferred_name"),"language":language if language is not None else cur.get("language","en"),"timezone":timezone_name if timezone_name is not None else cur.get("timezone","UTC"),"metadata_json":json.dumps(metadata if metadata is not None else _json(cur.get("metadata_json"),{}),ensure_ascii=False),"privacy_json":json.dumps(privacy if privacy is not None else _json(cur.get("privacy_json"),{}),ensure_ascii=False),"updated_at":_now()}
    with database.engine.begin() as conn: conn.execute(update(database.learner_personal_profile).where(database.learner_personal_profile.c.student_id==student_id).values(**vals))
    return _student_profile(student_id)

def observe_style(student_id, style, signal=1.0, source="conversation"):
    style=str(style).strip().lower()
    if style not in STYLE_KEYS: raise ValueError("unsupported style")
    with database.engine.begin() as conn:
        conn.execute(insert(database.learner_style_observations).values(student_id=student_id,style=style,signal=max(-1.0,min(1.0,float(signal))),source=str(source)[:50],created_at=_now()))

def style_profile(student_id):
    with database.engine.connect() as conn:
        rows=conn.execute(select(database.learner_style_observations.c.style,func.avg(database.learner_style_observations.c.signal).label("score"),func.count().label("observations")).where(database.learner_style_observations.c.student_id==student_id).group_by(database.learner_style_observations.c.style)).mappings().all()
    scores={r["style"]:round(float(r["score"] or 0),3) for r in rows}
    ranked=sorted(scores.items(),key=lambda x:(-x[1],x[0]))
    return {"scores":scores,"preferred":ranked[0][0] if ranked and ranked[0][1]>0 else None,"ranked":ranked}

def cognitive_load(student_id, recent_n=12):
    with database.engine.connect() as conn:
        rows=conn.execute(select(database.learning_answer_records.c.is_correct,database.learning_answer_records.c.time_spent_seconds).where(database.learning_answer_records.c.student_id==student_id).order_by(database.learning_answer_records.c.id.desc()).limit(recent_n)).all()
    if not rows:return {"level":"unknown","score":None,"basis":"insufficient_data"}
    avg=sum(int(r[1] or 0) for r in rows)/len(rows); error=1-sum(int(r[0]) for r in rows)/len(rows)
    score=max(0,min(1,.55*error+.45*min(1,avg/180)))
    return {"level":"high" if score>=.7 else "medium" if score>=.4 else "low","score":round(score,3),"basis":{"recent_answers":len(rows),"avg_seconds":round(avg,1),"error_rate":round(error,3)}}

def personal_context(student_id, topic=None):
    j=journey(student_id); profile=_student_profile(student_id); style=style_profile(student_id); load=cognitive_load(student_id)
    skills=j["skills"]
    if topic:
        t=topic.lower(); skills=[s for s in skills if t in str(s.get("skill_key","")).lower() or t in str(s.get("label","")).lower()]
    weak=sorted(skills,key=lambda s:float(s.get("mastery",0)))[:5]
    errors=j["errors"][:5]; misconceptions=j["misconceptions"][:5]; due=j["due_reviews"][:10]
    return {"student_profile":profile,"learning": {"overall_mastery":j["overall_mastery"],"weak_skills":weak,"due_reviews":due},"mistakes":{"patterns":errors,"misconceptions":misconceptions},"pedagogy":{"style":style,"cognitive_load":load,"profile":j["profile"]},"goals":_goals(student_id),"memory":{"recent_episodes":j["episodes"][:10]},"grounding":{"source":"durable_level4_tables+personal_profile","topic_filter":topic}}

def _goals(student_id):
    with database.engine.connect() as conn:
        rows=conn.execute(select(database.study_goals).where(database.study_goals.c.student_id==student_id,database.study_goals.c.status=="active").order_by(database.study_goals.c.id.desc()).limit(10)).mappings().all()
    return [dict(r) for r in rows]

def build_prompt_addendum(student_id, topic=None):
    c=personal_context(student_id,topic); name=c["student_profile"].get("preferred_name") or "student"; weak=c["learning"]["weak_skills"]; due=c["learning"]["due_reviews"]; style=c["pedagogy"]["style"].get("preferred"); mis=c["mistakes"]["misconceptions"]
    lines=[f"Personal learner context for {name}. Use only as guidance; do not invent facts."]
    if weak: lines.append("Weak skills: "+", ".join(str(x.get("label") or x.get("skill_key")) for x in weak))
    if due: lines.append("Due for review: "+", ".join(str(x.get("label") or x.get("skill_key")) for x in due[:5]))
    if mis: lines.append("Known misconceptions: "+", ".join(str(x.get("statement")) for x in mis[:3]))
    if style: lines.append("Observed preferred teaching style: "+style)
    lines.append("Never claim the learner remembers something unless it is present in this context.")
    return "\n".join(lines)
