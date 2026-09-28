# EduCore architecture refactor — V20 baseline

The codebase now uses domain/service-oriented names instead of adding another Python file for
every version. Legacy API URLs remain for backwards compatibility.

## Current structure

- `core/` — configuration and security primitives.
- `services/` — reusable business/infrastructure services (learning intelligence, learning paths,
  platform, AI provider, jobs, observability, standards).
- `routers/` — HTTP boundaries; request validation and authorization live here.
- `database/` — persistence boundary kept stable while new global tables are introduced
  (split into topic modules in Sept 2026; see "database.py → database/ package split" below).
- `frontend/index.html` — existing UI preserved and extended with Global Hub + full classroom UI.

## Removed version-sprawl filenames

- `v7_intelligence.py` → `services/learning_intelligence.py`
- `v8_v9_intelligence.py` → `services/learning_paths.py`
- `v10_v19.py` → `services/platform.py`
- `routers/v7.py` → `routers/learning_intelligence.py`
- `routers/v8_v9.py` → `routers/learning_paths_classroom.py`
- `routers/platform_v10_v19.py` → `routers/platform.py`

The URL paths are intentionally not renamed because clients may already depend on `/api/v7`–`/api/v19`.

## database.py → database/ package split (Sept 2026)

`database.py` had grown to ~4,000 lines / 217KB — every table and every persistence
function for every feature level (V1 through Level G), in one file. It's now a package,
`database/`, split into 12 topic modules (schema tables grouped with the functions that
use them, roughly matching the feature levels the file's own comments already used:
V1-V9 core, V10-V19 platform, V20+ global services, gamification, learning intelligence,
auth/entitlement, V24+ social/calls/security, product-feature-state, self-study tools,
Level G API). No file is over ~850 lines, most are 200-500.

**Compatibility:** every name that used to be reachable as `database.<name>` still is —
`database/__init__.py` re-exports everything (see its docstring for the module map).
`import database` and `from database import X` across the rest of the backend did not
need to change, and didn't.

**How the split was verified** (no network/deps available in the environment that did
the split, so this was static, not a test run):
- Every generated module round-trips through `python -m py_compile` cleanly.
- Every name defined at module level in the original `database.py` was diffed against
  the union of names re-exported by the new package — nothing lost, nothing silently
  duplicated.
- Cross-module references were resolved via AST analysis (which function/table
  needs which name from which other module) rather than by hand, then checked for
  import cycles (`social_edges` had to move from the social/calls module into
  `global_services.py` to break one).
- Because `database/core.py` now lives one directory deeper than `database.py` did,
  its default SQLite path gained an extra `..` so it still resolves to the same
  `data/educore.db` location.

**One pre-existing bug this surfaced, not fixed:** the original file defined
`list_flashcards` twice — once for `list_flashcards(note_id)`, later overwritten by
`list_flashcards(user_id, subject=None, due_only=False)`. In a single flat module the
second definition silently wins, so `database.list_flashcards` has always been the
second one in production. `routers/flashcards.py` still calls
`database.list_flashcards(note_id)` expecting the first behavior — that endpoint is
almost certainly returning wrong results today. The split preserved this exact
runtime behavior (renamed the dead first definition to
`_legacy_list_flashcards_by_note` in `database/lms_core.py` rather than deleting or
rewiring it) so as not to change behavior as a side effect of a refactor — this needs
a deliberate human decision, not a silent fix. `test_final_hardening.py` now has a
generalized `test_no_duplicate_function_names_in_database_package` regression test
so a future duplicate like this fails CI instead of shadowing silently.

Also worth a second look, also left unchanged: the unconditional
`metadata.create_all(engine)` that used to run at the very bottom of `database.py`
(now at the end of `database/__init__.py`) executes on every import in every
environment, including production — which sits oddly next to `require_migration_state()`
a few hundred lines away, whose whole job is to fail closed in production if Alembic
hasn't run. Worth gating the same way `init_db()` gates its own `create_all()` call.
