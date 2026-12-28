# School workspace

Open **My school** on Home or visit `/school`. Use an enrolled Lyceum backend account. The separate `/classroom` demo uses fictional identities and cannot supply access to this workspace. Social sign-in and guest storage do not create a school session. On a shared device, sign out of school before leaving.

## Teaching a class

1. An institution administrator confirms existing account IDs through the institution's established process and assigns active roles through the existing membership service. The backend endpoints are `POST /api/global/institutions` and `POST /api/global/institutions/{institution_id}/members`. A new student account alone grants no section access.
2. An active teacher creates a section or an institution administrator assigns it to an active teacher. The assigned teacher opens **Roster** and enrolls active student IDs from that same institution. Enrollment gives access to earlier assignments too.
3. Publish a title and instructions in **Assignments**. A student can save a private draft, resume after signing in on another device, and submit once. Unsaved edits are lost when leaving the form. A stale draft cannot overwrite newer work. Copy unsaved text before reloading after a conflict.
4. The teacher opens **Refresh**, reads submitted answers and returns a score from 0 through 100 and feedback once. **Report** counts active enrollment times assignments. A zero is a score. Missing submissions, drafts and ungraded answers contribute no scores. Removing enrollment revokes subsequent section requests and retains the records for possible re-enrollment.
5. **Private questions** supports individual questions and replies between the assigned teacher and each enrolled student. Use **Refresh** to retrieve new work. The feature does not broadcast student content.

## Operations and tests

Configure the web server's `LYCEUM_BACKEND_URL` to the trusted FastAPI origin. Use HTTPS outside loopback. The school proxy uses a separate session cookie scoped to `/api/school`. It returns an unavailable state when upstream services fail. The production school router requires Postgres. Do not enable demo mode for this workflow.

For an isolated local run, install backend development requirements in a virtual environment and web dependencies in `apps/web`. Install the Chromium browser for the project's Playwright version. Run `npm run verify` in `apps/web`, then `bash scripts/check_school.sh` at the repository root with the virtual environment active. This uses disposable SQLite, generated credentials, local servers on ports 8168 and 3158 and two browser contexts. Use a clean environment without external service settings. In the backend directory use `ENVIRONMENT=test DATABASE_URL=sqlite:///:memory: python -m pytest -q test_school.py` for role, isolation, stale draft and scoring checks.

Before a production rollout, back up and restore to an isolated target, rehearse Alembic revision `20261228_205` on staging PostgreSQL, test with synthetic accounts, and verify membership removal, sign-out, storage durability and concurrent requests. The previous release can ignore the new tables. To roll back the app, revert the web and API release together while retaining the tables. The migration refuses to drop populated tables.

## Boundaries and extended capabilities

In addition to section assignments, submitted scores, private drafts and teacher questions, this branch adds and verifies:

- **Cloud personal learning progress sync** (`GET/POST /api/school/sync`, `POST /api/school/sync/reset`) for Matrices recovery progress, student profile, lecture bookmarks, watch history, saved concepts and flashcards, with optimistic version concurrency and strict per-user isolation.
- **Verified institutional onboarding & scoped invites** (`POST /api/school/onboarding/request`, `GET /api/school/onboarding/requests`, `POST /api/school/onboarding/{req_id}/approve`, `POST /api/school/institutions/{iid}/invites`, `POST /api/school/onboarding/redeem`) gated by platform-admin approval.
- **Secure account recovery** (`POST /api/school/recovery/request`, `POST /api/school/recovery/confirm`) with zero account enumeration, SHA-256 hashed 15-minute single-use tokens, and scrypt password updates.
- **Live multiplayer study rooms verification** (`backend/routers/study_rooms.py` tested with two authenticated scholars, non-member 403 enforcement, persisted chat, safety reporting/blocking, and room leave).
- **Local PostgreSQL 18.7 migration, test, and `pg_dump` -> `pg_restore` drill** (`20261228_205` and `20261228_206`, 211/211 tables verified) plus a zero-secret Render backup helper at `scripts/backup_render_postgres.ps1`.

Remaining production actions outside local verification: running `scripts/backup_render_postgres.ps1` privately against Render `lyceum-db` (before 7 January 2027), grade amendments, and production deployment after operator sign-off. Record retention and account deletion must include these tables before using real student data.
