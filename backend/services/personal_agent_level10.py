"""Level 10: deterministic personal learning agent orchestration."""
from __future__ import annotations
from datetime import datetime, timedelta, timezone
from typing import Any


def _dt(s=None):
    if not s: return datetime.now(timezone.utc)
    x=datetime.fromisoformat(str(s).replace('Z','+00:00'))
    return x.replace(tzinfo=timezone.utc) if x.tzinfo is None else x

def plan_goal(goal:str, deadline:str, daily_minutes:int=30, mastery:dict[str,float]|None=None)->dict[str,Any]:
    end=_dt(deadline); now=datetime.now(timezone.utc); days=max(1,(end-now).days); mastery=mastery or {}
    weak=sorted(mastery.items(), key=lambda kv:kv[1])[:5]
    sessions=max(1,round((days*daily_minutes)/20))
    return {'goal':goal,'deadline':end.isoformat(),'days':days,'daily_minutes':max(10,min(180,int(daily_minutes))),
            'sessions_estimate':sessions,'priority_topics':[k for k,_ in weak],
            'adjustment_policy':{'low_accuracy':'increase_practice','high_mastery':'advance','overload':'reduce_intensity'}}

def adapt_plan(plan:dict[str,Any], accuracy:float, fatigue:float=0.0)->dict[str,Any]:
    p=dict(plan); minutes=int(p.get('daily_minutes',30))
    if fatigue>=0.75: minutes=max(10,minutes-10)
    elif accuracy<0.55: minutes=min(180,minutes+10)
    elif accuracy>0.85 and fatigue<0.35: minutes=min(180,minutes+5)
    p['daily_minutes']=minutes; p['last_adjustment']={'accuracy':round(float(accuracy),3),'fatigue':round(float(fatigue),3)}
    return p

def fatigue_score(minutes:int, accuracy:float, speed_change:float=0.0, late_night:bool=False)->float:
    score=0.0
    if minutes>90: score+=min(0.45,(minutes-90)/120)
    if accuracy<0.55: score+=0.20
    if speed_change>0.35: score+=0.20
    if late_night: score+=0.15
    return round(min(1.0,score),3)

def next_nudge(topic:str, due:bool=True)->dict[str,str]:
    return {'title':('Revision due' if due else 'Keep going'), 'message':f'{topic} is ready for a focused 10-minute practice session.'}

def reflection_prompt()->list[str]:
    return ['How confident did you feel today (1–5)?','Which step or concept felt least clear?','What would you like to practise next?']

def agent_snapshot(goal:str, plan:dict[str,Any], weak_topics:list[str], fatigue:float)->dict[str,Any]:
    return {'goal':goal,'plan':plan,'weak_topics':weak_topics[:10],'fatigue_index':fatigue,
            'next_action': next_nudge(weak_topics[0] if weak_topics else 'your next topic', bool(weak_topics)),
            'reflection_questions':reflection_prompt()}

def build_daily_schedule(plan:dict[str,Any], topics:list[str]|None=None)->list[dict[str,Any]]:
    topics=topics or plan.get('priority_topics') or ['Core revision']
    minutes=max(10,int(plan.get('daily_minutes',30)))
    blocks=[]
    for i,topic in enumerate(topics[:4]):
        share=max(5,round(minutes/max(1,min(4,len(topics)))))
        blocks.append({'position':i+1,'topic':topic,'minutes':share,'mode':'practice' if i%2==0 else 'retrieval'})
    return blocks
