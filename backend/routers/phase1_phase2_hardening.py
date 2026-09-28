"""Phase 1 + 2 production hardening APIs."""
from __future__ import annotations
import hashlib, json
from fastapi import APIRouter, Depends, Header, HTTPException, Request
from fastapi.responses import Response
from pydantic import BaseModel, Field
from sqlalchemy import select, func, insert, update
from deps import get_current_user, require_roles
import database
from database.phase1_hardening import idempotency_keys, dead_letter_jobs
from database.phase2_security import list_sessions_enriched, export_user_data_complete, create_privacy_artifact, get_privacy_artifact, delete_account_data, audit_subject

router=APIRouter(tags=["production-hardening"])

class DeletionConfirm(BaseModel):
    confirmation: str = Field(min_length=6, max_length=80)

@router.get('/api/security/sessions')
def security_sessions(request: Request, user=Depends(get_current_user)):
    token=request.cookies.get('lyceum_session') or request.headers.get('authorization','').removeprefix('Bearer ').strip()
    payload=__import__('auth').verify_token(token) if token else None
    return {'sessions': list_sessions_enriched(user['user_id'], (payload or {}).get('jti')), 'active_count': len(list_sessions_enriched(user['user_id'], (payload or {}).get('jti')))}

@router.delete('/api/security/sessions/{session_id}')
def revoke_one_session(session_id: str, user=Depends(get_current_user)):
    if not database.revoke_security_session(user['user_id'], session_id): raise HTTPException(404,'Session not found or already revoked')
    database.audit(user['user_id'],'security_session_revoked','security_session',metadata_json=json.dumps({'session_id':session_id}))
    return {'revoked':True,'session_id':session_id}

@router.post('/api/security/sessions/logout-all')
def revoke_all_sessions(request: Request, user=Depends(get_current_user)):
    token=request.cookies.get('lyceum_session') or request.headers.get('authorization','').removeprefix('Bearer ').strip(); jti=(__import__('auth').verify_token(token) or {}).get('jti') if token else None
    count=database.revoke_all_sessions(user['user_id'],jti)
    database.audit(user['user_id'],'security_sessions_revoked_all','security_session',metadata_json=json.dumps({'revoked_count':count,'kept_current':bool(jti)}))
    return {'revoked_count':count}

@router.get('/api/security/audit-log')
def audit_log(limit:int=100, action:str|None=None, entity_type:str|None=None, user=Depends(require_roles('institution_admin','platform_admin'))):
    limit=max(1,min(int(limit),500))
    with database.engine.connect() as conn:
        q=select(database.platform_audit).order_by(database.platform_audit.c.id.desc()).limit(limit)
        if action: q=q.where(database.platform_audit.c.action==action)
        if entity_type: q=q.where(database.platform_audit.c.entity_type==entity_type)
        rows=[dict(r) for r in conn.execute(q).mappings().all()]
    return {'items':rows,'count':len(rows),'immutable':True}

@router.get('/api/privacy/export')
def privacy_export(user=Depends(get_current_user)):
    from datetime import datetime, timezone
    uid=user['user_id']; now=datetime.now(timezone.utc).isoformat()
    with database.engine.begin() as conn:
        req=conn.execute(insert(database.privacy_requests).values(user_id=uid,request_type='export',status='processing',details_json='{}',created_at=now))
        request_id=req.inserted_primary_key[0]
    try:
        data=export_user_data_complete(uid)
        artifact_id,expires=create_privacy_artifact(uid,data)
        with database.engine.begin() as conn:
            conn.execute(update(database.privacy_requests).where(database.privacy_requests.c.id==request_id).values(status='completed',details_json=json.dumps({'artifact_id':artifact_id,'tables_exported':len(data['tables'])}),completed_at=datetime.now(timezone.utc).isoformat()))
        database.audit(uid,'privacy_export_created','privacy_artifact',metadata_json=json.dumps({'artifact_id':artifact_id,'expires_at':expires,'request_id':request_id}))
        return {'status':'completed','request_id':request_id,'artifact_id':artifact_id,'expires_at':expires,'download_url':f'/api/privacy/export/{artifact_id}/download','tables_exported':len(data['tables'])}
    except Exception:
        with database.engine.begin() as conn:
            conn.execute(update(database.privacy_requests).where(database.privacy_requests.c.id==request_id).values(status='failed',completed_at=datetime.now(timezone.utc).isoformat()))
        raise

@router.get('/api/privacy/export/{artifact_id}/download')
def privacy_export_download(artifact_id:str,user=Depends(get_current_user)):
    row=get_privacy_artifact(user['user_id'],artifact_id)
    if not row: raise HTTPException(404,'Export artifact not found')
    from datetime import datetime, timezone
    try:
        if datetime.fromisoformat(str(row['expires_at']).replace('Z','+00:00')) < datetime.now(timezone.utc): raise HTTPException(410,'Export artifact expired')
    except ValueError: pass
    raw=row['payload_json'].encode('utf-8'); digest=hashlib.sha256(raw).hexdigest()
    if digest != row['content_hash']: raise HTTPException(500,'Export integrity check failed')
    return Response(content=raw, media_type='application/json', headers={'Content-Disposition':f'attachment; filename="lyceum-data-export-{user["user_id"]}.json"','X-Content-SHA256':digest,'Cache-Control':'no-store'})

@router.get('/api/privacy/status')
def privacy_status(user=Depends(get_current_user)):
    with database.engine.connect() as conn:
        rows=conn.execute(select(database.privacy_requests).where(database.privacy_requests.c.user_id==user['user_id']).order_by(database.privacy_requests.c.id.desc()).limit(20)).mappings().all()
    return {'requests':[dict(r) for r in rows]}

@router.delete('/api/privacy/account')
def privacy_delete(payload:DeletionConfirm,user=Depends(get_current_user)):
    if payload.confirmation != f"DELETE {user['user_id']}": raise HTTPException(400,'Type the exact confirmation: DELETE <your user id>')
    database.audit(user['user_id'],'account_deletion_requested','user',metadata_json=json.dumps({'subject':audit_subject(user['user_id'])}))
    result=delete_account_data(user['user_id'],retain_audit=True)
    return result

@router.get('/api/ops/dlq')
def ops_dlq(limit:int=100,status:str|None=None,user=Depends(require_roles('institution_admin','platform_admin'))):
    return {'jobs':database.list_dead_letters(limit,status),'count':len(database.list_dead_letters(limit,status))}

@router.post('/api/ops/dlq/{job_id}/replay')
def ops_dlq_replay(job_id:str,user=Depends(require_roles('institution_admin','platform_admin'))):
    row=database.replay_dead_letter(job_id)
    if not row: raise HTTPException(404,'DLQ job not found')
    database.audit(user['user_id'],'dlq_job_replayed','dead_letter_job',metadata_json=json.dumps({'job_id':job_id}))
    return row

@router.get('/api/ops/idempotency/{scope}/{key}')
def ops_idempotency(scope:str,key:str,user=Depends(require_roles('institution_admin','platform_admin'))):
    with database.engine.connect() as conn:
        row=conn.execute(select(idempotency_keys).where(idempotency_keys.c.scope==scope,idempotency_keys.c.key==key)).mappings().first()
    if not row: raise HTTPException(404,'Idempotency key not found')
    d=dict(row); d.pop('request_hash',None); return d

@router.get('/api/ops/audit/verify')
def ops_audit_verify(user=Depends(require_roles('platform_admin'))):
    return database.verify_audit_chain()

@router.get('/api/ops/hardening')
def ops_hardening(user=Depends(require_roles('institution_admin','platform_admin'))):
    with database.engine.connect() as conn:
        dlq=conn.execute(select(func.count()).select_from(dead_letter_jobs).where(dead_letter_jobs.c.status=='dead')).scalar_one()
        idem=conn.execute(select(func.count()).select_from(idempotency_keys)).scalar_one()
    return {'phase1':{'transaction_retry':'active','deadlock_detection':'active','exponential_backoff':'active','bounded_retries':'active','idempotency':'active','safe_rollback':'transactional','dlq':'active','dead_jobs':dlq},'phase2':{'sessions':'active','privacy_export':'active','privacy_deletion':'active','audit_log':'append_only','audit_retention':'security_compliance','idempotency_records':idem}}
