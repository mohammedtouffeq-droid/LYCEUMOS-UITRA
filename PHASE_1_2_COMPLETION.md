# Lyceum V23 — Phase 1 + Phase 2 Completion

## Master rule
This work is additive. Existing V23 functionality is preserved. No feature is intentionally removed or reduced.

## Phase 1 — Foundation Hardening
- Transaction wrapper with transient deadlock/serialization/lock detection.
- Exponential backoff with bounded retry count and safe rollback via per-attempt transactions.
- Idempotency key persistence with payload-hash mismatch protection and cached response state.
- Durable dead-letter queue with attempts, max attempts, failure metadata, replay state and admin inspection/replay endpoints.

## Phase 2 — Security + Privacy
- Per-device security sessions with browser/OS/device metadata, last-seen state, current-session detection and per-session revoke.
- Logout-everywhere support remains compatible with the existing V23 flow.
- Privacy export now covers FK-linked and common ownership-key data across the database and persists integrity-checked downloadable artifacts with expiry.
- Account deletion walks database foreign-key dependencies and removes account-owned operational records before removing the user record.
- Security audit evidence is retained as append-only compliance evidence; a pseudonymous deletion tombstone is appended after account deletion.
- Audit entries carry request/network context fields where supplied plus an integrity hash.
- SQLite/PostgreSQL triggers prevent audit UPDATE/DELETE after migration.

## Verification
The new migration is `20260910_170_phase1_phase2_hardening`.

Regression/smoke checks performed:
- Existing V23 security + production completion suite: 7 passed.
- Fresh database migration through all revisions to `20260910_170`: passed.
- Disposable account session/export/deletion/append-only audit smoke test: passed.
- Phase 1/2 regression tests are included in `backend/test_phase12_hardening.py`.

## Existing-suite note
The full legacy backend collection still has one pre-existing regression in `backend/test_learning_regression.py`: it expects `daily_minutes == 30` while the current V23 code returns `60`. This was not changed during Phase 1/2 because it belongs to the existing learning-usage baseline and changing it here would be unrelated scope reduction/risk.
