"""Lyceum Future Learning Layer.

One canonical implementation for the forward-looking learning features.  The
module is deliberately provider-neutral: deterministic learning analytics and
simulations work locally; optional generative features use the existing AI
provider abstraction when configured.
"""
from __future__ import annotations
import json, math, secrets
from datetime import datetime, timezone, timedelta
from sqlalchemy import Table, Column, String, Integer, Text, ForeignKey, UniqueConstraint, select, insert, update
import database

# Future-learning tables are canonicalized in database.py. Keeping a single
# schema owner prevents module-reload/test-order bugs and avoids duplicate
# SQLAlchemy Table definitions.
learning_twin_profiles = database.learning_twin_profiles
lab_runs = database.future_lab_runs
family_links = database.family_links

future_experiences = [
    {"id":"ar-anatomy", "mode":"AR", "title":"3D Anatomy Explorer", "subjects":["biology","medicine"], "status":"experience-ready"},
    {"id":"vr-history", "mode":"VR", "title":"Immersive History Walk", "subjects":["history","social-science"], "status":"experience-ready"},
    {"id":"vr-physics-lab", "mode":"VR", "title":"Physics Laboratory", "subjects":["physics"], "status":"experience-ready"},
    {"id":"ar-engineering", "mode":"AR", "title":"Engineering Parts Explorer", "subjects":["engineering"], "status":"experience-ready"},
]

AI_TEAM = [
    {"id":"math", "name":"Math Tutor", "focus":"mathematics", "job":"Explain concepts, verify working and create targeted practice."},
    {"id":"science", "name":"Science Tutor", "focus":"science", "job":"Teach concepts, experiments and scientific reasoning."},
    {"id":"coding", "name":"Coding Mentor", "focus":"programming", "job":"Debug, explain algorithms and guide projects safely."},
    {"id":"language", "name":"Language Coach", "focus":"languages", "job":"Improve comprehension, writing and pronunciation."},
    {"id":"exam", "name":"Exam Coach", "focus":"assessment", "job":"Turn a syllabus into timed practice and revision priorities."},
    {"id":"career", "name":"Career Mentor", "focus":"career", "job":"Map skills, projects and credentials toward a goal."},
]


def _now(): return datetime.now(timezone.utc).isoformat()


def build_learning_twin(user_id: str) -> dict:
    records = database.get_learning_answer_records(user_id, limit=500)
    by_topic = {}
    for r in records:
        topic = r["topic"]
        x = by_topic.setdefault(topic, {"answers":0,"correct":0,"seconds":0})
        x["answers"] += 1; x["correct"] += int(r["is_correct"]); x["seconds"] += int(r.get("time_spent_seconds") or 0)
    topics=[]
    for topic, x in by_topic.items():
        accuracy=round(100*x["correct"]/max(1,x["answers"]),1)
        avg=round(x["seconds"]/max(1,x["answers"]),1)
        topics.append({"topic":topic,"accuracy":accuracy,"avg_seconds":avg,"mastery":"strong" if accuracy>=80 else "developing" if accuracy>=60 else "needs_support"})
    topics.sort(key=lambda x:(x["accuracy"],-x["avg_seconds"]))
    profile={"learner_type":"adaptive","topics":topics[:50],"strengths":[t["topic"] for t in topics if t["accuracy"]>=80][:5],"focus_areas":[t["topic"] for t in topics if t["accuracy"]<70][:5],"updated_at":_now()}
    with database.engine.begin() as conn:
        existing=conn.execute(select(learning_twin_profiles.c.user_id).where(learning_twin_profiles.c.user_id==user_id)).first()
        if existing:
            conn.execute(update(learning_twin_profiles).where(learning_twin_profiles.c.user_id==user_id).values(profile_json=json.dumps(profile),updated_at=profile["updated_at"]))
        else:
            conn.execute(insert(learning_twin_profiles).values(user_id=user_id,profile_json=json.dumps(profile),updated_at=profile["updated_at"]))
    return profile


def get_learning_twin(user_id: str):
    with database.engine.connect() as conn:
        row=conn.execute(select(learning_twin_profiles).where(learning_twin_profiles.c.user_id==user_id)).mappings().first()
    return json.loads(row["profile_json"]) if row else build_learning_twin(user_id)


def ai_team_response(user_id: str, specialist: str, prompt: str) -> dict:
    selected=next((x for x in AI_TEAM if x["id"]==specialist),None)
    if not selected: raise ValueError("Unknown AI specialist.")
    # Provider abstraction is the only place that can produce generative output.
    from services.ai_provider import get_provider
    try:
        provider=get_provider()
        output=provider.generate(prompt, system=f"You are Lyceum's {selected['name']}. {selected['job']} Keep answers educational, concise and safe.", workflow=f"future-{specialist}")
        return {"specialist":selected,"status":"completed","output":output}
    except Exception:
        return {"specialist":selected,"status":"local-fallback","output":f"{selected['name']}: Start by breaking the problem into one small step, then check your work before moving on. AI provider is not configured for generative responses."}


def translate_learning_content(text: str, source_language: str, target_language: str, level: str="same") -> dict:
    if source_language == target_language:
        return {"status":"completed","text":text,"adapted_level":level,"method":"identity"}
    from services.ai_provider import get_provider
    try:
        provider=get_provider()
        output=provider.generate(text, system=f"Translate educational content from {source_language} to {target_language}. Preserve formulas, code, names and factual meaning. Adapt vocabulary to {level} level.", workflow="curriculum-translation")
        return {"status":"completed","text":output,"adapted_level":level,"method":"ai-provider"}
    except Exception:
        return {"status":"provider-required","text":text,"adapted_level":level,"method":"safe-fallback","message":"Connect an AI provider to translate arbitrary educational text; Lyceum will not invent a translation."}


def simulate_lab(user_id: str, lab_type: str, p: dict) -> dict:
    if lab_type=="projectile":
        v=float(p.get("velocity",10)); angle=float(p.get("angle",45)); g=float(p.get("gravity",9.81)); h=float(p.get("height",0))
        if v<0 or g<=0 or not 0<=angle<=90: raise ValueError("Invalid projectile parameters.")
        rad=math.radians(angle); vx=v*math.cos(rad); vy=v*math.sin(rad); t=(vy+math.sqrt(max(0,vy*vy+2*g*h)))/g
        result={"time_seconds":round(t,4),"range_meters":round(vx*t,4),"max_height_meters":round(h+vy*vy/(2*g),4)}
    elif lab_type=="ohms-law":
        v=float(p.get("voltage",5)); r=float(p.get("resistance",10));
        if r<=0: raise ValueError("Resistance must be greater than zero.")
        result={"current_amps":round(v/r,6),"power_watts":round(v*v/r,6)}
    elif lab_type=="ideal-gas":
        n=float(p.get("moles",1)); temp=float(p.get("temperature_k",300)); volume=float(p.get("volume_m3",1)); R=8.314462618
        if n<=0 or temp<=0 or volume<=0: raise ValueError("Moles, temperature and volume must be positive.")
        result={"pressure_pa":round(n*R*temp/volume,4)}
    else:
        raise ValueError("Unsupported lab. Choose projectile, ohms-law, or ideal-gas.")
    with database.engine.begin() as conn:
        row=conn.execute(insert(lab_runs).values(user_id=user_id,lab_type=lab_type,parameters_json=json.dumps(p),result_json=json.dumps(result),created_at=_now()))
        return {"id":row.inserted_primary_key[0],"lab_type":lab_type,"parameters":p,"result":result}


def create_family_invite(parent_id: str, student_id: str) -> dict:
    code=secrets.token_urlsafe(18)
    expires=(datetime.now(timezone.utc)+timedelta(hours=24)).isoformat()
    with database.engine.begin() as conn:
        # Only one active/pending relationship per pair.
        existing=conn.execute(select(family_links).where(family_links.c.parent_id==parent_id,family_links.c.student_id==student_id)).mappings().first()
        if existing:
            conn.execute(update(family_links).where(family_links.c.id==existing["id"]).values(invite_code=code,status="pending",expires_at=expires))
            return {"code":code,"expires_at":expires}
        r=conn.execute(insert(family_links).values(parent_id=parent_id,student_id=student_id,invite_code=code,status="pending",expires_at=expires,created_at=_now()))
        return {"id":r.inserted_primary_key[0],"code":code,"expires_at":expires}


def accept_family_invite(parent_id: str, code: str) -> bool:
    now=datetime.now(timezone.utc)
    with database.engine.begin() as conn:
        row=conn.execute(select(family_links).where(family_links.c.invite_code==code,family_links.c.parent_id==parent_id)).mappings().first()
        if not row or row["status"]!="pending": return False
        if row["expires_at"] and datetime.fromisoformat(row["expires_at"])<now: return False
        conn.execute(update(family_links).where(family_links.c.id==row["id"]).values(status="active",invite_code=None))
        return True


def family_dashboard(parent_id: str) -> list[dict]:
    with database.engine.connect() as conn:
        rows=conn.execute(select(family_links).where(family_links.c.parent_id==parent_id,family_links.c.status=="active")).mappings().all()
    result=[]
    for row in rows:
        usage=database.get_learning_usage(row["student_id"])
        mastery=database.get_mastery_map(row["student_id"])
        result.append({"student_id":row["student_id"],"usage":usage,"mastery":mastery[:10]})
    return result


def skill_passport(user_id: str) -> dict:
    return {"owner_id":user_id,"skills":database.list_skills(user_id),"credentials":database.list_user_credentials(user_id),"issued_at":_now()}
