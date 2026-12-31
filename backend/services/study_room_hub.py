"""
Lyceum Tier 3 — Real-Time Study Room WebSocket Hub.

Manages active room connections for:
- Live presence ("who is studying what")
- Real-time persisted chat broadcast (respecting per-user blocks)
- Synchronized Pomodoro timer broadcasts
- Real-time shared collaborative whiteboard stroke sync
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from fastapi import WebSocket


@dataclass
class RoomPeer:
    user_id: str
    name: str
    websocket: WebSocket
    studying_topic: str = "Focused Study"
    status: str = "focusing"  # focusing | break | discussing
    connected_at: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class StudyRoomHub:
    def __init__(self) -> None:
        self._rooms: dict[int, list[RoomPeer]] = {}

    async def connect(self, room_id: int, peer: RoomPeer) -> list[dict]:
        peers = self._rooms.setdefault(room_id, [])
        peers.append(peer)
        snap = self.presence_snapshot(room_id)
        await self.broadcast(room_id, {"type": "presence_snapshot", "room_id": room_id, "peers": snap})
        return snap

    async def disconnect(self, room_id: int, websocket: WebSocket) -> None:
        peers = self._rooms.get(room_id)
        if not peers:
            return
        self._rooms[room_id] = [p for p in peers if p.websocket is not websocket]
        if not self._rooms[room_id]:
            self._rooms.pop(room_id, None)
            return
        await self.broadcast(room_id, {"type": "presence_snapshot", "room_id": room_id, "peers": self.presence_snapshot(room_id)})

    def update_presence(self, room_id: int, websocket: WebSocket, studying_topic: str | None = None, status: str | None = None) -> list[dict]:
        for p in self._rooms.get(room_id, []):
            if p.websocket is websocket:
                if studying_topic:
                    p.studying_topic = studying_topic[:120]
                if status in ("focusing", "break", "discussing"):
                    p.status = status
        return self.presence_snapshot(room_id)

    def presence_snapshot(self, room_id: int) -> list[dict]:
        seen: dict[str, dict] = {}
        for p in self._rooms.get(room_id, []):
            seen[p.user_id] = {
                "user_id": p.user_id,
                "name": p.name,
                "studying_topic": p.studying_topic,
                "status": p.status,
                "connected_at": p.connected_at,
            }
        return list(seen.values())

    async def broadcast(self, room_id: int, event: dict, *, exclude_users: set[str] | None = None) -> None:
        peers = list(self._rooms.get(room_id, []))
        stale: list[WebSocket] = []
        for p in peers:
            if exclude_users and p.user_id in exclude_users:
                continue
            try:
                await p.websocket.send_json(event)
            except Exception:
                stale.append(p.websocket)
        if stale:
            self._rooms[room_id] = [p for p in self._rooms.get(room_id, []) if p.websocket not in stale]


study_room_hub = StudyRoomHub()
