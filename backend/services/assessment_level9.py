"""Level 9: adaptive assessment, mutation, grading and remedial planning."""
from __future__ import annotations
import math, random, re
from typing import Any

QUESTION_TYPES={"single_choice","multi_correct","numerical","assertion_reason","matrix_match"}


def next_difficulty(theta: float, correct: bool) -> tuple[float,str]:
    theta=float(theta)
    theta += 0.20 if correct else -0.20
    theta=max(-3.0,min(3.0,theta))
    label='easy' if theta < -0.75 else 'medium' if theta < 0.85 else 'hard'
    return round(theta,3), label

def irt_probability(theta:float, difficulty:float=0.0, discrimination:float=1.0)->float:
    return round(1/(1+math.exp(-discrimination*(theta-difficulty))),4)

def mutate_question(q:dict[str,Any], seed:int|None=None)->dict[str,Any]:
    rng=random.Random(seed)
    out=dict(q)
    if out.get('option_a') and out.get('option_b') and out.get('option_c') and out.get('option_d'):
        opts=[out['option_a'],out['option_b'],out['option_c'],out['option_d']]
        correct=out.get('correct_option','A')
        idx='ABCD'.index(correct) if correct in 'ABCD' else 0
        rng.shuffle(opts)
        out.update(dict(zip(['option_a','option_b','option_c','option_d'],opts)))
        out['correct_option']= 'ABCD'[opts.index(q.get(['option_a','option_b','option_c','option_d'][idx]))] if False else correct
    # deterministic numeric mutation hook: preserve source template and expose parameters.
    out['mutation_seed']=seed if seed is not None else rng.randrange(1,10**9)
    return out

def numerical_check(expected:float, given:float, tolerance:float|None=None, relative:bool=False)->dict[str,Any]:
    exp=float(expected); got=float(given)
    tol=abs(exp)*0.01 if tolerance is None and relative else (float(tolerance) if tolerance is not None else 0.01)
    diff=abs(exp-got)
    return {'correct':diff<=tol,'expected':exp,'given':got,'absolute_error':round(diff,8),'tolerance':tol}

def normalize_answer(text:str)->str:
    s=(text or '').strip().lower().replace('−','-')
    return re.sub(r'\s+',' ',s)

def partial_math_grade(expected_steps:list[str], submitted_steps:list[str])->dict[str,Any]:
    expected=[normalize_answer(x) for x in expected_steps if x]
    submitted=[normalize_answer(x) for x in submitted_steps if x]
    n=max(1,len(expected)); matched=0
    for i,step in enumerate(submitted[:len(expected)]):
        if step==expected[i] or (step and expected[i] and (step in expected[i] or expected[i] in step)):
            matched+=1
    return {'earned_steps':matched,'total_steps':len(expected),'partial_score':round(matched/n,3),'status':'full' if matched==len(expected) else 'partial' if matched else 'incorrect'}

def misconception_distractors(correct:str, patterns:list[str]|None=None)->list[dict[str,str]]:
    patterns=patterns or ['sign mistake','unit conversion','formula substitution','decimal/arithmetic slip']
    return [{'type':p,'distractor_hint':f'Common {p} error'} for p in patterns[:6]]

def build_blueprint(total:int=20, weights:dict[str,float]|None=None)->dict[str,int]:
    weights=weights or {'easy':0.30,'medium':0.50,'hard':0.20}
    raw={k:total*v for k,v in weights.items()}; counts={k:int(v) for k,v in raw.items()}
    rem=total-sum(counts.values())
    for k in sorted(raw,key=lambda x: raw[x]-counts[x], reverse=True)[:rem]: counts[k]+=1
    return counts

def remedial_assignment(weak_topics:list[dict[str,Any]], count:int=5)->dict[str,Any]:
    topics=[x.get('topic') for x in weak_topics if x.get('topic')]
    return {'title':'Targeted Remedial Practice','count':max(1,min(10,int(count))),'topics':topics[:10],
            'mode':'micro-assignment','reason':'Generated from concepts with the lowest recent mastery.'}
