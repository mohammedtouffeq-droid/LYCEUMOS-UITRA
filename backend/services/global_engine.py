"""Global EduCore domain services.

Business workflows live here; persistence stays in ``database.py`` and HTTP
concerns stay in routers.  The services are intentionally provider-neutral and
have deterministic fallbacks so local development never pretends an external
AI/integration is live.
"""
from __future__ import annotations
from datetime import datetime, timezone
import hashlib
import json
from typing import Any

import database
from services.ai_provider import get_provider
from services.jobs import enqueue


def now() -> str:
    return datetime.now(timezone.utc).isoformat()


def create_institution(owner_id: str, payload: dict[str, Any]) -> dict[str, Any]:
    institution_id = database.create_institution(owner_id, payload)
    database.add_institution_member(institution_id, owner_id, "institution_admin")
    return database.get_institution(institution_id)


def add_member(actor_id: str, institution_id: int, user_id: str, role: str) -> dict[str, Any]:
    if not database.user_is_institution_admin(actor_id, institution_id):
        raise PermissionError("Institution administrator access required")
    if not database.get_user(user_id):
        raise ValueError("User not found")
    membership_id = database.add_institution_member(institution_id, user_id, role)
    return database.get_institution_member(membership_id)


def institution_dashboard(user_id: str, institution_id: int) -> dict[str, Any]:
    if not database.user_has_institution_access(user_id, institution_id):
        raise PermissionError("Institution access required")
    return database.get_institution_dashboard(institution_id)


def upsert_skill(user_id: str, payload: dict[str, Any]) -> dict[str, Any]:
    skill_id = database.upsert_skill(user_id, payload["name"], payload.get("category", "general"), payload.get("level", 0), payload.get("evidence", ""))
    return database.get_user_skill(user_id, skill_id)


def build_career_navigator(user_id: str) -> dict[str, Any]:
    profile = database.get_career_profile(user_id) or {"target_role": "", "interests": ""}
    role = (profile.get("target_role") or "").strip()
    skills = database.list_skills(user_id)
    requirements = database.get_career_skill_requirements(role) if role else []
    by_name = {s["name"].lower(): s for s in skills}
    gaps = []
    for req in requirements:
        current = by_name.get(req["skill_name"].lower(), {}).get("level", 0)
        gap = max(0, req["target_level"] - current)
        gaps.append({**req, "current_level": current, "gap": gap})
    gaps.sort(key=lambda x: (-x["gap"], x["skill_name"]))
    return {"goal": role, "skills": skills, "requirements": requirements, "gaps": gaps,
            "roadmap": [{"step": i + 1, "skill": g["skill_name"], "target_level": g["target_level"], "current_level": g["current_level"]} for i, g in enumerate(gaps) if g["gap"] > 0]}


def issue_verifiable_credential(actor_id: str, certificate_id: int, credential_type: str = "achievement") -> dict[str, Any]:
    cert = database.get_certificate(certificate_id)
    if not cert:
        raise ValueError("Certificate not found")
    # Only an authorized issuer may create a portable credential. Learners cannot self-issue.
    with database.engine.connect() as conn:
        issuer = conn.execute(database.select(database.users.c.role).where(database.users.c.user_id == actor_id)).scalar_one_or_none()
    if issuer not in {"teacher", "institution_admin", "platform_admin"}:
        raise PermissionError("Only authorized issuers can issue credentials")
    if issuer == "teacher" and not database.teacher_owns_course(actor_id, cert["course_id"]):
        raise PermissionError("Teacher is not the issuing course owner")
    token = hashlib.sha256(f"{certificate_id}:{cert['certificate_code']}:{now()}".encode()).hexdigest()
    cid = database.create_credential(certificate_id, credential_type, token)
    return database.get_credential(cid)


def verify_credential(token: str) -> dict[str, Any] | None:
    return database.verify_credential(token)


def register_integration(owner_id: str, payload: dict[str, Any]) -> dict[str, Any]:
    # Secrets are never returned from this service; the database stores only the
    # explicit config supplied by the caller and the router rejects secret keys.
    iid = database.create_integration(owner_id, payload)
    return database.get_integration(iid)


def run_ai_workflow(user_id: str, workflow: str, prompt: str, *, system: str = "") -> dict[str, Any]:
    request_hash = hashlib.sha256(f"{workflow}\0{prompt}".encode()).hexdigest()
    run_id = database.start_ai_run(user_id, workflow, request_hash)
    try:
        provider = get_provider()
        output = provider.generate(prompt, system=system, workflow=workflow)
        database.finish_ai_run(run_id, "completed", provider.__class__.__name__, output)
        return {"run_id": run_id, "workflow": workflow, "status": "completed", "output": output}
    except Exception as exc:
        database.finish_ai_run(run_id, "failed", provider.__class__.__name__ if 'provider' in locals() else "unknown", "", str(exc))
        raise


def enqueue_ai_workflow(user_id: str, workflow: str, prompt: str, *, system: str = "") -> int:
    job_id = database.create_job("ai_workflow", {"user_id": user_id, "workflow": workflow, "prompt": prompt, "system": system})
    future = enqueue(_run_job, job_id)
    return job_id


def _run_job(job_id: int) -> None:
    job = database.get_job(job_id)
    if not job:
        return
    database.mark_job(job_id, "running")
    payload = json.loads(job["payload_json"])
    try:
        result = run_ai_workflow(payload["user_id"], payload["workflow"], payload["prompt"], system=payload.get("system", ""))
        database.complete_job(job_id, result)
    except Exception as exc:
        database.fail_job(job_id, str(exc))


def global_search(query: str, language: str = "", limit: int = 30) -> list[dict[str, Any]]:
    return database.search_global_content(query, language=language, limit=limit)
