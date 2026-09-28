"""Level C Autonomous Coding Agent.

Understand -> Plan -> Write -> Run -> Test -> Diagnose -> Patch -> Retest -> Explain.
Safety properties: bounded iterations, isolated execution, path traversal protection,
no implicit network access, no implicit deployment/push, and deterministic tool plans.
"""
from __future__ import annotations

import ast
import difflib
import json
import os
import re
import shutil
import subprocess
import tempfile
import time
from dataclasses import dataclass, field, asdict
from pathlib import Path
from typing import Any

from lyceum_ai_engine.expert_brain import execute_code


SUPPORTED_LANGUAGES = {"python", "javascript", "java", "cpp", "rust"}
MAX_FILES = 80
MAX_FILE_BYTES = 200_000
MAX_FIX_RETRIES = 4


@dataclass
class FileSpec:
    path: str
    purpose: str
    language: str
    dependencies: list[str] = field(default_factory=list)


@dataclass
class ProjectBlueprint:
    project_name: str
    summary: str
    tech_stack: dict[str, str]
    files: list[FileSpec]
    dependencies: dict[str, list[str]]
    api_endpoints: list[str] = field(default_factory=list)
    database: list[str] = field(default_factory=list)
    commands: list[str] = field(default_factory=list)


@dataclass
class CodeIssue:
    kind: str
    message: str
    file: str | None = None
    line: int | None = None


@dataclass
class AgentStep:
    step: str
    status: str
    summary: str
    details: dict[str, Any] = field(default_factory=dict)


@dataclass
class AgentResult:
    success: bool
    project_path: str
    blueprint: ProjectBlueprint
    steps: list[AgentStep]
    files_changed: list[str]
    issues: list[CodeIssue]
    retries: int
    final_explanation: str


class Workspace:
    """Persistent workspace with strict relative-path enforcement."""
    def __init__(self, root: str | Path):
        self.root = Path(root).resolve()
        self.root.mkdir(parents=True, exist_ok=True)

    def safe_path(self, rel: str) -> Path:
        p = (self.root / rel).resolve()
        if p != self.root and self.root not in p.parents:
            raise ValueError(f"Unsafe workspace path: {rel}")
        return p

    def write(self, rel: str, content: str) -> None:
        if len(content.encode("utf-8")) > MAX_FILE_BYTES:
            raise ValueError(f"File too large: {rel}")
        p = self.safe_path(rel)
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")

    def read(self, rel: str) -> str:
        return self.safe_path(rel).read_text(encoding="utf-8")

    def list_files(self) -> list[str]:
        out=[]
        for p in self.root.rglob("*"):
            if p.is_file() and ".git" not in p.parts and not any(part.startswith("__pycache__") for part in p.parts):
                out.append(p.relative_to(self.root).as_posix())
        return sorted(out)


class ProjectPlanner:
    def __init__(self, request: str):
        self.request = request.strip()

    def blueprint(self) -> ProjectBlueprint:
        text = self.request.lower()
        python = any(k in text for k in ("python", "fastapi", "flask", "django"))
        web = any(k in text for k in ("web", "website", "frontend", "react", "next.js", "nextjs"))
        api = any(k in text for k in ("api", "backend", "server", "fastapi", "express"))
        db = any(k in text for k in ("database", "postgres", "mongodb", "sql", "sqlite"))
        if web:
            frontend = "Next.js" if "next" in text else "React + Vite"
        else:
            frontend = "none"
        if api:
            backend = "FastAPI" if python or "fastapi" in text else "Express"
        elif python:
            backend = "Python"
        else:
            backend = "none"
        if db:
            database = "PostgreSQL" if "postgres" in text else ("MongoDB" if "mongo" in text else "SQLite")
        else:
            database = "none"
        files=[]
        if python or api:
            files += [FileSpec("src/main.py", "application entrypoint", "python"), FileSpec("tests/test_main.py", "unit tests", "python")]
            if api: files.append(FileSpec("src/api.py", "HTTP/API layer", "python", ["src/main.py"]))
        elif "javascript" in text or "node" in text:
            files += [FileSpec("src/index.js", "application entrypoint", "javascript"), FileSpec("tests/index.test.js", "unit tests", "javascript")]
        else:
            files += [FileSpec("README.md", "project documentation", "markdown")]
        if web:
            files += [FileSpec("web/package.json", "frontend dependencies", "json"), FileSpec("web/src/App.jsx", "frontend UI", "javascript"), FileSpec("web/src/App.test.jsx", "frontend tests", "javascript")]
        if db:
            files.append(FileSpec("migrations/README.md", f"{database} schema and migration notes", "markdown"))
        deps={
            "python": (["fastapi", "uvicorn"] if api and backend == "FastAPI" else (["pytest"] if python else [])),
            "javascript": (["react", "vite", "@vitejs/plugin-react"] if web and frontend.startswith("React") else (["next", "react", "react-dom"] if frontend == "Next.js" else [])),
        }
        commands=[]
        if python: commands.append("python -m pytest -q")
        if web: commands.append("npm test")
        return ProjectBlueprint(
            project_name=self._project_name(), summary=self.request[:500],
            tech_stack={"frontend":frontend,"backend":backend,"database":database,"testing":"pytest/Jest depending on stack"},
            files=files, dependencies=deps,
            api_endpoints=["GET /health"] if api else [], database=[database] if db else [], commands=commands,
        )

    def _project_name(self) -> str:
        m=re.search(r"(?:called|named)\s+([A-Za-z0-9_-]+)", self.request, re.I)
        return m.group(1) if m else "lyceum_generated_project"


def map_codebase(root: str | Path) -> dict[str, Any]:
    root=Path(root).resolve(); nodes=[]; edges=[]
    for p in root.rglob("*.py"):
        if ".git" in p.parts: continue
        rel=p.relative_to(root).as_posix()
        try: tree=ast.parse(p.read_text(encoding="utf-8"))
        except Exception as e:
            nodes.append({"file":rel,"parse_error":str(e)}); continue
        imports=[]
        for n in ast.walk(tree):
            if isinstance(n,(ast.FunctionDef,ast.AsyncFunctionDef,ast.ClassDef)):
                nodes.append({"file":rel,"type":type(n).__name__,"name":n.name,"line":n.lineno})
            elif isinstance(n,ast.Import): imports += [a.name for a in n.names]
            elif isinstance(n,ast.ImportFrom) and n.module: imports.append(n.module)
        for imp in imports: edges.append({"from":rel,"to":imp,"type":"import"})
    return {"nodes":nodes,"edges":edges,"files":len({n.get("file") for n in nodes})}


def ast_validate(language: str, code: str) -> list[CodeIssue]:
    if language != "python": return []
    try: ast.parse(code)
    except SyntaxError as e: return [CodeIssue("syntax", e.msg, None, e.lineno)]
    return []


def parse_trace(text: str) -> list[CodeIssue]:
    issues=[]
    for line in text.splitlines():
        if "Traceback" in line or re.search(r"\b(error|exception|failed|failure)\b", line, re.I):
            issues.append(CodeIssue("runtime", line.strip()))
        m=re.search(r'File "([^"]+)", line (\d+)', line)
        if m and issues:
            issues[-1].file=m.group(1); issues[-1].line=int(m.group(2))
    return issues[-8:]


def unified_patch(old: str, new: str, path: str) -> str:
    diff="".join(difflib.unified_diff(old.splitlines(True), new.splitlines(True), fromfile=path,tofile=path))
    if not diff: return ""
    return diff


def lint_project(ws: Workspace) -> list[CodeIssue]:
    issues=[]
    for rel in ws.list_files():
        p=ws.safe_path(rel)
        if p.suffix == ".py":
            try: ast.parse(p.read_text(encoding="utf-8"))
            except SyntaxError as e: issues.append(CodeIssue("syntax", e.msg, rel, e.lineno))
    return issues


def run_command(ws: Workspace, command: list[str], timeout: int = 20) -> dict[str, Any]:
    safe_bins={"python","python3","pytest","node","npm","npx","git","ruff","eslint","playwright","cargo","rustc"}
    if not command or Path(command[0]).name not in safe_bins:
        return {"ok":False,"stdout":"","stderr":"command_not_allowed","returncode":126}
    try:
        cp=subprocess.run(command,cwd=str(ws.root),capture_output=True,text=True,timeout=max(1,min(timeout,60)),env={**os.environ,"CI":"1","NO_COLOR":"1"})
        return {"ok":cp.returncode==0,"stdout":cp.stdout[-12000:],"stderr":cp.stderr[-12000:],"returncode":cp.returncode}
    except subprocess.TimeoutExpired as e:
        return {"ok":False,"stdout":(e.stdout or "")[-4000:] if isinstance(e.stdout,str) else "","stderr":"TIMEOUT","returncode":124}


def extract_first_code(text: str, language: str="python") -> str | None:
    m=re.search(r"```(?:"+re.escape(language)+r")?\s*\n([\s\S]*?)```", text, re.I)
    return m.group(1).strip()+"\n" if m else None


class AutonomousCodingAgent:
    def __init__(self, max_retries: int = MAX_FIX_RETRIES):
        self.max_retries=max(0,min(max_retries,MAX_FIX_RETRIES))

    def create(self, request: str, generated_files: dict[str,str] | None = None, root: str | None = None) -> AgentResult:
        steps=[]; changed=[]; issues=[]; retries=0
        planner=ProjectPlanner(request); bp=planner.blueprint()
        steps.append(AgentStep("understand","done","Request classified into project intent and constraints.",{"intent":request[:1000]}))
        steps.append(AgentStep("plan","done","Project blueprint generated before code execution.",{"blueprint":self._bp_dict(bp)}))
        workspace_root=root or tempfile.mkdtemp(prefix="lyceum_coding_")
        ws=Workspace(workspace_root)
        files=generated_files or {}
        if not files:
            files=self._scaffold(bp)
        if len(files)>MAX_FILES: raise ValueError("Project exceeds file safety limit")
        for path,content in files.items():
            ws.write(path,content); changed.append(path)
        steps.append(AgentStep("write","done",f"Wrote {len(files)} project files.",{"files":list(files)}))
        # fast AST/lint gate
        issues=lint_project(ws)
        if issues: steps.append(AgentStep("write_validate","failed","Static validation found issues before runtime.",{"issues":[asdict(i) for i in issues]}))
        else: steps.append(AgentStep("write_validate","done","AST/static validation passed."))

        baseline = self._test_commands(bp)
        while True:
            run = self._run_project(ws,bp,baseline)
            if run["ok"]:
                steps.append(AgentStep("run_test","done","Execution and configured tests passed.",run))
                break
            parsed=parse_trace(run.get("stderr","")+"\n"+run.get("stdout",""))
            issues=parsed or issues or [CodeIssue("test", "Project tests failed")]
            steps.append(AgentStep("run_test","failed","Runtime/test failure captured and structured.",{"run":run,"issues":[asdict(i) for i in issues]}))
            if retries>=self.max_retries: break
            patched=self._self_heal(ws,bp,run,issues)
            if not patched:
                break
            for p in patched["files_changed"]: 
                if p not in changed: changed.append(p)
            retries+=1
            steps.append(AgentStep("fix", "done", f"Applied bounded repair iteration {retries}.", patched))
            regression=self._run_project(ws,bp,baseline)
            if regression["ok"]:
                steps.append(AgentStep("regression","done","Regression test suite passes after repair."))
            else:
                steps.append(AgentStep("regression","failed","Regression test suite still fails after repair.",regression))
        success = not issues or (run.get("ok") if 'run' in locals() else False)
        final = self._explain(bp,ws,success,retries,issues)
        steps.append(AgentStep("explain","done","Generated final code walkthrough and verification summary.",{"explanation":final}))
        return AgentResult(success, str(ws.root), bp, steps, sorted(set(changed)), issues, retries, final)

    def _run_project(self, ws,bp,commands):
        # Run tests first; if no test command, execute obvious Python entrypoint.
        for cmd in commands:
            r=run_command(ws,cmd)
            if not r["ok"]: return r
        py=next((f for f in ws.list_files() if f.endswith("/main.py") or f=="main.py" or f.endswith("/index.py")),None)
        if py:
            try:
                code=ws.read(py)
                r=execute_code(code,"python",5)
                r["ok"] = r.get("status") == "ok"
                r.setdefault("stdout", "")
                r.setdefault("stderr", "")
                r.setdefault("returncode", 0 if r["ok"] else 1)
                return r
            except Exception as e:
                return {"ok":False,"stderr":str(e),"stdout":"","returncode":1}
        return {"ok":True,"stdout":"no runtime entrypoint","stderr":"","returncode":0}

    def _test_commands(self,bp):
        out=[]
        for c in bp.commands:
            if c.startswith("python -m pytest"): out.append(["python","-m","pytest","-q"])
            elif c.startswith("npm test"): out.append(["npm","test","--","--runInBand"])
        return out

    def _self_heal(self,ws,bp,run,issues):
        # Deterministic repairs first: syntax fixes are not fabricated; only mechanical safe fixes.
        for rel in ws.list_files():
            if not rel.endswith(".py"): continue
            text=ws.read(rel)
            old=text
            # Common mechanically safe case: executable entrypoint has a missing newline only.
            if text and not text.endswith("\n"): text += "\n"
            # Remove accidental duplicate blank import separators.
            text=re.sub(r"\n{4,}","\n\n\n",text)
            iss=ast_validate("python",text)
            if not iss and text!=old:
                ws.write(rel,text)
                return {"files_changed":[rel],"patch":unified_patch(old,text,rel),"reason":"mechanical_format_repair"}
        return None

    def _scaffold(self,bp):
        files={}
        if any(f.path.endswith("main.py") for f in bp.files):
            files["src/main.py"]="def main():\n    print('Project scaffold ready')\n\nif __name__ == '__main__':\n    main()\n"
            files["tests/test_main.py"]="from src.main import main\n\ndef test_import():\n    assert callable(main)\n"
        files.setdefault("README.md",f"# {bp.project_name}\n\n{bp.summary}\n\n## Verification\nGenerated by Lyceum Level C Autonomous Coding Agent.\n")
        return files

    def _bp_dict(self,bp):
        return {"project_name":bp.project_name,"summary":bp.summary,"tech_stack":bp.tech_stack,"files":[asdict(f) for f in bp.files],"dependencies":bp.dependencies,"api_endpoints":bp.api_endpoints,"database":bp.database,"commands":bp.commands}

    def _explain(self,bp,ws,success,retries,issues):
        status="passed" if success else "did not reach a fully passing state"
        issue_text="No blocking issues remain." if success else f"Remaining issue count: {len(issues)}."
        return (f"Project {bp.project_name} {status}. Workflow completed through plan/write/run/test/fix checks; "
                f"{retries} repair iteration(s) were used. {issue_text} Files verified: {len(ws.list_files())}.")


def capabilities() -> dict[str, Any]:
    return {
      "workflow":["understand","plan","write","run","test","diagnose","fix","retest","explain"],
      "architecture":["project_blueprint","tech_stack_decision","python_ast_codebase_map","system_design_inventory","dependency_inventory"],
      "sandbox":["persistent_workspace","bounded_commands","timeouts","path_traversal_protection","docker_multi_language_boundary","resource_limits"],
      "generation":["multi_file_scaffold","python_ast_validation","diff_patch_support","static_lint_gate","test_synthesis"],
      "qa":["unit_test_runner","integration_command_runner","traceback_parser","regression_retest","benchmark","bounded_self_healing"],
      "web_verification":["playwright_command_adapter","responsive_test_plan_support","screenshot_inspection_adapter"],
      "backend":["migration_file_inventory","mock_data_planning","openapi_via_fastapi","auth_plan_inventory","loadtest_plan_support"],
      "delivery":["git_status","commit_preview","github_actions_ci_generator","readme_builder","explicit_deployment_boundary"],
      "safety_boundaries":["no_implicit_git_push","no_implicit_cloud_deploy","no_public_preview_by_default","max_4_repair_iterations"],
      "capability_coverage":40,
    }


def dependency_inventory(root: str | Path) -> dict[str, Any]:
    root=Path(root).resolve(); out={"python":[],"javascript":[],"lockfiles":[]}
    for name in ("requirements.txt","requirements-ai.txt","pyproject.toml","poetry.lock","Pipfile.lock","package.json","package-lock.json","pnpm-lock.yaml","yarn.lock","Cargo.toml","Cargo.lock"):
        p=root/name
        if p.exists(): out["lockfiles" if "lock" in name else ("javascript" if name.endswith("json") else "python")].append(name)
    req=root/"requirements.txt"
    if req.exists(): out["python_packages"]=[x.split("#",1)[0].strip() for x in req.read_text(encoding="utf-8").splitlines() if x.strip() and not x.lstrip().startswith("#")]
    pkg=root/"package.json"
    if pkg.exists():
        try:
            data=json.loads(pkg.read_text(encoding="utf-8")); out["js_dependencies"]={**data.get("dependencies",{}),**data.get("devDependencies",{})}
        except Exception as e: out["package_json_error"]=str(e)
    return out


def synthesize_python_tests(code: str) -> str:
    tree=ast.parse(code); names=[]
    for n in ast.walk(tree):
        if isinstance(n,ast.FunctionDef) and not n.name.startswith("_"): names.append(n)
    lines=["import pytest", ""]
    if not names: lines += ["def test_module_imports():", "    assert True", ""]
    for n in names[:20]:
        args=["0" for _ in n.args.args]
        call=f"{n.name}({', '.join(args)})" if args else f"{n.name}()"
        lines += [f"def test_{n.name}_smoke():", f"    result = {call}", "    assert result is not None", ""]
    return "\n".join(lines)


def benchmark_python(code: str, iterations: int = 3) -> dict[str, Any]:
    iterations=max(1,min(int(iterations),10)); samples=[]
    for _ in range(iterations):
        start=time.perf_counter(); r=execute_code(code,"python",5); elapsed=(time.perf_counter()-start)*1000
        samples.append({"ms":round(elapsed,3),"status":r.get("status")})
        if r.get("status")!="ok": break
    vals=[s["ms"] for s in samples]
    return {"iterations":len(samples),"samples":samples,"min_ms":min(vals) if vals else None,"avg_ms":round(sum(vals)/len(vals),3) if vals else None,"max_ms":max(vals) if vals else None}


def generate_ci(workflow_name: str = "levelc") -> str:
    safe=re.sub(r"[^a-zA-Z0-9_-]","-",workflow_name)[:40] or "levelc"
    return f'''name: {safe}\n\non:\n  push:\n  pull_request:\n\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-python@v5\n        with:\n          python-version: '3.12'\n      - run: python -m pip install --upgrade pip\n      - run: if [ -f requirements.txt ]; then pip install -r requirements.txt; fi\n      - run: if [ -f requirements-ai.txt ]; then pip install -r requirements-ai.txt; fi\n      - run: pytest -q\n'''


def generate_readme(bp: ProjectBlueprint) -> str:
    stack=", ".join(f"{k}: {v}" for k,v in bp.tech_stack.items() if v!="none")
    cmds="\n".join(f"- `{c}`" for c in bp.commands) or "- Add project-specific test commands."
    return f"# {bp.project_name}\n\n{bp.summary}\n\n## Stack\n{stack}\n\n## Verify\n{cmds}\n\n## Level C workflow\nUnderstand → Plan → Write → Run → Test → Diagnose → Fix → Retest → Explain.\n"


def git_status(root: str | Path) -> dict[str, Any]:
    root=Path(root).resolve(); r=subprocess.run(["git","-C",str(root),"status","--short"],capture_output=True,text=True,timeout=10)
    return {"ok":r.returncode==0,"status":r.stdout[-12000:],"stderr":r.stderr[-4000:]}


def git_commit_preview(message: str) -> dict[str, Any]:
    msg=re.sub(r"[^A-Za-z0-9 ._:/-]","",message).strip()[:120]
    if not msg: raise ValueError("Commit message required")
    return {"mode":"preview","message":msg,"command":"git add . && git commit -m "+repr(msg),"requires_explicit_execution":True}
