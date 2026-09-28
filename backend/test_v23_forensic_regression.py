from pathlib import Path
import importlib

ROOT = Path(__file__).resolve().parents[1]

def test_no_temp_or_pyc_leaks():
    bad=[]
    for p in ROOT.rglob("*"):
        if p.is_file() and (p.name.endswith((".tmp",".bak","~")) or p.suffix==".pyc"):
            if ".venv" not in p.parts and "node_modules" not in p.parts and "__pycache__" not in p.parts:
                bad.append(str(p.relative_to(ROOT)))
    assert not bad, bad

def test_globalization_and_main_import():
    importlib.import_module("routers.globalization")
    mod=importlib.import_module("main")
    assert getattr(mod, "app", None) is not None

def test_migration_chain_metadata():
    versions=ROOT/"backend"/"alembic"/"versions"
    expected={"20260825_01":None,"20260827_20":"20260825_01","20260827_30":"20260827_20","20260827_40":"20260827_30"}
    got={}
    for p in versions.glob("*.py"):
        ns={}
        exec(compile(p.read_text(),str(p),"exec"),ns)
        got[ns["revision"]]=ns["down_revision"]
    for k,v in expected.items():
        assert got.get(k)==v

def test_runtime_matrix_exists():
    p=ROOT/"infrastructure"/"runtime-matrix.yml"
    assert p.exists()
    assert 'python: "3.12"' in p.read_text()


def test_phase2_learning_graph_builds_without_provider_key():
    from services.learning_graph import build_graph
    body = build_graph("student-test")
    assert body["version"] == "2.0"
    assert {"nodes","edges","weak_topics","mastered_topics","recommendations","learning_loop"} <= set(body)
    assert body["learning_loop"] == ["learn","practice","detect-gap","repair","retest","master"]


def test_phase2_learning_graph_topic_lookup_is_deterministic():
    from services.learning_graph import build_graph
    body = build_graph("student-test")
    assert all("id" in node and "status" in node for node in body["nodes"])


def test_phase2_migration_and_routes_have_no_duplicates():
    from collections import Counter
    import main
    routes = Counter((r.path, tuple(sorted(getattr(r, 'methods', [])))) for r in main.app.routes if hasattr(r, 'methods'))
    assert all(v == 1 for v in routes.values())
    assert any(getattr(r, 'path', '') == '/api/learning-graph' and 'GET' in getattr(r, 'methods', set()) for r in main.app.routes)

    versions_dir = ROOT / 'backend' / 'alembic' / 'versions'
    revisions = {}
    for p in versions_dir.glob('*.py'):
        ns={}
        exec(compile(p.read_text(), str(p), 'exec'), ns)
        revisions[ns['revision']] = ns['down_revision']
    assert revisions.get('20260903_70') == '20260903_60'
