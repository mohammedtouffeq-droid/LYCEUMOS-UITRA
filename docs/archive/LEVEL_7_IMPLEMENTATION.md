# Lyceum Level 7 — Voice Teacher

Level 7 adds a realtime speech-to-speech teacher path while preserving the existing Level 1–6 stack.

## Capabilities
- Native realtime speech-to-speech session with server-issued short-lived client secret.
- Full-duplex browser audio and interruption-aware server VAD.
- Pedagogical voice instructions: Socratic pacing, strategic pauses, concise explanations, warm feedback.
- Browser-side voice activity signal for adaptive UI state (not a clinical emotion classifier).
- Pronunciation coaching policy in the realtime teacher instructions.
- Whiteboard context channel from the Voice Teacher UI.
- Existing `/api/voice/listen` fallback remains intact.

## Configuration
Set `OPENAI_API_KEY` on the backend. Never expose this key to the browser.
Optionally set `OPENAI_REALTIME_MODEL` and `OPENAI_REALTIME_VOICE`.

## Verification
Run:
- `python -m pytest backend/test_level7_voice.py`
- `python -m pytest backend/test_level6_vision.py backend/test_level7_voice.py`
- `npm install` in `apps/web/`, then `npm run verify`

The `<300ms` figure is a design target, not a guaranteed measured latency; network/model/device conditions affect real latency.
