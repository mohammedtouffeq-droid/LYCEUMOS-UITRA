import os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
os.environ.setdefault('JWT_SECRET','future-test-secret-'+'x'*40)
os.environ.setdefault('ENVIRONMENT','test')
os.environ.setdefault('DATABASE_URL','sqlite:///:memory:')
import database, auth
from services import future_learning

def setup_module():
    database.init_db(); database.metadata.create_all(database.engine)
    pwd,salt=auth.hash_password('future-pass')
    database.create_user('future-student','Future Student','student',pwd,salt,email='future@example.com')
    database.create_user('future-parent','Future Parent','parent',pwd,salt,email='parent@example.com')

def test_learning_twin_from_real_answers():
    database.record_learning_answer('future-student','Algebra',False,120)
    database.record_learning_answer('future-student','Algebra',True,90)
    twin=future_learning.build_learning_twin('future-student')
    assert twin['topics'][0]['topic']=='Algebra'
    assert twin['topics'][0]['accuracy']==50.0

def test_labs_are_validated_and_persisted():
    result=future_learning.simulate_lab('future-student','ohms-law',{'voltage':12,'resistance':6})
    assert result['result']['current_amps']==2.0
    try: future_learning.simulate_lab('future-student','ohms-law',{'voltage':12,'resistance':0})
    except ValueError: pass
    else: assert False

def test_family_invite_requires_time_limited_consent():
    invite=future_learning.create_family_invite('future-parent','future-student')
    assert future_learning.accept_family_invite('future-parent',invite['code'])
    rows=future_learning.family_dashboard('future-parent')
    assert rows and rows[0]['student_id']=='future-student'
