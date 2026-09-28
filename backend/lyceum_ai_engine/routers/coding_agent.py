"""Level C Autonomous Coding Agent HTTP API."""
from __future__ import annotations
from typing import Any
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from deps import get_current_user
from lyceum_ai_engine.coding.agent import AutonomousCodingAgent, capabilities, map_codebase

router=APIRouter(prefix="/api/ai-coding", tags=["ai-coding-level-c"])

class BuildRequest(BaseModel):
    request:str=Field(min_length=3,max_length=12000)
    generated_files:dict[str,str]|None=None
    max_retries:int=Field(default=3,ge=0,le=4)

class MapRequest(BaseModel):
    root:str=Field(min_length=1,max_length=500)

@router.post("/build")
def build(payload:BuildRequest,user=Depends(get_current_user)):
    try:
        result=AutonomousCodingAgent(payload.max_retries).create(payload.request,payload.generated_files)
        return {
            "success":result.success,"project_path":result.project_path,
            "blueprint":result.blueprint.__dict__ | {"files":[f.__dict__ for f in result.blueprint.files]},
            "steps":[s.__dict__ for s in result.steps],"files_changed":result.files_changed,
            "issues":[i.__dict__ for i in result.issues],"retries":result.retries,
            "final_explanation":result.final_explanation,
        }
    except Exception as exc:
        raise HTTPException(400,detail=str(exc)) from exc

@router.post("/map")
def codebase_map(payload:MapRequest,user=Depends(get_current_user)):
    try:return map_codebase(payload.root)
    except Exception as exc: raise HTTPException(400,detail=str(exc)) from exc

@router.get("/capabilities")
def coding_capabilities(user=Depends(get_current_user)):
    return capabilities()

@router.get("/health")
def health(user=Depends(get_current_user)):
    return {"level":"C","status":"ready","workflow":["understand","plan","write","run","test","diagnose","fix","retest","explain"]}

@router.post("/analyze")
def analyze(payload:MapRequest,user=Depends(get_current_user)):
    from lyceum_ai_engine.coding.agent import dependency_inventory
    try:
        return {"codebase":map_codebase(payload.root),"dependencies":dependency_inventory(payload.root)}
    except Exception as exc: raise HTTPException(400,detail=str(exc)) from exc

class CodeTextRequest(BaseModel):
    code:str=Field(min_length=1,max_length=100000)
    iterations:int=Field(default=3,ge=1,le=10)

@router.post("/tests/synthesize")
def synthesize(payload:CodeTextRequest,user=Depends(get_current_user)):
    from lyceum_ai_engine.coding.agent import synthesize_python_tests
    try:return {"language":"python","tests":synthesize_python_tests(payload.code)}
    except Exception as exc: raise HTTPException(400,detail=str(exc)) from exc

@router.post("/benchmark")
def benchmark(payload:CodeTextRequest,user=Depends(get_current_user)):
    from lyceum_ai_engine.coding.agent import benchmark_python
    try:return benchmark_python(payload.code,payload.iterations)
    except Exception as exc: raise HTTPException(400,detail=str(exc)) from exc

@router.get("/ci")
def ci(user=Depends(get_current_user)):
    from lyceum_ai_engine.coding.agent import generate_ci
    return {"path":".github/workflows/levelc.yml","content":generate_ci()}

class ReadmeRequest(BaseModel):
    request:str=Field(min_length=3,max_length=12000)

@router.post("/readme")
def readme(payload:ReadmeRequest,user=Depends(get_current_user)):
    from lyceum_ai_engine.coding.agent import ProjectPlanner,generate_readme
    return {"content":generate_readme(ProjectPlanner(payload.request).blueprint())}

@router.post("/git/status")
def git_status_route(payload:MapRequest,user=Depends(get_current_user)):
    from lyceum_ai_engine.coding.agent import git_status
    try:return git_status(payload.root)
    except Exception as exc: raise HTTPException(400,detail=str(exc)) from exc

class CommitRequest(BaseModel):
    message:str=Field(min_length=3,max_length=120)

@router.post("/git/commit-preview")
def commit_preview(payload:CommitRequest,user=Depends(get_current_user)):
    from lyceum_ai_engine.coding.agent import git_commit_preview
    return git_commit_preview(payload.message)
