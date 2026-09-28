from __future__ import annotations
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, Field
from deps import get_current_user
import database
from services.camera_canvas import create_canvas_session, get_user_session, move_node

router = APIRouter()
MAX_BYTES = 12 * 1024 * 1024

class DragRequest(BaseModel):
    node_id: str = Field(min_length=1, max_length=64)
    x: float = Field(ge=0, le=1000)
    y: float = Field(ge=0, le=1000)

@router.get('/api/camera-canvas/capabilities')
def capabilities(user=Depends(get_current_user)):
    return {'camera_capture': True, 'handwritten_visual_parsing': True, 'editable_svg_canvas': True, 'geometry_recompute': True, 'constraint_projection': True, 'equation_artifacts': True, 'audit_history': True}

@router.post('/api/camera-canvas/analyze')
async def analyze(file: UploadFile = File(...), question: str = Form(default=''), user=Depends(get_current_user)):
    content = await file.read()
    if len(content) > MAX_BYTES: raise HTTPException(413, 'Image is too large. Maximum 12 MB.')
    if not (file.content_type or '').lower().startswith('image/'): raise HTTPException(400, 'Please upload an image.')
    try:
        result=create_canvas_session(user['user_id'],content,question,file.filename or 'image')
        database.log_learning_event(user['user_id'],'camera_interactive_canvas','study_session')
        return result
    except ValueError as exc: raise HTTPException(400,str(exc))
    except Exception as exc: raise HTTPException(503,f'Camera canvas vision unavailable: {exc}')

@router.get('/api/camera-canvas/{session_id}')
def get_canvas(session_id:int,user=Depends(get_current_user)):
    try:return get_user_session(user['user_id'],session_id)
    except ValueError as exc: raise HTTPException(404,str(exc))

@router.post('/api/camera-canvas/{session_id}/drag')
def drag(session_id:int,payload:DragRequest,user=Depends(get_current_user)):
    try:return move_node(user['user_id'],session_id,payload.node_id,payload.x,payload.y)
    except ValueError as exc: raise HTTPException(404,str(exc))
