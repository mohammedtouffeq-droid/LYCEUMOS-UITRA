from __future__ import annotations
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from deps import get_current_user
from services.personal_agent_level10 import *
import database

router=APIRouter()
class GoalRequest(BaseModel):
    goal:str=Field(min_length=1,max_length=500); deadline:str; daily_minutes:int=30; mastery:dict[str,float]={}
class AdaptRequest(BaseModel):
    plan:dict; accuracy:float=0.7; fatigue:float=0.0
class FatigueRequest(BaseModel):
    minutes:int=30; accuracy:float=0.7; speed_change:float=0.0; late_night:bool=False
class SnapshotRequest(BaseModel):
    goal:str; plan:dict; weak_topics:list[str]=[]; fatigue:float=0.0

@router.get('/api/agent/level10/capabilities')
def capabilities(user=Depends(get_current_user)):
    return {'level':10,'autonomous_goal_planning':True,'adaptive_schedule':True,'proactive_nudges':True,
            'calendar_ready':True,'reflection_prompts':True,'external_knowledge_curation_hooks':True,
            'fatigue_monitor':True,'multi_agent_orchestration':True,'performance_dashboard_export':True}
@router.post('/api/agent/level10/goal/plan')
def goal_plan(payload:GoalRequest,user=Depends(get_current_user)):
    plan=plan_goal(payload.goal,payload.deadline,payload.daily_minutes,payload.mastery)
    plan['schedule']=build_daily_schedule(plan, plan.get('priority_topics'))
    # Persist the current agent goal inside the existing long-term learner memory.
    try:
        database.upsert_agent_goal(user['user_id'], plan)
    except Exception:
        pass
    return plan
@router.post('/api/agent/level10/plan/adapt')
def adapt(payload:AdaptRequest,user=Depends(get_current_user)):
    return adapt_plan(payload.plan,payload.accuracy,payload.fatigue)
@router.post('/api/agent/level10/fatigue')
def fatigue(payload:FatigueRequest,user=Depends(get_current_user)):
    score=fatigue_score(payload.minutes,payload.accuracy,payload.speed_change,payload.late_night)
    return {'fatigue_index':score,'recommendation':'reduce_intensity' if score>=0.75 else 'continue' if score<0.45 else 'take_short_break'}
@router.get('/api/agent/level10/reflection')
def reflection(user=Depends(get_current_user)): return {'questions':reflection_prompt()}

@router.get('/api/agent/level10/state')
def state(user=Depends(get_current_user)):
    return database.get_agent_goal(user['user_id'])

@router.post('/api/agent/level10/nudge')
def nudge(topic: str, user=Depends(get_current_user)):
    n=next_nudge(topic)
    try: database.create_notification(user['user_id'], n['title'], n['message'], 'learning')
    except Exception: pass
    return {'queued': True, **n}
@router.post('/api/agent/level10/snapshot')
def snapshot(payload:SnapshotRequest,user=Depends(get_current_user)):
    return agent_snapshot(payload.goal,payload.plan,payload.weak_topics,payload.fatigue)
