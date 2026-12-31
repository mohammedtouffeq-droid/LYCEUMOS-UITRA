"""
database
--------
SQLAlchemy database package -- local pe SQLite (koi setup nahi chahiye),
production mein DATABASE_URL set karke PostgreSQL.

This used to be a single ~4,000-line database.py file. It has been split
into topic modules for maintainability; nothing about the public API
changed. Existing code that does `import database` or
`from database import <name>` keeps working exactly as before -- every
name that used to live at module level in database.py is re-exported here.

Modules (in the order they're wired together below):
  core                    -> engine, metadata, DATABASE_URL
  schema_core             -> V1-V9 tables (users, courses, notes, quizzes, ...)
  schema_platform         -> V10-V19 platform tables (classroom, careers, ...)
  global_services         -> V20+ cross-cutting persistence services
  lms_core                -> core LMS functions (users/courses/notes/quizzes/attempts/...)
  gamification            -> [V4] XP, badges, teacher class insights
  learning_intelligence   -> [V5-V9] goals, mastery, learning paths, classroom
  auth_entitlement        -> auth, identity, subscriptions, usage entitlement
  social_calls_security   -> [V24+] social graph, calls, account security
  product_state           -> generic product-feature-state store
  self_study_tools        -> flashcards, formula sheets, PYQ bank, mock tests, ...
  level_g_api             -> [Level G] public API gateway persistence

See REFACTOR_NOTES.md in this package for how the split was done and how
it was verified against the original file.
"""

from .core import engine, metadata, DATABASE_URL, _default_sqlite_path, DB_BACKEND_MODE, DB_FALLBACK_REASON

from .schema_core import *
from .schema_platform import *
from . import school
from . import tier3
from . import blueprint
from .global_services import *
from .lms_core import *
from .gamification import *
from .learning_intelligence import *
from .auth_entitlement import *
from .social_calls_security import *
from .product_state import *
from .self_study_tools import *
from .level_g_api import *
from .production_features import *

# A few private helpers are used directly as `database._name(...)` by other
# backend modules (checked against the codebase before this split), so they
# need an explicit re-export -- `import *` skips underscore-prefixed names.
from .schema_platform import _now, _one
from .auth_entitlement import _parse_dt

# Schema creation is controlled by init_db() in development/test and by
# Alembic in production. Importing this package must never mutate the DB;
# otherwise `alembic upgrade head` can race against metadata.create_all().
from .phase1_hardening import *
from .phase2_security import *

from .phase345 import *

from .phase678 import *

from .phase91012 import *
from .tier1 import *
from .tier23 import *
from .camera_canvas import *

from .tier34 import *

from .tier56 import *
from .video_library import *
