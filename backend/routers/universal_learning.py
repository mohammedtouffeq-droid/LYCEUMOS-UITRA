"""Phase 3 — Universal Learning System.

One global learning model for school, college, skills, career, and lifelong learning.
The API exposes capability metadata and searchable learning inventory without
hardcoding a country, board, language, currency, or education system.
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, func
from deps import get_current_user_optional
import database

router = APIRouter(prefix="/api/universal", tags=["universal-learning"])

LEARNING_DOMAINS = [
    {"id": "school", "label": "School", "description": "Classes, subjects, curricula and assessments."},
    {"id": "college", "label": "College", "description": "Courses, notes, assignments and projects."},
    {"id": "skills", "label": "Skills", "description": "Practical skills such as coding, AI, design and business."},
    {"id": "career", "label": "Career", "description": "Job skills, portfolios, interviews and career goals."},
    {"id": "lifelong", "label": "Lifelong learning", "description": "Open-ended learning for any age and any skill."},
]


def _pack_summary(pack):
    return {
        "id": pack["id"], "name": pack["name"], "country": pack.get("country", ""),
        "region": pack.get("region", ""), "level": pack.get("level", ""),
        "source": pack.get("source", ""), "subject_count": pack.get("subjects", 0) if isinstance(pack.get("subjects", 0), int) else len(pack.get("subjects", [])),
    }


@router.get("/catalog")
def universal_catalog(user=Depends(get_current_user_optional)):
    packs = database.list_curriculum_packs() if hasattr(database, "list_curriculum_packs") else []
    courses = database.list_courses()
    is_auth = user.get("is_authenticated", True) and not user.get("guest", False)
    skills = database.list_skills(user["user_id"]) if is_auth else []
    career = database.get_career_profile(user["user_id"]) if is_auth else None
    career_gap = database.career_gap(user["user_id"]) if is_auth else None
    return {
        "model_version": "phase3.1",
        "global_first": True,
        "domains": LEARNING_DOMAINS,
        "school": {"curricula": [_pack_summary(p) for p in packs]},
        "college": {"courses": courses[:50]},
        "skills": {"my_skills": skills, "starter_categories": ["programming", "ai", "design", "business", "communication", "research"]},
        "career": {"profile": career, "gap": career_gap},
        "lifelong": {"available": True, "description": "Any topic can be represented as a learning goal, course, skill or project."},
        "progression": ["Explore", "Learn", "Practice", "Apply", "Prove", "Build", "Grow"],
    }


@router.get("/search")
def universal_search(
    q: str = Query(min_length=2, max_length=100),
    domain: str = Query(default="all", max_length=30),
    language: str = Query(default="", max_length=20),
    limit: int = Query(default=30, ge=1, le=100),
    user=Depends(get_current_user_optional),
):
    q = q.strip()
    allowed = {"all", "school", "college", "skills", "career", "lifelong"}
    if domain not in allowed:
        domain = "all"
    raw = database.search_global_content(q, language, limit * 2, 0)
    results = []
    for item in raw:
        item = dict(item)
        kind = (item.get("type") or item.get("kind") or "resource").lower()
        if domain == "school" and kind not in {"curriculum", "subject", "topic"}: continue
        if domain == "college" and kind not in {"course", "note", "assignment", "project", "resource"}: continue
        if domain == "skills" and kind not in {"skill", "course", "project"}: continue
        if domain == "career" and kind not in {"skill", "career", "project", "course"}: continue
        if domain == "lifelong" and kind not in {"course", "note", "skill", "project", "resource", "topic"}: continue
        item["domain"] = domain if domain != "all" else kind
        results.append(item)
        if len(results) >= limit: break
    return {"query": q, "domain": domain, "language": language, "results": results}


@router.get("/pathways")
def universal_pathways(user=Depends(get_current_user_optional)):
    """Return concrete cross-domain pathways a learner can pick and personalize."""
    return {
        "pathways": [
            {"id": "school-to-college", "title": "School → College readiness", "domains": ["school", "college"], "steps": ["master prerequisites", "complete practice", "build a study plan"]},
            {"id": "learn-to-skill", "title": "Learn → Skill proof", "domains": ["college", "skills"], "steps": ["learn concept", "practice", "complete project", "record evidence"]},
            {"id": "skill-to-career", "title": "Skill → Career", "domains": ["skills", "career"], "steps": ["map target role", "find gaps", "build projects", "practice interviews"]},
            {"id": "lifelong-project", "title": "Lifelong learning sprint", "domains": ["lifelong", "skills"], "steps": ["choose goal", "learn", "practice", "apply"]},
        ]
    }
