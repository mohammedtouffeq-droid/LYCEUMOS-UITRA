# Docs index

**Start here if a name (V-number, Phase, Level) is confusing you:**
`VERSION_MAP.md` — the canonical map of the four overlapping numbering
schemes in this repo.

## Setup & operations
- `SETUP.md` — local dev setup
- `DEPLOYMENT.md` — production deployment
- `PRODUCTION_READINESS.md` — production-readiness contract
- `RECOVERY_RUNBOOK.md` — incident recovery steps
- `RELEASE_VERIFICATION.md` — what's repo-verifiable vs. what needs external accounts

## API & integration
- `API.md` — FastAPI endpoint guide
- `LEVEL_G_API_CONTRACT.md` / `LEVEL_G_API_GUIDE.md` — public AI API (OpenAI-compatible gateway)

## Product & content
- `CONTENT_AUTHORING.md`, `CURRICULUM_SOURCES.md` — curriculum pack authoring/sourcing
- `CONTRIBUTING.md` — contribution rules
- `INTERNATIONAL_PROJECT_PLAN.md` (+ `.pdf`) — global product/engineering master plan

## AI engine (current implementation docs)
- `AI_ENGINE_IMPLEMENTATION_2026-09-05.md` — self-hosted AI gateway
- `AI_LEVEL_2_IMPLEMENTATION_2026-09-05.md` — book/syllabus understanding (RAG)
- `LEVEL_5_IMPLEMENTATION_2026-09-05.md` — deterministic verification layer
- `LEVEL_B_EXPERT_BRAIN.md`, `LEVEL_C_AUTONOMOUS_CODING.md`, `LEVEL_D_MULTIMODAL.md` — AI-engine internal layers (see `VERSION_MAP.md` §4 for what "Level B/C/D" means — it is a different scheme from the platform-capability "Level" docs above)

## Compliance & accessibility
- `PRIVACY.md` — privacy baseline (start here)
- `COMPLIANCE_NOTES.md` — GDPR/CCPA/DPDP technical-control detail
- `ACCESSIBILITY.md`, `LOW_BANDWIDTH.md`

## `archive/`
Dated release notes, superseded verification reports, and past-phase
implementation writeups. These are historical records of what a given
release contained — useful for context, but not the current source of
truth for anything. If a top-level doc and an archive doc disagree, the
top-level doc wins.
