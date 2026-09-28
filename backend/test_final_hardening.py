from pathlib import Path
import ast
import json
import inspect

ROOT = Path(__file__).resolve().parents[1]


def test_web_project_has_strict_type_config():
    p = ROOT / "apps" / "web" / "tsconfig.json"
    data = json.loads(p.read_text())
    assert data["compilerOptions"]["strict"] is True
    assert data["compilerOptions"]["noEmit"] is True
    assert data["compilerOptions"]["moduleResolution"] == "bundler"


def test_web_build_scripts_present():
    data = json.loads((ROOT / "apps" / "web" / "package.json").read_text())
    for name in ("syntax-check", "typecheck", "build", "verify"):
        assert name in data["scripts"]
    assert data["packageManager"].startswith("npm@")


def test_mobile_typecheck_present():
    data = json.loads((ROOT / "apps" / "mobile" / "package.json").read_text())
    assert "typecheck" in data["scripts"]
    assert (ROOT / "apps" / "mobile" / "tsconfig.json").exists()


def test_apple_callback_accepts_form_post_fields():
    from routers.identity_auth import oauth_callback
    sig = inspect.signature(oauth_callback)
    assert "form_code" in sig.parameters
    assert "form_state" in sig.parameters


def test_no_duplicate_function_names_in_database_package():
    """Guards against the exact bug this generalizes: `database.py` used to
    be one file, and a name defined twice at module level silently loses
    the first definition with no error. That's how `start_learning_session`
    was originally guarded (see git history) -- this version checks every
    module in the now-split `database/` package instead of one file, and
    checks *all* top-level function names, not just one.

    NOTE: `list_flashcards` intentionally is NOT covered by this check.
    lms_core.py's note-scoped version was renamed to
    `_legacy_list_flashcards_by_note` during the Sept 2026 database.py
    split specifically because it was already shadowed/dead code in the
    original file -- see database/lms_core.py and REFACTOR_NOTES.md for
    why, and note that routers/flashcards.py likely needs a look as a
    result.
    """
    db_pkg = ROOT / "backend" / "database"
    names = []
    for py_file in sorted(db_pkg.glob("*.py")):
        if py_file.name == "__init__.py":
            continue
        tree = ast.parse(py_file.read_text(encoding="utf-8"))
        names.extend(
            n.name for n in ast.walk(tree)
            if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef))
        )
    seen_once = set()
    dupes = set()
    for name in names:
        (dupes if name in seen_once else seen_once).add(name)
    assert dupes == set(), f"duplicate top-level function name(s) across database/ package: {dupes}"


def test_no_release_temp_artifacts():
    bad = []
    for p in ROOT.rglob("*"):
        if not p.is_file() or "__pycache__" in p.parts or "node_modules" in p.parts:
            continue
        if p.name.endswith((".tmp", ".bak", "~")) or p.suffix in {".pyc", ".pyo"}:
            bad.append(str(p.relative_to(ROOT)))
    assert bad == []


def test_no_route_path_method_collisions():
    from main import app
    pairs = [
        (r.path, tuple(sorted(getattr(r, "methods", []) or [])))
        for r in app.routes
        if hasattr(r, "path")
    ]
    assert len(pairs) == len(set(pairs))


def test_production_config_requires_strong_secret_and_redis():
    from core.config import Settings
    s = Settings(environment="production", allowed_origins=("https://example.com",), redis_url="redis://localhost:6379")
    assert s.validate("x" * 64) == []
    bad = Settings(environment="production", allowed_origins=("*",), redis_url="")
    errors = bad.validate("short")
    assert any("JWT_SECRET" in e for e in errors)
    assert any("REDIS_URL" in e for e in errors)
    assert any("Wildcard CORS" in e for e in errors)


def test_container_migration_is_separate_from_api_startup():
    dockerfile = (ROOT / "backend" / "Dockerfile").read_text()
    compose = (ROOT / "docker-compose.yml").read_text()
    assert 'alembic upgrade head' not in dockerfile
    assert 'migrate:' in compose and 'service_completed_successfully' in compose
    assert 'USER 10001:10001' in dockerfile

def test_k8s_migration_job_exists():
    p = ROOT / "infrastructure" / "kubernetes" / "migration-job.yaml"
    text = p.read_text()
    assert 'kind: Job' in text and 'alembic' in text and 'upgrade' in text


def test_web_api_does_not_read_local_storage_for_auth_tokens():
    text = (ROOT / "apps" / "web" / "lib" / "api.ts").read_text()
    assert "localStorage.getItem('educore_token')" not in text
    assert 'X-Lyceum-Client' in text

def test_mobile_uses_secure_store_for_tokens():
    api_text = (ROOT / "apps" / "mobile" / "src" / "lib" / "api.ts").read_text()
    login_text = (ROOT / "apps" / "mobile" / "src" / "screens" / "LoginScreen.tsx").read_text()
    assert "expo-secure-store" in api_text and "expo-secure-store" in login_text
    assert "getItemAsync" in api_text and "setItemAsync" in login_text

def test_otp_web_does_not_return_bearer_token():
    text = (ROOT / "backend" / "routers" / "identity_auth.py").read_text()
    assert 'X-Lyceum-Client' in text and 'if is_mobile:' in text


def test_security_headers_sanitize_request_id_and_enable_hsts():
    import asyncio
    from core.security import SecurityHeadersMiddleware
    from starlette.requests import Request

    async def call_next(request):
        from starlette.responses import PlainTextResponse
        return PlainTextResponse("ok")

    async def run():
        middleware=SecurityHeadersMiddleware(app=None)
        bad_scope={"type":"http","method":"GET","path":"/health/live","scheme":"https","headers":[(b"x-request-id",b"bad\r\nvalue")],"client":("127.0.0.1",1),"server":("test",443),"query_string":b""}
        response=await middleware.dispatch(Request(bad_scope),call_next)
        assert response.headers["X-Request-ID"] != "bad\r\nvalue"
        assert "max-age=31536000" in response.headers["Strict-Transport-Security"]
    asyncio.run(run())
