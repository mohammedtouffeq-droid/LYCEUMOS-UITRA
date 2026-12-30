# Sourced by check_school.sh. Always create new local infrastructure for this run.
school_pg_start() {
  export PGHOST=127.0.0.1 PGPORT=55441 PGUSER=lyceum_test PGDATABASE=school_test
  unset PGSERVICE PGHOSTADDR PGOPTIONS PGSERVICEFILE
  PGPASSWORD="$("$PY" -c 'import secrets; print(secrets.token_hex(24))')"
  export PGPASSWORD
  printf '%s\n' "$PGPASSWORD" > "$tmp/password"
  initdb -D "$tmp/db" -U "$PGUSER" --auth=scram-sha-256 --pwfile="$tmp/password" --encoding=UTF8 --locale=C >/dev/null
  pg_ctl -D "$tmp/db" -o "-k '' -h $PGHOST -p $PGPORT" -l "$tmp/log" start
  pg_started=yes
  createdb "$PGDATABASE"
  export DATABASE_URL="postgresql+psycopg://$PGUSER:$PGPASSWORD@$PGHOST:$PGPORT/$PGDATABASE"
  export LYCEUM_STRICT_POSTGRES=1 REQUIRE_REDIS=1 REDIS_URL="redis://:$PGPASSWORD@127.0.0.1:16393/0"
  printf 'requirepass %s\n' "$PGPASSWORD" > "$tmp/cache.conf"
  redis-server "$tmp/cache.conf" --port 16393 --bind 127.0.0.1 --save "" --dir "$tmp" > "$tmp/redis-log" &
  redis_pid=$!
  (cd backend && "$PY" -m alembic upgrade head)
  test "$(psql -XAtc 'select version_num from alembic_version')" = 20261228_205
  postgres --version
}
school_pg_check() {
  "$PY" - <<'PY'
from urllib.request import urlopen
import json,os
def read(key,path):
    with urlopen(os.environ[key]+path,timeout=12) as r:
        return json.load(r)
live=read("LYCEUM_BACKEND_URL","/health/live")
ready=read("LYCEUM_BACKEND_URL","/health/ready")
web=read("BASE_URL","/api/backend-health")
assert live["status"]=="ok" and ready["database_mode"]=="postgres"
assert ready["status"]=="ready" and ready["redis"]=="ok"
assert web["ready"] and web["postgres"] and web["redis"]
print("API live, API ready and web health passed")
PY
}
school_pg_restore() {
  pg_dump -Fc -f "$tmp/synthetic.dump" "$PGDATABASE"
  createdb school_restore
  pg_restore --exit-on-error --no-owner -d school_restore "$tmp/synthetic.dump"
  for table in school_sections school_roster school_tasks school_work school_questions; do
    query="SELECT count(*) FROM $table"
    count="$(psql -XAtc "$query")"
    test "$count" -gt 0
    test "$count" = "$(psql -XAt -d school_restore -c "$query")"
  done
  test "$(psql -XAt -d school_restore -c "SELECT count(*) FROM school_work w JOIN school_tasks t ON t.id=w.task_id JOIN school_roster r ON r.section_id=t.section_id AND r.student=w.student WHERE w.score=100 AND w.feedback='Correct sign.'")" = 1
  echo 'Restored all five school tables and verified graded submission with roster.'
}
