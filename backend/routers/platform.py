"""
platform_v10_v19.py
-------------------
[V10-V19] Exams, attendance/announcements, live classes/resources, projects, skills/career, certificates, research, settings, search, health, cockpit.
"""
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from schemas import ExamCreateRequest, ExamStartRequest, ExamSubmitRequest, AttendanceRequest, AnnouncementRequest, LiveClassRequest, ResourceRequest, ProjectCreateRequest, ProjectSubmitRequest, SkillRequest, CareerProfileRequest, CareerGoalRequest, CertificateIssueRequest, ResearchWorkspaceRequest, ResearchItemRequest, SettingsRequest
from deps import get_current_user, require_teacher
from services import platform as v10_v19
import database

router = APIRouter()

@router.get("/api/v19/cockpit")
def v19_cockpit(user=Depends(get_current_user)):
    return v10_v19.platform_overview(user)

@router.get("/api/v19/capabilities")
def v19_capabilities(user=Depends(get_current_user)):
    return v10_v19.capability_manifest()

# V10 — assessment/exam engine
@router.post("/api/v10/exams")
def v10_create_exam(payload: ExamCreateRequest, user=Depends(require_teacher)):
    if not database.teacher_owns_course(user["user_id"], payload.course_id):
        raise HTTPException(status_code=403, detail="You can only create exams for your own courses.")
    exam_id=database.create_exam(user["user_id"],payload.course_id,payload.title.strip(),payload.duration_minutes,[q.model_dump() for q in payload.questions])
    database.audit(user["user_id"],"exam_created","exam",exam_id)
    return {"exam_id":exam_id}

@router.get("/api/v10/exams")
def v10_list_exams(user=Depends(get_current_user)):
    return database.list_teacher_exams(user["user_id"]) if user["role"]=="teacher" else database.list_student_exams(user["user_id"])

@router.get("/api/v10/exams/{exam_id}/questions")
def v10_exam_questions(exam_id:int,user=Depends(get_current_user)):
    ex = database._one(database.exams, database.exams.c.id == exam_id)
    if not ex: raise HTTPException(status_code=404, detail="Exam not found")
    if user["role"] == "student":
        if not database.is_enrolled(ex["course_id"], user["user_id"]): raise HTTPException(status_code=403, detail="Enroll first")
    elif user["role"] == "teacher":
        if not database.teacher_owns_course(user["user_id"], ex["course_id"]): raise HTTPException(status_code=403, detail="Not your course")
    else:
        raise HTTPException(status_code=403, detail="Insufficient role")
    return database.get_exam_questions(exam_id)

@router.post("/api/v10/exams/start")
def v10_start_exam(payload: ExamStartRequest,user=Depends(get_current_user)):
    if user["role"]!="student": raise HTTPException(status_code=403,detail="Students only.")
    aid=database.start_exam(user["user_id"],payload.exam_id)
    if aid is None: raise HTTPException(status_code=403,detail="Exam is not available to this student.")
    database.audit(user["user_id"],"exam_started","exam",payload.exam_id)
    return {"attempt_id":aid}

@router.post("/api/v10/exams/attempts/{attempt_id}/submit")
def v10_submit_exam(attempt_id:int,payload:ExamSubmitRequest,user=Depends(get_current_user)):
    if user["role"]!="student": raise HTTPException(status_code=403,detail="Students only.")
    result = database.submit_exam(attempt_id, user["user_id"], payload.answers)
    if result is None: raise HTTPException(status_code=404,detail="Attempt not found or already submitted")
    if not result["graded"]: raise HTTPException(status_code=409,detail="This exam has no server-gradable questions")
    database.log_learning_event(user["user_id"],"exam_completed","exam_attempt",attempt_id,str({"answer_count": len(payload.answers)}))
    database.award_quiz_xp(user["user_id"],result["score"],result["total"])
    return {"message":"Exam submitted","score":result["score"],"total":result["total"],"graded":True}

# V11 — attendance + classroom communication
@router.post("/api/v11/attendance/{course_id}")
def v11_attendance(course_id:int,payload:AttendanceRequest,user=Depends(require_teacher)):
    if payload.status not in ("present","absent","late","excused"): raise HTTPException(status_code=400,detail="Invalid attendance status")
    try:
        from datetime import date
        date.fromisoformat(payload.date)
    except ValueError: raise HTTPException(status_code=400,detail="date must be YYYY-MM-DD")
    if not database.mark_attendance(user["user_id"],course_id,payload.student_id,payload.status,payload.date): raise HTTPException(status_code=403,detail="Not allowed")
    return {"message":"Attendance saved"}

@router.get("/api/v11/attendance")
def v11_attendance_summary(user=Depends(get_current_user)):
    return database.get_teacher_attendance_summary(user["user_id"]) if user["role"]=="teacher" else database.get_attendance_summary(user["user_id"])

@router.post("/api/v11/announcements")
def v11_create_announcement(payload:AnnouncementRequest,user=Depends(require_teacher)):
    aid=database.create_announcement(user["user_id"],payload.course_id,payload.title.strip(),payload.message.strip())
    if aid is None: raise HTTPException(status_code=403,detail="Not your course")
    return {"announcement_id":aid}

@router.get("/api/v11/announcements")
def v11_announcements(user=Depends(get_current_user)):
    return database.list_announcements_for_teacher(user["user_id"]) if user["role"]=="teacher" else database.list_announcements_for_student(user["user_id"])

# V12 — live classroom + resource hub
@router.post("/api/v12/live-classes")
def v12_live_class(payload:LiveClassRequest,user=Depends(require_teacher)):
    cid=database.create_live_class(user["user_id"],payload.course_id,payload.title.strip(),payload.starts_at,payload.duration_minutes,payload.join_url.strip())
    if cid is None: raise HTTPException(status_code=403,detail="Not your course")
    return {"live_class_id":cid}

@router.get("/api/v12/live-classes")
def v12_live_classes(user=Depends(get_current_user)):
    if user["role"]=="student": return database.list_live_classes(user["user_id"])
    return []

@router.post("/api/v12/resources")
def v12_resource(payload:ResourceRequest,user=Depends(require_teacher)):
    rid=database.create_resource(user["user_id"],payload.course_id,payload.title.strip(),payload.kind.strip(),payload.url.strip(),payload.description.strip())
    if rid is None: raise HTTPException(status_code=403,detail="Not your course")
    return {"resource_id":rid}

@router.get("/api/v12/courses/{course_id}/resources")
def v12_resources(course_id:int,user=Depends(get_current_user)):
    if user["role"]=="student" and not database.is_enrolled(course_id,user["user_id"]): raise HTTPException(status_code=403,detail="Enroll first")
    if user["role"]=="teacher" and not database.teacher_owns_course(user["user_id"],course_id): raise HTTPException(status_code=403,detail="Not your course")
    return database.list_resources_for_course(course_id)

# V13 — project-based learning / portfolio
@router.post("/api/v13/projects")
def v13_project(payload:ProjectCreateRequest,user=Depends(require_teacher)):
    pid=database.create_project(user["user_id"],payload.course_id,payload.title.strip(),payload.description.strip(),payload.due_date)
    if pid is None: raise HTTPException(status_code=403,detail="Not your course")
    return {"project_id":pid}

@router.get("/api/v13/projects")
def v13_projects(user=Depends(get_current_user)):
    return database.list_projects_for_teacher(user["user_id"]) if user["role"]=="teacher" else database.list_projects_for_student(user["user_id"])

@router.post("/api/v13/projects/{project_id}/submit")
def v13_submit_project(project_id:int,payload:ProjectSubmitRequest,user=Depends(get_current_user)):
    if user["role"]!="student": raise HTTPException(status_code=403,detail="Students only")
    sid=database.submit_project(project_id,user["user_id"],payload.content.strip())
    if sid is None: raise HTTPException(status_code=403,detail="Project unavailable")
    database.log_learning_event(user["user_id"],"project_submitted","project",project_id)
    return {"submission_id":sid}

# V14 — skills + career intelligence
@router.post("/api/v14/skills")
def v14_skill(payload:SkillRequest,user=Depends(get_current_user)):
    sid=database.upsert_skill(user["user_id"],payload.name.strip().lower(),payload.category.strip(),payload.level,payload.evidence.strip())
    return {"skill_id":sid,"skills":database.list_skills(user["user_id"])}

@router.get("/api/v14/skills")
def v14_skills(user=Depends(get_current_user)):
    return database.list_skills(user["user_id"])

@router.put("/api/v14/career/profile")
def v14_career_profile(payload:CareerProfileRequest,user=Depends(get_current_user)):
    database.set_career_profile(user["user_id"],payload.target_role.strip(),payload.interests.strip())
    return database.get_career_profile(user["user_id"])

@router.get("/api/v14/career/profile")
def v14_get_career_profile(user=Depends(get_current_user)):
    return database.get_career_profile(user["user_id"])

@router.get("/api/v14/career/gap")
def v14_career_gap(user=Depends(get_current_user)):
    return database.career_gap(user["user_id"])

@router.post("/api/v14/career/goals")
def v14_career_goal(payload:CareerGoalRequest,user=Depends(get_current_user)):
    gid=database.create_career_goal(user["user_id"],payload.title.strip(),payload.target_date.strip())
    return {"goal_id":gid}

# V15 — certificates + verifiable achievement records
@router.post("/api/v15/certificates")
def v15_certificate(payload:CertificateIssueRequest,user=Depends(require_teacher)):
    # Issuing authority must own the course and the recipient must be enrolled.
    if not database.teacher_owns_course(user["user_id"],payload.course_id): raise HTTPException(status_code=403,detail="Not your course")
    if not database.is_enrolled(payload.course_id,payload.student_id): raise HTTPException(status_code=400,detail="Student is not enrolled in this course")
    cid,code=database.issue_certificate(payload.student_id,payload.course_id,payload.title.strip())
    database.audit(user["user_id"],"certificate_issued","certificate",cid, str({"student_id": payload.student_id}))
    return {"certificate_id":cid,"certificate_code":code}

@router.get("/api/v15/certificates")
def v15_certificates(user=Depends(get_current_user)):
    return database.list_certificates(user["user_id"])

@router.get("/api/v15/certificates/verify/{code}")
def v15_verify_certificate(code:str):
    if len(code)<8 or len(code)>50: raise HTTPException(status_code=400,detail="Invalid certificate code")
    cert=database.verify_certificate(code)
    return {"valid":bool(cert),"certificate":cert}

# V16 — research workspace
@router.post("/api/v16/research/workspaces")
def v16_workspace(payload:ResearchWorkspaceRequest,user=Depends(get_current_user)):
    wid=database.create_research_workspace(user["user_id"],payload.title.strip(),payload.question.strip())
    return {"workspace_id":wid}

@router.get("/api/v16/research/workspaces")
def v16_workspaces(user=Depends(get_current_user)):
    return database.list_research_workspaces(user["user_id"])

@router.post("/api/v16/research/workspaces/{workspace_id}/items")
def v16_item(workspace_id:int,payload:ResearchItemRequest,user=Depends(get_current_user)):
    iid=database.add_research_item(user["user_id"],workspace_id,payload.title.strip(),payload.source_url.strip(),payload.notes.strip())
    if iid is None: raise HTTPException(status_code=404,detail="Workspace not found")
    return {"item_id":iid}

# V17 — accessibility/privacy control plane
@router.get("/api/v17/settings")
def v17_settings(user=Depends(get_current_user)):
    return database.get_user_settings(user["user_id"])

@router.put("/api/v17/settings")
def v17_update_settings(payload:SettingsRequest,user=Depends(get_current_user)):
    database.set_user_settings(user["user_id"],payload.accessibility,payload.privacy)
    database.audit(user["user_id"],"settings_updated","user")
    return database.get_user_settings(user["user_id"])

# V18 — unified learner/teacher command surface
@router.get("/api/v18/search")
def v18_search(q:str,user=Depends(get_current_user)):
    q=q.strip()
    if not 2<=len(q)<=100: raise HTTPException(status_code=400,detail="Search query must be 2-100 characters")
    return {"query":q,"results":database.search_learning_content(q,50)}

# V19 — platform control plane
@router.get("/api/v19/health")
def v19_health():
    return {"status":"ok","version":"19.0","service":"educore"}
