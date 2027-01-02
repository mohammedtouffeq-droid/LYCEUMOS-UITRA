# Stage 0 migration rehearsal

The recorded source expiry is 7 January 2027 at 21:06 IST. Ahmed should confirm it in the provider dashboard and choose a retention plan before 5 January. A passing rehearsal only qualifies the tested backup for review. Keep the original database and its previous backups intact.

## Before maintenance

- Identify the exact source, destination, all writers, connection pools and any independent SQLite or Supabase stores. Never reuse the study rooms database. Require a fresh, dedicated PostgreSQL 17 target with an empty public schema. Inventory objects outside public and external dependencies separately.
- Use a restricted encrypted directory outside Git for sensitive backups. Protect the terminal and local process list. Supply SOURCE_DATABASE_URL and TARGET_DATABASE_URL privately. Use current patched client binaries that support psql restricted mode. No credentials belong in tickets, screenshots, logs or commit history.
- First rehearse the entire procedure with synthetic data, accented text, Telugu, multiline rows and failed restore cases. PostgreSQL 18 output may contain features PostgreSQL 17 cannot import. Stop on any error. Never remove safety directives or rewrite COPY text to force a restore.
- Confirm the target project in its dashboard, disable its Data API or remove public from exposed schemas, and keep app traffic off the target. Use a dedicated maintenance connection.

## Run in order from scripts

1. Run stage0_1_check_target_empty.ps1. Resolve errors by choosing an appropriate new target. Never clear a populated schema.
2. Run stage0_2_apply_and_test_lockdown.ps1. It checks for an empty schema again in the transaction before changing default privileges. The script checks database roles even when the optional REST check is disabled.
3. Freeze every source writer before the final backup and keep writes paused through validation. Run stage0_3_backup_render.ps1 with PostgreSQL 18 client tools. It creates a custom archive, extracts public schema SQL from that same archive and separately samples table counts. Counts require the freeze. Preserve the three files and their checksum sidecars together. Trust only a backup from a known source. Sidecars alone cannot prove authenticity.
4. Run stage0_4_restore_and_verify_pg17.ps1 with -SqlFile and -SourceRowCountsJson from the same run. It checks hashes before connecting, then checks the target, imports, applies lockdown and checks roles and table counts within a single transaction. A failed or interrupted client requires independent target inspection. Do not retry against an occupied schema.
5. Run stage0_2_apply_and_test_lockdown.ps1 -VerifyOnly. The optional -SupabaseRestUrl and SUPABASE_ANON_KEY must refer to this same target. The optional GET probe requests zero records. A denial could also mean an invalid key. It does not test writes. Independently verify permissions before release.
6. Compare schema revisions, constraints, indexes, sequence positions and representative synthetic app data. Verify isolated backend readiness and login, enrollment, submission and reporting before any production change. Row counts alone cannot establish content equality.

## Decision and rollback

Only Ahmed can approve production cutover. Keep writes frozen during endpoint change and initial smoke checks. Before reopening writes, rollback can redirect the backend to the intact source after checking connectivity. Once any new writes have reached the destination, stop writers and reconcile changes before reverting. A blind rollback can lose those writes. Record each decision, timings and redacted test results.

## Existing health check in the dedicated destination

On 2 January the dedicated PostgreSQL 17 target had no public tables, types or relations, but it had one postgres-owned, security-definer health function. The default preflight rejects it. Never drop the function to pass this check. The separate study-rooms project is out of scope.

After explicit destination approval, a maintainer can enable the narrowly scoped guard for this specific function by setting the libpq session option `-c lyceum.allow_verified_ping=on` in PGOPTIONS only for the maintenance session. Preserve and restore any prior PGOPTIONS. The guard compares the complete PostgreSQL function definition fingerprint, name, signature, owner, return type and client privileges without calling the function. It still rejects other objects, schema access by either client role, or a changed definition. Leave the option unset for a pristine target. If it fails, stop and recheck the destination. Setting this option does not freeze source writes, authenticate the target or approve a cutover.

The deployed server has a different schema from newer development branches. Match the source snapshot to the deployed revision. For the owner-run read-only snapshot and evidence checklist see [recovery operations](../infrastructure/backup/README.md). Check that the destination contains zero relations, that API clients cannot reach the schema, and that the health function is still unchanged after restoring. Do not include passwords in commands or URLs on process command lines. Use a protected libpq service definition and password file for the maintenance connection.
