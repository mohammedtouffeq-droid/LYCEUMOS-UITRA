"""Level 4 durable learner memory: BKT mastery, forgetting curve, errors and journey analytics."""
from __future__ import annotations
import json, math
from datetime import datetime, timezone, timedelta
from sqlalchemy import select, insert, update
import database

def now(): return datetime.now(timezone.utc)
def iso(dt): return dt.astimezone(timezone.utc).isoformat()

def bkt_update(p_known, correct, p_learn=.12, p_guess=.20, p_slip=.10):
    p=max(0.0,min(1.0,float(p_known)))
    if correct:
        post=(p*(1-p_slip))/(p*(1-p_slip)+(1-p)*p_guess)
    else:
        post=(p*p_slip)/(p*p_slip+(1-p)*(1-p_guess))
    return max(0.0,min(1.0,post+(1-post)*p_learn))

def retention_probability(last_seen, half_life_days):
    if not last_seen:return 0.0
    try: elapsed=max(0,(now()-datetime.fromisoformat(last_seen)).total_seconds()/86400)
    except ValueError:return 0.0
    return 0.5 ** (elapsed/max(.25,float(half_life_days)))

def ensure_skill(student_id, skill_key, label=None, syllabus_path=''):
    with database.engine.begin() as conn:
        row=conn.execute(select(database.learner_skill_mastery).where(database.learner_skill_mastery.c.student_id==student_id, database.learner_skill_mastery.c.skill_key==skill_key)).mappings().first()
        if row:return dict(row)
        t=now(); vals={'student_id':student_id,'skill_key':skill_key,'label':label or skill_key,'syllabus_path':syllabus_path or '', 'p_known':'0.30','mastery':'0.30','attempts':0,'correct_count':0,'avg_response_seconds':'0','last_seen':None,'next_review_at':iso(t+timedelta(days=1)),'half_life_days':'2','updated_at':iso(t)}
        conn.execute(insert(database.learner_skill_mastery).values(**vals)); return vals

def record_attempt(student_id, skill_key, correct, time_seconds=0, error_category=None, misconception=None, label=None, syllabus_path=''):
    ensure_skill(student_id,skill_key,label,syllabus_path); secs=max(0,min(int(time_seconds or 0),86400)); t=now()
    with database.engine.begin() as conn:
        row=conn.execute(select(database.learner_skill_mastery).where(database.learner_skill_mastery.c.student_id==student_id,database.learner_skill_mastery.c.skill_key==skill_key)).mappings().first()
        attempts=int(row['attempts'])+1; cc=int(row['correct_count'])+(1 if correct else 0); nk=bkt_update(row['p_known'],correct)
        oldavg=float(row['avg_response_seconds'] or 0); avg=((oldavg*int(row['attempts'])+secs)/attempts) if secs else oldavg
        half=max(1.0,float(row['half_life_days'] or 2)); half=min(120.0,half*(1.35 if correct else .65)); next_at=t+timedelta(days=max(1,round(half*.8)))
        conn.execute(update(database.learner_skill_mastery).where(database.learner_skill_mastery.c.student_id==student_id,database.learner_skill_mastery.c.skill_key==skill_key).values(p_known=str(nk),mastery=str(nk),attempts=attempts,correct_count=cc,avg_response_seconds=str(avg),last_seen=iso(t),next_review_at=iso(next_at),half_life_days=str(half),updated_at=iso(t)))
        if error_category and not correct:
            r=conn.execute(select(database.learner_error_patterns).where(database.learner_error_patterns.c.student_id==student_id,database.learner_error_patterns.c.archetype==error_category)).mappings().first()
            if r: conn.execute(update(database.learner_error_patterns).where(database.learner_error_patterns.c.student_id==student_id,database.learner_error_patterns.c.archetype==error_category).values(count=int(r['count'])+1,last_seen=iso(t)))
            else: conn.execute(insert(database.learner_error_patterns).values(student_id=student_id,archetype=error_category,count=1,last_seen=iso(t),examples_json=json.dumps([label or skill_key])))
        if misconception and not correct:
            r=conn.execute(select(database.learner_misconceptions).where(database.learner_misconceptions.c.student_id==student_id,database.learner_misconceptions.c.skill_key==skill_key,database.learner_misconceptions.c.statement==misconception)).mappings().first()
            if r: conn.execute(update(database.learner_misconceptions).where(database.learner_misconceptions.c.id==r['id']).values(last_seen=iso(t),occurrences=int(r['occurrences'])+1,severity=str(min(1,float(r['severity'])+.08))))
            else: conn.execute(insert(database.learner_misconceptions).values(student_id=student_id,skill_key=skill_key,statement=misconception,severity='.5',occurrences=1,first_seen=iso(t),last_seen=iso(t),status='active'))
        conn.execute(insert(database.learner_memory_episodes).values(student_id=student_id,topic=skill_key,summary=('Correct' if correct else 'Incorrect')+' attempt: '+(label or skill_key),content=json.dumps({'correct':bool(correct),'seconds':secs,'error':error_category,'misconception':misconception}),importance='.7' if not correct else '.45',created_at=iso(t),last_accessed=iso(t),decay_half_life_days='30'))
    return get_skill(student_id,skill_key)

def get_skill(student_id,skill_key):
    with database.engine.connect() as conn:return conn.execute(select(database.learner_skill_mastery).where(database.learner_skill_mastery.c.student_id==student_id,database.learner_skill_mastery.c.skill_key==skill_key)).mappings().first()

def update_profile(student_id, cognitive_minutes_threshold=None, optimal_time=None, explanation_preferences=None, goal=None, frustration_index=None, patience_index=None):
    t=iso(now())
    with database.engine.begin() as conn:
        row=conn.execute(select(database.learner_profile_memory).where(database.learner_profile_memory.c.student_id==student_id)).mappings().first()
        vals={'student_id':student_id,'cognitive_minutes_threshold':int(cognitive_minutes_threshold or (row['cognitive_minutes_threshold'] if row else 30)),'optimal_time_json':json.dumps(optimal_time if optimal_time is not None else (json.loads(row['optimal_time_json']) if row else {})),'explanation_preferences_json':json.dumps(explanation_preferences if explanation_preferences is not None else (json.loads(row['explanation_preferences_json']) if row else {})),'goal_json':json.dumps(goal if goal is not None else (json.loads(row['goal_json']) if row else {})),'frustration_index':str(frustration_index if frustration_index is not None else (row['frustration_index'] if row else .5)),'patience_index':str(patience_index if patience_index is not None else (row['patience_index'] if row else .5)),'updated_at':t}
        if row: conn.execute(update(database.learner_profile_memory).where(database.learner_profile_memory.c.student_id==student_id).values(**{k:v for k,v in vals.items() if k!='student_id'}))
        else: conn.execute(insert(database.learner_profile_memory).values(**vals))
    return get_profile(student_id)

def get_profile(student_id):
    with database.engine.connect() as conn:
        r=conn.execute(select(database.learner_profile_memory).where(database.learner_profile_memory.c.student_id==student_id)).mappings().first()
    if not r:return {'student_id':student_id,'cognitive_minutes_threshold':30,'optimal_time':{},'explanation_preferences':{},'goal':{},'frustration_index':.5,'patience_index':.5}
    return {'student_id':student_id,'cognitive_minutes_threshold':int(r['cognitive_minutes_threshold']),'optimal_time':json.loads(r['optimal_time_json'] or '{}'),'explanation_preferences':json.loads(r['explanation_preferences_json'] or '{}'),'goal':json.loads(r['goal_json'] or '{}'),'frustration_index':float(r['frustration_index']),'patience_index':float(r['patience_index'])}

def journey(student_id):
    with database.engine.connect() as conn:
        skills=[dict(x) for x in conn.execute(select(database.learner_skill_mastery).where(database.learner_skill_mastery.c.student_id==student_id).order_by(database.learner_skill_mastery.c.mastery.desc())).mappings().all()]
        errors=[dict(x) for x in conn.execute(select(database.learner_error_patterns).where(database.learner_error_patterns.c.student_id==student_id).order_by(database.learner_error_patterns.c.count.desc())).mappings().all()]
        misconceptions=[dict(x) for x in conn.execute(select(database.learner_misconceptions).where(database.learner_misconceptions.c.student_id==student_id,database.learner_misconceptions.c.status=='active').order_by(database.learner_misconceptions.c.severity.desc())).mappings().all()]
        episodes=[dict(x) for x in conn.execute(select(database.learner_memory_episodes).where(database.learner_memory_episodes.c.student_id==student_id).order_by(database.learner_memory_episodes.c.id.desc()).limit(100)).mappings().all()]
    due=[s for s in skills if s.get('next_review_at') and s['next_review_at']<=iso(now())]
    return {'skills':skills,'errors':errors,'misconceptions':misconceptions,'episodes':episodes,'due_reviews':due,'overall_mastery':round(sum(float(s['mastery']) for s in skills)/len(skills),4) if skills else 0.0,'profile':get_profile(student_id)}
