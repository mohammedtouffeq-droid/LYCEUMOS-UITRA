"""EduCore global-platform regression tests. Run from backend with python -m pytest."""
import os
os.environ["DATABASE_URL"] = "sqlite:///:memory:"
os.environ["JWT_SECRET"] = "test-secret-" + "x" * 40
os.environ["ENVIRONMENT"] = "test"

import database
import auth

def setup_module():
    database.init_db()
    pwd, salt = auth.hash_password("correct-horse-battery-staple")
    assert database.create_user("teacher1", "Teacher", "teacher", pwd, salt)
    pwd2, salt2 = auth.hash_password("student-password-123")
    assert database.create_user("student1", "Student", "student", pwd2, salt2)

def test_global_profile_roundtrip():
    profile = database.set_global_profile("student1", {"country_code":"IN","region_code":"TS","language":"hi","timezone":"Asia/Kolkata","currency":"INR","curriculum_id":None,"academic_year":"2026-27","institution_type":"school"})
    assert profile["country_code"] == "IN"
    assert profile["language"] == "hi"
    assert database.get_global_profile("student1")["timezone"] == "Asia/Kolkata"

def test_curriculum_and_translation():
    cid = database.create_curriculum("teacher1", {"name":"Custom Global STEM","country_code":"","region_code":"","education_level":"secondary","grading_system":"percentage"})
    assert database.get_curriculum(cid)["name"] == "Custom Global STEM"
    course = database.create_course("teacher1", "Physics", "Science")
    tid = database.upsert_course_translation(course, "hi", "भौतिकी", "विज्ञान")
    assert tid > 0
    assert database.list_course_translations(course)[0]["language"] == "hi"
