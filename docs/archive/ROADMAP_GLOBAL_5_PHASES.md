# EduCore — Global V20+ in 5 Engineering Phases

## Phase 1 — Foundation & Architecture
**Baseline completed.** Version-sprawl business modules were moved to domain/service modules; configuration, AI-provider, job and observability boundaries exist; global learner profile and curriculum abstraction exist.

## Phase 2 — Trust, Reliability & Learning Core
**Baseline completed and hardened.** Authentication throttling, production secret checks, validation, regression tests, learning intelligence foundations and teacher-controlled high-stakes boundaries exist.

## Phase 3 — Global Learner & Classroom Experience
**Baseline completed and expanded.** Enrollment/assignment UI, Global Hub, localization-ready profile, PWA shell, mobile-oriented UI and accessibility foundations exist.

## Phase 4 — Institution, Skills & Ecosystem
**Next engineering bundle implemented.** Institution/membership domain, career skill-gap navigator, verifiable credential layer and integration registry are now implemented. Standards remain explicitly non-conformant until their official conformance work is completed.

## Phase 5 — Advanced AI & Scale
**Core architecture expanded.** Provider-neutral AI workflows, AI run audit records, durable background-job records, global search indexing and a frontend AI workflow surface are implemented. Distributed queues/caches, multimodal orchestration, semantic search and production infrastructure remain deployment-stage work.

## Rules for future work
- No per-version business files (`v20.py`, `v21.py`, etc.).
- Add capability to an existing domain/service module or create a domain-named module only when the domain is genuinely new.
- Preserve existing APIs unless a migration is planned and tested.
- Never mark an external standard or infrastructure component as live without its real implementation and tests.
- Every substantial change requires compile, regression, integration, route, and frontend checks.
