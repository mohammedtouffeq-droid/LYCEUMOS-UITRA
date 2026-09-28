import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from lyceum_ai_engine.multimodal.router import decide_visual_route
from lyceum_ai_engine.multimodal.generation import render_svg_diagram, generate_visual


def test_generation_is_suppressed_for_normal_chat():
    d = decide_visual_route("Explain photosynthesis in simple words")
    assert d.route == "none"
    assert d.generation_suppressed


def test_notebook_routes_to_vision():
    d = decide_visual_route("Meri notebook dekho, galti kaha hai?", has_image=True)
    assert d.route == "vision"
    assert d.generation_suppressed


def test_labelled_diagram_prefers_svg():
    d = decide_visual_route("Create a labelled photosynthesis diagram")
    assert d.route == "diagram_svg"


def test_svg_renderer_is_interactive_and_multilingual():
    r = render_svg_diagram("sunlight -> water -> oxygen", language="hi")
    assert r["ok"] and r["interactive"] and "सूर्य प्रकाश" in r["svg"]


def test_unconfigured_generation_is_transparent():
    r = generate_visual("Create an educational microscope illustration", provider="openai")
    assert isinstance(r, dict)
    assert r.get("ok") is False
    assert r.get("fallback") == "svg_or_text" or "NOT_CONFIGURED" in str(r.get("error"))


def test_generation_provider_registry_is_abstracted():
    from lyceum_ai_engine.multimodal.generation import provider_registry
    assert "openai" in provider_registry()

def test_level_d_router_surface_imports():
    from lyceum_ai_engine.routers.multimodal_levelD import router
    paths = {r.path for r in router.routes}
    assert "/api/ai-vision/edit" in paths
    assert "/api/ai-vision/image-to-code" in paths
