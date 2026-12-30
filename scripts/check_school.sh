#!/usr/bin/env bash
# Run from any directory after installing backend/dev dependencies, building apps/web
# and provisioning a local Chromium for Playwright. Use an isolated database.
set -euo pipefail
cd "$(dirname "$0")/.."
PY="${PY:-python}"
tmp="$(mktemp -d)"
redis_pid=''
pg_started=no
api_pid=''
web_pid=''
finish() {
  for pid in "$web_pid" "$api_pid" "$redis_pid"; do
    if [[ -n "$pid" ]]; then
      kill "$pid" 2>/dev/null || true
      wait "$pid" 2>/dev/null || true
    fi
  done
  if [[ "$pg_started" == yes ]]; then pg_ctl -D "$tmp/db" -m fast stop; fi
  rm -rf -- "$tmp"
}
trap finish EXIT
export DATABASE_URL="sqlite:///$tmp/school.db" ENVIRONMENT=test
export JWT_SECRET="$("$PY" -c 'import secrets; print(secrets.token_hex(40))')"
export LYCEUM_FIXTURE_PASSWORD="$("$PY" -c 'import secrets; print(secrets.token_hex(20))')"
export LYCEUM_BACKEND_URL=http://127.0.0.1:8168 BASE_URL=http://127.0.0.1:3158
export NODE_PATH="$PWD/apps/web/node_modules" NEXT_TELEMETRY_DISABLED=1
export LYCEUM_LOCAL_DEMO_MODE=false NEXT_PUBLIC_LYCEUM_LOCAL_DEMO_MODE=false
unset REDIS_URL
export REQUIRE_REDIS=0
if [[ ${1:-} == --postgres ]]; then
  source scripts/school_pg.sh
  school_pg_start
fi
"$PY" - <<'PY'
import socket
for port in [8168,3158]:
    with socket.socket() as check:
        check.bind(("127.0.0.1",port))
PY
(
  cd backend
  "$PY" -c 'import os; from test_school import fixtures; fixtures(os.environ["LYCEUM_FIXTURE_PASSWORD"])'
  exec "$PY" -m uvicorn main:app --host 127.0.0.1 --port 8168
) &
api_pid=$!
(
  cd apps/web
  exec node node_modules/next/dist/bin/next start -p 3158 -H 127.0.0.1
) &
web_pid=$!
ready=false
for i in {1..60}; do
  kill -0 "$api_pid" "$web_pid"
  if curl -fs "$LYCEUM_BACKEND_URL/health/live" >/dev/null && curl -fs "$BASE_URL/school" >/dev/null; then
    ready=true
    break
  fi
  sleep 1
done
if [[ "$ready" != true ]]; then echo 'Local servers unavailable' >&2; exit 1; fi
if [[ "$pg_started" == yes ]]; then school_pg_check; fi
apps/web/node_modules/.bin/playwright test --config="${PLAYWRIGHT_CONFIG:-playwright.config.ts}" \
  --project=chromium --workers=1 --trace=off --output="$tmp/results" e2e/school.spec.ts

if [[ "$pg_started" == yes ]]; then school_pg_restore; fi
