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

## Boundaries

This release covers section assignments, submitted scores, private drafts and teacher questions. It does not merge device-local Matrices activity, bookmarks or watch history into the school account. Live peer rooms, verified institutional onboarding, account recovery, grade amendments and public deployment require separate work. Record retention and account deletion must include these new tables before using real student data.

## Matrices pilot • v1

In **Assignments**, open **Matrices**, choose A or B in English, Roman Hindi or Spanish, then check the actual wording before assigning. Publish A first. B is an optional second independent check that the instructor can publish manually about two days later. The activity language changes the question, not the entire interface. Translations need local educator review.

Submit the two signed products, sum and dimensions in order, separated by commas. The teacher report shows the first discrepancy by category, missing work and the key. It recognises exact v1 title and prompt combinations. Edited or unfamiliar questions do not acquire an automatic mark. A bare number is sent for review. Only the assigned teacher can issue a grade. Counts reflect the active roster. They are not paired learning outcomes. The UI hides a previously published language and form in the picker, but this is not a transactional duplicate lock.

## Disposable PostgreSQL rehearsal

Run `bash scripts/check_school.sh --postgres` as a non-root user with compatible PostgreSQL server/client binaries, redis-server and the browser dependencies on PATH. Use a clean local test environment. The harness starts temporary loopback services on ports 55441 and 16393 in addition to the app ports. It requires Redis, sets strict PostgreSQL, applies migrations, checks both API health endpoints and web backend health, runs the two-session browser test with synthetic accounts and restores a custom-format dump to a second database in the same temporary cluster. It checks five school table counts and reads back a grade joined to its roster. The cluster and sample dump are temporary. This test neither connects to a hosted database nor establishes production recovery.

Run the existing SQLite path without the flag. An isolated local rehearsal on PostgreSQL 16.2 and Redis 6.2 passed in development. Production version parity, an independent backup on a separate host, release permissions, concurrent submissions and the production rollback rehearsal remain separate checks.
