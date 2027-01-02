# Recovery operations

## PostgreSQL 18 export before the free instance expires

The owner should use a restricted, encrypted volume outside Git. Use Python 3.11+ with the backend's psycopg binary dependency, libpq 17+ with system root certificates, and patched PostgreSQL 18 clients. Run the following from the repository root in a private Windows PowerShell terminal. Verify the executable paths and the directory's permissions first.

```powershell
python infrastructure/backup/snapshot.py --bin "$HOME/tools/pgsql-18/pgsql/bin" --out "$HOME/lyceum-recovery"
```

Enter the external Oregon database URL only in the hidden local prompt. Do not put credentials in messages, flags or source files. Stop if certificate validation fails. Use a trusted system certificate store. The output contains the full database in plaintext on disk. Keep it on encrypted owner-only storage. The Linux destination must be owned by the operator and mode 0700. The Windows destination must already have equivalent ACLs. Protect the workstation and process environment.

The tool uses a read-only, repeatable-read snapshot for both pg_dump and the table inventory. It checks archive readability and writes a custom archive, public-schema candidate SQL, counts and SHA-256 sidecars in a new directory. Partial files stay private. Only a folder with EXPORT_COMPLETE qualifies for rehearsal. Hashes detect accidental corruption. Keep a second copy on independent encrypted storage. No automatic deletion, destination writes or traffic changes.

## Validation and rollback

1. Inventory the source again before transfer. The live schema and a later development branch may differ. Confirm source, target and current writers privately. Keep the independent study-rooms database separate.
2. PostgreSQL 18 output is a candidate for version 17. Restore first to an isolated empty target. Use [the reviewed Stage 0 procedure](https://github.com/mohammedtouffeq-droid/LYCEUMOS-UITRA/blob/7449e51fb17fca39eb8114266c5af3b06901a609/docs/STAGE0_CUTOVER_PLAN.md) with the matching SQL and counts. Keep Data API access disabled, RLS enabled and public client roles denied. Verify sequences, constraints, migrations, trigger behavior, row counts and content. Reject permission errors or partial restores. Never clear a populated target.
3. Before a separately authorized cutover, freeze every writer and repeat with a fresh final snapshot and empty destination. Retain the old connection securely. After switching, check readiness, sign-in and a synthetic save/reload before allowing traffic. If validation fails before accepting writes, restore the old connection while the old service still works. If new writes exist, keep writes paused and reconcile before reverting.
4. A successful export does not extend the original expiry. A successful restore does not change the app connection. Verify both the active destination and a recoverable backup before closing the incident.

Run offline tooling checks with `python -m unittest discover -s infrastructure/backup -p test_snapshot.py`. These simulate the command interface and cannot certify a real restore.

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

