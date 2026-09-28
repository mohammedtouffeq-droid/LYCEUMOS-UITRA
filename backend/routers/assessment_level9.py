from __future__ import annotations
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from deps import get_current_user
from services.assessment_level9 import *

router=APIRouter()
class AdaptiveRequest(BaseModel):
    theta: float=0.0; correct: bool=False
class BlueprintRequest(BaseModel):
    total: int=Field(20,ge=1,le=200); weights: dict[str,float]|None=None
class NumericalRequest(BaseModel):
    expected: float; given: float; tolerance: float|None=None; relative: bool=False
class GradeRequest(BaseModel):
    expected_steps:list[str]=Field(default_factory=list); submitted_steps:list[str]=Field(default_factory=list)
class RemedialRequest(BaseModel):
    weak_topics:list[dict]=Field(default_factory=list); count:int=5

@router.get('/api/assessment/level9/capabilities')
def capabilities(user=Depends(get_current_user)):
    return {'level':9,'adaptive_testing':'IRT-style deterministic theta updates','formats':sorted(QUESTION_TYPES),
            'semantic_step_grading':True,'question_mutation':True,'misconception_distractors':True,
            'syllabus_blueprinting':True,'remedial_homework':True}
@router.post('/api/assessment/level9/adaptive/next')
def adaptive(payload:AdaptiveRequest,user=Depends(get_current_user)):
    theta,diff=next_difficulty(payload.theta,payload.correct); return {'theta':theta,'next_difficulty':diff,'probability':irt_probability(theta)}
@router.post('/api/assessment/level9/blueprint')
def blueprint(payload:BlueprintRequest,user=Depends(get_current_user)):
    return {'total':payload.total,'blueprint':build_blueprint(payload.total,payload.weights)}
@router.post('/api/assessment/level9/numerical/grade')
def numerical(payload:NumericalRequest,user=Depends(get_current_user)):
    return numerical_check(payload.expected,payload.given,payload.tolerance,payload.relative)
@router.post('/api/assessment/level9/step-grade')
def step_grade(payload:GradeRequest,user=Depends(get_current_user)):
    return partial_math_grade(payload.expected_steps,payload.submitted_steps)
@router.post('/api/assessment/level9/remedial')
def remedial(payload:RemedialRequest,user=Depends(get_current_user)):
    return remedial_assignment(payload.weak_topics,payload.count)
