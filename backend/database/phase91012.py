"""Phase 9-12: reporting, cohorts, observability, and feature flags.
Production-oriented persistence/services; existing V23 APIs remain untouched.
"""
from __future__ import annotations
import hashlib, hmac, json, os, re, secrets
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Any, Optional
from sqlalchemy import Table, Column, Integer, String, Text, Float, Boolean, ForeignKey, Index, select, insert, update, delete, and_, or_, func, true, false
from .core import metadata, engine
from .schema_core import users


def _p91012_now(): return datetime.now(timezone.utc).isoformat()

report_jobs = Table('report_jobs', metadata,
    Column('id', Integer, primary_key=True), Column('user_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('report_type', String(40), nullable=False), Column('subject_id', String), Column('status', String(30), nullable=False, server_default='queued'),
    Column('storage_key', String(500)), Column('sha256', String(64)), Column('expires_at', String), Column('created_at', String, nullable=False), Column('completed_at', String), Column('error', Text),
)
report_access = Table('report_access', metadata,
    Column('id', Integer, primary_key=True), Column('report_id', Integer, ForeignKey('report_jobs.id'), nullable=False), Column('token_hash', String(64), nullable=False),
    Column('expires_at', String, nullable=False), Column('used_at', String), Column('created_at', String, nullable=False),
)
cohorts = Table('cohorts', metadata,
    Column('id', Integer, primary_key=True), Column('name', String(160), nullable=False), Column('description', Text), Column('rules_json', Text, nullable=False, server_default='[]'),
    Column('status', String(30), nullable=False, server_default='active'), Column('created_by', String, ForeignKey('users.user_id'), nullable=False), Column('created_at', String, nullable=False), Column('updated_at', String, nullable=False),
)
cohort_members = Table('cohort_members', metadata,
    Column('id', Integer, primary_key=True), Column('cohort_id', Integer, ForeignKey('cohorts.id'), nullable=False), Column('user_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('matched_at', String, nullable=False), Column('evaluation_hash', String(64), nullable=False),
)
cohort_actions = Table('cohort_actions', metadata,
    Column('id', Integer, primary_key=True), Column('cohort_id', Integer, ForeignKey('cohorts.id'), nullable=False), Column('action_type', String(60), nullable=False), Column('config_json', Text, nullable=False, server_default='{}'),
    Column('enabled', Boolean, nullable=False, server_default=true()), Column('created_at', String, nullable=False),
)
feature_flags = Table('feature_flags', metadata,
    Column('id', Integer, primary_key=True), Column('key', String(120), unique=True, nullable=False), Column('description', Text), Column('enabled', Boolean, nullable=False, server_default=false()),
    Column('environment', String(40), nullable=False, server_default='all'), Column('percentage', Float, nullable=False, server_default='0'), Column('rules_json', Text, nullable=False, server_default='[]'),
    Column('cohort_ids_json', Text, nullable=False, server_default='[]'), Column('starts_at', String), Column('ends_at', String), Column('kill_switch', Boolean, nullable=False, server_default=false()),
    Column('fallback_key', String(120)), Column('created_by', String, ForeignKey('users.user_id')), Column('created_at', String, nullable=False), Column('updated_at', String, nullable=False),
)
flag_evaluations = Table('flag_evaluations', metadata,
    Column('id', Integer, primary_key=True), Column('flag_key', String(120), nullable=False), Column('user_id', String, ForeignKey('users.user_id')), Column('result', Boolean, nullable=False),
    Column('reason', String(120), nullable=False), Column('created_at', String, nullable=False),
)
telemetry_events = Table('telemetry_events', metadata,
    Column('id', Integer, primary_key=True), Column('metric', String(120), nullable=False), Column('value', Float, nullable=False), Column('labels_json', Text, nullable=False, server_default='{}'), Column('created_at', String, nullable=False),
)

Index('ix_report_jobs_user_status','report_jobs.c.user_id','report_jobs.c.status')
Index('ix_report_access_token','report_access.c.token_hash')
Index('ix_cohort_members_cohort_user','cohort_members.c.cohort_id','cohort_members.c.user_id', unique=True)
Index('ix_flag_eval_key_time','flag_evaluations.c.flag_key','flag_evaluations.c.created_at')
Index('ix_telemetry_metric_time','telemetry_events.c.metric','telemetry_events.c.created_at')


def _parse(s):
    try: return datetime.fromisoformat(str(s).replace('Z','+00:00'))
    except Exception: return None


def _media_root():
    p=Path(os.getenv('LYCEUM_MEDIA_ROOT','/tmp/lyceum-media')) / 'reports'; p.mkdir(parents=True,exist_ok=True); return p


def _safe_json(v, default):
    try: return json.loads(v) if isinstance(v,str) else (v if v is not None else default)
    except Exception: return default


def aggregate_student_report(user_id:str, report_type:str, subject_id:Optional[str]=None):
    from .schema_core import courses, enrollments, notes, assignment_submissions
    from .schema_platform import certificates, exam_attempts
    data={'user_id':user_id,'report_type':report_type,'generated_at':_p91012_now()}
    with engine.connect() as conn:
        user=conn.execute(select(users).where(users.c.user_id==user_id)).mappings().first()
        if not user: return None
        data['student']={k:user.get(k) for k in ('user_id','name','email')}
        try:
            data['enrollments']=[dict(r) for r in conn.execute(select(courses.c.id,courses.c.title,courses.c.subject).join(enrollments,enrollments.c.course_id==courses.c.id).where(enrollments.c.student_id==user_id)).mappings()]
        except Exception: data['enrollments']=[]
        try:
            data['assignments']=[dict(r) for r in conn.execute(select(assignment_submissions).where(assignment_submissions.c.student_id==user_id).order_by(assignment_submissions.c.id.desc()).limit(500)).mappings()]
        except Exception: data['assignments']=[]
        try:
            data['certificates']=[dict(r) for r in conn.execute(select(certificates).where(certificates.c.user_id==user_id)).mappings()]
        except Exception: data['certificates']=[]
        try:
            data['exams']=[dict(r) for r in conn.execute(select(exam_attempts).where(exam_attempts.c.student_id==user_id).order_by(exam_attempts.c.id.desc()).limit(500)).mappings()]
        except Exception: data['exams']=[]
    try:
        from .learning_intelligence import get_mastery_map
        data['mastery']=get_mastery_map(user_id)[:100]
    except Exception: data['mastery']=[]
    scored=[float(x['score']) for x in data['assignments'] if x.get('score') is not None]
    exam_pct=[100*float(x['score'])/float(x['total']) for x in data['exams'] if x.get('score') is not None and x.get('total')]
    mastery=[float(x.get('mastery',0)) for x in data['mastery'] if x.get('mastery') is not None]
    data['summary']={'course_count':len(data['enrollments']),'assignment_submissions':len(data['assignments']),'graded_assignments':len(scored),'average_assignment_score':round(sum(scored)/len(scored),2) if scored else None,'exam_attempts':len(data['exams']),'average_exam_percent':round(sum(exam_pct)/len(exam_pct),2) if exam_pct else None,'average_mastery':round(sum(mastery)/len(mastery),2) if mastery else None,'certificates':len(data['certificates'])}
    return data


def _pdf_report(data:dict, path:Path, title:str):
    from reportlab.lib.pagesizes import A4
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
    from reportlab.lib import colors
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.lib.units import mm
    doc=SimpleDocTemplate(str(path),pagesize=A4,rightMargin=16*mm,leftMargin=16*mm,topMargin=16*mm,bottomMargin=16*mm)
    styles=getSampleStyleSheet(); story=[Paragraph(title,styles['Title']),Spacer(1,8)]
    story.append(Paragraph(f"Generated: {data.get('generated_at','')}",styles['Normal'])); story.append(Spacer(1,8))
    student=data.get('student') or {}; story.append(Paragraph(f"Student: {student.get('name') or student.get('user_id','')}",styles['Heading2']))
    story.append(Spacer(1,6))
    summary=data.get('summary',{}); rows=[['Metric','Value']]+[[str(k).replace('_',' ').title(),str(v)] for k,v in summary.items()]
    t=Table(rows,colWidths=[95*mm,60*mm]); t.setStyle(TableStyle([('GRID',(0,0),(-1,-1),0.5,colors.grey),('BACKGROUND',(0,0),(-1,0),colors.lightgrey),('VALIGN',(0,0),(-1,-1),'TOP')])); story.append(t); story.append(Spacer(1,10))
    for key,label in [('enrollments','Courses'),('assignments','Assignment Submissions'),('certificates','Certificates')]:
        story.append(Paragraph(label,styles['Heading2']))
        vals=data.get(key,[])
        if vals:
            cols=list(vals[0].keys())[:6]; rows=[cols]+[[str(v.get(c,''))[:80] for c in cols] for v in vals[:30]]
            tt=Table(rows,repeatRows=1); tt.setStyle(TableStyle([('GRID',(0,0),(-1,-1),0.35,colors.grey),('BACKGROUND',(0,0),(-1,0),colors.lightgrey)])); story.append(tt)
        else: story.append(Paragraph('No records.',styles['Normal']))
        story.append(Spacer(1,8))
    doc.build(story)


def create_report(user_id, report_type, subject_id=None):
    allowed={'progress','marksheet','assignment','learning_summary','certificate'}
    if report_type not in allowed: raise ValueError('Unsupported report type.')
    data=aggregate_student_report(user_id,report_type,subject_id)
    if not data: return None
    title={'progress':'Student Progress Report','marksheet':'Student Marksheet','assignment':'Assignment Report','learning_summary':'Learning Summary','certificate':'Completion Certificate'}[report_type]
    with engine.begin() as conn:
        rid=int(conn.execute(insert(report_jobs).values(user_id=user_id,report_type=report_type,subject_id=subject_id,status='rendering',created_at=_p91012_now())).inserted_primary_key[0])
    filename=f'{rid}-{secrets.token_hex(8)}.pdf'; path=_media_root()/filename
    try:
        _pdf_report(data,path,title); digest=hashlib.sha256(path.read_bytes()).hexdigest(); exp=(datetime.now(timezone.utc)+timedelta(days=int(os.getenv('REPORT_RETENTION_DAYS','30')))).isoformat()
        with engine.begin() as conn: conn.execute(update(report_jobs).where(report_jobs.c.id==rid).values(status='ready',storage_key=str(path),sha256=digest,expires_at=exp,completed_at=_p91012_now()))
        return get_report(rid)
    except Exception as exc:
        with engine.begin() as conn: conn.execute(update(report_jobs).where(report_jobs.c.id==rid).values(status='failed',error=str(exc)[:1000]))
        raise


def get_report(report_id):
    with engine.connect() as conn: return conn.execute(select(report_jobs).where(report_jobs.c.id==report_id)).mappings().first()


def issue_report_token(report_id, ttl_minutes=15):
    row=get_report(report_id)
    if not row or row['status']!='ready': return None
    ttl=max(1,min(int(ttl_minutes),120)); raw=secrets.token_urlsafe(32); digest=hashlib.sha256(raw.encode()).hexdigest(); exp=(datetime.now(timezone.utc)+timedelta(minutes=ttl)).isoformat()
    with engine.begin() as conn: conn.execute(insert(report_access).values(report_id=report_id,token_hash=digest,expires_at=exp,created_at=_p91012_now()))
    return raw,exp


def consume_report_token(token):
    digest=hashlib.sha256(token.encode()).hexdigest()
    with engine.begin() as conn:
        row=conn.execute(select(report_access).where(report_access.c.token_hash==digest,report_access.c.used_at.is_(None))).mappings().first()
        if not row or not (_parse(row['expires_at']) and _parse(row['expires_at'])>datetime.now(timezone.utc)): return None
        conn.execute(update(report_access).where(report_access.c.id==row['id']).values(used_at=_p91012_now()))
        report=conn.execute(select(report_jobs).where(report_jobs.c.id==row['report_id'])).mappings().first()
    return report


def _cohort_value(user, rule):
    field=rule.get('field'); op=rule.get('op','eq'); target=rule.get('value')
    value=user.get(field)
    if field=='days_inactive': value=float(user.get('days_inactive',0))
    if field=='ai_usage_high': value=bool(user.get('ai_usage_high',False)); target=bool(target)
    if field=='weak_subject': value=(user.get('weak_subject') or '').lower(); target=str(target).lower()
    try:
        if op=='eq': return value==target
        if op=='neq': return value!=target
        if op=='lt': return float(value)<float(target)
        if op=='lte': return float(value)<=float(target)
        if op=='gt': return float(value)>float(target)
        if op=='gte': return float(value)>=float(target)
        if op=='contains': return str(target).lower() in str(value).lower()
        if op=='in': return value in target
    except Exception: return False
    return False


def _profile_for_cohort(user_id):
    from .schema_core import users as u
    row=None
    with engine.connect() as conn:
        r=conn.execute(select(u).where(u.c.user_id==user_id)).mappings().first(); row=dict(r) if r else None
        if row:
            try:
                from .schema_core import profiles
                pr=conn.execute(select(profiles).where(profiles.c.user_id==user_id)).mappings().first()
                if pr: row.update({'education':pr.get('education'),'institution':pr.get('institution')})
            except Exception: pass
    if not row: return None
    # Optional aggregate signals are intentionally derived from persisted learning state where available.
    try:
        from .learning_intelligence import get_mastery
        m=get_mastery(user_id); vals=m if isinstance(m,list) else []
        row['mastery_avg']=sum(float(x.get('mastery',0)) for x in vals)/len(vals) if vals else 0
    except Exception: row['mastery_avg']=0
    from datetime import date
    try:
        from .schema_core import xp_table
        with engine.connect() as conn:
            last=conn.execute(select(xp_table.c.last_activity_date).where(xp_table.c.user_id==user_id)).scalar_one_or_none()
        if last:
            row['days_inactive']=max(0,(date.today()-date.fromisoformat(str(last))).days)
        else: row['days_inactive']=9999
    except Exception: row['days_inactive']=9999
    try:
        from .production_features import ai_usage_today
        usage=ai_usage_today(user_id); row['ai_usage_high']=usage.get('total_tokens',0) >= int(os.getenv('COHORT_AI_HIGH_TOKENS','10000'))
    except Exception: row['ai_usage_high']=False
    try:
        from .lms_core import get_topic_analytics
        subjects=get_topic_analytics(user_id).get('subjects',[])
        weak=min(subjects,key=lambda x: (x.get('correct',0)/max(1,x.get('total',1)))) if subjects else None
        row['weak_subject']=weak.get('subject','') if weak else ''
        row['weak_subject_accuracy']=round(100*weak.get('correct',0)/max(1,weak.get('total',1)),2) if weak else None
    except Exception: row['weak_subject']=''
    edu=str(row.get('education') or '')
    m=re.search(r'(?:grade|class|std|standard)\s*[-:]?\s*(\d{1,2})',edu,re.I)
    row['grade_level']=int(m.group(1)) if m else None
    return row


def evaluate_cohort(cohort_id):
    with engine.connect() as conn:
        cohort=conn.execute(select(cohorts).where(cohorts.c.id==cohort_id,cohorts.c.status=='active')).mappings().first()
        if not cohort: return None
        rules=_safe_json(cohort['rules_json'],[])
        all_users=conn.execute(select(users.c.user_id)).scalars().all()
    matches=[]
    for uid in all_users:
        p=_profile_for_cohort(uid)
        if p and all(_cohort_value(p,r) for r in rules): matches.append(uid)
    eh=hashlib.sha256(json.dumps(rules,sort_keys=True).encode()).hexdigest(); now=_p91012_now()
    with engine.begin() as conn:
        conn.execute(delete(cohort_members).where(cohort_members.c.cohort_id==cohort_id))
        for uid in matches: conn.execute(insert(cohort_members).values(cohort_id=cohort_id,user_id=uid,matched_at=now,evaluation_hash=eh))
        conn.execute(update(cohorts).where(cohorts.c.id==cohort_id).values(updated_at=now))
    return {'cohort_id':cohort_id,'member_count':len(matches),'user_ids':matches,'evaluation_hash':eh}


def create_cohort(created_by,name,rules,description=''):
    with engine.begin() as conn: return int(conn.execute(insert(cohorts).values(name=name,description=description,rules_json=json.dumps(rules),created_by=created_by,created_at=_p91012_now(),updated_at=_p91012_now())).inserted_primary_key[0])


def set_cohort_action(cohort_id,action_type,config=None,enabled=True):
    with engine.begin() as conn: return int(conn.execute(insert(cohort_actions).values(cohort_id=cohort_id,action_type=action_type,config_json=json.dumps(config or {}),enabled=enabled,created_at=_p91012_now())).inserted_primary_key[0])


def _stable_bucket(key): return int(hashlib.sha256(key.encode()).hexdigest()[:8],16)%10000/100


def flag_enabled(key,user_id=None,environment=None):
    with engine.connect() as conn: flag=conn.execute(select(feature_flags).where(feature_flags.c.key==key)).mappings().first()
    if not flag: return False
    now=datetime.now(timezone.utc); env=environment or os.getenv('LYCEUM_ENVIRONMENT') or os.getenv('ENVIRONMENT') or 'development'
    if flag['kill_switch']: result=False; reason='kill_switch'
    elif not flag['enabled']: result=False; reason='disabled'
    elif flag['environment'] not in ('all',env): result=False; reason='environment'
    elif flag['starts_at'] and (_parse(flag['starts_at']) and now<_parse(flag['starts_at'])): result=False; reason='not_started'
    elif flag['ends_at'] and (_parse(flag['ends_at']) and now>=_parse(flag['ends_at'])): result=False; reason='expired'
    else:
        result=True; reason='enabled'
        rules=_safe_json(flag['rules_json'],[])
        if user_id and rules:
            p=_profile_for_cohort(user_id); result=bool(p and all(_cohort_value(p,r) for r in rules)); reason='user_rules' if result else 'user_rules_miss'
        cohort_ids=_safe_json(flag['cohort_ids_json'],[])
        if result and user_id and cohort_ids:
            with engine.connect() as conn: in_cohort=conn.execute(select(cohort_members.c.id).where(cohort_members.c.user_id==user_id,cohort_members.c.cohort_id.in_([int(x) for x in cohort_ids]))).first()
            result=bool(in_cohort); reason='cohort' if result else 'cohort_miss'
        if result and float(flag['percentage'] or 0)<100:
            result=_stable_bucket(f'{key}:{user_id or "anonymous"}') < float(flag['percentage']); reason='percentage' if result else 'percentage_miss'
    with engine.begin() as conn: conn.execute(insert(flag_evaluations).values(flag_key=key,user_id=user_id,result=result,reason=reason,created_at=_p91012_now()))
    return result


def create_flag(created_by, key, enabled=False, environment='all', percentage=0, rules=None, cohort_ids=None, starts_at=None, ends_at=None, kill_switch=False, fallback_key=None, description=''):
    with engine.begin() as conn:
        fid=conn.execute(insert(feature_flags).values(key=key,description=description,enabled=enabled,environment=environment,percentage=max(0,min(float(percentage),100)),rules_json=json.dumps(rules or []),cohort_ids_json=json.dumps(cohort_ids or []),starts_at=starts_at,ends_at=ends_at,kill_switch=kill_switch,fallback_key=fallback_key,created_by=created_by,created_at=_p91012_now(),updated_at=_p91012_now())).inserted_primary_key[0]
    return int(fid)


def update_flag(key, **vals):
    allowed={'description','enabled','environment','percentage','rules_json','cohort_ids_json','starts_at','ends_at','kill_switch','fallback_key'}
    data={k:v for k,v in vals.items() if k in allowed}; data['updated_at']=_p91012_now()
    with engine.begin() as conn: r=conn.execute(update(feature_flags).where(feature_flags.c.key==key).values(**data))
    return bool(r.rowcount)


def record_telemetry(metric,value,labels=None):
    with engine.begin() as conn: conn.execute(insert(telemetry_events).values(metric=metric,value=float(value),labels_json=json.dumps(labels or {},sort_keys=True),created_at=_p91012_now()))


def telemetry_snapshot():
    with engine.connect() as conn:
        rows=conn.execute(select(telemetry_events.c.metric,func.sum(telemetry_events.c.value).label('value'),func.count(telemetry_events.c.id).label('events')).group_by(telemetry_events.c.metric)).all()
    return {r.metric:{'value':float(r.value or 0),'events':int(r.events)} for r in rows}


def resolve_flag(key,user_id=None,environment=None):
    """Return effective feature choice; a killed new flag can explicitly fall back to an old implementation key."""
    with engine.connect() as conn: flag=conn.execute(select(feature_flags).where(feature_flags.c.key==key)).mappings().first()
    if not flag: return {'key':key,'enabled':False,'effective_key':None,'reason':'missing'}
    enabled=flag_enabled(key,user_id,environment)
    if enabled: return {'key':key,'enabled':True,'effective_key':key,'reason':'enabled'}
    fallback=flag.get('fallback_key')
    if fallback and flag.get('kill_switch') and flag_enabled(str(fallback),user_id,environment): return {'key':key,'enabled':True,'effective_key':str(fallback),'reason':'kill_switch_fallback'}
    return {'key':key,'enabled':False,'effective_key':None,'reason':'disabled_or_not_targeted'}

def cleanup_expired_reports():
    now=datetime.now(timezone.utc)
    removed=0
    with engine.begin() as conn:
        rows=conn.execute(select(report_jobs).where(report_jobs.c.expires_at.is_not(None))).mappings().all()
        for row in rows:
            exp=_parse(row['expires_at'])
            if exp and exp <= now:
                path=row.get('storage_key')
                if path:
                    try: Path(path).unlink(missing_ok=True)
                    except Exception: pass
                conn.execute(update(report_jobs).where(report_jobs.c.id==row['id']).values(status='expired'))
                conn.execute(delete(report_access).where(report_access.c.report_id==row['id']))
                removed+=1
    return removed
