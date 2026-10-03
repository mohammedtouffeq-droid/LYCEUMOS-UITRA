from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parent
if str(ROOT) not in sys.path: sys.path.insert(0,str(ROOT))


def test_routes_core_examples():
    from lyceum_ai_engine.expert_brain import route
    assert route("2+2").route == "simple_math"
    assert route("solve this difficult calculus derivative and integral").route == "advanced_math"
    assert route("debug my Python bug and explain the error").route == "coding"
    assert route("explain this chapter from my textbook").route == "rag_tutor"
    assert route("make a flowchart of photosynthesis").route == "diagram"
    assert route("create study notes as a PDF").route == "pdf_notes"
    assert route("look at this homework photo", has_image=True).route == "vision"


def test_router_is_deterministic_first_and_measures_latency():
    from lyceum_ai_engine.expert_brain import route
    d=route("explain Newton's second law")
    assert d.router_backend == "deterministic"
    assert d.router_ms >= 0
    assert d.fallback


def test_specialized_model_roles_are_configurable(monkeypatch):
    from lyceum_ai_engine.expert_brain import route, model_for
    monkeypatch.setenv("AI_REASONING_MODEL","qwen-reasoner")
    assert model_for(route("solve a difficult calculus integral")) == "qwen-reasoner"
    monkeypatch.setenv("AI_CODING_MODEL","coder")
    assert model_for(route("debug this Python code")) == "coder"


def test_math_tool_uses_verification_engine():
    from lyceum_ai_engine.expert_brain import safe_math
    result=safe_math("2 + 3*4")
    assert result["ok"] and result["value"] == "14"


def test_diagram_generator_is_real_mermaid_source():
    from lyceum_ai_engine.expert_brain import make_mermaid
    out=make_mermaid("Problem -> Formula -> Example -> Check")
    assert out.startswith("flowchart TD") and "-- >" not in out and "-->" in out


def test_image_generation_never_fakes_success_without_key(monkeypatch):
    from lyceum_ai_engine.expert_brain import generate_image
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    result=generate_image("educational water cycle diagram")
    assert result["ok"] is False and result["error"] == "IMAGE_GENERATION_NOT_CONFIGURED"


def test_expert_router_api_registers_routes():
    from lyceum_ai_engine.routers.expert_brain import router
    paths={r.path for r in router.routes}
    assert "/api/ai-brain/route" in paths
    assert "/api/ai-brain/math/verify" in paths
    assert "/api/ai-brain/code/execute" in paths
    assert "/api/ai-brain/diagram" in paths
    assert "/api/ai-brain/image" in paths
    assert "/api/ai-brain/pdf" in paths


def test_universal_sandbox_image_contains_languages():
    dockerfile=(ROOT.parent/"infrastructure"/"sandbox"/"Dockerfile").read_text(encoding="utf-8")
    runner=(ROOT.parent/"infrastructure"/"sandbox"/"runner.py").read_text(encoding="utf-8")
    for token in ["nodejs","g++","openjdk-17-jre-headless"]: assert token in dockerfile
    for token in ["main.js","Main.java","main.cpp"]: assert token in runner


def test_tutor_chat_is_wired_to_expert_brain():
    text=(ROOT/"lyceum_ai_engine"/"routers"/"tutor_chat.py").read_text(encoding="utf-8")
    assert "expert_route(payload.question)" in text
    assert "expert_model_for(expert_decision)" in text
    assert "EXPERT BRAIN ROUTE" in text
    assert "_coding_verify_and_repair" in text


def test_ai_dependencies_include_sympy():
    text=(ROOT/"requirements-ai.txt").read_text(encoding="utf-8")
    assert "sympy" in text

def test_math_preflight_produces_verified_symbolic_result():
    from lyceum_ai_engine.expert_brain import route, math_preflight
    d=route("differentiate x^2 + 3*x")
    out=math_preflight("differentiate x^2 + 3*x", d)
    assert out and out["tool"] == "sympy" and "2*x" in out["verified_result"]
