#!/bin/sh
# Run from the Render service's backend root. Never switch datastores on failure.
set -eu
case "${DATABASE_URL:-}" in
  postgres://*|postgresql://*|postgresql+psycopg://*) ;;
  *) echo "Set DATABASE_URL to a persistent PostgreSQL database before deploying." >&2; exit 1 ;;
esac
export LYCEUM_STRICT_POSTGRES=1 LYCEUM_STRICT_BOOT=1
attempt=1
until alembic upgrade head; do
  if [ "$attempt" -ge 3 ]; then echo "Database migration failed. Startup stopped." >&2; exit 1; fi
  sleep "$((attempt * 3))"
  attempt=$((attempt + 1))
done
exec uvicorn main:app --host 0.0.0.0 --port "${PORT:-8000}"
