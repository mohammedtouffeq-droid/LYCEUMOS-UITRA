from __future__ import annotations
import hashlib, json, math, re, secrets
from datetime import datetime, timezone, timedelta
from database import engine
from database.tier23 import *

def _utc(): return datetime.now(timezone.utc)
def _norm(s): return re.sub(r'\s+',' ',(s or '').strip())

def schedule_micro_pause(user_id, media_id, segments):
    events=[]
    for seg in segments[:200]:
        text=_norm(seg.get('text','')); start=float(seg.get('start',0)); end=float(seg.get('end',start))
        if not text or end<start: continue
        words=len(text.split()); markers=len(re.findall(r'\b(?:therefore|however|because|derive|integral|theorem|mechanism|exception|important|परंतु|क्योंकि|लेकिन)\b',text,re.I))
        complexity=max(0.0,min(1.0,(min(words,80)/80)*0.35+(min(markers,5)/5)*0.65))
        if complexity>=0.42:
            topic=text[:120]
            q=f"What is the key idea of this section?"
            rid=tier23_insert_row(micro_pause_events,{'user_id':user_id,'media_id':media_id,'at_seconds':end,'topic':topic,'complexity':complexity,'question':q,'status':'pending','created_at':tier23_now()})
            events.append({'id':rid,'at_seconds':end,'pause_seconds':5,'complexity':round(complexity,3),'question':q})
    return {'events':events,'count':len(events)}

def create_playground(user_id, kind, source_text, title=None, language='text'):
    kind=kind.lower().strip();
    if kind not in {'equation','code'}: raise ValueError('kind must be equation or code')
    src=_norm(source_text)
    if not src or len(src)>12000: raise ValueError('source_text is required and must be <= 12000 characters')
    if kind=='equation': artifact={'type':'equation','latex':src,'mode':'interactive','controls':['parameter','domain'],'safety':'math-render-only'}
    else: artifact={'type':'code','language':language[:40],'source':src,'mode':'sandbox','controls':['run','reset','copy'],'safety':'sandbox-required'}
    rid=tier23_insert_row(playground_artifacts,{'user_id':user_id,'kind':kind,'title':(title or 'Live Playground')[:255],'source_text':src,'language':language[:40],'artifact_json':json.dumps(artifact,ensure_ascii=False),'created_at':tier23_now()})
    return {'id':rid,**artifact}

def start_debate(user_id,topic,side='pro'):
    side=side if side in {'pro','con','neutral'} else 'pro'
    rid=tier23_insert_row(debate_sessions,{'user_id':user_id,'topic':_norm(topic)[:255],'side':side,'status':'active','turns_json':'[]','created_at':tier23_now(),'updated_at':tier23_now()})
    opening=f"State your strongest reason for the {side} position on {topic.strip()} in one clear claim."
    return {'id':rid,'status':'active','role':'socratic_examiner','opening':opening}

def debate_turn(user_id,session_id,student_text):
    row=tier23_get_row(debate_sessions,session_id)
    if not row or row['user_id']!=user_id: raise ValueError('Debate session not found')
    if row['status']!='active': return {'status':row['status']}
    turns=json.loads(row['turns_json']); claim=_norm(student_text)
    questions=['What evidence supports that claim?','What assumption are you making?','What would change your conclusion?','Can you give a counterexample?']
    q=questions[len(turns)%len(questions)]
    turns.append({'student':claim,'examiner':q,'at':tier23_now()})
    with engine.begin() as c:c.execute(update(debate_sessions).where(debate_sessions.c.id==session_id).values(turns_json=json.dumps(turns,ensure_ascii=False),updated_at=tier23_now()))
    return {'status':'active','turn_number':len(turns),'counter_question':q}

def start_reverse_pomodoro(user_id,minutes):
    minutes=max(1,min(180,int(minutes))); rid=tier23_insert_row(reverse_pomodoros,{'user_id':user_id,'planned_minutes':minutes,'remaining_seconds':minutes*60,'points':0,'status':'active','started_at':tier23_now(),'updated_at':tier23_now()})
    return {'id':rid,'remaining_seconds':minutes*60,'points':0,'status':'active'}

def tick_reverse_pomodoro(user_id,session_id,focused_seconds=60,distraction_seconds=0):
    row=tier23_get_row(reverse_pomodoros,session_id)
    if not row or row['user_id']!=user_id: raise ValueError('Pomodoro session not found')
    rem=max(0,int(row['remaining_seconds'])-max(0,int(distraction_seconds)))
    gained=max(0,int(focused_seconds)//60)*2; points=int(row['points'])+gained
    status='completed' if rem==0 else row['status']
    with engine.begin() as c:c.execute(update(reverse_pomodoros).where(reverse_pomodoros.c.id==session_id).values(remaining_seconds=rem,points=points,status=status,updated_at=tier23_now()))
    return {'id':session_id,'remaining_seconds':rem,'points':points,'status':status}

def create_ghost(user_id,topic,attempt_snapshot,friend_id=None):
    snap=json.loads(json.dumps(attempt_snapshot,ensure_ascii=False)); digest=hashlib.sha256(json.dumps(snap,sort_keys=True,ensure_ascii=False).encode()).hexdigest()
    rid=tier23_insert_row(ghost_duels,{'owner_id':user_id,'friend_id':friend_id,'topic':_norm(topic)[:255],'attempt_snapshot_json':json.dumps({'hash':digest,'snapshot':snap},ensure_ascii=False),'status':'active','created_at':tier23_now()})
    return {'id':rid,'topic':topic,'snapshot_hash':digest,'status':'active'}

def create_sr_widget(user_id,item_id,prompt,answer,due_at=None):
    due=due_at or (_utc()+timedelta(hours=2)).isoformat(); rid=tier23_insert_row(sr_widgets,{'user_id':user_id,'item_id':str(item_id)[:255],'prompt':prompt[:2000],'answer':answer[:4000],'due_at':due,'enabled':True,'created_at':tier23_now()})
    return {'id':rid,'due_at':due,'payload':{'item_id':str(item_id),'question':prompt}}

def build_comic_job(user_id,topic,failed_attempts=2,style='3-panel educational comic'):
    if int(failed_attempts)<2: raise ValueError('Comic trigger requires at least 2 failed attempts')
    prompt={'style':style,'panels':[f'Panel 1: common misconception about {topic}',f'Panel 2: visual correction of {topic}',f'Panel 3: one memorable rule and recall question'],'constraints':['educational','non-deceptive','no copyrighted characters unless supplied by user']}
    rid=tier23_insert_row(comic_jobs,{'user_id':user_id,'topic':_norm(topic)[:255],'attempts':int(failed_attempts),'prompt_json':json.dumps(prompt,ensure_ascii=False),'status':'queued','created_at':tier23_now()})
    return {'id':rid,'status':'queued','prompt':prompt,'provider_required':True}

def confusion_score(signals):
    typing=max(0,min(1,float(signals.get('typing_delay_spike',0)))); backs=max(0,min(1,float(signals.get('backspace_rate',0))))
    pitch=max(0,min(1,float(signals.get('voice_pitch_variance',0)))); touch=max(0,min(1,float(signals.get('touch_correction_rate',0))))
    score=0.30*typing+0.30*backs+0.20*pitch+0.20*touch
    action='none' if score<0.55 else ('gentle_check_in' if score<0.75 else 'offer_simplification')
    return round(score,3),action

def record_confusion(user_id,signals):
    score,action=confusion_score(signals); rid=tier23_insert_row(confusion_events,{'user_id':user_id,'signal_json':json.dumps(signals,ensure_ascii=False),'score':score,'action':action,'created_at':tier23_now()})
    return {'id':rid,'score':score,'action':action,'camera_required':False,'consent_required':False}

def detect_whisper(user_id,features):
    rms=float(features.get('rms_db',-30)); pitch=float(features.get('pitch_hz',150)); speech=float(features.get('speech_rate',0.9))
    confidence=max(0,min(1,(-rms-20)/30))*0.65+max(0,min(1,1-speech))*0.35
    detected=confidence>=0.60 and rms<=-32
    speed=0.88 if detected else 1.0; gain=-8.0 if detected else 0.0; style='whisper' if detected else 'natural'
    rid=tier23_insert_row(whisper_sessions,{'user_id':user_id,'detected':detected,'confidence':round(confidence,3),'target_speed':speed,'target_gain_db':gain,'target_style':style,'created_at':tier23_now()})
    return {'id':rid,'detected':detected,'confidence':round(confidence,3),'target_speed':speed,'target_gain_db':gain,'target_style':style}
