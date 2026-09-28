import sys, json, os
sys.path.insert(0,'.')
from sqlalchemy import insert, delete, select
import database
from database.phase345 import *
from database.production_features import conversation_chunks, media_assets

def test_phase345_end_to_end():
    database.init_db()
    teacher='__phase345_teacher__'; student='__phase345_student__'
    with database.engine.begin() as c:
        c.execute(delete(database.users).where(database.users.c.user_id.in_([student,teacher])))
    with database.engine.begin() as c:
        c.execute(insert(database.users),[dict(user_id=teacher,email='t@x',name='Teacher',role='teacher',password_hash='x',salt='x',created_at='2026-09-10T00:00:00+00:00'),dict(user_id=student,email='s@x',name='Student',role='student',password_hash='x',salt='x',created_at='2026-09-10T00:00:00+00:00')])
    course=database.create_course(teacher,'P345 Test','Chemistry'); note=database.add_note(course,'Bonding','ionic covalent bonding'); database.enroll_student(course,student)
    item=create_review_item(student,'Define ionic bond','attraction between ions',note_id=note,source_id=note,difficulty=.4)
    assert list_due_reviews(student)
    first=review_item(student,item,.9,False,.7,10); assert first['interval']==1 and first['repetitions']==0
    second=review_item(student,item,.9,True,.4,8); assert second['repetitions']==1 and second['memory_strength']>0
    mastery=database.get_user_auth(student) # confirms user remains intact
    assert mastery
    assignment=database.create_assignment(course,teacher,'Bonding Essay','Explain ionic and covalent bonding','2026-12-31')
    assert create_assignment_rubric(assignment,teacher,[{'name':'ionic','weight':1,'keywords':['ionic']},{'name':'covalent','weight':1,'keywords':['covalent']}])
    assert set_assignment_config(assignment,teacher,True,'.pdf,.txt',25,True)
    sub=submit_assignment_v2(assignment,student,'Ionic bonding involves ions. Covalent bonding shares electrons.')
    assert sub['status']=='awaiting_attachment'
    suggest=ai_grade(sub['submission_id'],teacher); assert suggest['finalized'] is False
    final=grade_assignment_v2(sub['submission_id'],teacher,91,'Teacher final feedback'); assert final['teacher_final']
    hist=get_assignment_details(assignment,teacher,'teacher'); assert hist['submissions'][0]['score']==91
    with database.engine.begin() as c:
        c.execute(delete(conversation_chunks).where(conversation_chunks.c.user_id==student,conversation_chunks.c.session_id=='phase345-session-unique'))
        c.execute(delete(media_assets).where(media_assets.c.id=='phase345-audio'))
        c.execute(insert(conversation_chunks).values(user_id=student,session_id='phase345-session-unique',chunk_index=0,summary='Ionic bonding transcript revision',created_at='2026-09-10T00:00:00+00:00'))
        c.execute(insert(media_assets).values(id='phase345-audio',owner_id=student,source_key='notes/ionic-audio.m4a',mime_type='audio/mp4',duration_seconds=42,status='ready',created_at='2026-09-10T00:00:00+00:00',updated_at='2026-09-10T00:00:00+00:00'))
    idx=rebuild_search_index_v2(); assert idx['indexed_count']>=5
    results=search_global_v2(student,'student','ionic bonding',subject='Chemistry',entity_type='note')
    assert results['total']>=1 and results['results'][0]['entity_type']=='note'
    transcript=search_global_v2(student,'student','ionic transcript',entity_type='transcript')
    assert transcript['total']>=1
    audio=search_global_v2(student,'student','ionic audio',entity_type='audio_note')
    assert audio['total']>=1
    # cleanup through graph-connected exact records
    with database.engine.begin() as c:
        for t,cond in [
            (assignment_grade_history, assignment_grade_history.c.submission_id==sub['submission_id']),
            (ai_grade_suggestions, ai_grade_suggestions.c.submission_id==sub['submission_id']),
            (similarity_reports, similarity_reports.c.submission_id==sub['submission_id']),
            (submission_versions, submission_versions.c.submission_id==sub['submission_id']),
            (assignment_attachments, assignment_attachments.c.submission_id==sub['submission_id']),
            (assignment_rubrics, assignment_rubrics.c.assignment_id==assignment),
            (assignment_configs, assignment_configs.c.assignment_id==assignment),
            (database.assignment_submissions, database.assignment_submissions.c.id==sub['submission_id']),
            (review_attempts, review_attempts.c.student_id==student),
            (schedule_state, schedule_state.c.review_item_id==item),
            (review_items, review_items.c.student_id==student),
            (database.enrollments, database.enrollments.c.course_id==course),
            (database.assignments, database.assignments.c.id==assignment),
            (database.notes, database.notes.c.id==note),
            (database.courses, database.courses.c.id==course),
            (conversation_chunks, conversation_chunks.c.user_id==student),
            (media_assets, media_assets.c.id=='phase345-audio'),
            (database.learner_skill_mastery, database.learner_skill_mastery.c.student_id==student),
            (database.users, database.users.c.user_id.in_([student,teacher]))]:
            c.execute(delete(t).where(cond))
