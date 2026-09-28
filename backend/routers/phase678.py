from __future__ import annotations
import os, uuid, hashlib
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from deps import get_current_user, require_roles
from sqlalchemy import select, update, insert
import database
from database.phase678 import (get_or_create_intelligence, list_intelligent_bookmarks, generate_bookmark_flashcard, full_submission_intelligence, analyze_submission, submission_ai_analysis, create_ticket, list_tickets, get_ticket, add_ticket_message, support_tickets, support_messages, support_attachments, sms_deliveries, queue_sms, retry_sms_delivery, update_sms_delivery_status, _p678_now)

router=APIRouter(tags=['phase6-intelligent-learning','phase7-ai-teacher','phase8-support-sms'])
class BookmarkIn(BaseModel):
    entity_type:str=Field(min_length=1,max_length=40); entity_id:str=Field(min_length=1,max_length=255); title:Optional[str]=None
    timestamp_seconds:Optional[int]=Field(default=None,ge=0); timestamp_label:Optional[str]=Field(default=None,max_length=32); transcript_segment:Optional[str]=Field(default=None,max_length=20000)
    lesson_id:Optional[int]=Field(default=None,gt=0); topic:Optional[str]=Field(default=None,max_length=300); personal_note:Optional[str]=Field(default=None,max_length=10000)
    tags:list[str]=Field(default_factory=list); session_id:Optional[str]=Field(default=None,max_length=255); content_reference:Optional[str]=Field(default=None,max_length=500)
class TicketIn(BaseModel): category:str; priority:str='normal'; subject:str=Field(min_length=2,max_length=200); body:str=Field(min_length=1,max_length=10000)
class TicketMessageIn(BaseModel): body:str=Field(min_length=1,max_length=10000)
class TicketAssignIn(BaseModel): admin_id:str=Field(min_length=1,max_length=255)
class TicketStatusIn(BaseModel): status:str; resolution:Optional[str]=Field(default=None,max_length=10000)
class SMSIn(BaseModel): phone_e164:str=Field(pattern=r'^\+[1-9]\d{7,30}$'); template:str=Field(min_length=1,max_length=80); body:str=Field(min_length=1,max_length=1000)

@router.post('/api/learning/bookmarks/intelligent')
def create_intelligent_bookmark(p:BookmarkIn,user=Depends(get_current_user)):
    try:
        bid=get_or_create_intelligence(user['user_id'],p.entity_type,p.entity_id,title=p.title,timestamp_seconds=p.timestamp_seconds,timestamp_label=p.timestamp_label,transcript_segment=p.transcript_segment,lesson_id=p.lesson_id,topic=p.topic,personal_note=p.personal_note,tags=p.tags,session_id=p.session_id,content_reference=p.content_reference)
    except ValueError as exc: raise HTTPException(403,str(exc))
    return {'bookmark_id':bid,'status':'saved'}
@router.get('/api/learning/bookmarks/intelligent')
def intelligent_bookmarks(user=Depends(get_current_user)): return {'bookmarks':list_intelligent_bookmarks(user['user_id'])}
@router.get('/api/learning/bookmarks/{bookmark_id}/review')
def bookmark_review(bookmark_id:int,user=Depends(get_current_user)):
    with database.engine.connect() as conn:
        b=conn.execute(select(database.bookmark_intelligence).where(database.bookmark_intelligence.c.id==bookmark_id,database.bookmark_intelligence.c.user_id==user['user_id'])).mappings().first()
        if not b: raise HTTPException(404,'Bookmark not found.')
        review=None
        if b.get('review_item_id'):
            review=conn.execute(select(database.review_items).where(database.review_items.c.id==b['review_item_id'],database.review_items.c.student_id==user['user_id'])).mappings().first()
    return {'bookmark':dict(b),'review_item':dict(review) if review else None}
@router.post('/api/learning/bookmarks/{bookmark_id}/flashcard')
def bookmark_flashcard(bookmark_id:int,user=Depends(get_current_user)):
    r=generate_bookmark_flashcard(user['user_id'],bookmark_id)
    if not r: raise HTTPException(404,'Bookmark not found.')
    return r

@router.post('/api/v9/submissions/{submission_id}/intelligence')
def submission_intelligence(submission_id:int,user=Depends(require_roles('teacher'))):
    r=full_submission_intelligence(submission_id,user['user_id'])
    if not r: raise HTTPException(404,'Submission not found or not owned by you.')
    return r
@router.post('/api/v9/submissions/{submission_id}/analysis')
def analyze_submission_route(submission_id:int,user=Depends(require_roles('teacher'))):
    r=analyze_submission(submission_id,user['user_id'])
    if not r: raise HTTPException(404,'Submission not found or not owned by you.')
    return r
@router.get('/api/v9/submissions/{submission_id}/analysis')
def get_submission_analysis(submission_id:int,user=Depends(require_roles('teacher'))):
    with database.engine.connect() as conn:
        sub=conn.execute(select(database.assignment_submissions).where(database.assignment_submissions.c.id==submission_id)).mappings().first()
        if not sub: raise HTTPException(404,'Submission not found.')
        own=conn.execute(select(database.assignments.c.teacher_id).where(database.assignments.c.id==sub['assignment_id'])).scalar_one_or_none()
        if own!=user['user_id']: raise HTTPException(403,'Access denied.')
        rows=conn.execute(select(submission_ai_analysis).where(submission_ai_analysis.c.submission_id==submission_id).order_by(submission_ai_analysis.c.id.desc()).limit(10)).mappings().all()
    return {'analyses':[dict(x) for x in rows]}

@router.post('/api/support/tickets')
def create_support_ticket(p:TicketIn,user=Depends(get_current_user)):
    try: tid=create_ticket(user['user_id'],p.category,p.priority,p.subject,p.body)
    except ValueError as e: raise HTTPException(400,str(e))
    try: database.create_notification(user['user_id'],'Support ticket created',f'Ticket #{tid} has been created.','support')
    except Exception: pass
    return {'ticket_id':tid,'status':'open'}
@router.get('/api/support/tickets')
def list_support_tickets(status:Optional[str]=None,user=Depends(get_current_user)): return {'tickets':list_tickets(user['user_id'],user['role'],status)}
@router.get('/api/support/tickets/{ticket_id}')
def support_ticket(ticket_id:int,user=Depends(get_current_user)):
    r=get_ticket(ticket_id,user['user_id'],user['role'])
    if not r: raise HTTPException(404,'Ticket not found or access denied.')
    return r
@router.post('/api/support/tickets/{ticket_id}/messages')
def support_message(ticket_id:int,p:TicketMessageIn,user=Depends(get_current_user)):
    try: mid=add_ticket_message(ticket_id,user['user_id'],p.body)
    except ValueError as e: raise HTTPException(403,str(e))
    if mid is None: raise HTTPException(404,'Ticket not found.')
    try:
        ticket=get_ticket(ticket_id,user['user_id'],user['role'])['ticket']
        recipient=ticket['requester_id'] if ticket['requester_id']!=user['user_id'] else ticket.get('assigned_admin_id')
        if recipient: database.create_notification(recipient,'Support ticket updated',f'Ticket #{ticket_id} received a new message.','support')
        database.audit(user['user_id'],'support_message_created','support_ticket',ticket_id,after={'message_id':mid})
    except Exception: pass
    return {'message_id':mid}
@router.post('/api/support/tickets/{ticket_id}/assign')
def assign_ticket(ticket_id:int,p:TicketAssignIn,user=Depends(require_roles('platform_admin','institution_admin'))):
    with database.engine.begin() as conn:
        admin=conn.execute(select(database.users.c.user_id).where(database.users.c.user_id==p.admin_id,database.users.c.role.in_(['platform_admin','institution_admin']))).scalar_one_or_none()
        if not admin: raise HTTPException(400,'Assigned user must be a support administrator.')
        r=conn.execute(update(support_tickets).where(support_tickets.c.id==ticket_id).values(assigned_admin_id=p.admin_id,status='in_progress',updated_at=_p678_now()))
    if not r.rowcount: raise HTTPException(404,'Ticket not found.')
    try: database.create_notification(p.admin_id,'Support ticket assigned',f'Ticket #{ticket_id} needs attention.','support'); database.audit(user['user_id'],'support_ticket_assigned','support_ticket',ticket_id,{'assigned_admin_id':p.admin_id})
    except Exception: pass
    return {'updated':True}
@router.post('/api/support/tickets/{ticket_id}/status')
def status_ticket(ticket_id:int,p:TicketStatusIn,user=Depends(get_current_user)):
    if p.status not in {'open','in_progress','resolved','closed'}: raise HTTPException(400,'Invalid ticket status.')
    current=get_ticket(ticket_id,user['user_id'],user['role'])
    if not current: raise HTTPException(404,'Ticket not found or access denied.')
    admin=user['role'] in {'platform_admin','institution_admin'}
    if not admin and p.status not in {'open','resolved'}: raise HTTPException(403,'Only support administrators can move a ticket to this status.')
    now=_p678_now(); vals={'status':p.status,'updated_at':now}
    if p.resolution is not None: vals['resolution']=p.resolution
    if p.status=='resolved': vals['resolved_at']=now
    if p.status=='open': vals['resolved_at']=None
    with database.engine.begin() as conn: conn.execute(update(support_tickets).where(support_tickets.c.id==ticket_id).values(**vals))
    try: database.audit(user['user_id'],'support_ticket_status','support_ticket',ticket_id,after=vals)
    except Exception: pass
    return {'updated':True,'status':p.status}
@router.post('/api/support/tickets/{ticket_id}/reopen')
def reopen_ticket(ticket_id:int,user=Depends(get_current_user)):
    current=get_ticket(ticket_id,user['user_id'],user['role'])
    if not current: raise HTTPException(404,'Ticket not found or access denied.')
    with database.engine.begin() as conn: conn.execute(update(support_tickets).where(support_tickets.c.id==ticket_id).values(status='open',resolved_at=None,updated_at=_p678_now()))
    try:
        database.audit(user['user_id'],'support_ticket_reopened','support_ticket',ticket_id,after={'status':'open'})
        assigned=current['ticket'].get('assigned_admin_id')
        if assigned: database.create_notification(assigned,'Support ticket reopened',f'Ticket #{ticket_id} was reopened.','support')
    except Exception: pass
    return {'updated':True,'status':'open'}

@router.post('/api/support/tickets/{ticket_id}/messages/{message_id}/attachment')
async def support_attachment_upload(ticket_id:int,message_id:int,file:UploadFile=File(...),user=Depends(get_current_user)):
    ticket=get_ticket(ticket_id,user['user_id'],user['role'])
    if not ticket: raise HTTPException(404,'Ticket not found or access denied.')
    if not any(m['id']==message_id for m in ticket['messages']): raise HTTPException(404,'Message not found.')
    data=await file.read(); max_bytes=int(os.getenv('SUPPORT_ATTACHMENT_MAX_MB','20'))*1024*1024
    if len(data)>max_bytes: raise HTTPException(413,'Attachment exceeds the support upload limit.')
    ext=os.path.splitext(file.filename or '')[1].lower(); allowed={'.pdf','.txt','.png','.jpg','.jpeg','.doc','.docx','.csv','.zip'}
    if ext not in allowed: raise HTTPException(400,'Unsupported support attachment type.')
    root=os.getenv('LYCEUM_MEDIA_ROOT','/tmp/lyceum-media'); os.makedirs(root,exist_ok=True); key=f'support/{ticket_id}/{uuid.uuid4().hex}{ext}'; path=os.path.join(root,key.replace('/','_')); digest=hashlib.sha256(data).hexdigest()
    with open(path,'wb') as fh: fh.write(data)
    try:
        with database.engine.begin() as conn: aid=int(conn.execute(insert(support_attachments).values(ticket_id=ticket_id,message_id=message_id,filename=(file.filename or 'attachment')[:255],storage_key=key,content_type=file.content_type,size_bytes=len(data),sha256=digest,created_at=_p678_now())).inserted_primary_key[0])
    except Exception:
        try: os.remove(path)
        except OSError: pass
        raise
    return {'attachment_id':aid,'filename':file.filename,'size_bytes':len(data),'sha256':digest}
@router.get('/api/support/tickets/{ticket_id}/attachments/{attachment_id}')
def support_attachment_download(ticket_id:int,attachment_id:int,user=Depends(get_current_user)):
    ticket=get_ticket(ticket_id,user['user_id'],user['role'])
    if not ticket: raise HTTPException(404,'Ticket not found or access denied.')
    with database.engine.connect() as conn: att=conn.execute(select(support_attachments).where(support_attachments.c.id==attachment_id,support_attachments.c.ticket_id==ticket_id)).mappings().first()
    if not att: raise HTTPException(404,'Attachment not found.')
    path=os.path.join(os.getenv('LYCEUM_MEDIA_ROOT','/tmp/lyceum-media'),str(att['storage_key']).replace('/','_'))
    if not os.path.isfile(path): raise HTTPException(404,'Attachment storage object not found.')
    return FileResponse(path,media_type=att.get('content_type') or 'application/octet-stream',filename=att['filename'])

@router.post('/api/notifications/sms')
def send_sms(p:SMSIn,user=Depends(require_roles('platform_admin','institution_admin','teacher'))): return queue_sms(user['user_id'],p.phone_e164,p.template,p.body)
@router.get('/api/notifications/sms/{delivery_id}')
def sms_status(delivery_id:int,user=Depends(require_roles('platform_admin','institution_admin','teacher'))):
    with database.engine.connect() as conn: row=conn.execute(select(sms_deliveries).where(sms_deliveries.c.id==delivery_id)).mappings().first()
    if not row: raise HTTPException(404,'SMS delivery not found.')
    return dict(row)

@router.post('/api/notifications/sms/{delivery_id}/retry')
def sms_retry(delivery_id:int,user=Depends(require_roles('platform_admin','institution_admin','teacher'))):
    try: return retry_sms_delivery(delivery_id,user['user_id'])
    except PermissionError as exc: raise HTTPException(403,str(exc))
    except RuntimeError as exc: raise HTTPException(409,str(exc))

class SMSCallbackIn(BaseModel):
    provider:str=Field(min_length=1,max_length=40); provider_message_id:str=Field(min_length=1,max_length=255); status:str=Field(min_length=1,max_length=30); error:Optional[str]=Field(default=None,max_length=2000); token:Optional[str]=Field(default=None,max_length=500)

@router.post('/api/notifications/sms/callback')
def sms_callback(p:SMSCallbackIn):
    expected=os.getenv('SMS_WEBHOOK_TOKEN','')
    if expected and p.token!=expected: raise HTTPException(401,'Invalid SMS callback token.')
    try: updated=update_sms_delivery_status(p.provider.strip().lower(),p.provider_message_id,p.status.strip().lower(),p.error)
    except ValueError as exc: raise HTTPException(400,str(exc))
    if not updated: raise HTTPException(404,'SMS delivery not found.')
    return {'updated':True,'status':p.status.strip().lower()}
