from fastapi import APIRouter, Depends, UploadFile, File
from pydantic import BaseModel, Field
from deps import require_roles
from services.teacher_level11 import *
router=APIRouter()
class LectureReq(BaseModel): topic:str; duration:int=45; level:str='mixed'
class BatchReq(BaseModel): papers:list[dict]=Field(default_factory=list,max_length=500); rubric:dict[str,float]|None=None
class RiskReq(BaseModel): students:list[dict]=Field(default_factory=list)
class WorksheetReq(BaseModel): topic:str
class PTMReq(BaseModel): student:dict
@router.get('/api/teacher/level11/capabilities')
def caps(user=Depends(require_roles("teacher", "institution_admin", "platform_admin"))): return {'level':11,'lecture_copilot':True,'batch_grading':True,'risk_alerts':True,'differentiated_homework':True,'ptm_reports':True}
@router.post('/api/teacher/level11/lecture-plan')
def plan(p:LectureReq,user=Depends(require_roles("teacher", "institution_admin", "platform_admin"))): return lecture_plan(p.topic,p.duration,p.level)
@router.post('/api/teacher/level11/batch-grade')
def grade(p:BatchReq,user=Depends(require_roles("teacher", "institution_admin", "platform_admin"))): return batch_grade(p.papers,p.rubric)
@router.post('/api/teacher/level11/risk-alerts')
def risks(p:RiskReq,user=Depends(require_roles("teacher", "institution_admin", "platform_admin"))): return {'alerts':risk_alerts(p.students)}
@router.post('/api/teacher/level11/worksheets')
def worksheets(p:WorksheetReq,user=Depends(require_roles("teacher", "institution_admin", "platform_admin"))): return differentiated_sets(p.topic)
@router.post('/api/teacher/level11/ptm-summary')
def ptm(p:PTMReq,user=Depends(require_roles("teacher", "institution_admin", "platform_admin"))): return ptm_summary(p.student)
