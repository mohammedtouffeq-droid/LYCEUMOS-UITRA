# Lyceum Next-Gen Global Platform Implementation

This release adds a server-backed advanced control and capability layer on top of the existing Lyceum foundation.

## Implemented and persisted
- Advanced profile: cover, pronouns, location, social links, learning interests, theme, field-privacy JSON, verification request state.
- Social graph: follow/followers, friend requests, friends, block, mute, persisted DMs and safety reporting.
- Security governance: authenticator-app TOTP setup/enable/disable, 10 hashed backup codes, login history, active sessions, logout-everywhere revocation, email change verification flow.
- Personalization: granular notification preference storage, language/timezone/academic calendar, accessibility controls, auto-theme preference.
- Onboarding: profile completion calculation, welcome-tour state, referral code persistence.
- Learning: bookmarks, behavioral telemetry, Pomodoro persistence, adaptive/SM-2/knowledge-graph integrations already present in the existing platform.
- AI controls: provider mode, accent, speech speed, persona, multimodal sensitivity, knowledge weights, opt-in BCI toggle.
- Infrastructure controls: edge mode, sync mode, low-bandwidth, code-runner timeout/memory/LSP/language allowlist.
- Verification / marketplace foundations: institution verification request and published marketplace listing persistence.
- Parent safety boundary: role-gated family-policy endpoint using server-side learning-event audit.
- Privacy: authenticated export data surface and permanent account deletion route.

## Existing platform features retained
The release keeps the existing curriculum, AI tutor, multimodal vision/voice, quizzes, flashcards, adaptive learning, study rooms, global localization, payments, credentials, offline sync, BCI boundary, sandbox and enterprise foundation.

## Provider-gated capabilities
Certain production capabilities cannot honestly be declared fully live without their external infrastructure or institutional credentials. The API exposes explicit boundaries rather than fake success:
- Real-time lip-synced video avatar and live media/SFU deployment.
- Production LTI 1.3 key exchange/SSO/gradebook trust with Canvas/Moodle/Blackboard.
- Live global payment rails beyond the providers already wired in the project.
- Institutional identity verification and national-ID review workflows.
- Production email/push delivery configuration.
- High-stakes biometric/proctoring hardware/browser permissions and review infrastructure.
- Real BCI hardware SDK integration.
- Native Bluetooth/Wi-Fi Direct mesh transport.
- Production blockchain anchoring/network transactions.

## Verification
- Existing backend regression suite: 51 passed.
- Fresh-process V24 integration flow: PASS.
- Fresh Alembic migration through `20260903_60`: PASS.
- TypeScript/TSX parser sweep: all files clean.
- Release ZIP: integrity tested with `unzip -t`.
