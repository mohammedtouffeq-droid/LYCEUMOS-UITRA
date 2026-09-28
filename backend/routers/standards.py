from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response, JSONResponse
from deps import get_current_user
from routers.entitlements import require_feature
import database, io, zipfile, json, secrets
from services.standards import manifest, export_oneroster, export_qti_exam, export_open_badge, export_clr, export_case_competencies

router=APIRouter(prefix='/api/standards',tags=['standards'])
@router.get('/manifest')
def standards_manifest(): return {'standards':manifest(),'xapi':{'version':'1.0.3'},'scorm':{'version':'2004 4th edition package scaffold'}}
@router.get('/oneroster/{institution_id}.zip')
def oneroster_zip(institution_id:int,user=Depends(require_feature("standards_exports"))):
    if not database.user_has_institution_access(user['user_id'],institution_id): raise HTTPException(403,'Institution access required')
    inst=database.get_institution(institution_id); dash=database.get_institution_dashboard(institution_id); payload=export_oneroster(inst,dash.get('members',[]),dash.get('classes',[])); b=io.BytesIO()
    with zipfile.ZipFile(b,'w',zipfile.ZIP_DEFLATED) as z:
        for name,data in payload.items(): z.writestr(name,data)
    return Response(b.getvalue(),media_type='application/zip',headers={'Content-Disposition':f'attachment; filename=oneroster-{institution_id}.zip'})
@router.get('/qti/exams/{exam_id}.xml')
def qti(exam_id:int,user=Depends(require_feature("standards_exports"))):
    exams=database.list_teacher_exams(user['user_id'])+database.list_student_exams(user['user_id']); exam=next((e for e in exams if e['id']==exam_id),None)
    if not exam: raise HTTPException(403,'Exam access required')
    return Response(export_qti_exam(exam,database.get_exam_questions(exam_id)),media_type='application/xml')
@router.get('/credentials/{credential_id}/open-badge.json')
def badge(credential_id:int,user=Depends(get_current_user)):
    c=database.get_credential(credential_id)
    if not c: raise HTTPException(404,'Credential not found')
    if c['user_id']!=user['user_id'] and user['role'] not in {'teacher','institution_admin','platform_admin'}: raise HTTPException(403,'Not allowed')
    return JSONResponse(export_open_badge(c,database.get_user(user['user_id']) or {'id':'platform','name':'Lyceum'}))
@router.post('/xapi/statement')
def xapi_statement(payload:dict,user=Depends(get_current_user)):
    if not payload.get('verb') or not payload.get('object'): raise HTTPException(400,'verb and object are required')
    statement={**payload,'id':secrets.token_urlsafe(18),'actor':payload.get('actor') or {'account':{'name':user['user_id']}}}
    database.log_learning_event(user['user_id'],'xapi_statement',str(payload['verb']),str(payload['object']),json.dumps(statement))
    return {'stored':True,'statement':statement}
@router.get('/scorm/package/{note_id}.zip')
def scorm_package(note_id:int,user=Depends(get_current_user)):
    note=database.get_note(note_id)
    if not note: raise HTTPException(404,'Lesson not found')
    title=str(note.get('title') or 'Lyceum lesson'); body=str(note.get('content') or note.get('body') or '')
    manifest_xml=f'''<?xml version="1.0" encoding="UTF-8"?><manifest identifier="LYCEUM-{note_id}" version="1.0" xmlns="http://www.imsglobal.org/xsd/imscp_v1p1" xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_v1p3"><metadata><schema>ADL SCORM</schema><schemaversion>2004 4th Edition</schemaversion></metadata><organizations default="ORG1"><organization identifier="ORG1"><title>{title}</title><item identifier="ITEM1" identifierref="RES1"><title>{title}</title></item></organization></organizations><resources><resource identifier="RES1" type="webcontent" adlcp:scormType="sco" href="lesson.html"><file href="lesson.html"/></resource></resources></manifest>'''
    html=f'''<!doctype html><html><head><meta charset="utf-8"><title>{title}</title></head><body><main><h1>{title}</h1><article>{body.replace('&','&amp;').replace('<','&lt;').replace('>','&gt;').replace(chr(10),'<br>')}</article></main></body></html>'''
    b=io.BytesIO()
    with zipfile.ZipFile(b,'w',zipfile.ZIP_DEFLATED) as z: z.writestr('imsmanifest.xml',manifest_xml); z.writestr('lesson.html',html)
    return Response(b.getvalue(),media_type='application/zip',headers={'Content-Disposition':f'attachment; filename=scorm-{note_id}.zip'})
