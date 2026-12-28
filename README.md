# Lyceum

## Start here

Use this branch as one working tree. Edit the web app in `apps/web`, the API in `backend` and the mobile client in `apps/mobile`. Keep classroom and tutor changes in their existing modules. No review ZIP or standalone HTML is needed.

For the fictional local classroom follow [the walkthrough](DEMO_WALKTHROUGH.md). Demo identities are for loopback testing only. Keep both demo flags off in hosted environments. Production membership, database recovery and commercial readiness remain open.

Run `node scripts/eval_assembled.mjs` with Node 24 for the grading, offline tutor and isolated classroom regression checks. The classroom test uses the actual route handler with Web Request and Response substitutes. Run the browser and backend tests separately.

This integration uses the public base `LYCEUMOS-UITRA` at `7341eb5` and applies 50 changed files from the `59db191` delivery plus grading, tutor and classroom fixes. Older audit documents describe their own releases.


Lyceum (internal/legacy name: EduCore) is an offline-first learning platform with one canonical Next.js web app, a React Native/Expo mobile app, a FastAPI learning backend and a versioned curriculum engine.

> **Naming note:** this repo has accumulated several overlapping numbering schemes (release versions, engineering phases, two unrelated "Level" schemes, and a feature checklist). See `docs/VERSION_MAP.md` before interpreting any version-like name in code, docs, or commit history.

## Architecture

- `apps/web` — canonical web application. The legacy `frontend/index.html` has been retired.
- `apps/mobile` — Android/iOS Expo client with login, curriculum, practice, tutor, progress and device speech/notifications.
- `backend` — FastAPI API, auth, curriculum, adaptive practice, AI tutor/vision, classroom, gamification, credentials and standards exports.
- `backend/curriculum_data/packs.json` — versioned board/degree catalog (23 packs, 1,000+ topic nodes in this release).
- `infrastructure` — production sandbox, monitoring and load testing configuration.
- `docs` — setup, API, deployment, privacy, accessibility, and content-authoring guides. Start at `docs/README.md`.

## Run

See `docs/SETUP.md`.

## Verification

See `RELEASE_GATES.md` and `docs/RELEASE_VERIFICATION_FINAL.md` for the current evidence boundary. Backend tests and route checks are executed in this environment; web build/browser, Expo runtime, Docker, and live-cloud checks require their corresponding runtimes/dependencies.

## Important external services

Real AI inference requires an operator-provided AI API key. Real CDN/DNS, object storage, multi-region routing, push credentials, payment processing and LMS registrations require the operator's cloud/provider accounts. The repository contains integration code/configuration for these boundaries and does not claim that a ZIP has provisioned external infrastructure.

## Current access model

Lyceum gives free accounts access to **100% of learning features**, limited to 3 hours per day. A free session can run for at most 1 continuous hour, there are at most 4 sessions per day, and each completed session has a 3-hour cooldown. Premium accounts retain 100% feature access with unlimited learning time. The limits are enforced by the backend, not just the UI.

## Globalization foundation

See `docs/archive/V22_GLOBALIZATION.md` and `docs/archive/FINAL_V22_PHASE1_REPORT.md` for the globalization/future-proofing foundations and their verification status at the time of that release.

## International project

The current release adds a protected social layer: username discovery, follow requests, in-app notifications, and direct messages gated by mutual follows. The full global architecture roadmap is documented in `docs/INTERNATIONAL_PROJECT_PLAN.md` and the companion PDF `docs/INTERNATIONAL_PROJECT_PLAN.pdf`.

## Lyceum Live video calling

See `docs/archive/VIDEO_CALL_IMPLEMENTATION.md`. That release added WebRTC 1:1 calls, educator small-class rooms, screen sharing, reactions, browser captions, mutual-follow authorization, and in-call block/report safety controls.

## What this release-gate pass changed

- Kept the existing product/architecture work in the submitted ZIP intact.
- Fixed the release verification runner to execute the complete backend pytest suite in one process, avoiding false time-budget failures from spawning 44 separate test processes.
- Added an explicit CI release-gate workflow for backend, Next.js, browser E2E, Expo, Docker Compose, and optional live-cloud health checks.
- Added Playwright configuration plus public-route smoke coverage.
- Added Expo doctor/bundle validation to CI.
- Added `RELEASE_GATES.md` so unavailable runtime checks cannot be silently reported as PASS.
- Current local evidence: **219 backend tests PASS**, **677 unique API route/method combinations**, **60 web TypeScript/TSX files pass syntax parsing**, and local FastAPI `/health/live` + `/health/ready` return HTTP 200.
- Remaining external verification: web dependency installation/production build, full browser E2E in a built Next.js runtime, Expo native runtime/device testing, Docker runtime, and an operator-owned live cloud deployment.

## Final release verification
See `docs/RELEASE_VERIFICATION_FINAL.md` for the exact test evidence and the checks that remain external (frontend install/build and live Render/Vercel deployment).

## Release gate

Run `bash scripts/verify_release.sh` on a machine with the web dependencies installed. The authoritative CI gate is `.github/workflows/release-gates.yml`; it verifies backend tests, the Next.js production build, browser smoke tests, Expo validation/bundling, Docker Compose health, and (when `LYCEUM_LIVE_URL` is configured) live-cloud health. A gate that cannot execute is not treated as PASS.

## Global Learning OS

Lyceum now exposes one connected learner workflow at `/learning-os` and `/api/os/*`. The implementation is provider-optional and persists learner state through the existing product state layer. It includes goal-to-path planning, a Personal Learning Twin, ten AI teaching modes with a deterministic local fallback, multimodal/camera learning contracts, curriculum mapping, language/pronunciation support, offline operation-based sync, adaptive assessments, mastery-first missions, teacher copilot generation, parent intelligence, career skill maps, hash-verifiable credentials, safety controls, and an operational readiness endpoint.

Feature quality rule: a capability is marked PASS only after its relevant runtime/build gate is actually executed. External AI, native device hardware, Docker, and cloud credentials remain environment-specific release gates.
