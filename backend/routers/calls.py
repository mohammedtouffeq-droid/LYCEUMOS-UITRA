"""Lyceum calls: WebRTC signaling, strict social authorization and safety."""
from __future__ import annotations
import hashlib, hmac, json, os, time
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field
from deps import get_current_user, get_current_user_optional
import database
from services.call_gateway import gateway

router=APIRouter(prefix='/api/calls',tags=['calls'])
CALL_SECRET=os.getenv('CALL_WS_SECRET') or os.getenv('JWT_SECRET','dev-secret-change-this-before-deploy')
TICKET_TTL=90

class DirectCallIn(BaseModel): target_user_id:str=Field(min_length=1,max_length=100)
class ClassCallIn(BaseModel): title:str=Field(default='Lyceum Live Class',min_length=2,max_length=180)
class SafetyIn(BaseModel): target_user_id:str=Field(min_length=1,max_length=100); action:str=Field(pattern=r'^(block|report)$'); reason:str=Field(default='',max_length=1000)

def _ensure_user_exists(user: dict):
    uid = user["user_id"]
    if not database.get_user_auth(uid):
        try:
            database.create_user(uid, user.get("name", "Scholar Guest"), f"{uid}@guest.local", "guestpass", "salt", user.get("role", "student"))
        except Exception:
            pass

def _ticket(call_id,user_id):
    exp=int(time.time())+TICKET_TTL
    body=f'{call_id}.{user_id}.{exp}'
    sig=hmac.new(CALL_SECRET.encode(),body.encode(),hashlib.sha256).hexdigest()
    return f'{body}.{sig}'

def _verify_ticket(ticket):
    try:
        call_id,user_id,exp,sig=ticket.split('.',3)
        if int(exp)<int(time.time()): return None
        body=f'{call_id}.{user_id}.{exp}'
        expected=hmac.new(CALL_SECRET.encode(),body.encode(),hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig,expected): return None
        return call_id,user_id
    except Exception:
        return None

@router.post('/direct')
def start_direct(payload:DirectCallIn,user=Depends(get_current_user_optional)):
    _ensure_user_exists(user)
    try: call_id=database.create_direct_call(user['user_id'],payload.target_user_id)
    except ValueError as e: raise HTTPException(403,str(e))
    return {'call_id':call_id,'kind':'direct','title':'Private Lyceum Call','target_user_id':payload.target_user_id}

@router.post('/classes')
def create_class(payload:ClassCallIn,user=Depends(get_current_user_optional)):
    _ensure_user_exists(user)
    call_id=database.create_class_call(user['user_id'],payload.title)
    return {'call_id':call_id,'kind':'class','title':payload.title,'max_participants':6}

@router.post('/{call_id}/join')
def join(call_id:str,user=Depends(get_current_user_optional)):
    _ensure_user_exists(user)
    try: call=database.join_call(user['user_id'],call_id)
    except ValueError as e: raise HTTPException(403,str(e))
    return {'call':call,'participants':database.list_call_participants(call_id)}

@router.get('/{call_id}')
def details(call_id:str,user=Depends(get_current_user_optional)):
    _ensure_user_exists(user)
    call=database.get_call(call_id)
    if not call or call.get('status')!='active':
        raise HTTPException(404,'Call not found or has ended.')
    uid=user['user_id']
    if not database.is_call_participant(uid,call_id):
        if call['kind']=='direct' and uid not in {call['host_id'],call.get('target_user_id')}:
            raise HTTPException(403,'You are not authorized for this call.')
    return {'call':call,'participants':database.list_call_participants(call_id)}

@router.post('/{call_id}/ticket')
def ticket(call_id:str,user=Depends(get_current_user_optional)):
    _ensure_user_exists(user)
    if not database.is_call_participant(user['user_id'],call_id): raise HTTPException(403,'You are not authorized for this call.')
    call=database.get_call(call_id)
    if not call or call['status']!='active': raise HTTPException(410,'Call has ended.')
    return {'ticket':_ticket(call_id,user['user_id']),'expires_in':TICKET_TTL,'ice_servers':[
        {'urls':['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},
        *([{'urls':os.getenv('TURN_URL'),'username':os.getenv('TURN_USERNAME'),'credential':os.getenv('TURN_CREDENTIAL')}] if os.getenv('TURN_URL') and os.getenv('TURN_USERNAME') and os.getenv('TURN_CREDENTIAL') else [])
    ]}

@router.post('/{call_id}/leave')
def leave(call_id:str,user=Depends(get_current_user_optional)):
    _ensure_user_exists(user)
    if not database.is_call_participant(user['user_id'],call_id): raise HTTPException(403,'Not a call participant.')
    return {'left':database.leave_call(user['user_id'],call_id)}

@router.post('/{call_id}/end')
async def end(call_id:str,user=Depends(get_current_user_optional)):
    _ensure_user_exists(user)
    if not database.end_call(user['user_id'],call_id): raise HTTPException(403,'Only the host can end this call.')
    await gateway.broadcast(call_id,user['user_id'],{'type':'call-ended','reason':'host-ended'})
    return {'ended':True}

@router.post('/{call_id}/safety')
async def safety(call_id:str,payload:SafetyIn,user=Depends(get_current_user_optional)):
    _ensure_user_exists(user)
    try: database.call_safety_action(user['user_id'],call_id,payload.target_user_id,payload.action,payload.reason)
    except ValueError as e: raise HTTPException(403,str(e))
    await gateway.broadcast(call_id,user['user_id'],{'type':'call-ended','reason':'safety'})
    return {'ok':True,'action':payload.action,'message':'The account is blocked for you and the call is closed. Reports are queued for moderation.' if payload.action=='report' else 'The account is blocked for you and the call is closed.'}

@router.websocket('/ws/{call_id}')
async def websocket_signaling(ws:WebSocket,call_id:str):
    ticket=ws.query_params.get('ticket','')
    verified=_verify_ticket(ticket)
    if not verified or verified[0]!=call_id or not database.is_call_participant(verified[1],call_id):
        await ws.close(code=4403); return
    user_id=verified[1]
    call=database.get_call(call_id)
    if not call or call['status']!='active':
        await ws.close(code=4409); return
    peers=await gateway.join(call_id,user_id,ws)
    await ws.send_json({'type':'ready','user_id':user_id,'peers':peers,'max_participants':call['max_participants']})
    try:
        while True:
            message=json.loads(await ws.receive_text())
            kind=message.get('type')
            if kind in {'offer','answer','ice','hangup','media-state','screen-state','raise-hand','reaction','host-command','chat-message'}:
                target=message.get('target_id')
                payload={'type':kind,'sender_id':user_id,**{k:v for k,v in message.items() if k not in {'sender_id','target_id','type'}}}
                if target:
                    await gateway.send(call_id,target,payload)
                else:
                    await gateway.broadcast(call_id,user_id,payload)
    except WebSocketDisconnect:
        await gateway.leave(call_id,user_id)
    except Exception:
        await gateway.leave(call_id,user_id)
