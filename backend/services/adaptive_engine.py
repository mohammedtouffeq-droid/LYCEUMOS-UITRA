"""Deterministic SM-2 + lightweight Bayesian Knowledge Tracing utilities."""
from __future__ import annotations
from datetime import datetime, timedelta, timezone

def sm2(interval:int, repetitions:int, easiness:float, quality:int):
    quality=max(0,min(5,int(quality))); easiness=max(1.3,float(easiness))
    if quality < 3: return 1, 0, easiness
    reps=repetitions+1
    new_interval=1 if reps==1 else (6 if reps==2 else max(1,round(interval*easiness)))
    ef=max(1.3,easiness+(0.1-(5-quality)*(0.08+(5-quality)*0.02)))
    return new_interval,reps,round(ef,4)

def bkt(prior:float, correct:bool, learn:float=.1, guess:float=.2, slip:float=.1):
    p=max(.001,min(.999,float(prior)))
    evidence=(p*(1-slip)+(1-p)*guess) if correct else (p*slip+(1-p)*(1-guess))
    posterior=((p*(1-slip) if correct else p*slip)/evidence)
    return max(.001,min(.999,posterior+(1-posterior)*learn))

def next_review(interval_days:int): return (datetime.now(timezone.utc)+timedelta(days=max(1,interval_days))).isoformat()

def recommendation(topic:str, mastery:float, due:bool):
    if due: return {'action':'review','topic':topic}
    if mastery < .55: return {'action':'guided-practice','topic':topic}
    if mastery < .8: return {'action':'mixed-practice','topic':topic}
    return {'action':'advance','topic':topic}
