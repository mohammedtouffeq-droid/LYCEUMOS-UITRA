"""Education-only group study rooms with persisted chat, WebSocket live presence,
synchronized Pomodoro timer, collaborative whiteboard, WebRTC bridge, and safety controls."""
from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import delete, insert, select, update

import auth
import database
from database import core
from database.tier3 import study_room_pomodoro, study_room_whiteboard_strokes
from deps import get_current_user, get_optional_user
from services.study_room_hub import RoomPeer, study_room_hub

router = APIRouter(prefix='/api/study-rooms', tags=['study-rooms'])


class RoomCreate(BaseModel):
    topic: str = Field(min_length=1, max_length=160)
    title: str = Field(min_length=1, max_length=200)


class MessageCreate(BaseModel):
    message: str = Field(min_length=1, max_length=2000)


class SafetyRequest(BaseModel):
    target_user_id: str = Field(min_length=1, max_length=100)
    action: str = Field(pattern=r'^(report|block|unblock)$')
    reason: str = Field(default='', max_length=1000)
    room_id: int | None = None


class PomodoroUpdateIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    phase: str = Field(pattern=r'^(idle|focus|break)$')
    focus_minutes: int = Field(default=25, ge=5, le=90)
    break_minutes: int = Field(default=5, ge=1, le=30)


class WhiteboardStrokeIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    color: str = Field(default="#2563eb", max_length=24)
    width: int = Field(default=2, ge=1, le=12)
    points: list[list[float]] = Field(min_length=1, max_length=400)


def _now_dt() -> datetime:
    return datetime.now(timezone.utc)


def _require_room_member(uid: str, room_id: int) -> None:
    if database.list_study_room_messages(uid, room_id) is None:
        raise HTTPException(403, 'Join this study room first.')


def _load_pomodoro(room_id: int) -> dict:
    with core.engine.connect() as db:
        row = db.execute(select(study_room_pomodoro).where(study_room_pomodoro.c.room_id == room_id)).mappings().first()
    if not row:
        return {"room_id": room_id, "phase": "idle", "focus_minutes": 25, "break_minutes": 5, "ends_at": None}
    return dict(row)


def _save_pomodoro(room_id: int, uid: str, phase: str, focus_minutes: int, break_minutes: int) -> dict:
    now = _now_dt()
    ends_at = None
    if phase == "focus":
        ends_at = (now + timedelta(minutes=focus_minutes)).isoformat()
    elif phase == "break":
        ends_at = (now + timedelta(minutes=break_minutes)).isoformat()
    vals = {
        "phase": phase,
        "focus_minutes": focus_minutes,
        "break_minutes": break_minutes,
        "ends_at": ends_at,
        "updated_by": uid,
        "updated_at": now.isoformat(),
    }
    with core.engine.begin() as db:
        existing = db.execute(select(study_room_pomodoro.c.room_id).where(study_room_pomodoro.c.room_id == room_id)).first()
        if existing:
            db.execute(update(study_room_pomodoro).where(study_room_pomodoro.c.room_id == room_id).values(**vals))
        else:
            db.execute(insert(study_room_pomodoro).values(room_id=room_id, **vals))
    return {"room_id": room_id, **vals}


def _load_whiteboard(room_id: int) -> list[dict]:
    with core.engine.connect() as db:
        rows = db.execute(
            select(study_room_whiteboard_strokes)
            .where(study_room_whiteboard_strokes.c.room_id == room_id)
            .order_by(study_room_whiteboard_strokes.c.id.desc())
            .limit(500)
        ).mappings().all()
    out = []
    for r in reversed(rows):
        try:
            stroke = json.loads(r["stroke_json"])
        except Exception:
            continue
        out.append({"id": r["id"], "user_id": r["user_id"], "stroke": stroke, "created_at": r["created_at"]})
    return out


@router.get('')
def rooms(topic: str = '', user=Depends(get_optional_user)):
    uid = user['user_id'] if user else 'guest'
    blocked = database.blocked_user_ids(uid) if user else set()
    return {'rooms': [r for r in database.list_study_rooms(uid, topic) if r['created_by'] not in blocked]}


@router.get('/match')
def match(user=Depends(get_current_user)):
    path = database.get_personal_learning_path(user['user_id']) if user['role'] == 'student' else {'next_topic': None}
    topic = (path.get('next_topic') or {}).get('topic', '')
    blocked = database.blocked_user_ids(user['user_id'])
    rooms_list = [r for r in database.list_study_rooms(user['user_id'], topic) if r['created_by'] not in blocked] if topic else []
    return {'topic': topic, 'rooms': rooms_list, 'message': ('Rooms for your next topic.' if rooms_list else 'No matching room yet. Create one for this topic.')}


@router.post('')
def create_room(payload: RoomCreate, user=Depends(get_current_user)):
    if user.get('role') not in ('student', 'teacher', 'institution_admin', 'content_creator'):
        raise HTTPException(403, 'Students and educators only.')
    room_id = database.create_study_room(user['user_id'], payload.topic, payload.title)
    return {'room_id': room_id, 'message': 'Study room created.'}


@router.get('/{room_id}')
def get_room(room_id: int, user=Depends(get_optional_user)):
    uid = user['user_id'] if user else 'guest'
    all_rooms = database.list_study_rooms(uid)
    matched = [r for r in all_rooms if r['id'] == room_id]
    if not matched:
        raise HTTPException(404, 'Study room not found.')
    return {'room': matched[0], 'pomodoro': _load_pomodoro(room_id), 'presence': study_room_hub.presence_snapshot(room_id)}


@router.post('/{room_id}/join')
def join(room_id: int, user=Depends(get_current_user)):
    if not database.join_study_room(user['user_id'], room_id):
        raise HTTPException(404, 'Study room not found.')
    return {'joined': True, 'room_id': room_id}


@router.delete('/{room_id}/leave')
def leave(room_id: int, user=Depends(get_current_user)):
    return {'left': database.leave_study_room(user['user_id'], room_id)}


@router.get('/{room_id}/messages')
def messages(room_id: int, user=Depends(get_current_user)):
    result = database.list_study_room_messages(user['user_id'], room_id)
    if result is None:
        raise HTTPException(403, 'Join this study room first.')
    blocked = database.blocked_user_ids(user['user_id'])
    return {'messages': [m for m in result if m['user_id'] not in blocked]}


@router.post('/{room_id}/messages')
async def send_message(room_id: int, payload: MessageCreate, user=Depends(get_current_user)):
    try:
        message_id = database.add_study_room_message(user['user_id'], room_id, payload.message)
    except PermissionError as exc:
        raise HTTPException(403, str(exc))
    except ValueError as exc:
        raise HTTPException(400, str(exc))
    await study_room_hub.broadcast(
        room_id,
        {
            "type": "chat_message",
            "room_id": room_id,
            "message_id": message_id,
            "user_id": user["user_id"],
            "message": payload.message,
            "created_at": _now_dt().isoformat(),
        },
    )
    return {'message_id': message_id}


@router.get('/{room_id}/presence')
def room_presence(room_id: int, user=Depends(get_current_user)):
    _require_room_member(user['user_id'], room_id)
    return {"room_id": room_id, "peers": study_room_hub.presence_snapshot(room_id)}


@router.get('/{room_id}/pomodoro')
def get_pomodoro(room_id: int, user=Depends(get_current_user)):
    _require_room_member(user['user_id'], room_id)
    return _load_pomodoro(room_id)


@router.post('/{room_id}/pomodoro')
async def set_pomodoro(room_id: int, payload: PomodoroUpdateIn, user=Depends(get_current_user)):
    _require_room_member(user['user_id'], room_id)
    state = _save_pomodoro(room_id, user['user_id'], payload.phase, payload.focus_minutes, payload.break_minutes)
    await study_room_hub.broadcast(room_id, {"type": "pomodoro_sync", **state})
    return state


@router.get('/{room_id}/whiteboard')
def get_whiteboard(room_id: int, user=Depends(get_current_user)):
    _require_room_member(user['user_id'], room_id)
    return {"room_id": room_id, "strokes": _load_whiteboard(room_id)}


@router.post('/{room_id}/whiteboard')
async def add_whiteboard_stroke(room_id: int, payload: WhiteboardStrokeIn, user=Depends(get_current_user)):
    _require_room_member(user['user_id'], room_id)
    now = _now_dt().isoformat()
    stroke_dict = payload.model_dump()
    with core.engine.begin() as db:
        res = db.execute(
            insert(study_room_whiteboard_strokes).values(
                room_id=room_id,
                user_id=user['user_id'],
                stroke_json=json.dumps(stroke_dict),
                created_at=now,
            )
        )
        sid = res.inserted_primary_key[0]
    event = {"type": "wb_stroke", "room_id": room_id, "id": sid, "user_id": user['user_id'], "stroke": stroke_dict, "created_at": now}
    await study_room_hub.broadcast(room_id, event)
    return event


@router.delete('/{room_id}/whiteboard')
async def clear_whiteboard(room_id: int, user=Depends(get_current_user)):
    _require_room_member(user['user_id'], room_id)
    with core.engine.begin() as db:
        db.execute(delete(study_room_whiteboard_strokes).where(study_room_whiteboard_strokes.c.room_id == room_id))
    await study_room_hub.broadcast(room_id, {"type": "wb_clear", "room_id": room_id, "cleared_by": user['user_id']})
    return {"cleared": True, "room_id": room_id}


@router.post('/{room_id}/call-session')
def start_room_webrtc_session(room_id: int, user=Depends(get_current_user)):
    """Create a member-scoped WebRTC audio/video study session tied to this room."""
    _require_room_member(user['user_id'], room_id)
    call_id = database.create_class_call(user['user_id'], f"Study Room #{room_id} Live Audio/Video")
    return {
        "room_id": room_id,
        "call_id": call_id,
        "join_url": f"/call/{call_id}",
        "audio_video_enabled": True,
    }


@router.websocket('/ws/{room_id}')
async def study_room_websocket(websocket: WebSocket, room_id: int, token: str = ''):
    """Real-time WebSocket for room chat, live presence, synchronized Pomodoro & shared whiteboard."""
    payload = auth.verify_token(token) if token else None
    uid = str(payload.get("user_id") or payload.get("sub") or "") if payload else ""
    if not uid:
        await websocket.close(code=4401)
        return
    # Strict membership enforcement
    if database.list_study_room_messages(uid, room_id) is None:
        await websocket.close(code=4403)
        return

    user_row = database.get_user(uid) or {"name": uid}
    await websocket.accept()
    peer = RoomPeer(user_id=uid, name=user_row.get("name", uid), websocket=websocket)
    await study_room_hub.connect(room_id, peer)

    # Send initial synchronized state (Pomodoro + whiteboard strokes) to joining scholar
    await websocket.send_json({
        "type": "room_init",
        "room_id": room_id,
        "pomodoro": _load_pomodoro(room_id),
        "strokes": _load_whiteboard(room_id),
        "peers": study_room_hub.presence_snapshot(room_id),
    })

    try:
        while True:
            raw = await websocket.receive_json()
            ev_type = str(raw.get("type", ""))
            if ev_type == "presence_update":
                snap = study_room_hub.update_presence(
                    room_id, websocket, raw.get("studying_topic"), raw.get("status")
                )
                await study_room_hub.broadcast(room_id, {"type": "presence_snapshot", "room_id": room_id, "peers": snap})
            elif ev_type == "chat":
                text = str(raw.get("message", "")).strip()
                if text and len(text) <= 2000:
                    mid = database.add_study_room_message(uid, room_id, text)
                    await study_room_hub.broadcast(
                        room_id,
                        {
                            "type": "chat_message",
                            "room_id": room_id,
                            "message_id": mid,
                            "user_id": uid,
                            "name": peer.name,
                            "message": text,
                            "created_at": _now_dt().isoformat(),
                        },
                    )
            elif ev_type == "pomodoro":
                phase = str(raw.get("phase", "idle"))
                if phase in ("idle", "focus", "break"):
                    f_min = max(5, min(90, int(raw.get("focus_minutes", 25))))
                    b_min = max(1, min(30, int(raw.get("break_minutes", 5))))
                    state = _save_pomodoro(room_id, uid, phase, f_min, b_min)
                    await study_room_hub.broadcast(room_id, {"type": "pomodoro_sync", **state})
            elif ev_type == "wb_stroke":
                pts = raw.get("points")
                if isinstance(pts, list) and 1 <= len(pts) <= 400:
                    stroke = {"color": str(raw.get("color", "#2563eb"))[:24], "width": max(1, min(12, int(raw.get("width", 2)))), "points": pts}
                    now = _now_dt().isoformat()
                    with core.engine.begin() as db:
                        res = db.execute(
                            insert(study_room_whiteboard_strokes).values(
                                room_id=room_id, user_id=uid, stroke_json=json.dumps(stroke), created_at=now
                            )
                        )
                        sid = res.inserted_primary_key[0]
                    await study_room_hub.broadcast(
                        room_id, {"type": "wb_stroke", "room_id": room_id, "id": sid, "user_id": uid, "stroke": stroke, "created_at": now}
                    )
    except WebSocketDisconnect:
        await study_room_hub.disconnect(room_id, websocket)
    except Exception:
        await study_room_hub.disconnect(room_id, websocket)


@router.post('/safety')
def safety(payload: SafetyRequest, user=Depends(get_current_user)):
    try:
        action_id = database.safety_action(user['user_id'], payload.target_user_id, payload.action, payload.room_id, payload.reason)
    except ValueError as exc:
        raise HTTPException(400, str(exc))
    return {'action_id': action_id, 'action': payload.action}

