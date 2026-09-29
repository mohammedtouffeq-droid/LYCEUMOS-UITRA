# Lyceum release gates

This repository uses explicit evidence-based gates. A check is only marked PASS after the command has actually executed successfully.

| Gate | Local status in this environment | CI / operator command |
|---|---|---|
| Backend compile | PASS | `python -m compileall -q backend` |
| Backend tests | PASS — 219 passed | `python -m pytest -q --disable-warnings backend/test_*.py` |
| Route uniqueness | PASS | route audit in CI |
| Next.js production build | NOT VERIFIED — npm registry unavailable here | `cd apps/web && npm ci && npm run verify` |
| Browser E2E | NOT VERIFIED — web dependencies unavailable here | `npx playwright install --with-deps chromium && npx playwright test` |
| Expo/mobile typecheck | NOT VERIFIED — npm dependencies unavailable here | `cd apps/mobile && npm ci && npm run typecheck && npm run doctor` |
| Docker | NOT VERIFIED — Docker CLI unavailable here | `docker compose build && docker compose up -d` |
| Live cloud | NOT VERIFIED — requires operator-owned deployment | set `LYCEUM_LIVE_URL` and run the cloud gate |

## Production secret rule

Do not deploy the example credentials in `docker-compose.yml`. Supply real secrets through the deployment platform's secret manager/environment configuration.

## What PASS means

PASS means the executable gate succeeded. Static source inspection, a route existing, or a configuration file being present never substitutes for runtime verification.
