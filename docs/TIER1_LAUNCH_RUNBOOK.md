# Lyceum Tier 1 Launch & Data Survival Runbook

## 1. Migrate Render `lyceum-db` Before 7 January 2027 (21:06 IST)
Run privately in PowerShell (never paste credentials into chat or commit `.env` files):

```powershell
$env:SOURCE_DATABASE_URL = "<render-external-postgres-18-url>"
$env:TARGET_DATABASE_URL = "<permanent-supabase-or-neon-postgres-url>"
powershell -ExecutionPolicy Bypass -File "C:\Users\hp\lyceum-wt-great\scripts\migrate_postgres_to_permanent.ps1"
```

This creates a SHA-256 verified custom dump in `C:\Users\hp\lyceum-backups\pg-migration\`, verifies archive TOC with `pg_restore --list`, restores into the permanent PostgreSQL target, runs `alembic upgrade head` (through `20261228_207`), and confirms 100% table and aggregate row parity without printing PII.

## 2. Production Environment Variables (Zero-Hardcode)

### Render Backend (`lyceum-backend-oregon`)
- `DATABASE_URL` = permanent PostgreSQL URL (after Step 1 parity passes)
- `LYCEUM_STRICT_POSTGRES` = `1`
- `ENVIRONMENT` = `production`
- `JWT_SECRET` = strong 64-char random secret
- Email delivery (choose one):
  - **Resend (recommended):** `RESEND_API_KEY`, `LYCEUM_EMAIL_FROM` (e.g. `Lyceum <noreply@yourdomain.com>`)
  - **SMTP/STARTTLS:** `SMTP_HOST`, `SMTP_PORT` (`587`), `SMTP_USER`, `SMTP_PASSWORD`, `LYCEUM_EMAIL_FROM`
- `GOOGLE_CLIENT_ID` = your verified OAuth Web Client ID

### Vercel Web (`lyceumos-uitra`)
- `LYCEUM_BACKEND_URL` = `https://lyceum-backend-oregon-r2ns.onrender.com` (HTTPS required)
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID` = same verified OAuth Web Client ID
- `GOOGLE_CLIENT_SECRET` = OAuth Client Secret (if using redirect code flow)
- `LYCEUM_LOCAL_DEMO_MODE` = `false`
- `NEXT_PUBLIC_LYCEUM_LOCAL_DEMO_MODE` = `false`

## 3. Production Push & Verification Order
1. Confirm Step 1 (`MIGRATION_VERIFIED=TRUE`) and update Render `DATABASE_URL`.
2. Merge/push `feat/lyceum-great-integration` to `main` (triggers Vercel + Render deploys).
3. Verify `/health/live`, `/health/ready`, `/school` sign-in, `/api/school/email-status`, Cloud Sync round-trip, and GDPR export on live URLs with a synthetic test account.
