#!/usr/bin/env python3
"""
backup_sqlite.py
-----------------
Zero-cost backup for the default SQLite database (data/educore.db).

Why not just `cp` the file? SQLite can be mid-write when you copy it,
which risks a corrupt backup. This uses SQLite's own online backup API
(the same thing the `sqlite3` CLI's `.backup` command uses), which is
safe to run while the server is live.

Usage:
    python3 backup_sqlite.py
    python3 backup_sqlite.py --db ../data/educore.db --out ../backups --keep-days 14

Suggested free scheduling options (no paid cron service needed):
  - Render.com: Settings -> Cron Jobs (Render's free-tier cron runs on a
    schedule you set, e.g. daily at 3am).
  - GitHub Actions: a scheduled workflow that SSHes in or calls a backup
    endpoint — free for public repos, generous free minutes for private ones.
  - Or just run it by hand before you make risky changes.
"""
import argparse
import hashlib
import os
import shutil
import sqlite3
import sys
import time


def backup(db_path: str, out_dir: str, keep_days: int) -> str:
    if not os.path.exists(db_path):
        print(f"No database found at {db_path} — nothing to back up yet.", file=sys.stderr)
        sys.exit(1)

    os.makedirs(out_dir, exist_ok=True)
    stamp = time.strftime("%Y%m%dT%H%M%SZ", time.gmtime())
    out_path = os.path.join(out_dir, f"lyceum-{stamp}.db")

    # Online backup API: safe even if the app is actively writing to the DB.
    source = sqlite3.connect(db_path)
    dest = sqlite3.connect(out_path)
    with dest:
        source.backup(dest)
    source.close()
    dest.close()

    # Checksum alongside it, so you can later verify the backup wasn't
    # truncated or corrupted in transit (e.g. after downloading it).
    sha256 = hashlib.sha256()
    with open(out_path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            sha256.update(chunk)
    with open(out_path + ".sha256", "w") as f:
        f.write(f"{sha256.hexdigest()}  {os.path.basename(out_path)}\n")

    print(f"Backup written: {out_path}")

    # Prune old backups so a free-tier disk doesn't slowly fill up.
    cutoff = time.time() - keep_days * 86400
    removed = 0
    for name in os.listdir(out_dir):
        if not name.startswith("lyceum-"):
            continue
        full = os.path.join(out_dir, name)
        if os.path.isfile(full) and os.path.getmtime(full) < cutoff:
            os.remove(full)
            removed += 1
    if removed:
        print(f"Pruned {removed} backup file(s) older than {keep_days} days.")

    return out_path


def restore(backup_path: str, db_path: str):
    """Restore a .db backup over the live database. Makes a safety copy of
    the current database first, in case the backup turns out to be wrong."""
    if not os.path.exists(backup_path):
        print(f"Backup file not found: {backup_path}", file=sys.stderr)
        sys.exit(1)
    if os.path.exists(db_path):
        safety = db_path + f".before-restore-{int(time.time())}"
        shutil.copy2(db_path, safety)
        print(f"Current database saved to {safety} before restoring.")
    shutil.copy2(backup_path, db_path)
    print(f"Restored {backup_path} -> {db_path}")


if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    default_db = os.path.join(here, "..", "data", "educore.db")
    default_out = os.path.join(here, "..", "backups")

    parser = argparse.ArgumentParser(description="Backup or restore the Lyceum SQLite database.")
    parser.add_argument("--db", default=default_db, help="Path to the SQLite database file.")
    parser.add_argument("--out", default=default_out, help="Directory to write backups into.")
    parser.add_argument("--keep-days", type=int, default=14, help="Delete backups older than this many days.")
    parser.add_argument("--restore", metavar="BACKUP_FILE", help="Restore this backup file over the live database instead of taking a new backup.")
    args = parser.parse_args()

    if args.restore:
        restore(args.restore, args.db)
    else:
        backup(args.db, args.out, args.keep_days)
