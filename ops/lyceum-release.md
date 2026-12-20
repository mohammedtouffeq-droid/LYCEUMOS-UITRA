# Lyceum study release

## Service ownership

The Next.js app is in `apps/web`. The FastAPI service is in `backend`. Confirm the connected repository, branch and revision on each host. A successful web build does not indicate backend readiness. Do not import Vercel secrets into the client or a public repository.

## Access checks before opening registration

- Keep the application in guest and password mode while the email service is unavailable. Configure the exact Google redirect origin with path `/login`.
- Review both existing Supabase OTP functions on a staging copy. Require expiry, single use, invalidation on resend, attempt limits and send throttling. Disable any legacy direct OAuth shortcut. Apply `ops/supabase/otp_permissions.sql` only after migrating any old clients to the web endpoints. Confirm the anonymous and signed-in client roles cannot issue or verify codes directly.
- Add server-only `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY` and `LYCEUM_OTP_FROM` with a verified sender to the deployment environment. Keep Google and Supabase public identifiers separate. Check an actual inbox, a wrong code, an expired code and a replay. The application never displays a login code.
- Validate database row-level security with two test accounts and a third unrelated account. Reads and writes to direct messages require accepted follows in both directions. Verify revocation and blocking at the database, media access, group admin permissions and private call signalling. Confirm the deployed message schema accepts `call_event`. An inbox broadcast only carries a message ID. The database is the authority.
- Confirm the database awards a solution bounty once, checks author and answer ownership, and enforces permitted amounts. The client guards against duplicate acceptance. The multi-step award flow still needs a database transaction and a reconciliation path for failed awards.
- Use isolated test accounts and a staging Supabase project for end-to-end social tests. Load-test rooms, calls and moderation before inviting large groups. Guest credentials are temporary. Do not use guest sessions for durable student records.

## Curriculum

Each pack is an outline. Worked examples are original practice material, with a board link for the official syllabus. Run the following from the repository root after adding content.

```sh
PYTHONPATH=backend python backend/scripts/export_lesson_index.py
PYTHONPATH=backend python backend/scripts/export_lesson_index.py --check
```

Pack progress is optional and device-local. Clearing the checkbox forgets that selection and those check-ins. Saved flashcards are independent. YouTube searches and pasted links use catalog entries. Check each entry's actual availability and educational relevance before using it in a class.

## Server checks

Build the backend from its own directory using `pip install -r requirements.txt`. Run `alembic upgrade head` against a staging database first. Use `sh start-render.sh` as the Render start command. The service needs a working PostgreSQL URL, Redis URL, a strong JWT secret and explicit allowed origins. If an existing instance reports SQLite fallback, preserve its data before restarting it. An empty replacement database will not contain those records. Check both `/health/live` and `/health/ready` for status 200, the database mode and current revision. Check migration logs independently. A SQLite check alone does not verify hosted PostgreSQL. Run the web verification, backend tests and Android export before deploying. The backend unit suite denies outbound network connections and uses sample metadata for provider tests.
