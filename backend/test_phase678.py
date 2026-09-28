import os, sys, tempfile
from database.core import metadata
import database
from database.phase678 import get_or_create_intelligence, list_intelligent_bookmarks, generate_bookmark_flashcard, analyze_submission, create_ticket, get_ticket, add_ticket_message, queue_sms
from sqlalchemy import insert, select

def setup(db_engine):
    metadata.create_all(db_engine)
    import uuid
    suffix=uuid.uuid4().hex[:10]; uid=f'p68-student-{suffix}'; tid=f'p68-teacher-{suffix}'
    with db_engine.begin() as c:
        for u in [uid,tid]:
            c.execute(insert(database.users).values(user_id=u,email=u+'@x.test',email_verified=1,name=u,role='student' if 'student' in u else 'teacher',password_hash='x',salt='x',created_at=__import__('datetime').datetime.now(__import__('datetime').timezone.utc).isoformat()))
        r_course=c.execute(insert(database.courses).values(teacher_id=tid,title='Physics',subject='Physics',created_at=__import__('datetime').datetime.now(__import__('datetime').timezone.utc).isoformat())); cid=int(r_course.inserted_primary_key[0])
        c.execute(insert(database.enrollments).values(course_id=cid,student_id=uid,status='active',created_at=__import__('datetime').datetime.now(__import__('datetime').timezone.utc).isoformat()))
        r_note=c.execute(insert(database.notes).values(course_id=cid,title='Vectors',content='Vector lesson',created_at=__import__('datetime').datetime.now(__import__('datetime').timezone.utc).isoformat())); nid=int(r_note.inserted_primary_key[0])
        r_assign=c.execute(insert(database.assignments).values(course_id=cid,teacher_id=tid,title='Essay',instructions='Explain vectors',due_date='',created_at=__import__('datetime').datetime.now(__import__('datetime').timezone.utc).isoformat())); aid=int(r_assign.inserted_primary_key[0])
        r_sub=c.execute(insert(database.assignment_submissions).values(assignment_id=aid,student_id=uid,content='Vectors are quantities with magnitude and direction.',status='submitted',submitted_at=__import__('datetime').datetime.now(__import__('datetime').timezone.utc).isoformat())); sid=int(r_sub.inserted_primary_key[0])
    return uid,tid,nid,aid,sid

def test_phase678_flow(tmp_path, monkeypatch):
    import importlib, database as dbpkg, database.core as core
    db_url=f'sqlite:///{tmp_path}/phase678.db'; monkeypatch.setenv('DATABASE_URL',db_url)
    from sqlalchemy import create_engine as _create_engine
    fresh=_create_engine(db_url,pool_pre_ping=True); core.engine=fresh; dbpkg.engine=fresh
    for name,mod in list(__import__('sys').modules.items()):
        if name.startswith('database.') and hasattr(mod,'engine'): mod.engine=fresh
    uid,tid,nid,aid,sid=setup(fresh)
    bid=get_or_create_intelligence(uid,'lesson','101',timestamp_seconds=1942,timestamp_label='32:22',transcript_segment='Important formula for vector addition.',lesson_id=nid,topic='Vectors',personal_note='Remember head-to-tail method.',tags=['formula','important'])
    assert list_intelligent_bookmarks(uid)[0]['timestamp_seconds']==1942
    assert generate_bookmark_flashcard(uid,bid)['status']=='created'
    analysis=analyze_submission(sid,tid); assert analysis and 0<=analysis['ai_generated_signal']<=1
    ticket=create_ticket(uid,'technical','high','Cannot open lesson','Please help.')
    assert get_ticket(ticket,uid,'student')['ticket']['status']=='open'
    add_ticket_message(ticket,uid,'Still blocked')
    queue=queue_sms(uid,'+919999999999','test','Hello')
    assert queue['status'] in {'queued','failed','sent'}
