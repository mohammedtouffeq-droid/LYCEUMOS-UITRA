# Lyceum V23 — Phase 1–5 Hardened Verification

## Master-base preservation

This release starts from the supplied `Lyceum_PRODUCTION_V23_COMPLETED_FULL.zip` and the previously hardened Phase 1–2 V23 state. Existing source files were preserved; the Phase 3–5 work is additive/integrated rather than a replacement project.

## Phase 1 — Foundation Hardening

- Transaction retry wrapper for transient deadlock/serialization/lock errors.
- Bounded exponential backoff with jitter.
- Persistent idempotency records with request-payload conflict detection and expiry handling.
- Durable DLQ records with attempts, retry metadata, replay state and admin inspection/replay APIs.
- Safe transaction rollback behavior.

## Phase 2 — Security + Privacy

- Per-device active-session manager with browser/OS/device metadata, expiry, last-seen and current-session identification.
- Single-session revoke and logout-all.
- Privacy export artifact with SHA-256 integrity validation and expiring download.
- Privacy request lifecycle (`processing` → `completed` / `failed`).
- Dependency-aware account data purge while retaining pseudonymized immutable security-audit evidence.
- Append-only audit enforcement plus chained hashes for new audit entries and a verification endpoint.

## Phase 3 — Learning Core

- Persistent review items, review attempts and schedule state.
- Adaptive recall quality, memory strength, ease factor, repetitions, lapses, interval and due time.
- Failed recall can surface a blocking prerequisite repair recommendation through the existing Personal Learning Graph.
- Recall evidence updates learner mastery and next-review state.
- Existing V3 revision scheduling remains intact; this is an additive adaptive layer.

## Phase 4 — Classroom

- Versioned rubrics and assignment configuration.
- Versioned student submissions with late-status handling.
- Configurable attachment requirements, extensions and size limits.
- Similarity reports against prior submissions.
- AI pre-grade is a suggestion only; teacher final grade remains authoritative.
- Teacher grade history and audit event.
- Final grading feeds learning evidence.

## Phase 5 — Universal Search

- Permission-aware indexed search.
- Courses, translated courses, notes/lessons, resources, assignments, flashcards and knowledge topics.
- Conversation transcript chunks and audio metadata use a dedicated string-ID media index.
- Query normalization, relevance scoring, phrase/title boosts, snippets and grouped result types.
- Course, topic/entity type, subject, language, level and date filters.
- Rebuild/index-run tracking.

## Regression verification

- Full backend pytest suite: **191 passed, 0 failed**.
- Python backend compile check: **PASS**.
- FastAPI route audit: **587 unique route/method pairs, 0 duplicates**.
- Alembic fresh upgrade to head: **PASS**.
- Alembic downgrade to `20260910_170` and re-upgrade to head: **PASS**.
- Final migration head: **`20260910_182`**.
- Required Phase 1–5 tables verified present after migration.
- Web TypeScript/TSX syntax parser: **43 files PASS**.

## Fixed during final audit

1. The earlier Phase 1/2 pytest database-isolation bug was fixed so tests no longer reuse stale SQLAlchemy engines.
2. The V7 `daily_minutes == 30` regression test was converted from import-time assertion to an isolated pytest test.
3. Legacy call tests were isolated from stale block/session state.
4. Global-platform rate-limit tests now reset test-only limiter state between cases.
5. The `20260903_70` Alembic migration had an index-inspection bug that could attempt to recreate an existing `attempt_answers` index. It is now idempotent.
6. Phase 5 now indexes transcript chunks and audio metadata without forcing string media IDs into the integer legacy search table.
7. Assignment attachment upload now honors the assignment's configured extension and size limits.
8. Late submissions are rejected when the teacher has disabled late submissions.

## Web build limitation

The repository's `apps/web` package does not contain a lockfile and the required Next.js/React dependency tree was not available in the verification environment. Full `next build` and TypeScript typecheck therefore cannot honestly be marked PASS here. The source-level TypeScript/TSX syntax check passes all 43 files.

This is an environment/dependency-verification limitation, not a claim that the production web build has been successfully verified.

## Phase 6-8 final hardening update
- Final Alembic head: `20260910_191`.
- Full backend regression after Phase 6-8 hardening: **192 passed / 0 failed**.
- Focused Phase 1-8 security/classroom/intelligence regression: **18 passed / 0 failed**.
- Web parser: **45 TypeScript/TSX files, 0 parse failures**.
- Route registration: **608 unique routes, 0 collisions**.
- Database top-level duplicate-function audit: **0 duplicates**.
- Phase 6-8 includes real bookmark intelligence, teacher AI/similarity workflow, authenticated support desk and provider-neutral SMS delivery records.
- The web dependency install was attempted but timed out before `node_modules` was available; therefore a Next.js production build/typecheck is intentionally not claimed as verified in this environment.
