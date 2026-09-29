#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export PYTHONDONTWRITEBYTECODE=1
cd "$ROOT/backend"
python -B -m compileall -q .
PYTHONPATH="$ROOT/backend" DATABASE_URL="sqlite:///$ROOT/.release-test.db" python -m pytest -q --disable-warnings "$ROOT"/backend/test_*.py
python - <<'PY'
from main import app
pairs=[(r.path,tuple(sorted(getattr(r,'methods',[]) or []))) for r in app.routes if hasattr(r,'path')]
assert len(pairs)==len(set(pairs)), 'duplicate route/method pair detected'
print(f'Release route audit: PASS ({len(pairs)} routes)')
PY
cd "$ROOT"
if [ -d apps/web/node_modules ] && [ -x apps/web/node_modules/.bin/tsc ]; then
  (cd apps/web && npm run verify)
  echo 'Web build verification: PASS'
else
  echo 'Web build verification: NOT VERIFIED (install apps/web dependencies before claiming a release PASS).'
  exit 2
fi
printf '%s\n' 'Backend release verification: PASS'
