from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import Literal, List, Optional
from deps import get_current_user
from routers.entitlements import require_feature
import database
import hashlib, time

router=APIRouter(prefix='/api/nextgen', tags=['nextgen-practice-labs'])

class PracticeRequest(BaseModel):
    topic:str=Field(min_length=2,max_length=180)
    mode:Literal['adaptive','topic','weakness','mistake_revision','daily','exam']='adaptive'
    difficulty:Literal['auto','easy','medium','hard']='auto'
    question_count:int=Field(default=10,ge=3,le=30)
    duration_minutes:Optional[int]=Field(default=None,ge=1,le=240)
    formats:List[Literal['mcq','multi_select','short_answer','true_false','ordering']]=[]

class Answer(BaseModel):
    question_id:str
    answer:object
    confidence:int=Field(default=3,ge=1,le=5)

class Submission(BaseModel):
    topic:str
    answers:List[Answer]
    started_at:Optional[float]=None

class LabRun(BaseModel):
    lab_id:str
    action:Literal['start','save_state','submit']='start'
    state:dict={}

TEMPLATES=[
 ('mcq','What is the most important idea behind {topic}?',['A memorized label','A core concept and its application','An unrelated fact','Only the final answer'],1),
 ('short_answer','Explain {topic} in your own words.',[],None),
 ('true_false','Understanding prerequisites can improve performance in {topic}.',['True','False'],0),
 ('multi_select','Which habits support mastery of {topic}?',['Practice with feedback','Review mistakes','Avoid all difficult questions','Space revision over time'],[0,1,3]),
 ('ordering','Put this learning loop in order for {topic}.',['Retest','Practice','Detect gap','Learn'],[3,1,2,0]),
]

def _qid(topic,i): return hashlib.sha1(f'{topic}:{i}'.encode()).hexdigest()[:12]

def choose_difficulty(mode, requested):
    if requested!='auto': return requested
    return {'daily':'medium','exam':'medium','weakness':'easy','mistake_revision':'easy'}.get(mode,'medium')

@router.post('/practice/session')
def create_session(p:PracticeRequest,user=Depends(get_current_user)):
    diff=choose_difficulty(p.mode,p.difficulty)
    formats=p.formats or ['mcq','short_answer','true_false','multi_select','ordering']
    qs=[]
    for i in range(p.question_count):
        kind,prompt,choices,correct=TEMPLATES[i%len(TEMPLATES)]
        if kind not in formats:
            for t in TEMPLATES:
                if t[0] in formats: kind,prompt,choices,correct=t; break
        qs.append({'id':_qid(p.topic,i),'format':kind,'prompt':prompt.format(topic=p.topic),'choices':choices,'difficulty':diff,'explanation':'Feedback explains the concept and points to the next learning action.'})
    return {'session_id':hashlib.sha1(f"{user['user_id']}:{time.time()}".encode()).hexdigest()[:16],'topic':p.topic,'mode':p.mode,'difficulty':diff,'duration_minutes':p.duration_minutes,'questions':qs,'mastery_model':{'score':'correctness + confidence + difficulty','not_just_score':True}}

@router.post('/practice/submit')
def submit_session(p:Submission,user=Depends(get_current_user)):
    total=len(p.answers)
    if not total: raise HTTPException(400,'No answers submitted')
    graded=0; correct=0; mistakes=[]
    for a in p.answers:
        idx=next((i for i in range(60) if _qid(p.topic,i)==a.question_id),None)
        if idx is None: continue
        kind,prompt,choices,expected=TEMPLATES[idx%len(TEMPLATES)]
        answer=a.answer
        ok=False
        if kind=='short_answer':
            text=str(answer or '').lower()
            ok=any(k in text for k in [p.topic.lower(), 'concept', 'example', 'understand'])
        elif expected is not None:
            if isinstance(expected,list):
                try: ok=set(answer or [])==set(expected)
                except TypeError: ok=False
            else:
                ok=str(answer).strip().lower()==str(expected).strip().lower()
        graded+=1
        if ok: correct+=1
        else: mistakes.append({'question_id':a.question_id,'prompt':prompt.format(topic=p.topic),'explanation':'Review the concept, then retest this question.'})
        database.record_learning_answer(user['user_id'],p.topic,ok,0,None,None,'nextgen-practice')
    accuracy=round(100*correct/max(1,graded),1)
    confidence=sum(a.confidence for a in p.answers)/max(1,len(p.answers))
    mastery=round(min(100, accuracy*0.8 + confidence*4),1)
    state='mastered' if mastery>=85 else 'developing' if mastery>=60 else 'repair'
    return {'topic':p.topic,'graded':graded,'correct':correct,'accuracy':accuracy,'mastery_score':mastery,'state':state,'mistakes':mistakes,'next_step': 'advance to harder questions' if state=='mastered' else ('practice prerequisite and retest' if state=='repair' else 'space a revision and increase difficulty gradually'),'spaced_repetition':{'next_review':'1 day' if state=='repair' else '3 days','intervals':['1 day','3 days','7 days','14 days','30 days']},'mistake_revision':state!='mastered'}

@router.get('/practice/daily')
def daily(user=Depends(get_current_user)):
    return {'challenge_id':'daily-core','title':'Daily Mastery Challenge','formats':['mcq','short_answer','ordering'],'focus':'one small evidence-backed improvement','challenge_friends':True,'safety':'friend challenges require consent and server-side relationship checks before production matchmaking'}

LABS=[
 {'id':'coding-python','kind':'coding','title':'Python Playground','description':'Write and run safe Python exercises in the existing sandbox.'},
 {'id':'science-motion','kind':'science','title':'Motion Explorer','description':'Change variables and reason about relationships in a guided simulation.'},
 {'id':'math-functions','kind':'math','title':'Function Lab','description':'Explore inputs, outputs and transformations interactively.'},
 {'id':'ai-prompt','kind':'ai','title':'AI Experiment Lab','description':'Compare prompts, evidence and evaluation criteria.'},
 {'id':'debug-case','kind':'debugging','title':'Debugging Challenge','description':'Find a failing assumption, reproduce it and propose a fix.'},
 {'id':'case-study','kind':'case-study','title':'Real-world Case Studio','description':'Work through evidence, trade-offs and a justified decision.'},
]
@router.get('/labs/catalog')
def labs_catalog(user=Depends(get_current_user)): return {'labs':LABS}
@router.post('/labs/run')
def labs_run(p:LabRun,user=Depends(get_current_user)):
    lab=next((x for x in LABS if x['id']==p.lab_id),None)
    if not lab: raise HTTPException(404,'Lab not found')
    return {'lab':lab,'action':p.action,'state':p.state,'next_instruction':'Record your observation, test one variable, then explain what changed and why.'}
