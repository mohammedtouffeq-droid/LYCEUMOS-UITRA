# Lyceum V23 — Release Verification Status

**Verification level: backend-and-static-only.** This is not a fully build-verified
or deployment-verified release. See below for exactly what was and wasn't run.

This file records what was actually executed against this ZIP and what could not be executed because the current runner lacks the required external runtime/dependency supply.

## 2026-09-14 security fix
- Removed three real personal Gmail addresses that were hardcoded into
  `backend/database/auth_entitlement.py` as an automatic lifetime-premium/VIP
  backdoor seeded on every server startup, and from `.env.example` /
  `docs/archive/FINAL_AUTH_ENTITLEMENT_REPORT.md`. VIP/admin access is now
  strictly environment-controlled via `LYCEUM_ADMIN_EMAILS` and the new
  `LYCEUM_VIP_EMAILS` variable, both empty by default. Set real values only
  in your deployment platform's secret manager, never in source.

## Executed and passing

- Backend regression: 221 passed, 0 failed.
- Backend ASGI runtime: `/health/live` HTTP 200.
- Backend readiness: `/health/ready` HTTP 200 (`database=ok`).
- Web TypeScript/TSX source syntax: 61 files parsed successfully.
- ZIP integrity: verified after packaging.
- A–O Global Learning OS endpoint surface: present and covered by backend regression tests.
- Playwright configuration is wired explicitly from the web package script to the root config.

## 2026-09-14 re-verification pass (this session)

This pass had no network access and no Python/Node dependencies installed, so it
could only re-run static checks — it did **not** re-run the 221 backend pytest
tests listed above, and that number has not been independently re-confirmed
today.

- Backend: `python -m compileall backend` — all files compile, 0 syntax errors.
- Web: `node scripts/check_web_syntax.mjs` — 61/61 TS/TSX files parse cleanly.
- Web: relative-import resolution scan across `apps/web` — 0 broken imports.
- Mobile: relative-import resolution scan across `apps/mobile` (14 files) — 0 broken imports.
- Secret/PII scan (`grep` for emails, AWS/OpenAI key patterns) across the full
  source tree — found and fixed the hardcoded VIP-email backdoor described above.
  No other hardcoded credentials or personal data found.
- Still not run: `npm ci`/`npm run build`, Playwright E2E, Expo doctor/bundle,
  Docker build, pytest execution, live deployment. All require network or
  runtimes unavailable in this environment — see the "Not verified" list below.

## Not verified in this runner

- Next.js production build: npm registry access timed out; `node_modules` are not bundled and no package-lock.json is present, so dependencies could not be installed.
- Browser E2E: Playwright Python CLI is present, but the project Playwright npm package/browser project cannot be executed without the web dependency tree.
- Expo validation/native bundle: mobile npm dependencies are not installed.
- Physical Android/iOS device testing: no device/emulator runtime is attached.
- Docker build/runtime: Docker CLI is not installed in this runner.
- Cloud deployment: no cloud account, deployment credentials, DNS, or production secrets are available.
- Hosted external AI providers: no provider credentials are available.

## Release rule

A gate is marked PASS only after the relevant command or runtime is actually executed successfully. Environment-dependent gates remain NOT VERIFIED rather than being represented as passed by source inspection alone.
