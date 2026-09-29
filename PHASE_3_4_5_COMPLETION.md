# Lyceum V23 — Phase 3 / Phase 4 / Phase 5 Engineering Completion

## Scope
This release extends the V23 master codebase without deleting, simplifying, downgrading, or replacing existing Lyceum functionality.

## Phase 3 — Learning Core Completion
- Persistent `review_items`, `schedule_state`, and `review_attempts` tables.
- Confidence + correctness + difficulty are converted to a bounded recall quality signal.
- Adaptive interval/ease/memory-strength scheduling with failure lapses and rescheduling.
- Review attempts feed the existing Personal Learning Graph as additive evidence.
- Existing flashcard/revision systems remain intact.
- Student APIs for item creation, due queue, recall, and overview.

## Phase 4 — Classroom / Assignment Completion
- Versioned assignment rubrics.
- Attachment configuration, extension allow-list, size limits, required-attachment state.
- Submission version history and content hashes.
- Similarity reports across assignment submissions.
- AI pre-grade suggestions are non-final and teacher-controlled; deterministic offline rubric fallback remains available.
- Teacher final grade history and explicit override audit events.
- Assignment detail API exposes current rubric and submissions.
- Secure attachment storage/retrieval with student/teacher ownership checks.

## Phase 5 — Universal Search
- Rebuildable persistent index over courses, translated course content, notes, resources, assignments and flashcards.
- Permission-aware search using active enrollment or teacher ownership; admins can search global content.
- Token scoring, exact phrase/title boosts, snippets, result grouping.
- Entity type, language, subject, course, level and date filter parameters.
- Search index run tracking with completed/failed states.
- Frontend Universal Search page added without removing existing navigation.

## Database / migration verification
- Alembic chain reaches `20260910_181`.
- `alembic check` reports no schema drift.
- Backend Python compilation passes.

## Automated verification
- Phase 3/4/5 end-to-end regression: PASS.
- Final hardening regression: PASS.
- Combined result from the dedicated release run: 15 passed.

## Important verification limitation
The repository's full historical pytest collection still contains tests with global SQLite/import state assumptions. In combined runs, legacy Phase 1/2 tests can leak state across reloaded database modules, and a pre-existing `daily_minutes` regression (`30` expected vs `60` returned) remains outside Phase 3–5. These are not represented as Phase 3–5 failures and were not masked or deleted.

Frontend production build/typecheck was not claimed as passed in this environment because the repository did not have the required TypeScript dependency installed. The new TSX files were syntax-reviewed and backend API integration was tested; a clean `npm install` + Next.js production build is still the final environment-level verification step.
