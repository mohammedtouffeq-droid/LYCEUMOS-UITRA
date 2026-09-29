# Lyceum Level 7 release

This release is cumulative: it starts from the supplied Level 5/6 A-to-Z project and adds Level 7 Voice Teacher code.

### Included
- Existing Level 1–6 project files preserved.
- New `backend/services/voice_level7.py` realtime voice orchestration.
- New `backend/routers/voice_level7.py` secure ephemeral session endpoint.
- New `/voice-teacher` web experience using browser WebRTC to the realtime provider.
- Voice activity monitoring, interruption-aware session handling, Socratic voice policy, and whiteboard context.
- Existing `/api/voice/listen` endpoint retained as fallback.

### Verification
- Backend regression: **109 passed**.
- Backend app import: **OK**.
- Web syntax/type/build was not executed because the extracted project has no installed `node_modules` / TypeScript package in this runtime. The project still contains the normal `npm install` + `npm run verify` path.

### Important accuracy note
The `<300 ms` figure is a latency target, not a measured guarantee. Real latency depends on network, browser, device, provider, model, and deployment region.
