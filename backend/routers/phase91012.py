from __future__ import annotations
import os
from pathlib import Path
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from sqlalchemy import select, update
import database
from deps import get_current_user, require_roles

router=APIRouter(tags=['reporting','cohorts','observability','feature-flags'])
ADMIN={'platform_admin','institution_admin'}

class ReportIn(BaseModel):
    report_type:str=Field(pattern=r'^(progress|marksheet|assignment|learning_summary|certificate)$')
    subject_id:Optional[str]=None
class FlagIn(BaseModel):
    key:str=Field(min_length=2,max_length=120); description:str=''; enabled:bool=False; environment:str='all'; percentage:float=Field(default=0,ge=0,le=100)
    rules:list[dict]=[]; cohort_ids:list[int]=[]; starts_at:Optional[str]=None; ends_at:Optional[str]=None; kill_switch:bool=False; fallback_key:Optional[str]=None
class FlagPatch(BaseModel):
    description:Optional[str]=None; enabled:Optional[bool]=None; environment:Optional[str]=None; percentage:Optional[float]=Field(default=None,ge=0,le=100)
    rules:Optional[list[dict]]=None; cohort_ids:Optional[list[int]]=None; starts_at:Optional[str]=None; ends_at:Optional[str]=None; kill_switch:Optional[bool]=None; fallback_key:Optional[str]=None
class CohortIn(BaseModel):
    name:str=Field(min_length=1,max_length=160); description:str=''; rules:list[dict]=[]
class ActionIn(BaseModel):
    action_type:str=Field(pattern=r'^(targeted_study_plan|teacher_intervention|notification|recommended_content)$'); config:dict={}; enabled:bool=True

@router.post('/api/reports',status_code=201)
def create_report(p:ReportIn,user=Depends(get_current_user)):
    row=database.create_report(user['user_id'],p.report_type,p.subject_id)
    if not row: raise HTTPException(404,'Account not found.')
    database.audit(user['user_id'],'report_created','report',row['id'],after={'type':p.report_type})
    return dict(row)

@router.post('/api/reports/cleanup')
def report_cleanup(user=Depends(require_roles('platform_admin'))):
    return {'expired_reports_removed':database.cleanup_expired_reports()}

@router.get('/api/reports/{report_id}')
def report_status(report_id:int,user=Depends(get_current_user)):
    row=database.get_report(report_id)
    if not row or (row['user_id']!=user['user_id'] and user['role'] not in ADMIN): raise HTTPException(404,'Report not found.')
    return dict(row)

@router.post('/api/reports/{report_id}/signed-url')
def report_signed_url(report_id:int,user=Depends(get_current_user)):
    row=database.get_report(report_id)
    if not row or (row['user_id']!=user['user_id'] and user['role'] not in ADMIN): raise HTTPException(404,'Report not found.')
    issued=database.issue_report_token(report_id)
    if not issued: raise HTTPException(409,'Report is not ready.')
    token,expires=issued
    database.audit(user['user_id'],'report_signed_url_issued','report',report_id,after={'expires_at':expires})
    return {'url':f'/api/reports/download/{token}','expires_at':expires}

@router.get('/api/reports/download/{token}')
def report_download(token:str):
    row=database.consume_report_token(token)
    if not row: raise HTTPException(404,'Invalid or expired report link.')
    path=str(row['storage_key'])
    if not os.path.isfile(path): raise HTTPException(404,'Report file no longer exists.')
    if row.get('sha256'):
        import hashlib
        if hashlib.sha256(Path(path).read_bytes()).hexdigest()!=row['sha256']: raise HTTPException(409,'Report integrity check failed.')
    return FileResponse(path,media_type='application/pdf',filename=f"lyceum-{row['report_type']}-{row['id']}.pdf")

@router.post('/api/cohorts',status_code=201)
def cohort_create(p:CohortIn,user=Depends(require_roles('platform_admin','institution_admin','teacher'))):
    cid=database.create_cohort(user['user_id'],p.name,p.rules,p.description)
    database.audit(user['user_id'],'cohort_created','cohort',cid,after={'name':p.name,'rules':p.rules})
    return {'cohort_id':cid}

@router.post('/api/cohorts/{cohort_id}/evaluate')
def cohort_evaluate(cohort_id:int,user=Depends(require_roles('platform_admin','institution_admin','teacher'))):
    result=database.evaluate_cohort(cohort_id)
    if not result: raise HTTPException(404,'Cohort not found.')
    database.audit(user['user_id'],'cohort_evaluated','cohort',cohort_id,after={'member_count':result['member_count']})
    return result

@router.post('/api/cohorts/{cohort_id}/actions',status_code=201)
def cohort_action(cohort_id:int,p:ActionIn,user=Depends(require_roles('platform_admin','institution_admin','teacher'))):
    aid=database.set_cohort_action(cohort_id,p.action_type,p.config,p.enabled)
    database.audit(user['user_id'],'cohort_action_created','cohort',cohort_id,after={'action_id':aid,'type':p.action_type})
    return {'action_id':aid}

@router.post('/api/cohorts/{cohort_id}/actions/execute')
def cohort_actions_execute(cohort_id:int,user=Depends(require_roles('platform_admin','institution_admin','teacher'))):
    with database.engine.connect() as conn:
        members=conn.execute(select(database.cohort_members.c.user_id).where(database.cohort_members.c.cohort_id==cohort_id)).scalars().all()
        actions=[dict(r) for r in conn.execute(select(database.cohort_actions).where(database.cohort_actions.c.cohort_id==cohort_id,database.cohort_actions.c.enabled==True)).mappings().all()]
    results=[]
    for action in actions:
        cfg=database._safe_json(action['config_json'],{})
        for uid in members:
            typ=action['action_type']
            if typ=='notification':
                database.create_notification(uid,str(cfg.get('title','Lyceum recommendation')),str(cfg.get('body','You have a new learning recommendation.')),'cohort')
            elif typ=='teacher_intervention':
                teacher_id=cfg.get('teacher_id')
                if teacher_id: database.create_notification(teacher_id,'Cohort intervention needed',f'Student {uid} matched cohort #{cohort_id}.','teacher_intervention')
            elif typ=='targeted_study_plan':
                try: database.log_learning_event(uid,'cohort_targeted_study_plan','cohort',str(cohort_id),__import__('json').dumps(cfg,ensure_ascii=False))
                except Exception: pass
            elif typ=='recommended_content':
                try: database.log_learning_event(uid,'cohort_recommended_content','cohort',str(cohort_id),__import__('json').dumps(cfg,ensure_ascii=False))
                except Exception: pass
            results.append({'user_id':uid,'action':typ,'status':'applied'})
    database.audit(user['user_id'],'cohort_actions_executed','cohort',cohort_id,after={'results':len(results)})
    return {'cohort_id':cohort_id,'results':results}

@router.post('/api/feature-flags',status_code=201)
def flag_create(p:FlagIn,user=Depends(require_roles('platform_admin'))):
    fid=database.create_flag(user['user_id'],p.key,p.enabled,p.environment,p.percentage,p.rules,p.cohort_ids,p.starts_at,p.ends_at,p.kill_switch,p.fallback_key,p.description)
    database.audit(user['user_id'],'feature_flag_created','feature_flag',p.key,after=p.model_dump())
    return {'id':fid,'key':p.key}

@router.patch('/api/feature-flags/{key}')
def flag_patch(key:str,p:FlagPatch,user=Depends(require_roles('platform_admin'))):
    data=p.model_dump(exclude_none=True)
    if 'rules' in data: data['rules_json']=__import__('json').dumps(data.pop('rules'))
    if 'cohort_ids' in data: data['cohort_ids_json']=__import__('json').dumps(data.pop('cohort_ids'))
    if not database.update_flag(key,**data): raise HTTPException(404,'Feature flag not found.')
    database.audit(user['user_id'],'feature_flag_updated','feature_flag',key,after=data)
    return {'updated':True,'key':key}

@router.get('/api/feature-flags/{key}/evaluate')
def flag_evaluate(key:str,user=Depends(get_current_user)):
    return database.resolve_flag(key,user['user_id'],os.getenv('LYCEUM_ENVIRONMENT') or os.getenv('ENVIRONMENT'))

@router.get('/api/observability/snapshot')
def observability_snapshot(user=Depends(require_roles('platform_admin','institution_admin'))):
    return database.telemetry_snapshot()


