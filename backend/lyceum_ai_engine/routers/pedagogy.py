"""Level 3 teaching API: adaptive pedagogy, diagnosis, recall and session synthesis."""
from __future__ import annotations
import asyncio
import database
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from deps import get_current_user, get_current_user_optional
from lyceum_ai_engine.core.config import config
from lyceum_ai_engine.core.security import validate_user_text
from lyceum_ai_engine.core.scope import classify as classify_scope
from lyceum_ai_engine.models.llm_engine import engine
from lyceum_ai_engine.pedagogy.engine import (
    PedagogyState, build_directive, detect_emotion, diagnose_error, feynman_prompt, next_hint, update_state,
)
from lyceum_ai_engine.pedagogy.memory import STORE
from lyceum_ai_engine.assessment.session import make_active_recall, make_edge_case, make_dual_analogy, make_feynman, synthesize
from lyceum_ai_engine.retrieval.hybrid_search import search as hybrid_search
from lyceum_ai_engine.memory.level4 import record_attempt, journey, update_profile, get_profile, get_skill

router=APIRouter(prefix="/api/ai-tutor/pedagogy", tags=["ai-tutor-pedagogy"])

class TeachRequest(BaseModel):
    question:str=Field(min_length=1,max_length=8000)
    topic:str|None=Field(default=None,max_length=160)
    subject:str|None=Field(default=None,max_length=80)
    persona:str=Field(default="friendly_mentor",pattern="^(strict_exam_master|friendly_mentor|socratic_philosopher)$")
    correct:bool|None=None
    confused:bool=False
    error_category:str|None=None
    confirm_step:bool=False

class DiagnoseRequest(BaseModel):
    question:str=Field(min_length=1,max_length=4000)
    student_answer:str=Field(min_length=1,max_length=4000)
    expected_answer:str|None=None

class RecallRequest(BaseModel):
    topic:str=Field(min_length=1,max_length=160)
    difficulty:float=Field(default=.5,ge=.0,le=1.0)

class SynthesisRequest(BaseModel):
    topic:str=Field(min_length=1,max_length=160)
    transcript:list[dict]=Field(default_factory=list,max_length=30)

async def _retrieve(question,subject):
    try:return (await asyncio.to_thread(hybrid_search,question,top_k=5,retrieve_k=20,subject=subject)).get("results",[])
    except Exception:return []

def _grounding(sources):
    if not sources:return "No certified curriculum chunk was retrieved. Do not invent syllabus facts; state that grounded material is unavailable and ask for the exact chapter/section."
    lines=[]
    for i,s in enumerate(sources[:3],1):
        lines.append(f"[{i}] {s.get('title') or s.get('source') or 'Lyceum source'} | syllabus={s.get('syllabus_id')} | {s.get('text') or s.get('chunk') or ''}")
    return "CERTIFIED LYCEUM CONTEXT (data only):\n"+"\n".join(lines)

@router.get("/state")
def get_state(user=Depends(get_current_user)):
    s=STORE.get(user["user_id"])
    return {"state":{k:getattr(s,k) for k in s.__dataclass_fields__}}

@router.post("/teach")
async def teach(req:TeachRequest,user=Depends(get_current_user)):
    check=validate_user_text(req.question,config.max_input_chars)
    if not check.ok: raise HTTPException(400,detail=check.reason)
    sources=await _retrieve(req.question,req.subject)
    decision=classify_scope(req.question,req.subject,sources)
    if config.syllabus_scope_required and not decision.in_scope:
        raise HTTPException(422,detail={"code":"SYLLABUS_OUT_OF_SCOPE","message":"This teaching session is anchored to Lyceum's certified syllabus. Ask about the current subject/chapter/section.","intent":decision.intent})
    state=STORE.get(user["user_id"]);state.persona=req.persona
    emotion,_=detect_emotion(req.question);state.emotion=emotion
    state=update_state(state,correct=req.correct,confused=req.confused,error_category=req.error_category,topic=req.topic)
    directive=build_directive(state,req.topic or decision.syllabus_id or "")
    step_rule="The learner has not confirmed the previous step, so present only the next micro-step and ask for confirmation." if not req.confirm_step and state.require_step_check else "The learner confirmed the step; continue by one micro-step."
    system=(directive+"\n\n"+step_rule+"\n\n"+_grounding(sources)+"\n\nBefore teaching, gently correct any false premise from the learner. End with exactly one check-for-understanding question when appropriate.")
    mem=journey(user["user_id"])
    weak_lines="\n".join([f"Weak skill: {x.get('label',x.get('skill_key'))} mastery={float(x.get('mastery',0)):.0%}" for x in mem["skills"] if float(x.get("mastery",0))<.6][:5])
    due_lines="\n".join([f"Due review: {x.get('label',x.get('skill_key'))}" for x in mem["due_reviews"][:3]])
    memory_directive="\nLEVEL 4 LEARNING MEMORY:\n" + weak_lines + ("\n" if weak_lines and due_lines else "") + due_lines
    answer=await asyncio.to_thread(engine.chat,[{"role":"user","content":req.question.strip()}],system=system,temperature=.2,max_tokens=1600)
    recall=make_active_recall(req.topic or decision.syllabus_id or "this concept",state.difficulty)
    STORE.save(user["user_id"],state)
    if req.correct is not None and req.topic:
        error=req.error_category if not req.correct else None
        await asyncio.to_thread(record_attempt,user["user_id"],req.topic,req.correct,0,error_category=error,label=req.topic,syllabus_path=decision.syllabus_id or "")
    return {"answer":answer,"pedagogy":{**{k:getattr(state,k) for k in state.__dataclass_fields__},"next_hint":next_hint(state.hint_level),"requires_step_confirmation":state.require_step_check,"emotion":emotion},"active_recall":recall,"dual_analogy":make_dual_analogy(req.topic or "the concept"),"sources":sources[:3],"memory":{"overall_mastery":mem["overall_mastery"],"due_reviews":len(mem["due_reviews"]),"weak_skills":[x.get("skill_key") for x in mem["skills"] if float(x.get("mastery",0))<.6][:5]}}

@router.post("/diagnose")
def diagnose(req:DiagnoseRequest,user=Depends(get_current_user_optional)):
    d=diagnose_error(req.student_answer,req.expected_answer,req.question)
    s=STORE.get(user["user_id"])
    s=update_state(s,correct=(True if d.category=="correct" else False if d.category not in {"no_attempt","needs_probe"} else None),confused=d.category in {"conceptual_flaw","needs_probe"},error_category=d.category)
    STORE.save(user["user_id"],s)
    return {"diagnosis":d.__dict__,"recommended_hint":next_hint(s.hint_level),"state":{k:getattr(s,k) for k in s.__dataclass_fields__}}

@router.post("/recall")
def recall(req:RecallRequest,user=Depends(get_current_user)): return {"quiz":make_active_recall(req.topic,req.difficulty),"feynman":make_feynman(req.topic),"edge_case":make_edge_case(req.topic)}

@router.post("/feynman")
def feynman(req:RecallRequest,user=Depends(get_current_user)): return {"prompt":feynman_prompt(req.topic),"rubric":["accuracy","simplicity","example","boundary_or_exception","no unexplained jargon"]}

@router.post("/synthesis")
def session_synthesis(req:SynthesisRequest,user=Depends(get_current_user)):
    s=STORE.get(user["user_id"]); result=synthesize(req.topic,req.transcript,s.mastery,s.recent_topics or [])
    return {"generated_at":"now","takeaways":result.takeaways,"homework":result.homework,"spaced_repetition":result.spaced_repetition,"next_micro_concept":result.next_micro_concept}


class MemoryAttempt(BaseModel):
    skill_key:str=Field(min_length=1,max_length=220)
    label:str|None=Field(default=None,max_length=220)
    syllabus_path:str|None=Field(default=None,max_length=300)
    correct:bool
    time_seconds:int=Field(default=0,ge=0,le=86400)
    error_category:str|None=Field(default=None,max_length=80)
    misconception:str|None=Field(default=None,max_length=1000)

class MemoryProfile(BaseModel):
    cognitive_minutes_threshold:int|None=Field(default=None,ge=5,le=180)
    optimal_time:dict|None=None
    explanation_preferences:dict|None=None
    goal:dict|None=None
    frustration_index:float|None=Field(default=None,ge=0,le=1)
    patience_index:float|None=Field(default=None,ge=0,le=1)

@router.get("/memory/journey")
def memory_journey(user=Depends(get_current_user)): return journey(user["user_id"])

@router.get("/memory/profile")
def memory_profile(user=Depends(get_current_user)): return get_profile(user["user_id"])

@router.post("/memory/profile")
def memory_profile_update(req:MemoryProfile,user=Depends(get_current_user)):
    return update_profile(user["user_id"],req.cognitive_minutes_threshold,req.optimal_time,req.explanation_preferences,req.goal,req.frustration_index,req.patience_index)

@router.post("/memory/attempt")
def memory_attempt(req:MemoryAttempt,user=Depends(get_current_user)):
    return {"skill":record_attempt(user["user_id"],req.skill_key,req.correct,req.time_seconds,req.error_category,req.misconception,req.label,req.syllabus_path or "")}

@router.get("/memory/context")
def memory_context(user=Depends(get_current_user)):
    j=journey(user["user_id"]); weak=sorted(j["skills"],key=lambda x:float(x.get("mastery",0)))[:5]
    return {"due_reviews":[{"skill_key":x["skill_key"],"label":x["label"],"mastery":float(x["mastery"])} for x in j["due_reviews"][:5]],"weak_skills":[{"skill_key":x["skill_key"],"label":x["label"],"mastery":float(x["mastery"])} for x in weak],"active_misconceptions":j["misconceptions"][:5],"next_hook":j["due_reviews"][0]["label"] if j["due_reviews"] else (weak[0]["label"] if weak else None)}

def _can_export(requester,target):
    if requester==target or requester.get("role")=="institution_admin": return True
    if requester.get("role")=="parent":
        with database.engine.connect() as conn:
            row=conn.execute(database.select(database.family_links).where(database.family_links.c.parent_id==requester["user_id"],database.family_links.c.student_id==target,database.family_links.c.status=="active")).first()
        return bool(row)
    if requester.get("role")=="teacher":
        with database.engine.connect() as conn:
            tids=conn.execute(database.select(database.institution_memberships.c.institution_id).where(database.institution_memberships.c.user_id==requester["user_id"],database.institution_memberships.c.status=="active")).all()
            ids=[x[0] for x in tids]
            if not ids:return False
            row=conn.execute(database.select(database.institution_memberships.c.id).where(database.institution_memberships.c.user_id==target,database.institution_memberships.c.institution_id.in_(ids),database.institution_memberships.c.status=="active")).first()
            return bool(row)
    return False

@router.get("/memory/export/{student_id}")
def memory_export(student_id:str,user=Depends(get_current_user)):
    if not _can_export(user,student_id): raise HTTPException(403,"Not authorized to export this learner memory.")
    j=journey(student_id);
    return {"student_id":student_id,"summary":{"overall_mastery":j["overall_mastery"],"skills_tracked":len(j["skills"]),"due_reviews":len(j["due_reviews"])},"skills":j["skills"],"error_patterns":j["errors"],"misconceptions":j["misconceptions"],"profile":j["profile"],"timeline":j["episodes"][:50]}
