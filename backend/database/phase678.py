"""Lyceum Phase 6-8 production services.

Additive only: keeps legacy bookmarks, assignments, AI and notifications intact
while adding canonical intelligence, support and provider abstractions.
"""
from __future__ import annotations
import hashlib, json, os, re
from datetime import datetime, timezone
from pathlib import Path
from difflib import SequenceMatcher
from sqlalchemy import Table, Column, Integer, String, Text, Float, ForeignKey, UniqueConstraint, Index, select, insert, update, and_
from .core import metadata, engine
from .schema_core import users, notes, courses, assignments, assignment_submissions, enrollments, notifications
from .social_calls_security import learning_bookmarks
from .phase345 import review_items, create_review_item, ai_grade, similarity_check, assignment_rubrics, assignment_attachments


def _p678_now(): return datetime.now(timezone.utc).isoformat()

def _json(v, fallback):
    try: return json.loads(v) if v else fallback
    except Exception: return fallback

bookmark_intelligence = Table("bookmark_intelligence", metadata,
    Column("id", Integer, primary_key=True), Column("bookmark_id", Integer, ForeignKey("learning_bookmarks.id"), nullable=False, unique=True),
    Column("user_id", String, ForeignKey("users.user_id"), nullable=False), Column("entity_type", String(40), nullable=False), Column("entity_id", String(255), nullable=False),
    Column("timestamp_seconds", Integer), Column("timestamp_label", String(32)), Column("transcript_segment", Text), Column("lesson_id", Integer, ForeignKey("notes.id")),
    Column("topic", String(300)), Column("personal_note", Text), Column("tags_json", Text, nullable=False, server_default="[]"), Column("review_item_id", Integer),
    Column("session_id", String(255)), Column("content_reference", String(500)), Column("created_at", String, nullable=False), Column("updated_at", String, nullable=False),
)
bookmark_actions = Table("bookmark_actions", metadata,
    Column("id", Integer, primary_key=True), Column("bookmark_id", Integer, ForeignKey("learning_bookmarks.id"), nullable=False), Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("action", String(40), nullable=False), Column("metadata_json", Text, nullable=False, server_default="{}"), Column("created_at", String, nullable=False),
)
submission_ai_analysis = Table("submission_ai_analysis", metadata,
    Column("id", Integer, primary_key=True), Column("submission_id", Integer, ForeignKey("assignment_submissions.id"), nullable=False), Column("teacher_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("extracted_text", Text, nullable=False, server_default=""), Column("ai_generated_signal", Float, nullable=False, server_default="0"), Column("ai_signal_reasons_json", Text, nullable=False, server_default="[]"),
    Column("content_hash", String(64), nullable=False), Column("created_at", String, nullable=False),
)
submission_fingerprints = Table("submission_fingerprints", metadata,
    Column("id", Integer, primary_key=True), Column("submission_id", Integer, ForeignKey("assignment_submissions.id"), nullable=False),
    Column("normalized_sha256", String(64), nullable=False), Column("fingerprint", Text, nullable=False, server_default="[]"),
    Column("token_count", Integer, nullable=False, server_default="0"), Column("created_at", String, nullable=False),
)
support_tickets = Table("support_tickets", metadata,
    Column("id", Integer, primary_key=True), Column("requester_id", String, ForeignKey("users.user_id"), nullable=False), Column("category", String(60), nullable=False), Column("priority", String(20), nullable=False, server_default="normal"),
    Column("subject", String(200), nullable=False), Column("status", String(30), nullable=False, server_default="open"), Column("assigned_admin_id", String, ForeignKey("users.user_id")), Column("resolution", Text),
    Column("created_at", String, nullable=False), Column("updated_at", String, nullable=False), Column("resolved_at", String),
)
support_messages = Table("support_messages", metadata,
    Column("id", Integer, primary_key=True), Column("ticket_id", Integer, ForeignKey("support_tickets.id"), nullable=False), Column("sender_id", String, ForeignKey("users.user_id"), nullable=False), Column("body", Text, nullable=False),
    Column("attachment_json", Text, nullable=False, server_default="{}"), Column("created_at", String, nullable=False),
)
support_attachments = Table("support_attachments", metadata,
    Column("id", Integer, primary_key=True), Column("ticket_id", Integer, ForeignKey("support_tickets.id"), nullable=False), Column("message_id", Integer, ForeignKey("support_messages.id"), nullable=False),
    Column("filename", String(255), nullable=False), Column("storage_key", String(500), nullable=False), Column("content_type", String(150)), Column("size_bytes", Integer, nullable=False, server_default="0"), Column("sha256", String(64), nullable=False), Column("created_at", String, nullable=False),
)
sms_deliveries = Table("sms_deliveries", metadata,
    Column("id", Integer, primary_key=True), Column("user_id", String, ForeignKey("users.user_id")), Column("phone_e164", String(32), nullable=False), Column("template", String(80), nullable=False), Column("body", Text, nullable=False),
    Column("provider", String(40), nullable=False), Column("status", String(30), nullable=False, server_default="queued"), Column("provider_message_id", String(255)), Column("attempts", Integer, nullable=False, server_default="0"), Column("last_error", Text),
    Column("created_at", String, nullable=False), Column("updated_at", String, nullable=False),
)
Index("ix_bookmark_intelligence_user", bookmark_intelligence.c.user_id, bookmark_intelligence.c.updated_at)
Index("ix_submission_ai_analysis_submission", submission_ai_analysis.c.submission_id, submission_ai_analysis.c.created_at)
Index("ix_submission_fingerprint_submission", submission_fingerprints.c.submission_id, submission_fingerprints.c.created_at)
Index("ix_support_tickets_requester", support_tickets.c.requester_id, support_tickets.c.updated_at)
Index("ix_support_attachments_message", support_attachments.c.message_id)
Index("ix_support_tickets_queue", support_tickets.c.status, support_tickets.c.priority, support_tickets.c.updated_at)
Index("ix_support_messages_ticket", support_messages.c.ticket_id, support_messages.c.created_at)
Index("ix_sms_delivery_status", sms_deliveries.c.status, sms_deliveries.c.updated_at)


def _lesson_accessible(user_id, lesson_id):
    if lesson_id is None:
        return True
    with engine.connect() as conn:
        row=conn.execute(select(notes, courses.c.teacher_id).join(courses, notes.c.course_id==courses.c.id).where(notes.c.id==lesson_id)).mappings().first()
        if not row:
            return False
        if row.get("teacher_id")==user_id:
            return True
        enrolled=conn.execute(select(enrollments.c.id).where(enrollments.c.course_id==row["course_id"], enrollments.c.student_id==user_id, enrollments.c.status=="active")).first()
        if enrolled:
            return True
        role=conn.execute(select(users.c.role).where(users.c.user_id==user_id)).scalar_one_or_none()
        return role in {"platform_admin","institution_admin"}

def _timestamp_label(seconds):
    if seconds is None:
        return None
    seconds=int(seconds)
    return f"{seconds//60}:{seconds%60:02d}"

def get_or_create_intelligence(user_id, entity_type, entity_id, *, title=None, timestamp_seconds=None, timestamp_label=None, transcript_segment=None, lesson_id=None, topic=None, personal_note=None, tags=None, session_id=None, content_reference=None):
    if lesson_id is not None and not _lesson_accessible(user_id, lesson_id):
        raise ValueError("Lesson is not accessible to this user.")
    now=_p678_now()
    timestamp_label = timestamp_label or _timestamp_label(timestamp_seconds)
    tags = [str(x).strip()[:80] for x in (tags or []) if str(x).strip()][:20]
    with engine.begin() as conn:
        row=conn.execute(select(learning_bookmarks).where(learning_bookmarks.c.user_id==user_id, learning_bookmarks.c.entity_type==entity_type, learning_bookmarks.c.entity_id==str(entity_id))).mappings().first()
        if row: bid=int(row['id'])
        else: bid=int(conn.execute(insert(learning_bookmarks).values(user_id=user_id,entity_type=entity_type,entity_id=str(entity_id),title=title or f'{entity_type}:{entity_id}',created_at=now)).inserted_primary_key[0])
        vals=dict(timestamp_seconds=timestamp_seconds,timestamp_label=timestamp_label,transcript_segment=transcript_segment,lesson_id=lesson_id,topic=topic,personal_note=personal_note,tags_json=json.dumps(tags or [],ensure_ascii=False),session_id=session_id,content_reference=content_reference or f'{entity_type}:{entity_id}',updated_at=now)
        existing=conn.execute(select(bookmark_intelligence.c.id).where(bookmark_intelligence.c.bookmark_id==bid)).scalar_one_or_none()
        if existing: conn.execute(update(bookmark_intelligence).where(bookmark_intelligence.c.id==existing).values(**vals))
        else: conn.execute(insert(bookmark_intelligence).values(bookmark_id=bid,user_id=user_id,entity_type=entity_type,entity_id=str(entity_id),created_at=now,**vals))
        conn.execute(insert(bookmark_actions).values(bookmark_id=bid,user_id=user_id,action='upsert',metadata_json=json.dumps({'timestamp_seconds':timestamp_seconds,'session_id':session_id,'content_reference':content_reference}),created_at=now))
        return bid


def list_intelligent_bookmarks(user_id, limit=100):
    with engine.connect() as conn: rows=conn.execute(select(bookmark_intelligence).where(bookmark_intelligence.c.user_id==user_id).order_by(bookmark_intelligence.c.updated_at.desc()).limit(max(1,min(int(limit),200)))).mappings().all()
    return [{**dict(r),'tags':_json(r['tags_json'],[])} for r in rows]


def generate_bookmark_flashcard(user_id, bookmark_id):
    with engine.connect() as conn: r=conn.execute(select(bookmark_intelligence).where(bookmark_intelligence.c.id==bookmark_id,bookmark_intelligence.c.user_id==user_id)).mappings().first()
    if not r: return None
    prompt=(r['personal_note'] or r['transcript_segment'] or r['topic'] or 'Review this learning moment.')[:4000]
    answer=(r['transcript_segment'] or r['personal_note'] or r['topic'] or 'Review the bookmarked concept.')[:8000]
    card_id=None
    if r.get('lesson_id'):
        from .schema_core import flashcards
        with engine.begin() as conn:
            card_id=conn.execute(select(flashcards.c.id).where(flashcards.c.note_id==r['lesson_id'],flashcards.c.question==prompt)).scalar_one_or_none()
            if card_id is None: card_id=int(conn.execute(insert(flashcards).values(note_id=r['lesson_id'],question=prompt,answer=answer,created_at=_p678_now())).inserted_primary_key[0])
    review_id=create_review_item(user_id,prompt,answer,r.get('lesson_id'),'bookmark',bookmark_id,0.5)
    with engine.begin() as conn:
        conn.execute(update(bookmark_intelligence).where(bookmark_intelligence.c.id==bookmark_id).values(review_item_id=review_id,updated_at=_p678_now()))
        conn.execute(insert(bookmark_actions).values(bookmark_id=r['bookmark_id'],user_id=user_id,action='flashcard_generated',metadata_json=json.dumps({'flashcard_id':card_id,'review_item_id':review_id}),created_at=_p678_now()))
    return {'status':'created','flashcard_id':card_id,'review_item_id':review_id,'question':prompt,'answer':answer}


def _extract_attachment_text(submission_id):
    parts=[]
    with engine.connect() as conn: rows=conn.execute(select(assignment_attachments).where(assignment_attachments.c.submission_id==submission_id)).mappings().all()
    root=Path(os.getenv('LYCEUM_MEDIA_ROOT','/tmp/lyceum-media'))
    for a in rows:
        path=root / str(a['storage_key']).replace('/','_')
        if not path.is_file(): continue
        ext=Path(a['filename']).suffix.lower()
        try:
            if ext in {'.txt','.csv','.md','.json'}: parts.append(path.read_text(encoding='utf-8',errors='ignore')[:20000])
            elif ext=='.pdf':
                try:
                    from pypdf import PdfReader
                    parts.append('\n'.join((p.extract_text() or '') for p in PdfReader(str(path)).pages)[:20000])
                except Exception: pass
            elif ext=='.docx':
                try:
                    from docx import Document
                    parts.append('\n'.join(p.text for p in Document(str(path)).paragraphs)[:20000])
                except Exception: pass
        except Exception: continue
    return '\n'.join(parts)


def ai_generated_signal(text):
    toks=re.findall(r"[\w-]{3,}",text.casefold())
    if len(toks)<80: return 0.0,['insufficient text for a reliable authorship signal']
    score=0.0; reasons=[]; diversity=len(set(toks))/len(toks)
    if diversity<0.42: score+=0.20; reasons.append('low lexical diversity')
    if re.search(r'\b(therefore|furthermore|moreover|in conclusion|overall)\b',text,re.I): score+=0.05; reasons.append('generic transition patterns')
    repeated=len(re.findall(r'\b([A-Za-z]{4,})\s+\1\b',text,re.I))
    if repeated: score+=0.15; reasons.append('repeated phrasing pattern')
    return min(1.0,score),reasons


def analyze_submission(submission_id, teacher_id):
    with engine.connect() as conn:
        sub=conn.execute(select(assignment_submissions).where(assignment_submissions.c.id==submission_id)).mappings().first()
        if not sub: return None
        owner=conn.execute(select(assignments.c.teacher_id).where(assignments.c.id==sub['assignment_id'])).scalar_one_or_none()
    if owner!=teacher_id: return None
    text=(str(sub.get('content') or '')+'\n'+_extract_attachment_text(submission_id)).strip()
    score,reasons=ai_generated_signal(text); digest=hashlib.sha256(text.encode()).hexdigest()
    toks=re.findall(r"[\w-]{2,}", text.casefold())
    normalized=" ".join(toks); normalized_hash=hashlib.sha256(normalized.encode()).hexdigest()
    grams=[hashlib.sha256(" ".join(toks[i:i+5]).encode()).hexdigest()[:16] for i in range(max(0,len(toks)-4))]
    fingerprint=json.dumps(sorted(set(grams))[:500], ensure_ascii=False)
    with engine.begin() as conn:
        aid=int(conn.execute(insert(submission_ai_analysis).values(submission_id=submission_id,teacher_id=teacher_id,extracted_text=text[:50000],ai_generated_signal=score,ai_signal_reasons_json=json.dumps(reasons),content_hash=digest,created_at=_p678_now())).inserted_primary_key[0])
        conn.execute(insert(submission_fingerprints).values(submission_id=submission_id,normalized_sha256=normalized_hash,fingerprint=fingerprint,token_count=len(toks),created_at=_p678_now()))
    return {'analysis_id':aid,'extracted_characters':len(text),'ai_generated_signal':score,'ai_signal_reasons':reasons,'disclaimer':'Signal only; not proof of AI authorship and must not be used as automatic punishment.'}


def full_submission_intelligence(submission_id, teacher_id):
    analysis=analyze_submission(submission_id,teacher_id)
    if not analysis: return None
    grade=ai_grade(submission_id,teacher_id); similarity=None
    with engine.connect() as conn: student=conn.execute(select(assignment_submissions.c.student_id).where(assignment_submissions.c.id==submission_id)).scalar_one_or_none()
    if student: similarity=similarity_check(submission_id,student)
    return {'analysis':analysis,'ai_grade':grade,'similarity':similarity}


def create_ticket(user_id, category, priority, subject, body):
    if category not in {'account','billing','learning','assignment','technical','safety','other'} or priority not in {'low','normal','high','urgent'}: raise ValueError('Invalid ticket category or priority.')
    now=_p678_now()
    with engine.begin() as conn:
        if not conn.execute(select(users.c.user_id).where(users.c.user_id==user_id)).first(): raise ValueError('Requester not found.')
        tid=int(conn.execute(insert(support_tickets).values(requester_id=user_id,category=category,priority=priority,subject=subject.strip(),status='open',created_at=now,updated_at=now)).inserted_primary_key[0])
        conn.execute(insert(support_messages).values(ticket_id=tid,sender_id=user_id,body=body.strip(),attachment_json='{}',created_at=now))
    return tid


def add_ticket_message(ticket_id, sender_id, body, attachment=None):
    with engine.begin() as conn:
        t=conn.execute(select(support_tickets).where(support_tickets.c.id==ticket_id)).mappings().first()
        if not t: return None
        if t['status']=='closed': raise ValueError('Ticket is closed; reopen before replying.')
        if t['requester_id']!=sender_id and t.get('assigned_admin_id')!=sender_id:
            role=conn.execute(select(users.c.role).where(users.c.user_id==sender_id)).scalar_one_or_none()
            if role not in {'platform_admin','institution_admin'}: raise ValueError('Access denied.')
        mid=int(conn.execute(insert(support_messages).values(ticket_id=ticket_id,sender_id=sender_id,body=body.strip(),attachment_json=json.dumps(attachment or {}),created_at=_p678_now())).inserted_primary_key[0])
        conn.execute(update(support_tickets).where(support_tickets.c.id==ticket_id).values(updated_at=_p678_now()))
        return mid


def get_ticket(ticket_id,user_id,role):
    with engine.connect() as conn:
        t=conn.execute(select(support_tickets).where(support_tickets.c.id==ticket_id)).mappings().first()
        if not t or (role not in {'platform_admin','institution_admin'} and t['requester_id']!=user_id and t.get('assigned_admin_id')!=user_id): return None
        msgs=conn.execute(select(support_messages).where(support_messages.c.ticket_id==ticket_id).order_by(support_messages.c.id)).mappings().all()
        atts=conn.execute(select(support_attachments).where(support_attachments.c.ticket_id==ticket_id)).mappings().all()
    return {'ticket':dict(t),'messages':[dict(x) for x in msgs],'attachments':[dict(x) for x in atts]}


def list_tickets(user_id,role,status=None):
    with engine.connect() as conn:
        q=select(support_tickets)
        if role not in {'platform_admin','institution_admin'}: q=q.where(support_tickets.c.requester_id==user_id)
        if status: q=q.where(support_tickets.c.status==status)
        return [dict(x) for x in conn.execute(q.order_by(support_tickets.c.updated_at.desc()).limit(200)).mappings().all()]

class SMSProvider:
    name='none'
    def _p678_none_send(self,phone,body,*,template): raise RuntimeError('No SMS provider configured.')
class TwilioSMSProvider(SMSProvider):
    name='twilio'
    def _p678_twilio_send(self,phone,body,*,template):
        import requests
        sid=os.getenv('TWILIO_ACCOUNT_SID','').strip(); token=os.getenv('TWILIO_AUTH_TOKEN','').strip(); msid=os.getenv('TWILIO_MESSAGING_SERVICE_SID','').strip(); frm=os.getenv('TWILIO_FROM_NUMBER','').strip()
        if not sid or not token or (not msid and not frm): raise RuntimeError('Twilio is not fully configured.')
        data={'To':phone,'Body':body}; data['MessagingServiceSid' if msid else 'From']=msid or frm
        r=requests.post(f'https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json',data=data,auth=(sid,token),timeout=15); r.raise_for_status(); return str(r.json().get('sid') or '')
class Fast2SMSSender(SMSProvider):
    name='fast2sms'
    def _p678_fast2sms_send(self,phone,body,*,template):
        import requests
        key=os.getenv('FAST2SMS_API_KEY','').strip()
        if not key: raise RuntimeError('Fast2SMS is not configured.')
        number=re.sub(r'\D','',phone); number=number[-10:] if number.startswith('91') else number
        r=requests.post('https://www.fast2sms.com/dev/bulkV2',headers={'Authorization':key},json={'route':'q','message':body,'numbers':number},timeout=15); r.raise_for_status(); p=r.json() if r.content else {}; return str(p.get('request_id') or p.get('message_id') or '')
class WebhookSMSProvider(SMSProvider):
    name='webhook'
    def _p678_webhook_send(self,phone,body,*,template):
        import requests
        url=os.getenv('SMS_PROVIDER_WEBHOOK_URL','').strip()
        if not url: raise RuntimeError('SMS provider webhook is not configured.')
        token=os.getenv('SMS_PROVIDER_WEBHOOK_TOKEN',''); r=requests.post(url,json={'to':phone,'message':body,'template':template},headers={'Authorization':f'Bearer {token}'} if token else {},timeout=10); r.raise_for_status(); p=r.json() if r.content else {}; return str(p.get('message_id') or p.get('id') or '')

def _provider_by_name(name): return {'twilio':TwilioSMSProvider,'fast2sms':Fast2SMSSender,'webhook':WebhookSMSProvider}.get(name.lower().strip(),SMSProvider)()
def get_sms_provider_chain():
    primary=os.getenv('SMS_PRIMARY_PROVIDER',os.getenv('SMS_PROVIDER','')); fallback=os.getenv('SMS_FALLBACK_PROVIDERS','')
    names=[x.strip() for x in (primary+','+fallback).split(',') if x.strip()]
    return [_provider_by_name(x) for x in dict.fromkeys(names)] or [SMSProvider()]

def queue_sms(user_id,phone,template,body):
    now=_p678_now(); errors=[]; attempts=0; provider_name='none'; msgid=None; status='failed'
    for provider in get_sms_provider_chain():
        if provider.name=='none': continue
        attempts+=1; provider_name=provider.name
        try: msgid=getattr(provider, f"_p678_{provider.name}_send")(phone,body,template=template); status='sent'; break
        except Exception as exc: errors.append(f'{provider.name}: {exc}')
    with engine.begin() as conn:
        did=int(conn.execute(insert(sms_deliveries).values(user_id=user_id,phone_e164=phone,template=template,body=body,provider=provider_name,status=status,provider_message_id=msgid,attempts=attempts,last_error='; '.join(errors)[:5000] or None,created_at=now,updated_at=_p678_now())).inserted_primary_key[0])
    return {'delivery_id':did,'status':status,'provider':provider_name,'provider_message_id':msgid,'attempts':attempts,'error':'; '.join(errors) or None}


def retry_sms_delivery(delivery_id, actor_id, *, max_retries=2):
    with engine.connect() as conn:
        row=conn.execute(select(sms_deliveries).where(sms_deliveries.c.id==delivery_id)).mappings().first()
        role=conn.execute(select(users.c.role).where(users.c.user_id==actor_id)).scalar_one_or_none()
    if not row: return None
    if role not in {"platform_admin","institution_admin","teacher"}: raise PermissionError("SMS retry is restricted.")
    if row['status'] in {'sent','delivered'}: return dict(row)
    if int(row['attempts']) >= int(max_retries)+1: raise RuntimeError("SMS retry limit reached.")
    errors=[]; attempts=int(row['attempts']); status='failed'; provider_name=row['provider']; msgid=row['provider_message_id']
    for provider in get_sms_provider_chain():
        if provider.name=='none': continue
        attempts += 1; provider_name=provider.name
        try:
            msgid=getattr(provider, f"_p678_{provider.name}_send")(row['phone_e164'],row['body'],template=row['template']); status='sent'; break
        except Exception as exc: errors.append(f'{provider.name}: {exc}')
    now=_p678_now()
    with engine.begin() as conn:
        conn.execute(update(sms_deliveries).where(sms_deliveries.c.id==delivery_id).values(provider=provider_name,status=status,provider_message_id=msgid,attempts=attempts,last_error='; '.join(errors)[:5000] or None,updated_at=now))
    return {'delivery_id':delivery_id,'status':status,'provider':provider_name,'provider_message_id':msgid,'attempts':attempts,'error':'; '.join(errors) or None}

def update_sms_delivery_status(provider_name, provider_message_id, status, error=None):
    allowed={'queued','accepted','sending','sent','delivered','failed','undelivered','canceled'}
    if status not in allowed: raise ValueError("Invalid SMS status.")
    with engine.begin() as conn:
        r=conn.execute(update(sms_deliveries).where(sms_deliveries.c.provider==provider_name,sms_deliveries.c.provider_message_id==provider_message_id).values(status=status,last_error=error,updated_at=_p678_now()))
        return bool(r.rowcount)
