"""Phase 3-5 APIs: learning core, classroom completion and universal search."""
from __future__ import annotations
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from pydantic import BaseModel, Field
from typing import Optional
from deps import get_current_user, require_roles
import database
from sqlalchemy import func, update, select, insert
from database.phase345 import (
    create_review_item, list_due_reviews, review_item, create_assignment_rubric,
    set_assignment_config, submit_assignment_v2, similarity_check, ai_grade,
    grade_assignment_v2, get_assignment_details, rebuild_search_index_v2, search_global_v2, assignment_attachments, submission_versions, assignment_grade_history
)

router=APIRouter(tags=["phase3-learning-core","phase4-classroom","phase5-search"])

class ReviewItemIn(BaseModel):
    prompt:str=Field(min_length=1,max_length=4000); answer:str=Field(min_length=1,max_length=10000)
    note_id:Optional[int]=Field(default=None,gt=0); source_type:str=Field(default="note",max_length=40); source_id:Optional[int]=Field(default=None,gt=0); difficulty:float=Field(default=.5,ge=0,le=1)
class RecallIn(BaseModel):
    confidence:float=Field(ge=0,le=1); correct:bool; difficulty:Optional[float]=Field(default=None,ge=0,le=1); response_seconds:int=Field(default=0,ge=0,le=86400)
class RubricIn(BaseModel):
    criteria:list[dict]; max_score:int=Field(default=100,ge=1,le=1000)
class AssignmentConfigIn(BaseModel):
    attachment_required:bool=False; allowed_extensions:str=""; max_file_mb:int=Field(default=25,ge=1,le=200); allow_late:bool=True
class AssignmentSubmitV2(BaseModel): content:str=Field(min_length=1,max_length=50000)
class GradeIn(BaseModel): score:int=Field(ge=0,le=100); feedback:str=Field(default="",max_length=10000)
class SearchIn(BaseModel):
    q:str=Field(min_length=1,max_length=300); language:Optional[str]=None; entity_type:Optional[str]=None; subject:Optional[str]=None; course_id:Optional[int]=Field(default=None,gt=0); level:Optional[str]=None; date_from:Optional[str]=None; date_to:Optional[str]=None; limit:int=Field(default=30,ge=1,le=100); offset:int=Field(default=0,ge=0)

@router.post('/api/learning/reviews/items')
def add_review_item(p:ReviewItemIn,user=Depends(get_current_user)):
    if user['role']!='student': raise HTTPException(403,'Students only.')
    return {'item_id':create_review_item(user['user_id'],p.prompt,p.answer,p.note_id,p.source_type,p.source_id,p.difficulty)}

@router.get('/api/learning/reviews/due')
def due_reviews(limit:int=20,user=Depends(get_current_user)):
    if user['role']!='student': raise HTTPException(403,'Students only.')
    return {'items':list_due_reviews(user['user_id'],limit)}

@router.post('/api/learning/reviews/{item_id}/recall')
def record_recall(item_id:int,p:RecallIn,user=Depends(get_current_user)):
    if user['role']!='student': raise HTTPException(403,'Students only.')
    result=review_item(user['user_id'],item_id,p.confidence,p.correct,p.difficulty,p.response_seconds)
    if not result: raise HTTPException(404,'Review item not found.')
    return result

@router.get('/api/learning/reviews/overview')
def reviews_overview(user=Depends(get_current_user)):
    if user['role']!='student': raise HTTPException(403,'Students only.')
    due=list_due_reviews(user['user_id'],100)
    return {'due_count':len(due),'due_items':due[:20],'engine':'adaptive-sm2-learning-graph-v1'}

@router.post('/api/v9/assignments/{assignment_id}/rubric')
def assignment_rubric(assignment_id:int,p:RubricIn,user=Depends(require_roles('teacher'))):
    rid=create_assignment_rubric(assignment_id,user['user_id'],p.criteria,p.max_score)
    if rid is None: raise HTTPException(404,'Assignment not found or not owned by you.')
    return {'rubric_id':rid}

@router.put('/api/v9/assignments/{assignment_id}/config')
def assignment_config(assignment_id:int,p:AssignmentConfigIn,user=Depends(require_roles('teacher'))):
    if not set_assignment_config(assignment_id,user['user_id'],p.attachment_required,p.allowed_extensions,p.max_file_mb,p.allow_late): raise HTTPException(404,'Assignment not found or not owned by you.')
    return {'updated':True}

@router.post('/api/v9/assignments/{assignment_id}/submit-v2')
def assignment_submit_v2(assignment_id:int,p:AssignmentSubmitV2,user=Depends(get_current_user)):
    if user['role']!='student': raise HTTPException(403,'Students only.')
    try:
        result=submit_assignment_v2(assignment_id,user['user_id'],p.content)
    except ValueError as exc:
        raise HTTPException(409,str(exc))
    if not result: raise HTTPException(404,'Assignment not found or you are not enrolled.')
    sim=similarity_check(result['submission_id'],user['user_id'])
    return {**result,'similarity':sim}

@router.post('/api/v9/submissions/{submission_id}/ai-grade')
def submission_ai_grade(submission_id:int,user=Depends(require_roles('teacher'))):
    result=ai_grade(submission_id,user['user_id'])
    if not result: raise HTTPException(404,'Submission not found or not owned by you.')
    return result

@router.post('/api/v9/submissions/{submission_id}/ai-grade/approve')
def approve_ai_grade(submission_id:int,user=Depends(require_roles('teacher'))):
    from database.phase345 import ai_grade_suggestions, grade_assignment_v2
    with database.engine.connect() as conn:
        sub=conn.execute(select(database.assignment_submissions).where(database.assignment_submissions.c.id==submission_id)).mappings().first()
        if not sub: raise HTTPException(404,'Submission not found.')
        owner=conn.execute(select(database.assignments.c.teacher_id).where(database.assignments.c.id==sub['assignment_id'])).scalar_one_or_none()
        if owner!=user['user_id']: raise HTTPException(403,'Access denied.')
        suggestion=conn.execute(select(ai_grade_suggestions).where(ai_grade_suggestions.c.submission_id==submission_id).order_by(ai_grade_suggestions.c.id.desc())).mappings().first()
    if not suggestion: raise HTTPException(404,'No AI grade suggestion exists.')
    result=grade_assignment_v2(submission_id,user['user_id'],int(suggestion['suggested_score']),f"Teacher-approved AI pre-grade. Confidence: {suggestion['confidence']:.2f}.")
    if not result: raise HTTPException(404,'Submission not found or not owned by this teacher.')
    with database.engine.begin() as conn:
        conn.execute(update(ai_grade_suggestions).where(ai_grade_suggestions.c.id==suggestion['id']).values(status='approved'))
    try: database.audit(user['user_id'],'assignment_ai_grade_approved','assignment_submission',submission_id,after={'suggestion_id':suggestion['id'],'score':result['score']})
    except Exception: pass
    return result

@router.post('/api/v9/submissions/{submission_id}/grade')
def submission_grade(submission_id:int,p:GradeIn,user=Depends(require_roles('teacher'))):
    result=grade_assignment_v2(submission_id,user['user_id'],p.score,p.feedback)
    if not result: raise HTTPException(404,'Submission not found or not owned by you.')
    try:
        database.audit(user['user_id'], 'assignment_teacher_grade_finalized', 'assignment_submission', submission_id, after={'score': result['score'], 'source': 'teacher'})
    except Exception:
        pass
    return result

@router.get('/api/v9/assignments/{assignment_id}/details')
def assignment_details(assignment_id:int,user=Depends(get_current_user)):
    result=get_assignment_details(assignment_id,user['user_id'],user['role'])
    if not result: raise HTTPException(404,'Assignment not found or access denied.')
    return result

@router.post('/api/search/reindex')
def search_reindex(user=Depends(require_roles('institution_admin','platform_admin','teacher'))):
    return rebuild_search_index_v2()

@router.post('/api/search')
def search(p:SearchIn,user=Depends(get_current_user)):
    return search_global_v2(user['user_id'],user['role'],p.q,p.language,p.entity_type,p.subject,p.course_id,p.level,p.date_from,p.date_to,p.limit,p.offset)

@router.get('/api/search')
def search_get(q:str,user=Depends(get_current_user),language:Optional[str]=None,entity_type:Optional[str]=None,subject:Optional[str]=None,course_id:Optional[int]=None,level:Optional[str]=None,date_from:Optional[str]=None,date_to:Optional[str]=None,limit:int=30,offset:int=0):
    return search_global_v2(user['user_id'],user['role'],q,language,entity_type,subject,course_id,level,date_from,date_to,limit,offset)

@router.post('/api/v9/submissions/{submission_id}/attachments')
async def submission_attachment(submission_id:int, file:UploadFile=File(...), user=Depends(get_current_user)):
    import os, uuid, hashlib
    from fastapi import HTTPException
    from database.phase345 import assignment_attachments, _iso
    with database.engine.connect() as conn:
        sub=conn.execute(select(database.assignment_submissions).where(database.assignment_submissions.c.id==submission_id, database.assignment_submissions.c.student_id==user['user_id'])).mappings().first()
        if not sub: raise HTTPException(404,'Submission not found.')
        cfg=conn.execute(select(database.assignment_configs).where(database.assignment_configs.c.assignment_id==sub['assignment_id'])).mappings().first()
    data=await file.read()
    max_mb=int(cfg['max_file_mb']) if cfg else 25
    if len(data)>max_mb*1024*1024: raise HTTPException(413,f'Attachment exceeds {max_mb} MB.')
    ext=os.path.splitext(file.filename or '')[1].lower()[:20]
    configured=[x.strip().lower() for x in str(cfg.get('allowed_extensions') or '').split(',') if x.strip()] if cfg else []
    allowed=set(configured or ['.pdf','.txt','.doc','.docx','.png','.jpg','.jpeg','.csv','.zip'])
    if ext not in allowed: raise HTTPException(400,'Unsupported attachment type for this assignment.')
    digest=hashlib.sha256(data).hexdigest(); root=os.getenv('LYCEUM_MEDIA_ROOT','/tmp/lyceum-media'); os.makedirs(root,exist_ok=True)
    key=f"assignments/{submission_id}/{uuid.uuid4().hex}{ext}"; path=os.path.join(root,key.replace('/','_'))
    try:
        with open(path,'wb') as fh: fh.write(data)
        with database.engine.begin() as conn:
            r=conn.execute(insert(assignment_attachments).values(assignment_id=sub['assignment_id'],submission_id=submission_id,filename=(file.filename or 'attachment')[:255],storage_key=key,content_type=file.content_type,size_bytes=len(data),sha256=digest,created_at=_iso()))
            count=conn.execute(select(func.count()).select_from(assignment_attachments).where(assignment_attachments.c.submission_id==submission_id)).scalar_one()
            if cfg and cfg['attachment_required'] and count>=1:
                conn.execute(update(database.assignment_submissions).where(database.assignment_submissions.c.id==submission_id).values(status='submitted'))
    except Exception:
        try: os.remove(path)
        except OSError: pass
        raise
    return {'attachment_id':r.inserted_primary_key[0],'filename':file.filename,'size_bytes':len(data),'sha256':digest,'storage_key':key,'status':'submitted' if cfg and cfg['attachment_required'] else sub['status']}

@router.get('/api/v9/submissions/{submission_id}/attachments/{attachment_id}')
def submission_attachment_download(submission_id:int,attachment_id:int,user=Depends(get_current_user)):
    import os
    from fastapi.responses import FileResponse
    from sqlalchemy import select
    from database.phase345 import assignment_attachments
    with database.engine.connect() as conn:
        att=conn.execute(select(assignment_attachments).where(assignment_attachments.c.id==attachment_id,assignment_attachments.c.submission_id==submission_id)).mappings().first()
        sub=conn.execute(select(database.assignment_submissions).where(database.assignment_submissions.c.id==submission_id)).mappings().first()
        if not att or not sub: raise HTTPException(404,'Attachment not found.')
        if user['role']=='student' and sub['student_id']!=user['user_id']: raise HTTPException(403,'Access denied.')
        if user['role']=='teacher':
            owner=conn.execute(select(database.assignments.c.teacher_id).where(database.assignments.c.id==sub['assignment_id'])).scalar_one_or_none()
            if owner!=user['user_id']: raise HTTPException(403,'Access denied.')
    path=os.path.join(os.getenv('LYCEUM_MEDIA_ROOT','/tmp/lyceum-media'),str(att['storage_key']).replace('/','_'))
    if not os.path.isfile(path): raise HTTPException(404,'Attachment storage object not found.')
    return FileResponse(path,media_type=att.get('content_type') or 'application/octet-stream',filename=att['filename'])

@router.get('/api/v9/submissions/{submission_id}/history')
def submission_history(submission_id:int,user=Depends(get_current_user)):
    from sqlalchemy import select
    with database.engine.connect() as conn:
        sub=conn.execute(select(database.assignment_submissions).where(database.assignment_submissions.c.id==submission_id)).mappings().first()
        if not sub: raise HTTPException(404,'Submission not found.')
        if user['role']=='student' and sub['student_id']!=user['user_id']: raise HTTPException(403,'Access denied.')
        if user['role']=='teacher':
            own=conn.execute(select(database.assignments.c.teacher_id).where(database.assignments.c.id==sub['assignment_id'])).scalar_one_or_none()
            if own!=user['user_id']: raise HTTPException(403,'Access denied.')
        versions=[dict(r) for r in conn.execute(select(submission_versions).where(submission_versions.c.submission_id==submission_id).order_by(submission_versions.c.version_no.desc())).mappings()]
        grades=[dict(r) for r in conn.execute(select(assignment_grade_history).where(assignment_grade_history.c.submission_id==submission_id).order_by(assignment_grade_history.c.id.desc())).mappings()]
    return {'submission':dict(sub),'versions':versions,'grade_history':grades}
