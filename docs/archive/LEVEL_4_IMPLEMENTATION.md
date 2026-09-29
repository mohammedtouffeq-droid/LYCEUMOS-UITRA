# Level 4 — AI remembers each student's learning journey

## Implemented
- Bayesian Knowledge Tracing (BKT) update per micro-skill.
- Ebbinghaus-style retention decay with per-skill half-life and next-review scheduling.
- Micro-skill storage with syllabus path and attempt/time benchmarks.
- Repeated error archetype vault and active misconception log.
- Cognitive learning profile: focus threshold, optimal time matrix, explanation preferences, goals, frustration/patience signals.
- Three-tier durable memory: current session (Level 3), episodic SQL memory episodes, and semantic skill mastery graph-compatible records.
- Cross-session context injection into Level-3 Tutor prompts using weak and due skills.
- Journey analytics and spaced-review dashboard.
- Authorized self/parent/teacher/institution-admin memory export.
- Explicit APIs for recording verified attempts and updating learning preferences.

## Privacy boundary
Learning memory is educational state, not a clinical or psychological diagnosis. Frustration/patience signals are bounded personalization features and should not be presented as mental-health conclusions. Parent/teacher exports are access-controlled.

## APIs
- `GET /api/ai-tutor/pedagogy/memory/journey`
- `GET /api/ai-tutor/pedagogy/memory/profile`
- `POST /api/ai-tutor/pedagogy/memory/profile`
- `POST /api/ai-tutor/pedagogy/memory/attempt`
- `GET /api/ai-tutor/pedagogy/memory/context`
- `GET /api/ai-tutor/pedagogy/memory/export/{student_id}`

## Data model
`learner_skill_mastery`, `learner_error_patterns`, `learner_misconceptions`, `learner_memory_episodes`, and `learner_profile_memory` are included in the canonical SQLAlchemy metadata and Alembic revision `20260905_110_level4_memory`.
