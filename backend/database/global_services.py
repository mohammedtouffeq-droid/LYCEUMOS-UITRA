"""
database.global_services
------------------------
Cross-cutting V20+ persistence services: translation cache, region residency,
privacy requests, BCI consent/signal storage, global profile + curriculum
readiness, teacher/exam/attendance/announcement/live-class/resource/project
workflows, skills & careers, certificates & credentials, integrations, AI
runs, background jobs, and global search indexing.
"""

from .core import Column, DATABASE_URL, ForeignKey, Index, Integer, String, Table, UniqueConstraint, engine, func, insert, inspect, json, metadata, os, select, update
from .learning_refs import split_reference
from .schema_core import attempts, courses, learner_style_observations, learning_events, notes, notifications, users
from .schema_platform import _now, ai_runs, career_skill_requirements, certificates, credentials, curricula, institution_memberships, institutions, integration_connections, jobs, learning_answer_records, offline_sync_events, safety_reports_blocks, search_documents, skills, study_room_members, study_room_messages, study_rooms, user_skills

# ---------------- Global V20+ persistence services ----------------

def create_institution(owner_id, values):
    with engine.begin() as conn:
        r=conn.execute(insert(institutions).values(owner_id=owner_id, created_at=_now(), **values))
        return r.inserted_primary_key[0]

def get_institution(institution_id):
    with engine.connect() as conn:
        row=conn.execute(select(institutions).where(institutions.c.id==institution_id)).mappings().first()
        return dict(row) if row else None

def add_institution_member(institution_id, user_id, role):
    with engine.begin() as conn:
        existing=conn.execute(select(institution_memberships).where(institution_memberships.c.institution_id==institution_id,institution_memberships.c.user_id==user_id)).mappings().first()
        if existing:
            conn.execute(update(institution_memberships).where(institution_memberships.c.id==existing['id']).values(role=role,status='active'))
            return existing['id']
        r=conn.execute(insert(institution_memberships).values(institution_id=institution_id,user_id=user_id,role=role,status='active',created_at=_now()))
        return r.inserted_primary_key[0]

def get_institution_member(member_id):
    with engine.connect() as conn:
        row=conn.execute(select(institution_memberships, users.c.name).join(users, users.c.user_id==institution_memberships.c.user_id).where(institution_memberships.c.id==member_id)).mappings().first()
        return dict(row) if row else None

def user_is_institution_admin(user_id, institution_id):
    with engine.connect() as conn:
        row=conn.execute(select(institution_memberships.c.id).where(institution_memberships.c.institution_id==institution_id,institution_memberships.c.user_id==user_id,institution_memberships.c.role=='institution_admin',institution_memberships.c.status=='active')).first()
        return row is not None

def user_has_institution_access(user_id, institution_id):
    with engine.connect() as conn:
        row=conn.execute(select(institution_memberships.c.id).where(institution_memberships.c.institution_id==institution_id,institution_memberships.c.user_id==user_id,institution_memberships.c.status=='active')).first()
        return row is not None

def get_institution_dashboard(institution_id):
    with engine.connect() as conn:
        members=conn.execute(select(institution_memberships, users.c.name, users.c.role.label('account_role')).join(users, users.c.user_id==institution_memberships.c.user_id).where(institution_memberships.c.institution_id==institution_id)).mappings().all()
        courses_rows=conn.execute(select(courses).join(users, users.c.user_id==courses.c.teacher_id).join(institution_memberships, institution_memberships.c.user_id==users.c.user_id).where(institution_memberships.c.institution_id==institution_id)).mappings().all()
    return {'institution':get_institution(institution_id),'members':[dict(x) for x in members],'courses':[dict(x) for x in courses_rows]}

def user_can_manage_user(actor_id, target_id):
    if actor_id == target_id: return True
    with engine.connect() as conn:
        actor=conn.execute(select(users.c.role).where(users.c.user_id==actor_id)).scalar_one_or_none()
        return actor in {'institution_admin','platform_admin'}

def get_user_skill(user_id, skill_id):
    with engine.connect() as conn:
        row=conn.execute(select(user_skills.c.id,user_skills.c.level,user_skills.c.evidence,user_skills.c.updated_at,skills.c.id.label('skill_id'),skills.c.name,skills.c.category).join(skills,skills.c.id==user_skills.c.skill_id).where(user_skills.c.user_id==user_id,user_skills.c.skill_id==skill_id)).mappings().first()
        return dict(row) if row else None

def get_career_skill_requirements(role):
    with engine.connect() as conn:
        rows=conn.execute(select(career_skill_requirements.c.id,career_skill_requirements.c.career_role,career_skill_requirements.c.target_level,skills.c.name.label('skill_name'),skills.c.category).join(skills,skills.c.id==career_skill_requirements.c.skill_id).where(career_skill_requirements.c.career_role==role)).mappings().all()
        return [dict(r) for r in rows]

def create_credential(certificate_id, credential_type, token):
    with engine.begin() as conn:
        r=conn.execute(insert(credentials).values(certificate_id=certificate_id,credential_type=credential_type,verification_token=token,status='active',metadata_json='{}',issued_at=_now()))
        return r.inserted_primary_key[0]

def get_certificate(certificate_id):
    with engine.connect() as conn:
        row=conn.execute(select(certificates).where(certificates.c.id==certificate_id)).mappings().first()
        return dict(row) if row else None

def list_credentials(user_id):
    with engine.connect() as conn:
        rows=conn.execute(select(credentials,certificates.c.title,certificates.c.user_id,certificates.c.course_id,certificates.c.certificate_code).join(certificates,certificates.c.id==credentials.c.certificate_id).where(certificates.c.user_id==user_id,credentials.c.status=='active').order_by(credentials.c.id.desc())).mappings().all()
        return [dict(r) for r in rows]

def get_credential(credential_id):
    with engine.connect() as conn:
        row=conn.execute(select(credentials,certificates.c.title,certificates.c.user_id,certificates.c.course_id,certificates.c.certificate_code).join(certificates,certificates.c.id==credentials.c.certificate_id).where(credentials.c.id==credential_id)).mappings().first()
        return dict(row) if row else None

def verify_credential(token):
    with engine.connect() as conn:
        row=conn.execute(select(credentials,certificates.c.title,certificates.c.user_id,certificates.c.course_id,certificates.c.certificate_code).join(certificates,certificates.c.id==credentials.c.certificate_id).where(credentials.c.verification_token==token,credentials.c.status=='active')).mappings().first()
        return dict(row) if row else None

def create_integration(owner_id, values):
    with engine.begin() as conn:
        r=conn.execute(insert(integration_connections).values(owner_id=owner_id,standard=values['standard'],display_name=values['display_name'],config_json=json.dumps(values.get('config',{})),status='configured',created_at=_now()))
        return r.inserted_primary_key[0]

def get_integration(integration_id):
    with engine.connect() as conn:
        row=conn.execute(select(integration_connections).where(integration_connections.c.id==integration_id)).mappings().first()
        if not row: return None
        d=dict(row); d['config_json']='[redacted]' if d.get('config_json') else '{}'; return d

def list_integrations(owner_id):
    with engine.connect() as conn:
        rows=conn.execute(select(integration_connections).where(integration_connections.c.owner_id==owner_id).order_by(integration_connections.c.id.desc())).mappings().all()
        return [{**dict(r),'config_json':'[redacted]'} for r in rows]

def start_ai_run(user_id, workflow, request_hash):
    with engine.begin() as conn:
        r=conn.execute(insert(ai_runs).values(user_id=user_id,workflow=workflow,request_hash=request_hash,provider='unknown',status='started',created_at=_now()))
        return r.inserted_primary_key[0]

def finish_ai_run(run_id, status, provider, output, error=None):
    with engine.begin() as conn:
        conn.execute(update(ai_runs).where(ai_runs.c.id==run_id).values(status=status,provider=provider,output=output or '',error=error,completed_at=_now()))

def create_job(kind, payload):
    with engine.begin() as conn:
        r=conn.execute(insert(jobs).values(kind=kind,status='queued',payload_json=json.dumps(payload),result_json='{}',created_at=_now(),updated_at=_now()))
        return r.inserted_primary_key[0]

def get_job(job_id):
    with engine.connect() as conn:
        row=conn.execute(select(jobs).where(jobs.c.id==job_id)).mappings().first(); return dict(row) if row else None

def mark_job(job_id,status):
    with engine.begin() as conn: conn.execute(update(jobs).where(jobs.c.id==job_id).values(status=status,updated_at=_now()))

def complete_job(job_id,result):
    with engine.begin() as conn: conn.execute(update(jobs).where(jobs.c.id==job_id).values(status='completed',result_json=json.dumps(result),updated_at=_now()))

def fail_job(job_id,error):
    with engine.begin() as conn: conn.execute(update(jobs).where(jobs.c.id==job_id).values(status='failed',error=str(error)[:2000],updated_at=_now()))

def search_global_content(query, language='', limit=30, offset=0):
    """Portable hybrid search: exact phrase + token overlap + language filter.
    This is deterministic and dependency-free; a vector backend can be plugged in later.
    """
    import re
    query=query.strip()
    if not query: return []
    limit=max(1,min(int(limit),100)); offset=max(0,int(offset))
    tokens=[t.lower() for t in re.findall(r"[\w-]{2,}",query,flags=re.UNICODE)]
    phrase=query.lower()
    with engine.connect() as conn:
        stmt=select(search_documents)
        if language: stmt=stmt.where(search_documents.c.language==language)
        rows=conn.execute(stmt.order_by(search_documents.c.updated_at.desc())).mappings().all()
    scored=[]
    for row in rows:
        d=dict(row); text=f"{d.get('title','')} {d.get('body','')}".lower(); title=str(d.get('title','')).lower()
        overlap=sum(1 for t in tokens if t in text); score=overlap/(len(tokens) or 1)
        if phrase in text: score+=1.0
        if phrase in title: score+=1.0
        if score>0: d['relevance']=round(score,4); scored.append(d)
    scored.sort(key=lambda x:(-x['relevance'],x.get('updated_at','')),reverse=False)
    return scored[offset:offset+limit]

def rebuild_search_index():
    with engine.begin() as conn:
        # Upsert course and note documents using portable select/update/insert logic.
        for c in conn.execute(select(courses)).mappings().all():
            existing=conn.execute(select(search_documents.c.id).where(search_documents.c.entity_type=='course',search_documents.c.entity_id==c['id'],search_documents.c.language=='en')).scalar_one_or_none()
            values={'title':c['title'],'body':c['subject'],'language':'en','source':'course','updated_at':_now()}
            if existing: conn.execute(update(search_documents).where(search_documents.c.id==existing).values(**values))
            else: conn.execute(insert(search_documents).values(entity_type='course',entity_id=c['id'],**values))
        for n in conn.execute(select(notes)).mappings().all():
            existing=conn.execute(select(search_documents.c.id).where(search_documents.c.entity_type=='note',search_documents.c.entity_id==n['id'],search_documents.c.language=='en')).scalar_one_or_none()
            values={'title':n['title'],'body':n['content'],'language':'en','source':'note','updated_at':_now()}
            if existing: conn.execute(update(search_documents).where(search_documents.c.id==existing).values(**values))
            else: conn.execute(insert(search_documents).values(entity_type='note',entity_id=n['id'],**values))

# High-value indexes for global-scale read paths. Declared once so repeated
# test imports/init_db calls remain idempotent.
Index("ix_courses_teacher_id", courses.c.teacher_id)
Index("ix_notes_course_id", notes.c.course_id)
Index("ix_attempts_student_taken", attempts.c.student_id, attempts.c.taken_at)
Index("ix_learning_events_student_created", learning_events.c.student_id, learning_events.c.created_at)
Index("ix_notifications_user_created", notifications.c.user_id, notifications.c.created_at)
Index("ix_jobs_status_updated", jobs.c.status, jobs.c.updated_at)
Index("ix_search_documents_type_language", search_documents.c.entity_type, search_documents.c.language)
Index("ix_learning_answers_student_created", learning_answer_records.c.student_id, learning_answer_records.c.created_at)
Index("ix_style_observations_student_created", learner_style_observations.c.student_id, learner_style_observations.c.created_at)
Index("ix_study_room_members_room", study_room_members.c.room_id)
Index("ix_study_room_messages_room_created", study_room_messages.c.room_id, study_room_messages.c.created_at)
Index("ix_safety_actions_actor_target", safety_reports_blocks.c.actor_user_id, safety_reports_blocks.c.target_user_id)

def sync_offline_events(user_id, events):
    accepted=[]; duplicates=[]
    with engine.begin() as conn:
        for event in events:
            client_id=str(event["client_event_id"])[:120]
            exists=conn.execute(select(offline_sync_events.c.id).where(offline_sync_events.c.user_id==user_id, offline_sync_events.c.client_event_id==client_id)).scalar_one_or_none()
            if exists:
                duplicates.append(client_id); continue
            conn.execute(insert(offline_sync_events).values(user_id=user_id, client_event_id=client_id, event_type=str(event["event_type"])[:80], payload_json=json.dumps(event.get("payload",{}))[:50000], created_at=_now()))
            entity_id, entity_ref = split_reference(event.get("entity_id"))
            conn.execute(insert(learning_events).values(student_id=user_id,event_type=str(event["event_type"])[:80],entity_type=event.get("entity_type"),entity_id=entity_id,entity_ref=entity_ref,metadata_json=json.dumps(event.get("payload",{}))[:50000],created_at=_now()))
            accepted.append(client_id)
    return {"accepted":accepted,"duplicates":duplicates,"count":len(accepted)}

def record_learning_answer(student_id, topic, is_correct, time_spent_seconds=0, topic_id=None, question_id=None, source="practice"):
    topic = str(topic or "Unknown topic").strip()[:200]
    question_id, question_ref = split_reference(question_id)
    seconds = max(0, min(int(time_spent_seconds or 0), 86400))
    with engine.begin() as conn:
        result = conn.execute(insert(learning_answer_records).values(
            student_id=student_id, topic=topic, topic_id=topic_id, question_id=question_id, question_ref=question_ref,
            is_correct=1 if is_correct else 0, time_spent_seconds=seconds,
            source=str(source or "practice")[:50], created_at=_now()
        ))
        return result.inserted_primary_key[0]


def get_personal_learning_path(student_id, limit=5):
    """Deterministic recommendation engine: weak accuracy + high time wins first."""
    with engine.connect() as conn:
        rows = conn.execute(
            select(
                learning_answer_records.c.topic,
                func.count().label("attempts"),
                func.sum(learning_answer_records.c.is_correct).label("correct"),
                func.avg(learning_answer_records.c.time_spent_seconds).label("avg_seconds"),
                func.max(learning_answer_records.c.created_at).label("last_seen"),
            ).where(learning_answer_records.c.student_id == student_id)
            .group_by(learning_answer_records.c.topic)
        ).mappings().all()
    items=[]
    for r in rows:
        attempts=int(r["attempts"] or 0); correct=int(r["correct"] or 0)
        accuracy=round(correct/attempts*100,1) if attempts else 0
        avg_seconds=round(float(r["avg_seconds"] or 0),1)
        weakness=max(0.0, 1-(accuracy/100))
        time_factor=min(1.0, avg_seconds/180.0)
        priority=round(weakness*0.7 + time_factor*0.3,4)
        items.append({"topic":r["topic"],"attempts":attempts,"accuracy":accuracy,"avg_time_seconds":avg_seconds,"priority":priority,"last_seen":r["last_seen"]})
    items.sort(key=lambda x:(-x["priority"], x["accuracy"], -x["avg_time_seconds"]))
    next_item=items[0] if items else None
    return {"next_topic": next_item, "recommendations": items[:max(1,min(int(limit),20))], "message": (f"Next, focus on {next_item['topic']}." if next_item else "Answer a few practice questions and Lyceum will build your personal path.")}


def create_study_room(user_id, topic, title):
    topic=str(topic or "").strip()[:160]; title=str(title or "").strip()[:200]
    if not topic or not title: raise ValueError("Topic and title are required.")
    now=_now()
    with engine.begin() as conn:
        result=conn.execute(insert(study_rooms).values(topic=topic,title=title,created_by=user_id,created_at=now,status="active"))
        room_id=result.inserted_primary_key[0]
        conn.execute(insert(study_room_members).values(room_id=room_id,user_id=user_id,joined_at=now))
    return room_id


def join_study_room(user_id, room_id):
    with engine.begin() as conn:
        room=conn.execute(select(study_rooms).where(study_rooms.c.id==room_id,study_rooms.c.status=="active")).mappings().first()
        if not room: return False
        existing=conn.execute(select(study_room_members.c.id).where(study_room_members.c.room_id==room_id,study_room_members.c.user_id==user_id)).scalar_one_or_none()
        if not existing: conn.execute(insert(study_room_members).values(room_id=room_id,user_id=user_id,joined_at=_now()))
        return True


def leave_study_room(user_id, room_id):
    with engine.begin() as conn:
        result=conn.execute(__import__('sqlalchemy').delete(study_room_members).where(study_room_members.c.room_id==room_id,study_room_members.c.user_id==user_id))
        return result.rowcount > 0


def list_study_rooms(user_id, topic="", limit=30):
    with engine.connect() as conn:
        q=select(study_rooms, func.count(study_room_members.c.id).label("member_count")).join(study_room_members, study_room_members.c.room_id==study_rooms.c.id, isouter=True).where(study_rooms.c.status=="active")
        if topic.strip(): q=q.where(study_rooms.c.topic.ilike(f"%{topic.strip()}%"))
        q=q.group_by(study_rooms.c.id).order_by(study_rooms.c.id.desc()).limit(max(1,min(int(limit),50)))
        rows=conn.execute(q).mappings().all()
        return [dict(r, joined=bool(conn.execute(select(study_room_members.c.id).where(study_room_members.c.room_id==r["id"],study_room_members.c.user_id==user_id)).scalar_one_or_none())) for r in rows]


def add_study_room_message(user_id, room_id, message):
    message=str(message or "").strip()
    if not message or len(message)>2000: raise ValueError("Message must be 1-2000 characters.")
    with engine.begin() as conn:
        member=conn.execute(select(study_room_members.c.id).where(study_room_members.c.room_id==room_id,study_room_members.c.user_id==user_id)).scalar_one_or_none()
        if not member: raise PermissionError("Join the study room before sending messages.")
        result=conn.execute(insert(study_room_messages).values(room_id=room_id,user_id=user_id,message=message,created_at=_now()))
        return result.inserted_primary_key[0]


def list_study_room_messages(user_id, room_id, limit=100):
    with engine.connect() as conn:
        member=conn.execute(select(study_room_members.c.id).where(study_room_members.c.room_id==room_id,study_room_members.c.user_id==user_id)).scalar_one_or_none()
        if not member: return None
        rows=conn.execute(select(study_room_messages, users.c.name.label("sender_name")).join(users, users.c.user_id==study_room_messages.c.user_id).where(study_room_messages.c.room_id==room_id).order_by(study_room_messages.c.id.desc()).limit(max(1,min(int(limit),100)))).mappings().all()
        return [dict(r) for r in reversed(rows)]


def safety_action(actor_user_id, target_user_id, action, room_id=None, reason=""):
    action=str(action).lower().strip()
    if action not in {"report","block","unblock"}: raise ValueError("Unsupported safety action.")
    if actor_user_id==target_user_id: raise ValueError("You cannot report or block yourself.")
    with engine.begin() as conn:
        result=conn.execute(insert(safety_reports_blocks).values(actor_user_id=actor_user_id,target_user_id=target_user_id,action=action,room_id=room_id,reason=str(reason or "")[:1000],created_at=_now()))
        return result.inserted_primary_key[0]


social_edges = Table('social_edges', metadata,
    Column('id', Integer, primary_key=True, autoincrement=True),
    Column('actor_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('target_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('edge_type', String, nullable=False), Column('status', String, nullable=False, server_default='active'),
    Column('created_at', String, nullable=False), UniqueConstraint('actor_id','target_id','edge_type', name='uq_social_edge'))

def blocked_user_ids(actor_user_id):
    # Combine normalized social blocks with append-only safety events.
    with engine.connect() as conn:
        edge_rows=conn.execute(select(social_edges.c.target_id).where(social_edges.c.actor_id==actor_user_id,social_edges.c.edge_type=='block',social_edges.c.status=='active')).all()
        safety_rows=conn.execute(select(safety_reports_blocks.c.target_user_id, safety_reports_blocks.c.action, safety_reports_blocks.c.id).where(safety_reports_blocks.c.actor_user_id==actor_user_id).order_by(safety_reports_blocks.c.target_user_id, safety_reports_blocks.c.id)).all()
    blocked={r[0] for r in edge_rows}
    latest={}
    for target,action,_id in safety_rows: latest[target]=action
    blocked.update(target for target,action in latest.items() if action=='block')
    blocked.difference_update(target for target,action in latest.items() if action=='unblock')
    return blocked

def health_check():
    with engine.connect() as conn:
        conn.execute(select(func.count()).select_from(users)).scalar_one()
    return True

def _ensure_auth_schema():
    """Small additive migration for existing SQLite/Postgres databases."""
    with engine.begin() as conn:
        try:
            cols = {r[1] for r in conn.exec_driver_sql("PRAGMA table_info(users)").fetchall()} if DATABASE_URL.startswith("sqlite") else set()
            if DATABASE_URL.startswith("sqlite"):
                if "email" not in cols: conn.exec_driver_sql("ALTER TABLE users ADD COLUMN email VARCHAR")
                if "email_verified" not in cols: conn.exec_driver_sql("ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0")
            else:
                conn.exec_driver_sql("ALTER TABLE users ADD COLUMN IF NOT EXISTS email VARCHAR")
                conn.exec_driver_sql("ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified INTEGER NOT NULL DEFAULT 0")
        except Exception:
            pass
    metadata.create_all(engine)


def _ensure_call_dev_schema():
    if os.getenv('ENVIRONMENT','development').lower() in {'production','prod'}: return
    with engine.begin() as conn:
        try:
            cols={r[1] for r in conn.exec_driver_sql('PRAGMA table_info(notifications)').fetchall()} if DATABASE_URL.startswith('sqlite') else {c['name'] for c in inspect(conn).get_columns('notifications')}
            if 'call_id' not in cols:
                if DATABASE_URL.startswith('sqlite'): conn.exec_driver_sql('ALTER TABLE notifications ADD COLUMN call_id VARCHAR')
                else: conn.exec_driver_sql('ALTER TABLE notifications ADD COLUMN IF NOT EXISTS call_id VARCHAR')
        except Exception:
            pass
    metadata.create_all(engine)

def init_db():
    _ensure_call_dev_schema()
    from . import core as _db_core
    is_fallback = getattr(_db_core, "DB_BACKEND_MODE", "") == "sqlite-fallback"
    # Development/test convenience (and emergency SQLite failover when primary Postgres expires).
    # Primary production Postgres schema changes are applied through Alembic.
    if os.getenv("ENVIRONMENT", "development").lower() not in {"production", "prod"} or is_fallback:
        metadata.create_all(engine)
        with engine.begin() as conn:
            inspector = inspect(conn)
            for table, column in (("learning_events", "entity_ref"), ("learning_answer_records", "question_ref")):
                if column not in {c["name"] for c in inspector.get_columns(table)}:
                    conn.exec_driver_sql(f"ALTER TABLE {table} ADD COLUMN {column} VARCHAR")
        _seed_global_curricula()


def require_migration_state():
    """Fail closed in production when Alembic has not recorded a migration.

    Deployments must run `alembic upgrade head` before starting API workers.
    This prevents create_all/schema drift from silently becoming production state.
    """
    from . import core as _db_core
    with engine.connect() as conn:
        try:
            version = conn.exec_driver_sql("SELECT version_num FROM alembic_version LIMIT 1").scalar_one_or_none()
        except Exception as exc:
            if getattr(_db_core, "DB_BACKEND_MODE", "") == "sqlite-fallback":
                return
            raise RuntimeError("Production database is not migration-managed; run 'alembic upgrade head'") from exc
        if not version:
            if getattr(_db_core, "DB_BACKEND_MODE", "") == "sqlite-fallback":
                return
            raise RuntimeError("Production database has no Alembic revision; run 'alembic upgrade head'")

def _seed_global_curricula():
    seeds = [
        ("CBSE", "IN", "", "school", "percentage"),
        ("ICSE", "IN", "", "school", "percentage"),
        ("GCSE", "GB", "", "school", "grade"),
        ("A-Level", "GB", "", "school", "grade"),
        ("International Baccalaureate", "", "", "school", "grade"),
        ("Advanced Placement", "US", "", "school", "score"),
        ("Custom Institutional Curriculum", "", "", "custom", "configurable"),
    ]
    with engine.begin() as conn:
        existing = {r[0] for r in conn.execute(select(curricula.c.name)).all()}
        for name, country, region, level, grading in seeds:
            if name not in existing:
                conn.execute(insert(curricula).values(name=name, country_code=country, region_code=region, education_level=level, grading_system=grading, owner_id=None, created_at=_now()))
        # Seed a small career-skill graph. The model remains extensible; this is
        # starter data, not a claim that any career has a universal skill formula.
        starter = {
            "Software Engineer": [("Python", "programming", 70), ("Algorithms", "computer-science", 65), ("Git", "tools", 55)],
            "Data Analyst": [("Python", "programming", 65), ("SQL", "data", 70), ("Statistics", "mathematics", 70)],
        }
        for role, items in starter.items():
            for skill_name, category, level in items:
                skill=conn.execute(select(skills).where(skills.c.name==skill_name)).mappings().first()
                if not skill:
                    r=conn.execute(insert(skills).values(name=skill_name,category=category)); skill_id=r.inserted_primary_key[0]
                else: skill_id=skill["id"]
                exists_req=conn.execute(select(career_skill_requirements.c.id).where(career_skill_requirements.c.career_role==role,career_skill_requirements.c.skill_id==skill_id)).first()
                if not exists_req:
                    conn.execute(insert(career_skill_requirements).values(career_role=role,skill_id=skill_id,target_level=level))


