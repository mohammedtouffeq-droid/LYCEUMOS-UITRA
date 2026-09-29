# Lyceum V21 — Future Learning Layer

This release adds a single canonical future-learning router under `/api/future`.
It does not duplicate existing tutor, curriculum, practice, study-room, or credential endpoints.

## Included

- **Learning Twin**: builds a deterministic learner profile from real answer history (`learning_answer_records`). It records accuracy and response time by topic and surfaces strengths/focus areas.
- **AI Tutor Team**: specialist personas for mathematics, science, coding, language, exams, and careers. The existing AI provider abstraction is used when configured; otherwise the API returns an explicitly labelled local fallback.
- **Universal curriculum translation**: provider-backed translation with a safe no-fabrication fallback when no provider is configured.
- **AR/VR experience manifests**: stable scene contracts for anatomy, history, physics, and engineering experiences. A device renderer can consume these manifests without changing the learning API.
- **Safe AI labs**: validated physics/engineering models for projectile motion, Ohm's law, and the ideal gas law. No arbitrary code execution is involved.
- **Skill Passport**: aggregates existing skills and issued credentials into one response.
- **Teacher Assistant**: structured lesson-plan scaffolding for teacher accounts.
- **Family dashboard**: parent accounts use expiring, consent-based invite codes before a student relationship becomes visible.

## Honest boundary

AR/VR hardware rendering and generative AI inference still require the relevant device/runtime or provider account. The platform does not pretend those external capabilities are live when they are not configured.

## Security

- Future endpoints inherit the existing authentication and server-side learning-time enforcement.
- Family links are scoped to parent accounts and expire after 24 hours before acceptance.
- Lab inputs are validated and only known simulations are executable.
- No secrets are committed to source control.
