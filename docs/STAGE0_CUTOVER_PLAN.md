# Stage 0 — Safe Zero-Loss Cutover Plan (Render PG 18 → Supabase `lyceum-db` PG 17.12)

**Hard Target Completion Date:** **5 January 2027** (2 full days before Render `lyceum-db` expires on **7 January 2027, 21:06 IST**).
**Scope:** Lyceum ONLY (`C:\Users\hp\lyceum-wt-great`). AURA is never touched.

## Cutover Sequence (Step-by-Step — Zero Secrets In Chat)

1. **Step 0.1 — Confirm Target Supabase `lyceum-db` Is Empty (READ-ONLY)**
   - Run `scripts/stage0_1_check_target_empty.ps1`.
   - If ANY table exists in `public`, **STOP immediately** — delete nothing.
2. **Step 0.2 — Lock Down Supabase Data API & `anon` Role BEFORE Any Data Enters**
   - In Supabase Dashboard (`uyjjjlycamkuexlcobzs` → **Project Settings → Data API**): turn OFF Data API (or remove `public` from Exposed Schemas).
   - Run `scripts/stage0_2_apply_and_test_lockdown.ps1` (revokes `public` schema/table privileges from `anon` & `authenticated`, sets `ALTER DEFAULT PRIVILEGES`, enables RLS, and tests live `GET /rest/v1/users` with `anon` key to prove read/write is blocked!).
3. **Step 0.3 — Brief Write-Freeze & Final Backup of Render `lyceum-db`**
   - Pause writes briefly on Render backend (maintenance window ~5–10 minutes so zero rows are lost mid-dump).
   - Run `scripts/stage0_3_backup_render.ps1` to generate BOTH `.dump` (PG 18) and `.pg17.sql` (PG 17 compatible) + SHA-256 checksums + full `rowcounts.json` in `C:\Users\hp\lyceum-backups\stage0-render-backup\`.
4. **Step 0.4 — Restore to Supabase `lyceum-db` (PG 17.12) & 100% Row-Count Parity Check**
   - Run `scripts/stage0_4_restore_and_verify_pg17.ps1`.
   - Confirms target is still empty, restores with `ON_ERROR_STOP=1`, re-applies RLS + `anon` revoke across every restored table, and compares exact row counts of **every single table** between Render and Supabase.
   - Re-run `stage0_2_apply_and_test_lockdown.ps1` after restore to prove `anon` STILL gets blocked on `users`, `school_work`, and `user_learning_sync`!
5. **Step 0.5 — Backend `DATABASE_URL` Switch (ONLY AFTER AHMED'S EXPLICIT "HAAN")**
   - Update `DATABASE_URL` on Render `lyceum-backend-oregon` to Supabase `lyceum-db` connection string (Session Pooler IPv4 or Direct Postgres URL with `?sslmode=require`).
   - Run `alembic upgrade head` if newer migrations are deployed in Stage 1.
   - Resume traffic and verify live `/health/live`, `/health/ready`, and synthetic login/read/write check.
6. **Instant Rollback Plan (Zero Data Loss)**
   - Render `lyceum-db` is **NEVER modified or dropped** during migration (stays intact until 7 Jan 2027).
   - If any issue occurs after Step 0.5: revert `DATABASE_URL` on Render backend back to Render `lyceum-db` immediately — service recovers in < 60 seconds!
