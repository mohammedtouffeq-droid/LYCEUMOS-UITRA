"""Production-oriented education interoperability exports.

The exports are deterministic and covered by tests. Network-based LTI 1.3
launch still requires institution-specific registration, issuer/client IDs and
key material; the API exposes a standards-ready boundary rather than pretending
one tenant can be universally registered with every LMS.
"""
from dataclasses import dataclass
from typing import Any
import csv, io, json, uuid
from xml.sax.saxutils import escape

@dataclass(frozen=True)
class StandardAdapter:
    name: str
    status: str
    description: str

ADAPTERS = {
    "LTI 1.3": StandardAdapter("LTI 1.3", "protocol-ready", "OIDC/login and launch contract; tenant registration and signing keys are deployment configuration"),
    "OneRoster 1.2": StandardAdapter("OneRoster 1.2", "implemented-export", "CSV roster export with users, orgs, classes and enrollments"),
    "QTI 3.0": StandardAdapter("QTI 3.0", "implemented-export", "assessmentTest/item XML export for EduCore exams"),
    "Open Badges 3.0": StandardAdapter("Open Badges 3.0", "implemented-export", "OpenBadgeCredential JSON-LD compatible credential export"),
    "CASE 1.1": StandardAdapter("CASE 1.1", "implemented-export", "competency framework JSON export"),
    "CLR 2.0": StandardAdapter("CLR 2.0", "implemented-export", "learner credential record export"),
}

def manifest(): return [{"name":a.name,"status":a.status,"description":a.description} for a in ADAPTERS.values()]

def export_open_badge(credential:dict, issuer:dict)->dict:
    cid=str(credential["id"])
    return {
      "@context":["https://www.imsglobal.org/spec/ob/v3p0/context-3.0.3.json","https://www.w3.org/2018/credentials/v1"],
      "type":["VerifiableCredential","OpenBadgeCredential"],
      "id":f"urn:uuid:{uuid.uuid5(uuid.NAMESPACE_URL,'educore:'+cid)}",
      "issuer":{"id":f"urn:educore:issuer:{issuer.get('id','platform')}","type":"Profile","name":issuer.get('name','EduCore')},
      "issuanceDate":credential.get("issued_at"),
      "credentialSubject":{"id":f"urn:educore:learner:{credential['user_id']}","type":"AchievementSubject","achievement":{"id":f"urn:educore:achievement:{cid}","type":"Achievement","name":credential["title"]}},
    }

def export_clr(learner_id:str, credentials:list[dict])->dict:
    return {"@context":["https://purl.imsglobal.org/spec/vc/ob/v3p0/context-3.0.3.json"],"type":"ClrCredential","learner":{"id":f"urn:educore:learner:{learner_id}"},"credentials":[{"id":f"urn:educore:credential:{c['id']}","name":c['title'],"issued_at":c.get('issued_at')} for c in credentials]}

def _csv(rows, headers):
    out=io.StringIO(); w=csv.DictWriter(out,fieldnames=headers); w.writeheader(); w.writerows(rows); return out.getvalue()

def export_oneroster(institution:dict,members:list[dict],classes:list[dict]|None=None)->dict[str,str]:
    oid=str(institution.get('id','institution'))
    users=[{"sourcedId":str(m.get('user_id','')),"status":"active" if m.get('status')=='active' else "inactive","username":m.get('name',''),"role":m.get('role','student'),"orgSourcedIds":oid} for m in members]
    orgs=[{"sourcedId":oid,"name":institution.get('name','EduCore Institution'),"type":"school","identifier":oid}]
    classes=classes or []
    cls=[{"sourcedId":str(c.get('id')),"title":c.get('title','Class'),"classType":"scheduled","schoolSourcedId":oid} for c in classes]
    enroll=[{"sourcedId":f"{c.get('id')}-{m.get('user_id')}","classSourcedId":str(c.get('id')),"userSourcedId":str(m.get('user_id')),"role":"student"} for c in classes for m in members]
    return {
      "users.csv":_csv(users,["sourcedId","status","username","role","orgSourcedIds"]),
      "orgs.csv":_csv(orgs,["sourcedId","name","type","identifier"]),
      "classes.csv":_csv(cls,["sourcedId","title","classType","schoolSourcedId"]),
      "enrollments.csv":_csv(enroll,["sourcedId","classSourcedId","userSourcedId","role"]),
    }

def export_oneroster_members(institution:dict,members:list[dict])->str:
    return export_oneroster(institution,members)["users.csv"]

def export_qti_exam(exam:dict,questions:list[dict])->str:
    items=[]
    for q in questions:
      ident=f"educore-q-{q['id']}"; body=escape(str(q.get('prompt','')))
      items.append(f'<assessmentItem identifier="{ident}" title="EduCore item" adaptive="false" timeDependent="false"><responseDeclaration identifier="RESPONSE" cardinality="single" baseType="identifier"/><itemBody><p>{body}</p></itemBody></assessmentItem>')
    title=escape(str(exam.get('title','EduCore Exam')))
    return '<?xml version="1.0" encoding="UTF-8"?><assessmentTest xmlns="http://www.imsglobal.org/xsd/imsqtiasi_v3p0" identifier="educore-exam-'+str(exam['id'])+'" title="'+title+'">'+''.join(items)+'</assessmentTest>'

def export_case_competencies(skills:list[dict])->dict:
    return {"CFDocument":{"uri":"urn:educore:competencies","title":"EduCore Skills","adoptionStatus":"Draft"},"CFItems":[{"uri":f"urn:educore:skill:{s.get('skill_id',s.get('id'))}","fullStatement":s.get('name','')} for s in skills]}
