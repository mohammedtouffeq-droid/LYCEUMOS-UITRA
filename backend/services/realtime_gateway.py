"""Provider-neutral realtime boundary. Chat stays on HTTP/WebSocket; media uses an SFU when configured."""
from __future__ import annotations
import os

def media_config():
    url=os.getenv('LIVEKIT_URL','').strip()
    if url and os.getenv('LIVEKIT_API_KEY') and os.getenv('LIVEKIT_API_SECRET'):
        return {'mode':'sfu','provider':'livekit','configured':True}
    return {'mode':'chat-fallback','provider':None,'configured':False}
