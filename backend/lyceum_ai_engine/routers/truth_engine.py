from __future__ import annotations
import json, hashlib
from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from deps import get_current_user
import database
from lyceum_ai_engine.truth_engine import ENGINE

router=APIRouter(prefix='/api/ai-brain/truth', tags=['ai-brain-truth'])

class VerifyRequest(BaseModel):
    domain: str=Field(min_length=1,max_length=40)
    payload: dict

class CandidatesRequest(BaseModel):
    domain: str=Field(min_length=1,max_length=40)
    candidates: list[dict]=Field(min_length=1,max_length=4)


def _persist(user, domain, payload, decision):
    audit=decision.get('audit') if isinstance(decision,dict) else None
    record={'domain':domain,'payload_hash':hashlib.sha256(json.dumps(payload,sort_keys=True,default=str).encode()).hexdigest(),
            'decision':decision,'audit':audit,'created_at':datetime.now(timezone.utc).isoformat()}
    try:
        with database.engine.begin() as conn:
            conn.execute(database.insert(database.verification_runs).values(
                student_id=user['user_id'], domain=f'truth:{domain}', input_hash=record['payload_hash'],
                status=decision.get('status','unverified'), verified=int(bool(decision.get('verified'))),
                result_json=json.dumps(record,default=str), created_at=record['created_at']))
    except Exception:
        pass
    return decision

@router.get('/health')
def health(user=Depends(get_current_user)):
    return {'status':'ok','policy':'Generate -> Verify -> Respond','engine':ENGINE.capabilities()}

@router.post('/verify')
def verify(req:VerifyRequest,user=Depends(get_current_user)):
    return _persist(user,req.domain,req.payload,ENGINE.verify(req.domain,req.payload).dict())

@router.post('/candidates')
def candidates(req:CandidatesRequest,user=Depends(get_current_user)):
    result=ENGINE.verify_candidates(req.domain,req.candidates)
    return _persist(user,req.domain,{'candidate_count':len(req.candidates)},result)

@router.get('/audit')
def audit(user=Depends(get_current_user)):
    with database.engine.connect() as conn:
        rows=conn.execute(database.select(database.verification_runs).where(database.verification_runs.c.student_id==user['user_id']).where(database.verification_runs.c.domain.like('truth:%')).order_by(database.verification_runs.c.id.desc()).limit(50)).mappings().all()
    return [dict(r) for r in rows]
