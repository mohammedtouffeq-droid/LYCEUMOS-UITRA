from pathlib import Path

from lyceum_ai_engine.coding.agent import ProjectPlanner, Workspace, map_codebase, ast_validate, AutonomousCodingAgent

def test_planner_selects_python_api_stack():
    bp=ProjectPlanner("build a python fastapi backend with postgres").blueprint()
    assert bp.tech_stack["backend"] == "FastAPI"
    assert bp.tech_stack["database"] == "PostgreSQL"

def test_workspace_blocks_traversal(tmp_path):
    ws=Workspace(tmp_path / "w")
    try: ws.write("../evil.txt","x")
    except ValueError: pass
    else: raise AssertionError("traversal not blocked")

def test_python_ast_gate():
    assert ast_validate("python","def f():\n  return 1\n") == []
    assert ast_validate("python","def f(:\n")

def test_codebase_map(tmp_path):
    (tmp_path/"a.py").write_text("def hi():\n  return 1\n")
    result=map_codebase(tmp_path)
    assert any(n.get("name")=="hi" for n in result["nodes"])

def test_agent_build_and_test():
    res=AutonomousCodingAgent(2).create("build a Python calculator", generated_files={
        "src/main.py":"def add(a,b):\n    return a+b\n",
        "tests/test_main.py":"from src.main import add\ndef test_add():\n    assert add(2,2)==4\n"
    })
    assert res.success
    assert "run_test" in [s.step for s in res.steps]

def test_test_synth_and_ci():
    from lyceum_ai_engine.coding.agent import synthesize_python_tests, generate_ci
    t=synthesize_python_tests("def add(a,b):\n    return a+b\n")
    assert "test_add_smoke" in t
    assert "actions/checkout@v4" in generate_ci()
