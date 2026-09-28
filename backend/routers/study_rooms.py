"""Education-only group study rooms with persisted chat and safety controls."""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from deps import get_current_user, get_optional_user
import database

router=APIRouter(prefix='/api/study-rooms', tags=['study-rooms'])

class RoomCreate(BaseModel):
    topic:str=Field(min_length=1,max_length=160)
    title:str=Field(min_length=1,max_length=200)
class MessageCreate(BaseModel):
    message:str=Field(min_length=1,max_length=2000)
class SafetyRequest(BaseModel):
    target_user_id:str=Field(min_length=1,max_length=100)
    action:str=Field(pattern=r'^(report|block|unblock)$')
    reason:str=Field(default='',max_length=1000)
    room_id:int|None=None

@router.get('')
def rooms(topic:str='', user=Depends(get_optional_user)):
    uid = user['user_id'] if user else 'guest'
    blocked=database.blocked_user_ids(uid) if user else set()
    return {'rooms':[r for r in database.list_study_rooms(uid,topic) if r['created_by'] not in blocked]}

@router.get('/match')
def match(user=Depends(get_current_user)):
    path=database.get_personal_learning_path(user['user_id']) if user['role']=='student' else {'next_topic':None}
    topic=(path.get('next_topic') or {}).get('topic','')
    blocked=database.blocked_user_ids(user['user_id'])
    rooms=[r for r in database.list_study_rooms(user['user_id'],topic) if r['created_by'] not in blocked] if topic else []
    return {'topic':topic,'rooms':rooms,'message':('Rooms for your next topic.' if rooms else 'No matching room yet. Create one for this topic.')}

@router.post('')
def create_room(payload:RoomCreate,user=Depends(get_current_user)):
    if user.get('role') not in ('student', 'teacher', 'institution_admin', 'content_creator'):
        raise HTTPException(403, 'Students and educators only.')
    room_id=database.create_study_room(user['user_id'],payload.topic,payload.title)
    return {'room_id':room_id,'message':'Study room created.'}

@router.get('/{room_id}')
def get_room(room_id:int, user=Depends(get_optional_user)):
    uid = user['user_id'] if user else 'guest'
    all_rooms = database.list_study_rooms(uid)
    matched = [r for r in all_rooms if r['id'] == room_id]
    if not matched:
        raise HTTPException(404, 'Study room not found.')
    return {'room': matched[0]}

@router.post('/{room_id}/join')
def join(room_id:int,user=Depends(get_current_user)):
    if not database.join_study_room(user['user_id'],room_id): raise HTTPException(404,'Study room not found.')
    return {'joined':True,'room_id':room_id}

@router.delete('/{room_id}/leave')
def leave(room_id:int,user=Depends(get_current_user)):
    return {'left':database.leave_study_room(user['user_id'],room_id)}

@router.get('/{room_id}/messages')
def messages(room_id:int,user=Depends(get_current_user)):
    result=database.list_study_room_messages(user['user_id'],room_id)
    if result is None: raise HTTPException(403,'Join this study room first.')
    blocked=database.blocked_user_ids(user['user_id'])
    return {'messages':[m for m in result if m['user_id'] not in blocked]}

@router.post('/{room_id}/messages')
def send_message(room_id:int,payload:MessageCreate,user=Depends(get_current_user)):
    try: message_id=database.add_study_room_message(user['user_id'],room_id,payload.message)
    except PermissionError as exc: raise HTTPException(403,str(exc))
    except ValueError as exc: raise HTTPException(400,str(exc))
    return {'message_id':message_id}

@router.post('/safety')
def safety(payload:SafetyRequest,user=Depends(get_current_user)):
    try: action_id=database.safety_action(user['user_id'],payload.target_user_id,payload.action,payload.room_id,payload.reason)
    except ValueError as exc: raise HTTPException(400,str(exc))
    return {'action_id':action_id,'action':payload.action}
