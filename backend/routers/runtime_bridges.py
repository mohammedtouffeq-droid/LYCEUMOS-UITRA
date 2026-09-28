from __future__ import annotations
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from pydantic import BaseModel, Field
from deps import get_current_user
import database
from services.provider_runtime import transcribe_audio, generate_comic, verify_provider_env
from services.tier23 import tier23_insert_row, tier23_now, comic_jobs
import json, os, base64
from pathlib import Path

router=APIRouter()

class ComicGenerate(BaseModel):
    job_id:int
    prompt: str = Field(min_length=1,max_length=12000)

@router.get('/api/runtime/providers')
async def providers(user=Depends(get_current_user)):
    return verify_provider_env()

@router.post('/api/runtime/stt')
async def stt(file: UploadFile=File(...), language:str|None=Form(default=None), prompt:str|None=Form(default=None), user=Depends(get_current_user)):
    raw=await file.read()
    try: result=transcribe_audio(file.filename or 'audio.webm',raw,language,prompt)
    except ValueError as e: raise HTTPException(400,str(e))
    except RuntimeError as e: raise HTTPException(503,str(e))
    database.log_learning_event(user['user_id'],'speech_to_text','voice',result.get('model'))
    return result

@router.post('/api/runtime/comic/generate')
async def comic(payload:ComicGenerate,user=Depends(get_current_user)):
    row=None
    with database.engine.connect() as c:
        from sqlalchemy import select
        row=c.execute(select(comic_jobs).where(comic_jobs.c.id==payload.job_id)).mappings().first()
    if not row or row['user_id']!=user['user_id']: raise HTTPException(404,'Comic job not found.')
    try: result=generate_comic(payload.prompt)
    except RuntimeError as e: raise HTTPException(503,str(e))
    if result.get('b64_json'):
        root=Path(os.getenv('LYCEUM_COMIC_CACHE_DIR','data/comics')); root.mkdir(parents=True,exist_ok=True)
        path=root/f"{payload.job_id}.png"; path.write_bytes(base64.b64decode(result['b64_json']))
        artifact_url=f'/api/runtime/comic/{payload.job_id}'
    else:
        artifact_url=result.get('url')
    from sqlalchemy import update
    with database.engine.begin() as c:
        c.execute(update(comic_jobs).where(comic_jobs.c.id==payload.job_id).values(status='completed',artifact_url=artifact_url,completed_at=tier23_now()))
    return {'status':'completed','job_id':payload.job_id,'artifact_url':artifact_url,'provider':result['provider'],'model':result['model']}

@router.get('/api/runtime/comic/{job_id}')
async def comic_file(job_id:int,user=Depends(get_current_user)):
    from sqlalchemy import select
    with database.engine.connect() as c: row=c.execute(select(comic_jobs).where(comic_jobs.c.id==job_id)).mappings().first()
    if not row or row['user_id']!=user['user_id']: raise HTTPException(404,'Comic not found.')
    path=Path(os.getenv('LYCEUM_COMIC_CACHE_DIR','data/comics'))/f'{job_id}.png'
    if not path.exists(): raise HTTPException(404,'Comic artifact not found.')
    from fastapi.responses import FileResponse
    return FileResponse(path,media_type='image/png',headers={'Cache-Control':'private,max-age=3600'})
