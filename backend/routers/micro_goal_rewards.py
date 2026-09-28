from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from deps import get_current_user
from services.micro_goal_rewards import start_micro_goal, tick_micro_goal, list_unlocks

router = APIRouter()

class MicroGoalStart(BaseModel):
    planned_minutes: int = Field(default=60, ge=15, le=360)

class MicroGoalTick(BaseModel):
    focused_seconds: int = Field(default=15, ge=0, le=900)
    distraction_seconds: int = Field(default=0, ge=0, le=900)

@router.post('/api/micro-goals/start')
def start(payload: MicroGoalStart, user=Depends(get_current_user)):
    return start_micro_goal(user['user_id'], payload.planned_minutes)

@router.post('/api/micro-goals/{session_id}/tick')
def tick(session_id: int, payload: MicroGoalTick, user=Depends(get_current_user)):
    try:
        return tick_micro_goal(user['user_id'], session_id, payload.focused_seconds, payload.distraction_seconds)
    except ValueError as exc:
        raise HTTPException(404, str(exc))

@router.get('/api/micro-goals/rewards')
def rewards(user=Depends(get_current_user)):
    return {'rewards': list_unlocks(user['user_id'])}
