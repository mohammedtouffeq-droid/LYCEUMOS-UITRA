# Naming & Versioning — Canonical Map

This project has grown four **separate, unrelated** numbering schemes that all
happen to reuse words like "Level" or a number. Read this before touching
any doc, filename, or commit message that includes a version-like token.
None of the schemes below are interchangeable with each other.

## 1. Release versions — `V20`, `V21`, `V22`, `V23`...

Chronological, whole-product release checkpoints. Each one is a point-in-time
snapshot, not a subsystem.

| Version | Theme | Doc |
|---|---|---|
| V20 | Voice tutor, personal learning path, study rooms | `archive/V20_VOICE_PERSONAL_PATH_STUDY_ROOMS.md` |
| V21 | Canonical future-learning router | `archive/V21_FUTURE_LEARNING.md` |
| V22 | Globalization foundation (regional routing, localization, privacy ops, multi-currency, offline sync, BCI readiness) | `archive/V22_GLOBALIZATION.md`, `archive/V22_PHASE2_FUTURE_FEATURES.md` |
| V23 | Forensic regression pass | `archive/FORENSIC_AUDIT_V23.md` |

**Rule:** do not create new `vNN.py` business-logic files. A version is a
milestone marker for docs/changelog purposes only — code lives in
domain/service modules (see `archive/ROADMAP_GLOBAL_5_PHASES.md`, "Rules for
future work").

## 2. Engineering phases — `Phase 1`–`Phase 5`

The whole-product engineering roadmap, orthogonal to release versions and to
the Level schemes below. Defined in `archive/ROADMAP_GLOBAL_5_PHASES.md`:

1. Foundation & Architecture
2. Trust, Reliability & Learning Core
3. Global Learner & Classroom Experience
4. Institution, Skills & Ecosystem
5. Advanced AI & Scale

## 3. Platform capability levels — `Level 1`–`Level 12`

The AI-tutor feature build order (student-facing capability, cumulative —
each level assumes the previous ones exist).

| Level | Capability |
|---|---|
| 1 | Base AI tutor |
| 2 | Book/syllabus understanding (RAG ingestion) |
| 3 | Pedagogy director ("teaches properly", not just generates prose) |
| 4 | Per-student memory of the learning journey |
| 5 | Deterministic math/physics/code verification |
| 6 | Vision |
| 7 | Voice teacher |
| 8 | Multilingual teacher |
| 9 | Assessment |
| 10 | Personal agent |
| 11 | Teacher co-pilot |
| 12 | Production/scale hardening |

Docs: `LEVEL_5_IMPLEMENTATION_2026-09-05.md` (current), rest in `archive/`.

## 4. AI-engine internal layers — `Level A`–`Level G`

**Unrelated to #3 above**, despite the shared word "Level". This is the
internal routing architecture of `backend/lyceum_ai_engine/`, not a
student-facing build order.

| Layer | Role |
|---|---|
| A | Conversation (18 components) |
| B | Expert Brain — deterministic intent routing before inference |
| C | Autonomous coding (Understand → Plan → Write → Run → Test → Fix) |
| D | Multimodal / image perception & generation |
| E | Truth / verification brain |
| F | Personal AI — deterministic learner-state aggregation (built over Level 4 memory from scheme #3 — this is the one legitimate cross-reference between the two Level schemes) |
| G | Public API gateway (`POST /v1/chat/completions`), routes into A–F |

Docs: `LEVEL_B_EXPERT_BRAIN.md`, `LEVEL_C_AUTONOMOUS_CODING.md`,
`LEVEL_D_MULTIMODAL.md`, `LEVEL_G_API_CONTRACT.md`, `LEVEL_G_API_GUIDE.md`,
`archive/LEVEL_A_CONVERSATION_18_COMPONENTS.md`.

## 5. The 18-mountain feature matrix

A separate numbered checklist (1–18) of product-completeness areas — e.g.
`#5 Labs`, not to be confused with Level 5 (verification) or Phase 5
(Advanced AI & Scale). See `archive/A_TO_Z_FEATURE_MATRIX.md`.

## Going forward

- Never introduce a fifth numbering scheme. If a new axis is genuinely
  needed, give it a name, not a number.
- When writing a status doc, put its scheme explicitly in the title, e.g.
  "Level 9 (platform capability)" vs "Level D (AI-engine layer)" — do not
  write bare "Level 9" and assume the reader knows which of the two Level
  schemes you mean.
- Dated/point-in-time release reports belong in `docs/archive/`, not at
  the top level of `docs/`. Only living reference docs stay at the top.
