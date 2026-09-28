"""Personal learning path based on per-answer accuracy and response time."""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from deps import get_current_user
import database

router = APIRouter(prefix='/api/personal-path', tags=['personal-path'])

class AnswerRecordRequest(BaseModel):
    topic: str = Field(min_length=1, max_length=200)
    is_correct: bool
    time_spent_seconds: int = Field(default=0, ge=0, le=86400)
    topic_id: int | None = None
    question_id: int | None = None
    source: str = Field(default='practice', max_length=50)

@router.post('/answer')
def record_answer(payload: AnswerRecordRequest, user=Depends(get_current_user)):
    if user['role'] != 'student': raise HTTPException(403, 'Students only.')
    answer_id=database.record_learning_answer(user['user_id'], payload.topic, payload.is_correct, payload.time_spent_seconds, payload.topic_id, payload.question_id, payload.source)
    return {'answer_id':answer_id, 'next':database.get_personal_learning_path(user['user_id'])}

@router.get('/next')
def next_topic(user=Depends(get_current_user)):
    if user['role'] != 'student': raise HTTPException(403, 'Students only.')
    return database.get_personal_learning_path(user['user_id'])

@router.get('/history')
def answer_history(user=Depends(get_current_user)):
    if user['role'] != 'student': raise HTTPException(403, 'Students only.')
    from sqlalchemy import select
    with database.engine.connect() as conn:
        rows=conn.execute(select(database.learning_answer_records).where(database.learning_answer_records.c.student_id==user['user_id']).order_by(database.learning_answer_records.c.id.desc()).limit(100)).mappings().all()
    return {'answers':[dict(r) for r in rows]}
