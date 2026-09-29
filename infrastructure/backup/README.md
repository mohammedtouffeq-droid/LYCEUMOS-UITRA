# Backups

Two scripts here — use the one that matches your `DATABASE_URL`.

## backup_sqlite.py — use this for the 0-cost setup
If you haven't set `DATABASE_URL` (or it's unset/blank), Lyceum uses a local
SQLite file at `data/educore.db`. This is the default for a ₹0 launch.

    python3 infrastructure/backup/backup_sqlite.py

Writes a timestamped copy + checksum to `backups/`. Uses SQLite's own
online-backup API, so it's safe to run while the server is live — it won't
corrupt the file even if someone is using the app at that exact moment.

Restore:

    python3 infrastructure/backup/backup_sqlite.py --restore backups/lyceum-<timestamp>.db

(This saves a safety copy of your current database before overwriting it.)

## backup_postgres.sh — only if you later move to Postgres
If you outgrow SQLite and set `DATABASE_URL` to a real Postgres connection
string (e.g. Render's free Postgres, or Supabase's free tier), switch to
this script instead — it uses `pg_dump`, which SQLite backups don't need.

    DATABASE_URL=postgres://... ./infrastructure/backup/backup_postgres.sh

## Scheduling either one for free
- **Render.com**: free Cron Jobs feature, set to run daily.
- **GitHub Actions**: a scheduled workflow (`schedule:` trigger) — free
  minutes cover a small daily job easily.
- Or just run it by hand before any risky change (schema edits, bulk data
  import, etc.) until you're ready to automate it.
