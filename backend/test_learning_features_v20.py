import os
os.environ.setdefault('JWT_SECRET','v20-test-secret-'+'x'*40)
os.environ.setdefault('ENVIRONMENT','test')
os.environ.setdefault('DATABASE_URL','sqlite:///:memory:')
import database, auth

def setup_module():
    database.init_db(); database.metadata.create_all(database.engine)
    pwd,salt=auth.hash_password('v20-pass')
    database.create_user('v20-student','V20 Student','student',pwd,salt,email='v20-student@example.com')

def test_personal_path_records_answers_and_recommends_weak_topic():
    database.record_learning_answer('v20-student','Algebra',False,180)
    database.record_learning_answer('v20-student','Algebra',False,120)
    database.record_learning_answer('v20-student','Geometry',True,20)
    result=database.get_personal_learning_path('v20-student')
    assert result['next_topic']['topic']=='Algebra'
    assert result['next_topic']['accuracy']==0.0

def test_study_room_join_chat_and_safety():
    room=database.create_study_room('v20-student','Algebra','Algebra help')
    assert database.join_study_room('v20-student',room)
    msg=database.add_study_room_message('v20-student',room,'Can someone explain factoring?')
    assert msg>0
    messages=database.list_study_room_messages('v20-student',room)
    assert messages and messages[0]['message'].startswith('Can someone')
    other='v20-other'
    pwd,salt=auth.hash_password('x')
    database.create_user(other,'Other','student',pwd,salt,email='v20-other@example.com')
    assert database.safety_action('v20-student',other,'block')>0
    assert other in database.blocked_user_ids('v20-student')
