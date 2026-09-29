# AI Reality Check — Verification

## Production flow
Mark complete -> start a 45-second conceptual check -> student explains -> evidence scoring -> pass OR repair -> learning-answer evidence -> Learning Graph-derived analytics -> retest.

## Verification
- Full pytest: 212 passed
- Alembic: 197 -> 198 -> 199 passed
- Alembic rollback/re-upgrade: 199 -> 198 -> 199 passed
- Routes: 663 registered, 663 unique
- Reality endpoints: POST /api/reality-check/start and POST /api/reality-check/{check_id}/submit
- Weak/strong scoring tests: passed

## Integrity
The AI result is learning evidence, not an irreversible grade. Failed checks generate a repair path; successful checks generate positive evidence.
