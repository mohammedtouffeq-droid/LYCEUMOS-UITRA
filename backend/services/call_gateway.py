"""Small provider-neutral WebRTC signaling broker.

Media stays in the browsers. This service only relays signaling messages. For
production/global scale, the same contract can be backed by LiveKit/SFU or a
Redis fan-out without changing the call authorization model.
"""
from __future__ import annotations
import asyncio
from collections import defaultdict
from fastapi import WebSocket

class CallGateway:
    def __init__(self):
        self.rooms: dict[str, dict[str, WebSocket]] = defaultdict(dict)
        self.lock = asyncio.Lock()

    async def join(self, call_id: str, user_id: str, ws: WebSocket):
        await ws.accept()
        async with self.lock:
            room = self.rooms[call_id]
            peers = list(room.keys())
            room[user_id] = ws
        for peer_id in peers:
            await self.send(call_id, peer_id, {"type": "peer-joined", "peer_id": user_id})
        return peers

    async def send(self, call_id: str, user_id: str, payload: dict):
        ws = self.rooms.get(call_id, {}).get(user_id)
        if ws:
            try:
                await ws.send_json(payload)
            except Exception:
                pass

    async def broadcast(self, call_id: str, sender_id: str, payload: dict):
        room = self.rooms.get(call_id, {})
        for uid, ws in list(room.items()):
            if uid == sender_id:
                continue
            try:
                await ws.send_json(payload)
            except Exception:
                pass

    async def leave(self, call_id: str, user_id: str):
        async with self.lock:
            room = self.rooms.get(call_id, {})
            room.pop(user_id, None)
            peers = list(room.keys())
            if not room:
                self.rooms.pop(call_id, None)
        for peer_id in peers:
            await self.send(call_id, peer_id, {"type": "peer-left", "peer_id": user_id})

    def size(self, call_id: str) -> int:
        return len(self.rooms.get(call_id, {}))

gateway = CallGateway()
