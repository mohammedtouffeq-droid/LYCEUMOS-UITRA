# Social Layer Release - 2026-09-04

Implemented in this release:

- Stable username discovery via the existing `user_id` / `@username` identity.
- Follow requests with pending/accepted/declined state.
- Automatic in-app notifications for follow requests, acceptance, connections and messages.
- Accepting a follow request establishes a mutual follow connection.
- Direct messages are server-side restricted to mutual followers.
- Dedicated `/social` UI for discovery, follow requests, notifications and messaging.
- New Alembic migration: `20260904_90_social_follow_messaging.py`.
- Regression tests in `backend/test_social_follow_messaging.py`.
- International master plan in `docs/INTERNATIONAL_PROJECT_PLAN.md` and `docs/INTERNATIONAL_PROJECT_PLAN.pdf`.

Validation:

- Backend regression suite: 73 passed.
- Social feature tests: 2 passed.
- New social page standalone TSX syntax check: passed.
- Full Next.js dependency install/build was not completed in this environment because `npm install` timed out; no claim of a full production web build is made here.
