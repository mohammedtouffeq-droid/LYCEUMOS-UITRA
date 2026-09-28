"""Global-first platform APIs: learner locale/profile, curriculum metadata,
content localization, standards manifest and platform readiness checks."""
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from typing import Optional
from deps import get_current_user, require_teacher, require_roles
import database
from services.standards import manifest as standards_manifest, export_open_badge, export_clr, export_oneroster_members, export_qti_exam, export_case_competencies
from core.rate_limit import limiter, client_key
from core.config import settings

router = APIRouter(prefix="/api/global", tags=["global-platform"])

class GlobalProfileRequest(BaseModel):
    country_code: str = Field(default="", max_length=2, pattern=r"^[A-Za-z]{0,2}$")
    region_code: str = Field(default="", max_length=20)
    language: str = Field(default="en", min_length=2, max_length=20)
    timezone: str = Field(default="UTC", min_length=1, max_length=80)
    currency: str = Field(default="USD", min_length=3, max_length=3)
    curriculum_id: Optional[int] = Field(default=None, gt=0)
    academic_year: str = Field(default="", max_length=30)
    institution_type: str = Field(default="independent", max_length=50)

class CourseTranslationRequest(BaseModel):
    language: str = Field(min_length=2, max_length=20)
    title: str = Field(min_length=1, max_length=180)
    description: str = Field(default="", max_length=5000)

class CurriculumCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=180)
    country_code: str = Field(default="", max_length=2)
    region_code: str = Field(default="", max_length=20)
    education_level: str = Field(default="general", max_length=80)
    grading_system: str = Field(default="percentage", max_length=80)

@router.get("/manifest")
def manifest():
    return {
        "product": "EduCore — Global AI Learning & Skills Platform",
        "version": "20.0",
        "principles": ["global-first", "student-first", "teacher-controlled-ai", "privacy-first", "accessibility-first", "low-bandwidth", "standards-aware"],
        "languages": ["en", "hi", "es", "ar", "fr", "pt", "de", "ja", "ko", "zh"],
        "standards": standards_manifest(),
    }

@router.get("/profile")
def get_global_profile(user=Depends(get_current_user)):
    return database.get_global_profile(user["user_id"])

@router.put("/profile")
def update_global_profile(payload: GlobalProfileRequest, user=Depends(get_current_user)):
    if payload.curriculum_id and not database.get_curriculum(payload.curriculum_id):
        raise HTTPException(status_code=404, detail="Curriculum not found")
    profile = database.set_global_profile(user["user_id"], payload.model_dump())
    database.audit(user["user_id"], "global_profile_updated", "global_profile")
    return profile

@router.get("/curricula")
def list_curricula(user=Depends(get_current_user)):
    return database.list_curricula()

@router.post("/curricula")
def create_curriculum(payload: CurriculumCreateRequest, user=Depends(require_teacher)):
    cid = database.create_curriculum(user["user_id"], payload.model_dump())
    return {"curriculum_id": cid}

@router.get("/courses/{course_id}/translations")
def course_translations(course_id: int, user=Depends(get_current_user)):
    if not database.get_course(course_id):
        raise HTTPException(status_code=404, detail="Course not found")
    return database.list_course_translations(course_id)

@router.post("/courses/{course_id}/translations")
def add_course_translation(course_id: int, payload: CourseTranslationRequest, user=Depends(require_teacher)):
    if not database.teacher_owns_course(user["user_id"], course_id):
        raise HTTPException(status_code=403, detail="Only the course owner can add translations")
    tid = database.upsert_course_translation(course_id, payload.language, payload.title.strip(), payload.description.strip())
    return {"translation_id": tid}

@router.get("/readiness")
def readiness():
    return database.global_readiness()

@router.get("/health")
def global_health():
    try:
        database.health_check()
        return {"status": "ok", "database": "ok", "global": True}
    except Exception:
        raise HTTPException(status_code=503, detail="Global platform health check failed")

# ---------------- Global institution / ecosystem services ----------------
from schemas import (InstitutionCreateRequest, InstitutionMemberRequest,
                     CredentialCreateRequest, IntegrationCreateRequest,
                     AIWorkflowRequest, GlobalSearchRequest, OfflineSyncRequest, SkillRequest, GlobalSettingsRequest)
from services.global_engine import (create_institution, add_member, institution_dashboard,
                                    upsert_skill, build_career_navigator,
                                    issue_verifiable_credential, verify_credential,
                                    register_integration, run_ai_workflow,
                                    enqueue_ai_workflow, global_search)

@router.post("/institutions")
def create_institution_api(payload: InstitutionCreateRequest, user=Depends(require_roles("institution_admin", "teacher", "platform_admin"))):
    return create_institution(user["user_id"], payload.model_dump())

@router.post("/institutions/{institution_id}/members")
def add_member_api(institution_id: int, payload: InstitutionMemberRequest, user=Depends(get_current_user)):
    try:
        return add_member(user["user_id"], institution_id, payload.user_id, payload.role)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

@router.get("/institutions/{institution_id}/dashboard")
def institution_dashboard_api(institution_id: int, user=Depends(get_current_user)):
    try:
        return institution_dashboard(user["user_id"], institution_id)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))

@router.post("/skills")
def global_skill_api(payload: SkillRequest, user=Depends(get_current_user)):
    try:
        return upsert_skill(user["user_id"], payload.model_dump())
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))

@router.get("/career/navigator")
def career_navigator_api(user=Depends(get_current_user)):
    return build_career_navigator(user["user_id"])

@router.post("/credentials")
def credential_api(payload: CredentialCreateRequest, user=Depends(get_current_user)):
    try:
        return issue_verifiable_credential(user["user_id"], payload.certificate_id, payload.credential_type)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

@router.get("/credentials/verify/{token}")
def verify_credential_api(token: str):
    result = verify_credential(token)
    if not result:
        raise HTTPException(status_code=404, detail="Credential not found or inactive")
    return {"verified": True, "credential": result}

@router.post("/integrations")
def integration_api(payload: IntegrationCreateRequest, user=Depends(get_current_user)):
    forbidden={"password","secret","token","api_key","private_key","client_secret"}
    if forbidden.intersection(payload.config.keys()):
        raise HTTPException(status_code=400, detail="Secrets must be stored through a dedicated secret manager, not this API.")
    return register_integration(user["user_id"], payload.model_dump())

@router.get("/standards/oneroster/{institution_id}.csv")
def oneroster_export(institution_id: int, user=Depends(get_current_user)):
    if not database.user_has_institution_access(user["user_id"], institution_id):
        raise HTTPException(status_code=403, detail="Institution access required")
    inst=database.get_institution(institution_id); members=database.get_institution_dashboard(institution_id)["members"]
    from fastapi.responses import Response
    return Response(export_oneroster_members(inst,members),media_type="text/csv",headers={"Content-Disposition":f"attachment; filename=oneroster-{institution_id}-users.csv"})

@router.get("/standards/qti/exams/{exam_id}.xml")
def qti_exam_export(exam_id: int, user=Depends(get_current_user)):
    exams=database.list_teacher_exams(user["user_id"]) + database.list_student_exams(user["user_id"])
    exam=next((e for e in exams if e["id"]==exam_id),None)
    if not exam: raise HTTPException(status_code=403, detail="Exam access required")
    from fastapi.responses import Response
    return Response(export_qti_exam(exam,database.get_exam_questions(exam_id)),media_type="application/xml")

@router.get("/standards/case/skills.json")
def case_skills_export(user=Depends(get_current_user)):
    return export_case_competencies(database.list_skills(user["user_id"]))

@router.get("/integrations")
def integrations_api(user=Depends(get_current_user)):
    return database.list_integrations(user["user_id"])

@router.post("/ai/workflows")
def ai_workflow_api(request: Request, payload: AIWorkflowRequest, user=Depends(get_current_user)):
    limiter.check(client_key(request, "ai", user["user_id"]), 20, settings.rate_window_seconds)
    if payload.asynchronous:
        return {"job_id": enqueue_ai_workflow(user["user_id"], payload.workflow, payload.prompt, system=payload.system), "status":"queued"}
    return run_ai_workflow(user["user_id"], payload.workflow, payload.prompt, system=payload.system)

@router.get("/jobs/{job_id}")
def job_api(job_id: int, user=Depends(get_current_user)):
    job=database.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    payload=__import__('json').loads(job['payload_json'])
    if payload.get('user_id') != user['user_id'] and user['role'] not in {'platform_admin','institution_admin'}:
        raise HTTPException(status_code=403, detail="Not allowed")
    return {**job, "payload_json": "[redacted]"}

@router.post("/search")
def global_search_api(request: Request, payload: GlobalSearchRequest, user=Depends(get_current_user)):
    limiter.check(client_key(request, "search", user["user_id"]), 60, 60)
    results = database.search_global_content(payload.q, payload.language, payload.limit, payload.offset)
    return {"query": payload.q, "limit": payload.limit, "offset": payload.offset, "results": results}

@router.post("/sync")
def offline_sync(payload: OfflineSyncRequest, user=Depends(get_current_user)):
    """Idempotent offline event synchronization with server-side ownership."""
    return database.sync_offline_events(user["user_id"], [e.model_dump() for e in payload.events])

@router.get("/credentials/{credential_id}/open-badge")
def credential_open_badge(credential_id: int, user=Depends(get_current_user)):
    credential = database.get_credential(credential_id)
    if not credential:
        raise HTTPException(status_code=404, detail="Credential not found")
    if credential["user_id"] != user["user_id"] and user["role"] not in {"teacher","institution_admin","platform_admin"}:
        raise HTTPException(status_code=403, detail="Not allowed")
    issuer = database.get_user(user["user_id"]) or {"id":user["user_id"],"name":"EduCore Issuer"}
    return export_open_badge(credential, issuer)

@router.get("/learners/{learner_id}/clr")
def learner_clr(learner_id: str, user=Depends(get_current_user)):
    if learner_id != user["user_id"] and user["role"] not in {"teacher","institution_admin","platform_admin"}:
        raise HTTPException(status_code=403, detail="Not allowed")
    return export_clr(learner_id, database.list_credentials(learner_id) if hasattr(database, "list_credentials") else database.list_certificates(learner_id))

@router.post("/search/reindex")
def reindex_api(user=Depends(require_teacher)):
    database.rebuild_search_index()
    return {"status":"completed"}


@router.get("/settings")
def global_settings(user=Depends(get_current_user)):
    return database.get_user_settings(user["user_id"])

@router.put("/settings")
def global_settings_update(payload: GlobalSettingsRequest, user=Depends(get_current_user)):
    data = payload.model_dump()
    accessibility = data.get("accessibility", {})
    privacy = data.get("privacy", {})
    if not isinstance(accessibility, dict) or not isinstance(privacy, dict):
        raise HTTPException(status_code=422, detail="accessibility and privacy must be objects")
    if len(__import__('json').dumps(data)) > 20000:
        raise HTTPException(status_code=413, detail="Settings payload too large")
    database.set_user_settings(user["user_id"], accessibility, privacy)
    database.audit(user["user_id"], "global_settings_updated", "user")
    return database.get_user_settings(user["user_id"])

@router.get("/audit")
def global_audit(limit: int = 50, user=Depends(get_current_user)):
    if user["role"] not in {"platform_admin", "institution_admin"}:
        raise HTTPException(status_code=403, detail="Administrative access required")
    return database.list_audit(limit=max(1, min(limit, 200)))
