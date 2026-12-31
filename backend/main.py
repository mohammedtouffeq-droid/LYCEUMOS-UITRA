"""
main.py
-------
EduCore backend entrypoint. This file only wires things together:
app creation, CORS, startup checks, the global error handler, and mounting
every feature router. All request/response models live in schemas.py, the
auth dependencies live in deps.py, and each versioned feature area has its
own router module under routers/.

Run: uvicorn main:app --reload
Docs: http://127.0.0.1:8000/docs
"""

import os
import logging
from pathlib import Path
from dotenv import load_dotenv

# Explicitly load .env from backend directory and project root
_backend_dir = Path(__file__).resolve().parent
_root_dir = _backend_dir.parent
load_dotenv(_backend_dir / ".env")
load_dotenv(_root_dir / ".env")

from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from core.security import SecurityHeadersMiddleware
from core.config import settings
from metrics import record, prometheus
from time import perf_counter

import database
import auth
from routers import reality_check
from routers import micro_goal_rewards, voice_visual_canvas, tier56
from routers import camera_canvas
from routers import (
    auth as auth_router,
    courses,
    quiz,
    tutor,
    flashcards,
    practice,
    gamification,
    vision,
    vision_level6,
    intelligence,
    learning_intelligence,
    learning_paths_classroom,
    assessment_level9, agent_level10,
    platform,
    global_platform,
    canonical,
    curriculum,
    standards,
    ai_local,
    sandbox as sandbox_router,
    localization,
    monetization,
    payments,
    media_cdn,
    identity_auth,
    identity,
    privacy_controls,
    home,
    study_tools,
    entitlements,
    usage,
    voice,
    voice_level7,
    multilingual_level8 as multilingual_level8_router,
    multilingual_voice as multilingual_voice_router,
    personal_path,
    study_rooms,
    future_learning,
    region, globalization, future_phase2, future_phase3, advanced,
    ai_brain,
    learning_graph, universal_learning, teacher_level11, production_level12, platform_gems,
    nextgen_learning, completion, product_completion, calls, production, phase1_phase2_hardening, phase345, phase678, phase91012, global_learning_os,
    content_engine,
    video_library,
    app_info,
    study_timer_oral,
    exam_engine,
    voice_help_agent,
    visual_engine,
)
from lyceum_ai_engine.routers import tutor_chat as ai_tutor_engine_router
from lyceum_ai_engine.routers import expert_brain as expert_brain_router
from lyceum_ai_engine.routers import coding_agent as coding_agent_router
from lyceum_ai_engine.routers import pedagogy as pedagogy_router
from lyceum_ai_engine.routers import verification as verification_router
from lyceum_ai_engine.routers import multimodal_levelD as multimodal_levelD_router
from lyceum_ai_engine.routers import personal_ai as personal_ai_router
from lyceum_ai_engine.routers import api_gateway as api_gateway_router
from lyceum_ai_engine.routers import truth_engine as truth_engine_router

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("educore")

@asynccontextmanager
async def lifespan(app: FastAPI):
    import secrets as _secrets
    import threading as _threading

    graceful_cloud = (
        os.environ.get("RENDER", "").strip().lower() == "true"
        or os.environ.get("LYCEUM_GRACEFUL_BOOT", "").strip().lower() in {"1", "true", "yes"}
    ) and os.environ.get("LYCEUM_STRICT_BOOT", "0").strip().lower() not in {"1", "true", "yes"}

    database.init_db()
    if settings.production:
        try:
            database.require_migration_state()
        except Exception as mig_exc:
            if not graceful_cloud:
                raise
            logger.warning(f"Migration check failed on cloud boot ({mig_exc}); self-healing schema via metadata.create_all.")
            database.metadata.create_all(database.engine)
            try:
                database._seed_global_curricula()
            except Exception as seed_exc:
                logger.warning(f"Curriculum seed skipped during self-heal: {seed_exc}")
    try:
        database.ensure_lyceum_vip_accounts()
    except Exception as vip_exc:
        logger.warning(f"VIP account seed skipped: {vip_exc}")

    def _bg_seed_videos():
        try:
            if len(database.list_catalog_languages()) == 0:
                logger.info("Video catalog empty in database; auto-seeding verified lectures...")
                from scripts.seed_video_library import seed_video_library
                seed_video_library()
        except Exception as e:
            logger.warning(f"Video catalog auto-seed check skipped: {e}")

    _threading.Thread(target=_bg_seed_videos, daemon=True, name="lyceum-video-seed").start()

    if auth.JWT_SECRET == "dev-secret-change-this-before-deploy" or len(auth.JWT_SECRET) < 32:
        if graceful_cloud:
            auth.JWT_SECRET = _secrets.token_hex(32)
            logger.warning("JWT_SECRET was missing/weak on cloud boot; generated a 256-bit runtime JWT secret to stay online.")
        else:
            logger.warning("JWT_SECRET is using an insecure default. Set it before deploying.")
    if not (os.environ.get("ANTHROPIC_API_KEY") or os.environ.get("OPENAI_API_KEY") or os.environ.get("GEMINI_API_KEY")):
        logger.warning("No hosted AI provider key configured; self-hosted/local AI may still operate through AI_BACKEND.")
    config_errors = settings.validate(auth.JWT_SECRET)
    if config_errors:
        if graceful_cloud:
            logger.warning("Cloud graceful boot bypassing strict config blockers (using in-process fallbacks): " + "; ".join(config_errors))
        else:
            raise RuntimeError("Production configuration invalid: " + "; ".join(config_errors))
    yield

app = FastAPI(title="Lyceum API — Global Learning Platform", version=settings.app_version, lifespan=lifespan)

_allowed = os.environ.get("ALLOWED_ORIGINS", "")
ALLOWED_ORIGINS = [o.strip() for o in _allowed.split(",") if o.strip()] or ["http://127.0.0.1:5500", "http://localhost:5500", "http://127.0.0.1:8000", "http://localhost:8000", "http://localhost:3000", "http://127.0.0.1:3000", "exp://127.0.0.1:8081"]

app.add_middleware(
    CORSMiddleware, allow_origins=ALLOWED_ORIGINS, allow_methods=["*"], allow_headers=["*"], allow_credentials=True
)
app.add_middleware(SecurityHeadersMiddleware)
@app.middleware("http")
async def metrics_middleware(request, call_next):
    start=perf_counter()
    try:
        response=await call_next(request); record((perf_counter()-start)*1000,response.status_code>=500,request.method,request.url.path,response.status_code); return response
    except Exception:
        record((perf_counter()-start)*1000,True); raise

@app.get("/metrics", include_in_schema=False)
def metrics_endpoint(): return Response(prometheus(), media_type="text/plain; version=0.0.4")



@app.exception_handler(Exception)
async def generic_error_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled error on {request.url.path}: {exc}")
    return JSONResponse(status_code=500, content={"detail": "Something went wrong. Please try again.", "request_id": getattr(request.state, "request_id", "")})


@app.get("/")
def root(request: Request):
    accept = request.headers.get("accept", "")
    user_agent = request.headers.get("user-agent", "")
    is_browser = "text/html" in accept or ("Mozilla" in user_agent and "application/json" not in accept)
    if is_browser:
        html = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Lyceum Global Learning OS v23</title>
  <style>
    body { margin:0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #070a13; color: #f1f5f9; display: flex; align-items: center; justify-content: center; min-height: 100vh; }
    .box { max-width: 560px; padding: 40px; border-radius: 24px; background: rgba(15,23,42,0.92); border: 1px solid rgba(99,102,241,0.25); box-shadow: 0 25px 60px rgba(0,0,0,0.6); text-align: center; }
    h1 { margin: 0 0 10px; font-size: 26px; color: #fff; font-weight: 800; }
    p { color: #94a3b8; font-size: 14px; line-height: 1.6; margin: 0 0 20px; }
    .badge { display: inline-block; padding: 5px 14px; border-radius: 999px; background: rgba(99,102,241,0.2); border: 1px solid rgba(99,102,241,0.4); color: #a5b4fc; font-size: 11px; font-weight: 700; text-transform: uppercase; margin-bottom: 16px; letter-spacing: 0.05em; }
    .pill-deck { display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; margin-bottom: 24px; }
    .pill { font-size: 12px; background: rgba(255,255,255,0.06); padding: 5px 12px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.08); color: #cbd5e1; }
    .btn { display: inline-block; padding: 13px 26px; border-radius: 12px; background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%); color: #fff; text-decoration: none; font-weight: 700; font-size: 14px; margin: 6px; box-shadow: 0 4px 14px rgba(79,70,229,0.4); }
    .btn-ghost { background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.15); box-shadow: none; color: #e2e8f0; }
    .btn-ghost:hover { background: rgba(255,255,255,0.14); }
  </style>
</head>
<body>
  <div class="box">
    <div class="badge">LYCEUM GLOBAL LEARNING OS · BACKEND ACTIVE</div>
    <h1>Lyceum Global Learning OS v23</h1>
    <p>High-performance deterministic learning OS backend is operational with 23 international academic curricula, WebRTC live classrooms, and guest-safe multilingual AI tutoring.</p>
    <div class="pill-deck">
      <span class="pill">🌍 23 Global Boards</span>
      <span class="pill">🌐 13 Languages</span>
      <span class="pill">🎓 100% Free Access</span>
    </div>
    <div>
      <a href="http://localhost:3000" class="btn">Launch Web Application (Port 3000) →</a>
      <a href="/docs" class="btn btn-ghost">Interactive API Docs</a>
    </div>
  </div>
</body>
</html>"""
        return Response(content=html, media_type="text/html")
    return {
        "status": "Lyceum Global Learning OS backend is running",
        "platform": "Lyceum Global Learning OS",
        "web_app": "http://localhost:3000",
        "docs": "/docs",
        "version": settings.app_version or "23.0.0",
        "curricula_supported": 23,
        "languages_supported": 13,
        "access": "100% Free Universal Access"
    }

@app.get("/health/live", tags=["system"])
def health_live():
    return {"status": "ok", "service": "lyceum-global-learning-os-api"}

@app.get("/health/ready", tags=["system"])
def health_ready():
    try:
        database.health_check()
        if settings.require_redis:
            from redis import Redis
            with Redis.from_url(settings.redis_url, socket_timeout=2, socket_connect_timeout=2) as cache:
                if not cache.ping():
                    raise RuntimeError("Required cache unavailable")
        return {
            "status": "ready",
            "redis": "ok" if settings.require_redis else "optional",
            "revision": os.getenv("RENDER_GIT_COMMIT", "")[:12],
            "database": "ok",
            "database_mode": getattr(database, "DB_BACKEND_MODE", "unknown"),
            "environment": settings.environment,
            "version": settings.app_version,
        }
    except Exception as exc:
        logger.warning("Readiness check failed (%s)", type(exc).__name__)
        return JSONResponse(status_code=503, content={"status": "not_ready"})


# ---------------- Routers ----------------
# [V1]  auth, courses, quiz
from routers import school as school_router
app.include_router(school_router.router)
app.include_router(auth_router.router, tags=["auth"])
app.include_router(identity_auth.router, tags=["social-auth", "otp"])
app.include_router(identity.router, tags=["identity"])
app.include_router(home.router, tags=["home"])
app.include_router(study_tools.router, tags=["study-tools"])
app.include_router(entitlements.router, tags=["access", "premium"])
app.include_router(usage.router, tags=["learning-usage"])
app.include_router(voice.router)
app.include_router(voice_level7.router, tags=["voice-level7"])
app.include_router(multilingual_level8_router.router, tags=["multilingual-level8"])
app.include_router(multilingual_voice_router.router, tags=["multilingual-voice"])
app.include_router(assessment_level9.router, tags=["assessment-level9"])
app.include_router(agent_level10.router, tags=["agent-level10"])
app.include_router(personal_path.router)
app.include_router(study_rooms.router)
app.include_router(future_learning.router)
app.include_router(region.router)
app.include_router(globalization.router)
app.include_router(future_phase2.router)
app.include_router(future_phase3.router)
app.include_router(advanced.router, tags=["advanced-global"])
app.include_router(calls.router, tags=["calls"])
app.include_router(ai_brain.router, tags=["ai-brain"])
app.include_router(teacher_level11.router, tags=["teacher-level11"])
app.include_router(production_level12.router, tags=["production-level12"])
app.include_router(platform_gems.router, tags=["platform-final"])
app.include_router(learning_graph.router, tags=["learning-graph"])
app.include_router(universal_learning.router, tags=["universal-learning"])
app.include_router(nextgen_learning.router)
app.include_router(completion.router)
app.include_router(product_completion.router)
app.include_router(global_learning_os.router)
app.include_router(content_engine.router)
app.include_router(video_library.router)
app.include_router(app_info.router)
app.include_router(study_timer_oral.router)
app.include_router(exam_engine.router)
app.include_router(voice_help_agent.router)
app.include_router(visual_engine.router)
app.include_router(courses.router, tags=["courses"])
app.include_router(quiz.router, tags=["quiz"])
# [V2-V4] tutor, flashcards, adaptive practice/revision, gamification
app.include_router(tutor.router, tags=["tutor"])
app.include_router(flashcards.router, tags=["flashcards"])
app.include_router(practice.router, tags=["practice"])
app.include_router(gamification.router, tags=["gamification"])
# [V5-V6] multimodal + learning intelligence
app.include_router(vision.router, tags=["vision"])
app.include_router(vision_level6.router, tags=["vision-level6"])
app.include_router(intelligence.router, tags=["intelligence"])
# [V7-V9] recommendations/knowledge graph, learning paths, classroom
app.include_router(learning_intelligence.router, tags=["learning-intelligence"])
app.include_router(learning_paths_classroom.router, tags=["learning-paths-classroom"])
# [V10-V19] platform: exams, attendance, live classes, projects, career,
# certificates, research, settings, search, cockpit
app.include_router(platform.router, tags=["platform"] )
app.include_router(global_platform.router)
app.include_router(canonical.router)
app.include_router(curriculum.router)
app.include_router(standards.router)
app.include_router(ai_local.router)
app.include_router(ai_tutor_engine_router.router)
app.include_router(expert_brain_router.router)
app.include_router(coding_agent_router.router)
app.include_router(pedagogy_router.router)
app.include_router(verification_router.router)
app.include_router(multimodal_levelD_router.router)
app.include_router(personal_ai_router.router)
app.include_router(api_gateway_router.router)
app.include_router(truth_engine_router.router)
app.include_router(sandbox_router.router)
app.include_router(localization.router)
app.include_router(privacy_controls.router, tags=["privacy"])
app.include_router(monetization.router)
app.include_router(payments.router)
app.include_router(media_cdn.router, tags=["media-cdn"])

app.include_router(production.router, tags=["production-completion"])
app.include_router(phase1_phase2_hardening.router, tags=["production-hardening"])
app.include_router(phase345.router)
app.include_router(phase678.router)

app.include_router(phase91012.router, tags=["phase9-12"])

from routers import tier1_features
app.include_router(tier1_features.router, tags=['tier1-learning'])
from routers import tier23
from routers import runtime_bridges
app.include_router(tier23.router, tags=['tier2-tier3'])
app.include_router(camera_canvas.router, tags=['camera-interactive-canvas'])
app.include_router(reality_check.router, tags=['ai-reality-check'])
app.include_router(runtime_bridges.router, tags=['runtime-bridges'])

app.include_router(micro_goal_rewards.router, tags=['micro-goals'])
app.include_router(voice_visual_canvas.router, tags=['voice-visual-canvas'])
app.include_router(tier56.router, tags=['tier5-tier6'])

from routers import classroom_powerhouse
app.include_router(classroom_powerhouse.router)
from routers import school_extended
app.include_router(school_extended.router)
from routers import doubt_world
app.include_router(doubt_world.router)
from routers import academic_leagues
app.include_router(academic_leagues.router)
from routers import channels_social
app.include_router(channels_social.router)
from routers import blueprint_core
app.include_router(blueprint_core.router)
from routers import codex
app.include_router(codex.router)

@app.get("/health", tags=["system"])
def health_check():
    return {"status": "ok", "platform": "Lyceum Learning OS", "version": "v23"}
