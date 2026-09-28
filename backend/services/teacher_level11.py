"""Level 11 teacher/educator workflows.
Deterministic orchestration layer with provider-neutral AI hooks."""
from __future__ import annotations
from dataclasses import dataclass, asdict
from typing import Any
import re, hashlib, json

@dataclass
class LecturePlan:
    duration_minutes:int
    recap_minutes:int=5
    core_minutes:int=20
    activity_minutes:int=10
    qa_minutes:int=10
    objective:str=""
    activities:list[str]|None=None
    worksheet:list[dict[str,Any]]|None=None


def lecture_plan(topic:str,duration:int=45,level:str="mixed") -> dict[str,Any]:
    duration=max(20,int(duration)); recap=round(duration*0.11); activity=round(duration*0.22); qa=round(duration*0.22); core=duration-recap-activity-qa
    worksheets=[
        {"difficulty":"support","prompt":f"Define {topic} in your own words and name one example."},
        {"difficulty":"core","prompt":f"Solve one representative {topic} problem and show the steps."},
        {"difficulty":"stretch","prompt":f"Explain a common misconception about {topic} and correct it."},
    ]
    return asdict(LecturePlan(duration,recap,core,activity,qa,topic,[f"Think-pair-share: {topic}",f"Mini whiteboard challenge: {topic}"],worksheets))


def grade_paper(text:str,rubric:dict[str,float]|None=None)->dict[str,Any]:
    rubric=rubric or {"method":0.4,"correctness":0.4,"clarity":0.2}
    lines=[x.strip() for x in (text or '').splitlines() if x.strip()]
    step_scores=[]
    for i,line in enumerate(lines,1):
        has_math=bool(re.search(r"[=+\-*/^]|\\frac|\\sqrt",line))
        score=min(1.0,0.45+0.25*has_math+0.1*bool(re.search(r"\b(therefore|because|hence|answer)\b",line,re.I)))
        step_scores.append({"step":i,"score":round(score,3),"evidence":line[:180]})
    total=round(sum(s["score"] for s in step_scores)/len(step_scores) if step_scores else 0,3)
    return {"status":"graded","rubric":rubric,"score":total,"step_scores":step_scores,"feedback":"Review steps with low evidence or missing justification." if total<0.7 else "Work is broadly consistent with the rubric; verify subject-specific correctness with the attached answer key."}


def batch_grade(papers:list[dict[str,Any]],rubric:dict[str,float]|None=None)->dict[str,Any]:
    graded=[]
    for p in papers[:500]:
        result=grade_paper(str(p.get("text", "")),rubric)
        graded.append({"student_id":p.get("student_id"),**result})
    avg=round(sum(x["score"] for x in graded)/len(graded),3) if graded else 0
    errors={"missing_justification":0,"sparse_work":0}
    for x in graded:
        if any(s["score"]<0.7 for s in x["step_scores"]): errors["missing_justification"]+=1
        if not x["step_scores"]: errors["sparse_work"]+=1
    return {"count":len(graded),"average_score":avg,"papers":graded,"class_error_analytics":errors}


def risk_alerts(students:list[dict[str,Any]])->list[dict[str,Any]]:
    alerts=[]
    for s in students:
        acc=float(s.get("accuracy",1)); trend=float(s.get("accuracy_change",0)); mastery=float(s.get("mastery",1)); attempts=int(s.get("attempts",0))
        if (acc<0.6 and trend<-0.05) or mastery<0.45 or (attempts>=5 and acc<0.7):
            alerts.append({"student_id":s.get("student_id"),"risk":"high" if mastery<0.35 or trend<-0.12 else "medium","reasons":[r for r,c in [("accuracy_drop",trend<-0.05),("low_mastery",mastery<0.45),("persistent_low_accuracy",attempts>=5 and acc<0.7)] if c],"recommended_action":"assign targeted 5-question remedial set and schedule a teacher check-in"})
    return alerts


def differentiated_sets(topic:str)->dict[str,list[dict[str,str]]]:
    return {k:[{"topic":topic,"difficulty":k,"prompt":p} for p in prompts] for k,prompts in {
        "support":["Identify the key rule.","Match terms to definitions.","Solve a guided example."],
        "core":["Solve a standard exam question.","Explain the working.","Find and fix one error."],
        "stretch":["Solve a multi-step problem.","Compare two methods.","Create a counterexample."],}.items()}


def ptm_summary(student:dict[str,Any])->dict[str,Any]:
    return {"student":student.get("name",student.get("student_id")),"strengths":student.get("strengths",[]),"weak_areas":student.get("weak_areas",[]),"accuracy":student.get("accuracy"),"mastery":student.get("mastery"),"recommended_next_steps":student.get("recommended_next_steps",["Target weakest concept","Review recent errors","Schedule a short check-in"]) }
