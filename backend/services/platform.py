"""EduCore V10-V19 platform systems.

These modules are deliberately API-first and UI-agnostic: the frontend can expose a
small number of intelligent entry points while the platform supports many workflows.
"""
from datetime import date, datetime
import database


def student_only(user):
    return user["role"] == "student"


def teacher_only(user):
    return user["role"] == "teacher"


def platform_overview(user):
    """Single compact cockpit payload; complexity stays behind the UI."""
    if student_only(user):
        return {
            "version": "19.0",
            "role": "student",
            "next_actions": database.get_smart_learning_actions(user["user_id"], 8),
            "goals": database.list_study_goals(user["user_id"]),
            "mastery": database.get_mastery_map(user["user_id"]),
            "assignments": database.list_my_submissions(user["user_id"]),
            "exams": database.list_student_exams(user["user_id"]),
            "attendance": database.get_attendance_summary(user["user_id"]),
            "notifications": database.list_notifications(user["user_id"], False, 8),
            "projects": database.list_projects_for_student(user["user_id"]),
            "certificates": database.list_certificates(user["user_id"]),
            "career": database.get_career_profile(user["user_id"]),
        }
    return {
        "version": "19.0",
        "role": "teacher",
        "courses": database.list_courses_for_teacher(user["user_id"]),
        "announcements": database.list_announcements_for_teacher(user["user_id"]),
        "exams": database.list_teacher_exams(user["user_id"]),
        "assignments": database.list_teacher_assignments(user["user_id"]),
        "projects": database.list_projects_for_teacher(user["user_id"]),
        "attendance": database.get_teacher_attendance_summary(user["user_id"]),
    }


def capability_manifest():
    # Capabilities, not 800 UI controls. UI can progressively surface these.
    return {
        "learning": ["courses", "lessons", "notes", "quizzes", "practice", "revision", "mastery", "learning_paths"],
        "intelligence": ["recommendations", "knowledge_graph", "study_plans", "adaptive_practice", "ai_tutor", "multimodal_study"],
        "classroom": ["enrollment", "assignments", "grading", "attendance", "announcements", "exams", "live_classes"],
        "creation": ["resources", "projects", "portfolio", "certificates"],
        "career": ["skills", "career_profile", "career_goals", "career_gap_analysis"],
        "research": ["research_workspaces", "research_items", "research_notes"],
        "platform": ["notifications", "audit_log", "accessibility", "preferences", "search", "analytics"],
    }
