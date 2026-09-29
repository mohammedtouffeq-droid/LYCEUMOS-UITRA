# Lyceum Final Release Verification — v5 candidate

Date: 2026-09-08

## What was changed

This release is based on the Cloud ZIP as requested, with the strongest deployment/free-tier changes from the GPT ZIP merged in.

- Root-level `render.yaml` for Render Blueprint discovery.
- Render services: Free Postgres + Free Key Value + Free Python backend.
- Gemini selected as the default hosted AI provider in the Render Blueprint.
- Gemini support wired into the main AI brain and tutor.
- Cloud ZIP's complete `opencv-python-headless` and `cryptography` dependencies retained.
- Social follow/accept/reverse-request logic fixed to revive existing removed edges instead of violating the unique constraint.
- Bundled SQLite runtime database removed from the release artifact so stale local state cannot contaminate fresh deployments/tests.
- Release verification changed so skipped/unavailable frontend verification is not reported as PASS.

## Backend evidence

All 34 backend test modules were run in isolated Python processes with a fresh SQLite database per test module.

Current executable result: **219 tests PASS** across **44 backend test modules** in one pytest process.

Notable verified groups include Levels 2–G, Levels 11–12, calls, usage limits, platform, product completion, security hardening, social messaging/following, and forensic regression.

Additional checks:

- Python bytecode compilation: PASS.
- FastAPI route uniqueness audit: PASS (**677 route/method combinations**, no duplicates).
- `/health/live`: PASS, HTTP 200.
- `/health/ready`: PASS, HTTP 200 with database status `ok` in the local verification environment.
- No bundled `backend/educore.db` in the release artifact.

## Frontend verification boundary

The container did not have the web dependencies installed, and an npm dependency install could not complete in the available network environment. Therefore:

- Frontend TypeScript typecheck: **NOT VERIFIED HERE** because npm dependencies are unavailable in this environment.
- Next.js production build: **NOT VERIFIED HERE** for the same environment limitation.
- Web syntax parser: **PASS (60 TypeScript/TSX files parsed)** using the available TypeScript compiler.

The repository contains `setup_web.sh` and `apps/web/package.json` with the exact commands needed on a machine with Node.js 22/npm 10 and registry access.

## Live-deployment boundary

Actual Render/Vercel account deployment is not claimed as verified by this artifact. After deployment, the owner must verify the live URLs and run the final browser/API E2E flow.

## Important infrastructure truth

Render currently offers free Web Services, Postgres, and Key Value, but its Free Postgres expires after 30 days and Free Key Value is in-memory/non-persistent. Free web services can sleep when idle. These free resources are suitable for an MVP/test deployment, not durable production storage.

Vercel offers a free Hobby plan, but its terms restrict Hobby use to personal/non-commercial use. Do not treat it as a guaranteed commercial production tier.
