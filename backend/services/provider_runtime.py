from __future__ import annotations
import base64, os, time, hashlib, json, re
from pathlib import Path
from typing import Any, Dict
import requests

OPENAI_BASE='https://api.openai.com/v1'

def _key():
    key=os.getenv('OPENAI_API_KEY')
    if not key: raise RuntimeError('OPENAI_API_KEY not configured.')
    return key

def transcribe_audio(filename: str, content: bytes, language: str|None=None, prompt: str|None=None) -> Dict[str,Any]:
    if not content: raise ValueError('Audio is empty.')
    if len(content)>25*1024*1024: raise ValueError('Audio must be <=25 MB.')
    model=os.getenv('LYCEUM_STT_MODEL','gpt-4o-transcribe')
    files={'file':(filename or 'audio.webm',content,'application/octet-stream')}
    data={'model':model,'response_format':'json'}
    if language: data['language']=language
    if prompt: data['prompt']=prompt[:4000]
    r=requests.post(f'{OPENAI_BASE}/audio/transcriptions',headers={'Authorization':f'Bearer {_key()}'},files=files,data=data,timeout=120)
    if r.status_code>=400: raise RuntimeError(f'STT provider rejected request ({r.status_code}).')
    payload=r.json(); return {'text':payload.get('text',''),'model':model,'language':language,'provider':'openai'}

def generate_comic(prompt: str, size: str='1536x1024', quality: str='medium') -> Dict[str,Any]:
    model=os.getenv('LYCEUM_IMAGE_MODEL','gpt-image-1')
    payload={'model':model,'prompt':prompt[:12000],'size':size,'quality':quality}
    r=requests.post(f'{OPENAI_BASE}/images/generations',headers={'Authorization':f'Bearer {_key()}','Content-Type':'application/json'},json=payload,timeout=180)
    if r.status_code>=400: raise RuntimeError(f'Image provider rejected request ({r.status_code}).')
    data=r.json(); item=(data.get('data') or [{}])[0]
    b64=item.get('b64_json')
    url=item.get('url')
    if not b64 and not url: raise RuntimeError('Image provider returned no image artifact.')
    return {'provider':'openai','model':model,'b64_json':b64,'url':url,'created':data.get('created')}

def verify_provider_env() -> Dict[str,Any]:
    return {
        'stt': {'provider':'openai','configured':bool(os.getenv('OPENAI_API_KEY')),'model':os.getenv('LYCEUM_STT_MODEL','gpt-4o-transcribe')},
        'tts': {'configured':bool(os.getenv('OPENAI_API_KEY') or os.getenv('ELEVENLABS_API_KEY'))},
        'image': {'provider':'openai','configured':bool(os.getenv('OPENAI_API_KEY')),'model':os.getenv('LYCEUM_IMAGE_MODEL','gpt-image-1')},
    }
