# Lyceum Live — Video Calling Implementation

## What is implemented

- Private 1-to-1 browser video calls.
- Educator live classrooms (up to 6 participants in the initial zero-cost mesh mode).
- Camera + microphone controls.
- Screen sharing.
- Browser-supported live captions (local browser capability; not a translated AI transcript).
- Raise hand + reactions.
- Educator controls: mute all, camera-off request, end class.
- Call notifications with a join button.
- Strict call authorization: direct calls require mutual follow in both directions.
- Class participants require a mutual follow with the educator/host.
- Block and Report & Block inside a call.
- Safety action immediately closes the call and removes the social connection for the reporter; reports are retained for moderation review.
- Short-lived, call-scoped WebSocket tickets so the normal account JWT is not exposed to the signaling URL.
- WebRTC media stays in the browsers; the backend relays signaling only.
- Optional TURN configuration for production networks where direct peer connectivity fails.

## Zero-cost launch architecture

The initial implementation uses browser WebRTC + a small FastAPI signaling broker + public STUN discovery. No paid video SDK/API key is required for the development/initial launch path.

A global production deployment should add a managed or self-hosted TURN/SFU layer when traffic grows. The call authorization contract remains unchanged: a user must be an authorized participant before receiving a call ticket.

## Important scale boundary

The first classroom mode is a small mesh room (6 participants maximum). This is intentional: it keeps the initial launch inexpensive and avoids pretending that a free browser mesh is equivalent to a global Zoom-scale SFU.

For larger classes, the planned upgrade is an SFU such as LiveKit behind the same `/api/calls` authorization boundary. A Redis-backed signaling/fan-out layer should also be used when the API runs on multiple instances.

## Production environment

Backend:

- `CALL_WS_SECRET` — dedicated 32+ character secret for short-lived call tickets.
- `TURN_URL` — optional TURN server URL.
- `TURN_USERNAME` — optional TURN username.
- `TURN_CREDENTIAL` — optional TURN credential.

The database migration is `20260904_100_video_calls.py`.
