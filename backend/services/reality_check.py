from __future__ import annotations
import json, re, hashlib
from datetime import datetime, timezone
from database.core import engine, insert, select, update
from database.tier1 import reality_checks
import database


def now():
    return datetime.now(timezone.utc).isoformat()


def _keywords(text: str) -> list[str]:
    words=re.findall(r"[A-Za-z][A-Za-z0-9'-]{2,}", (text or '').lower())
    stop={'what','which','that','this','with','from','into','your','have','does','they','their','about','explain','topic','concept','main','idea','using','because','when','where','why','how'}
    seen=[]
    for w in words:
        if w not in stop and w not in seen: seen.append(w)
    return seen[:10]


def _misconception(topic: str, context: str=''):
    t=(topic or 'this topic').strip()
    k=_keywords(f'{t} {context}')
    # Target the most common conceptual failure: definition vs application vs cause.
    return {
        'question': f"In 45 seconds, explain {t} in your own words and give one correct example. What would make a similar example incorrect?",
        'expected_evidence': [f"defines {t} accurately", 'connects the idea to a reason or rule', 'gives a relevant example', 'identifies a boundary or common misconception'],
        'keywords': k,
        'misconception_focus': 'definition/application boundary',
    }


def start_check(user_id: str, topic: str, context: str='', source: str='completion'):
    topic=(topic or '').strip()[:255]
    if not topic: raise ValueError('Topic is required.')
    spec=_misconception(topic, context)
    payload={'source':source[:40], 'context':context[:5000], 'misconception_focus':spec['misconception_focus']}
    with engine.begin() as c:
        r=c.execute(insert(reality_checks).values(user_id=user_id,topic=topic,context_json=json.dumps(payload,ensure_ascii=False),question=spec['question'],expected_evidence_json=json.dumps(spec['expected_evidence'],ensure_ascii=False),status='active',created_at=now()))
        rid=int(r.inserted_primary_key[0])
    return {'id':rid,'topic':topic,'time_limit_seconds':45,'question':spec['question'],'why':'This checks understanding, not whether you clicked through the lesson.','expected_evidence':spec['expected_evidence'],'status':'active'}


def _score(answer: str, confidence: float, spec: dict):
    text=(answer or '').strip().lower()
    words=set(re.findall(r"[a-z][a-z0-9'-]{2,}",text))
    kws=set(spec.get('keywords',[]))
    keyword_score=min(1.0, len(words & kws)/max(2,min(6,len(kws)))) if kws else 0.35
    structure=sum([
        len(text.split()) >= 12,
        any(x in text for x in ['because','therefore','so that','means','is when','is the']),
        any(x in text for x in ['example','for instance','e.g.']),
        any(x in text for x in ['not','except','only','unlike','whereas']),
    ])/4
    confidence_factor=max(0,min(1,float(confidence or 0)/100))
    score=round(100*(0.45*structure+0.35*keyword_score+0.20*confidence_factor),1)
    return score, structure, keyword_score


def submit_check(user_id: str, check_id: int, answer: str, confidence: float=50, time_spent_seconds: int=45):
    with engine.connect() as c:
        row=c.execute(select(reality_checks).where(reality_checks.c.id==check_id,reality_checks.c.user_id==user_id)).mappings().first()
    if not row: raise ValueError('Reality check not found.')
    if row['status'] != 'active': return {'id':check_id,'status':row['status'],'score':row['score'],'feedback':row['feedback']}
    answer=(answer or '').strip()
    if not answer: raise ValueError('Answer is required.')
    confidence=max(0,min(100,float(confidence)))
    spec={'keywords':_keywords(row['topic']+' '+json.loads(row['context_json']).get('context',''))}
    score,structure,keyword_score=_score(answer,confidence,spec)
    passed=score>=70 and structure>=0.5
    signal=round((score-50)/500,3)  # -0.10..+0.10-ish
    if not passed: signal=min(signal,-0.02)
    feedback=(f"Strong evidence of understanding ({score:.0f}/100). You can move forward, but keep reviewing the misconception boundary."
              if passed else
              f"This needs a quick repair ({score:.0f}/100). The answer needs a clearer rule, a concrete example, and the boundary where the rule does not apply.")
    status='passed' if passed else 'needs_repair'
    with engine.begin() as c:
        c.execute(update(reality_checks).where(reality_checks.c.id==check_id).values(status=status,answer_text=answer,confidence=confidence,score=score,feedback=feedback,mastery_signal=signal,completed_at=now()))
    # Feed the same evidence stream used by the Personal Learning Graph.
    try:
        database.record_learning_answer(user_id,row['topic'],passed,time_spent_seconds,None,None,'ai-reality-check')
        database.log_learning_event(user_id,'reality_check_completed',row['topic'],None,json.dumps({'check_id':check_id,'score':score,'passed':passed,'mastery_signal':signal},ensure_ascii=False))
    except Exception:
        pass
    # Refresh existing graph representation for callers; graph remains evidence-driven.
    try:
        graph=database.get_personal_learning_graph(user_id)
    except Exception:
        graph=None
    return {'id':check_id,'topic':row['topic'],'status':status,'passed':passed,'score':score,'feedback':feedback,'mastery_signal':signal,'learning_graph_updated':graph is not None,'next_step':'advance' if passed else 'repair_then_retest'}
