from __future__ import annotations
import json, math
from datetime import datetime, timezone
from typing import Any
from sqlalchemy import select, insert, update
import database
from database import engine
from database.tier56 import exam_sprint_sessions, exam_sprint_tasks, tier56_now


def _parse_iso(value: str|None):
    if not value: return None
    x=value.replace('Z','+00:00')
    dt=datetime.fromisoformat(x)
    if dt.tzinfo is None: dt=dt.replace(tzinfo=timezone.utc)
    return dt

def _graph_evidence(user_id: str, course_id: int|None):
    try:
        graph=database.get_personal_learning_graph(user_id) or {}
    except Exception:
        graph={}
    nodes=graph.get('nodes',[]) if isinstance(graph,dict) else []
    weak=[]
    for n in nodes:
        subject=str(n.get('subject') or '')
        if course_id and subject and not str(course_id)==subject and False:
            pass
        mastery=n.get('mastery')
        if mastery is not None:
            weak.append({'topic':str(n.get('topic') or 'Unknown'), 'subject':subject, 'mastery':float(mastery), 'accuracy':n.get('accuracy'),'attempts':int(n.get('attempts') or 0),'status':n.get('status'),'evidence':'personal_learning_graph'})
    weak.sort(key=lambda x:(x['mastery'], -x['attempts']))
    return weak, graph

def _mistake_evidence(user_id: str) -> list[dict]:
    """Collect only explicit performance failures; never infer unsupported exam predictions."""
    out=[]
    try:
        from database.phase345 import review_items, review_attempts
        with engine.connect() as c:
            rows=c.execute(
                select(review_items.c.prompt, review_attempts.c.created_at, review_attempts.c.response_seconds)
                .join(review_attempts, review_attempts.c.review_item_id==review_items.c.id)
                .where(review_attempts.c.student_id==user_id, review_attempts.c.correctness==0)
                .order_by(review_attempts.c.created_at.desc()).limit(30)
            ).mappings().all()
        for r in rows:
            out.append({'topic':str(r.get('prompt') or 'Memory review failure')[:255],'source':'spaced-repetition-miss','created_at':r.get('created_at')})
    except Exception:
        pass
    try:
        from database.tier1 import reality_checks
        with engine.connect() as c:
            rows=c.execute(select(reality_checks.c.topic,reality_checks.c.score,reality_checks.c.completed_at).where(reality_checks.c.user_id==user_id,reality_checks.c.status=='needs_repair').order_by(reality_checks.c.id.desc()).limit(20)).mappings().all()
        for r in rows:
            out.append({'topic':str(r.get('topic') or 'Reality check repair')[:255],'source':'ai-reality-check-failure','created_at':r.get('completed_at'),'score':r.get('score')})
    except Exception:
        pass
    return out

def _topic_rows(syllabus: list[Any]):
    out=[]
    for item in syllabus or []:
        if isinstance(item,str) and item.strip(): out.append({'topic':item.strip()[:255]})
        elif isinstance(item,dict) and str(item.get('topic') or '').strip(): out.append({'topic':str(item['topic']).strip()[:255],'weight':float(item.get('weight') or 1),'required':bool(item.get('required',True))})
    return out

def _pattern_weights(pattern: dict, topics: list[dict]):
    mapping={str(k).strip().lower():float(v) for k,v in (pattern.get('topic_weights') or {}).items() if isinstance(v,(int,float))}
    return mapping

def _build_plan(available_minutes:int, weak:list[dict], syllabus:list[dict], pattern:dict):
    available=max(30,min(int(available_minutes),1440))
    pweights=_pattern_weights(pattern,syllabus)
    items={x['topic'].lower():dict(x,mastery=None,base=35.0, evidence=['syllabus']) for x in syllabus}
    for w in weak:
        key=w['topic'].lower()
        item=items.get(key) or {'topic':w['topic'],'weight':1,'required':True,'evidence':[]}
        item['mastery']=w['mastery']; item['base']=max(item.get('base',35),100-w['mastery'] + (20 if w.get('mastery',100)<55 else 0)); item['evidence']=list(dict.fromkeys(item.get('evidence',[])+['learning-graph']))
        items[key]=item
    # Pattern evidence changes ranking only when explicitly supplied; never infer exam probability.
    for key,v in pweights.items():
        if key in items: items[key]['base'] += max(0,min(40,v*10)); items[key]['evidence'].append('provided-exam-pattern')
    ranked=sorted(items.values(),key=lambda x:(x.get('base',0),x.get('weight',1)),reverse=True)
    if not ranked:
        ranked=[{'topic':'Review provided syllabus','base':40,'evidence':['fallback']}]
    blocks=[]
    # 75% content repair/recall, 15% practice/prove, 10% breaks/recovery.
    usable=max(20,available- max(5,available//10))
    n=min(len(ranked), max(1,usable//25))
    cursor=0; pos=1
    for idx,item in enumerate(ranked[:n]):
        remaining=usable-cursor
        duration=max(10,min(30,20 if len(ranked)>6 else 25))
        if remaining<10: break
        kind='targeted-review' if (item.get('mastery') is None or item.get('mastery',100)<70) else 'active-recall'
        blocks.append({'position':pos,'start_offset_min':cursor,'duration_min':duration,'kind':kind,'topic':item['topic'],'reason':('Low demonstrated mastery' if item.get('mastery') is not None and item.get('mastery',100)<70 else 'Build evidence before the exam'),'evidence':item.get('evidence',[]),'priority_score':round(float(item.get('base',35)),2),'status':'pending'})
        cursor+=duration; pos+=1
        if cursor+5 < usable and pos%3==0:
            blocks.append({'position':pos,'start_offset_min':cursor,'duration_min':5,'kind':'recovery-break','topic':'Break','reason':'Protect focus and reduce fatigue.','evidence':['study-plan-design'],'priority_score':10.0,'status':'pending'})
            cursor+=5; pos+=1
    # End with a prove block if time remains.
    if cursor+15<=available:
        blocks.append({'position':pos,'start_offset_min':cursor,'duration_min':15,'kind':'prove','topic':'Mixed reality check','reason':'Use a short prove-before-exam pass to test recall rather than relying on completion alone.','evidence':['learning-graph','reality-check-principle'],'priority_score':90.0,'status':'pending'}); cursor+=15
    return blocks, ranked[:n]

def start_sprint(user_id: str, title: str, course_id: int|None, exam_at: str|None, available_minutes: int|None, syllabus: list[Any], exam_pattern: dict|None):
    now=datetime.now(timezone.utc)
    calc=None
    exam_dt=_parse_iso(exam_at)
    if exam_dt: calc=max(0,int((exam_dt-now).total_seconds()//60))
    minutes=int(available_minutes if available_minutes is not None else (calc or 60))
    if minutes<30: raise ValueError('At least 30 minutes of study time are required.')
    if calc is not None and available_minutes is not None: minutes=min(minutes,calc)
    syl=_topic_rows(syllabus); weak,graph=_graph_evidence(user_id,course_id); mistakes=_mistake_evidence(user_id)
    pattern=exam_pattern or {}
    blocks, ranked=_build_plan(minutes,weak,syl,pattern)
    evidence=[]
    for m in mistakes[:10]: evidence.append({'topic':m['topic'],'mastery':None,'priority_score':85.0,'sources':[m['source']]})
    for x in ranked[:12]: evidence.append({'topic':x['topic'],'mastery':x.get('mastery'),'priority_score':round(float(x.get('base',35)),2),'sources':x.get('evidence',[])})
    session_payload={'user_id':user_id,'course_id':course_id,'title':(title or 'Exam Sprint')[:255],'exam_at':exam_at,'available_minutes':minutes,'requested_minutes':available_minutes,'syllabus_json':json.dumps(syl,ensure_ascii=False),'exam_pattern_json':json.dumps(pattern,ensure_ascii=False),'evidence_json':json.dumps(evidence,ensure_ascii=False),'plan_json':json.dumps(blocks,ensure_ascii=False),'status':'active','created_at':tier56_now(),'updated_at':tier56_now()}
    with engine.begin() as c:
        r=c.execute(insert(exam_sprint_sessions).values(**session_payload)); sid=int(r.inserted_primary_key[0])
        for b in blocks:
            c.execute(insert(exam_sprint_tasks).values(session_id=sid,position=b['position'],start_offset_min=b['start_offset_min'],duration_min=b['duration_min'],kind=b['kind'],topic=b['topic'],reason=b['reason'],evidence_json=json.dumps(b['evidence'],ensure_ascii=False),priority_score=b['priority_score'],status='pending'))
    return {'id':sid,'title':title or 'Exam Sprint','exam_at':exam_at,'available_minutes':minutes,'evidence':evidence,'plan':blocks,'grounding':'Priorities are based only on supplied syllabus/exam-pattern data and the learner\'s existing performance evidence. No unsupported exam-probability claims are made.'}

def get_sprint(user_id: str, session_id: int):
    with engine.connect() as c:
        s=c.execute(select(exam_sprint_sessions).where(exam_sprint_sessions.c.id==session_id,exam_sprint_sessions.c.user_id==user_id)).mappings().first()
        if not s: raise ValueError('Exam sprint not found')
        tasks=c.execute(select(exam_sprint_tasks).where(exam_sprint_tasks.c.session_id==session_id).order_by(exam_sprint_tasks.c.position.asc())).mappings().all()
    plan=json.loads(s['plan_json'] or '[]')
    return {'id':session_id,'status':s['status'],'title':s['title'],'exam_at':s['exam_at'],'available_minutes':s['available_minutes'],'evidence':json.loads(s['evidence_json'] or '[]'),'plan':[{**x,'evidence':json.loads(x['evidence_json'] or '[]')} for x in tasks] if tasks else plan}

def complete_task(user_id: str, session_id: int, task_id: int, status: str='completed'):
    status='completed' if status=='completed' else 'skipped'
    with engine.begin() as c:
        owned=c.execute(select(exam_sprint_tasks.c.id).join(exam_sprint_sessions,exam_sprint_sessions.c.id==exam_sprint_tasks.c.session_id).where(exam_sprint_tasks.c.id==task_id,exam_sprint_tasks.c.session_id==session_id,exam_sprint_sessions.c.user_id==user_id)).first()
        if not owned: raise ValueError('Exam sprint task not found')
        c.execute(update(exam_sprint_tasks).where(exam_sprint_tasks.c.id==task_id).values(status=status,completed_at=tier56_now()))
        pending=c.execute(select(exam_sprint_tasks.c.id).where(exam_sprint_tasks.c.session_id==session_id,exam_sprint_tasks.c.status=='pending')).first()
        if not pending: c.execute(update(exam_sprint_sessions).where(exam_sprint_sessions.c.id==session_id).values(status='completed',completed_at=tier56_now(),updated_at=tier56_now()))
        else: c.execute(update(exam_sprint_sessions).where(exam_sprint_sessions.c.id==session_id).values(updated_at=tier56_now()))
    return get_sprint(user_id,session_id)
