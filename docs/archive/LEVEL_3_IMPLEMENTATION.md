# Lyceum Level 3 — AI Actually Teaches Properly

Level 3 adds a pedagogy director on top of the Level 2 curriculum/RAG layer. The goal is not merely to generate better prose, but to control *how* the tutor teaches.

## Implemented

### Socratic & Adaptive Teaching
- Socratic-first teaching directive; one probing question before exposition when appropriate.
- First-principles decomposition directive.
- Dynamic hint ladder: Level 1 nudge → Level 2 formula/rule → Level 3 partial solution.
- Feynman tester endpoint with a 10-year-old explanation prompt and rubric.
- Dual analogy generator: real-world + technical/code mapping.
- Micro-step verification for multi-step work; state can require confirmation before advancing.

### Cognitive & Error Diagnosis
- Error archetypes: `calculation_mistake`, `conceptual_flaw`, `misread_question`, `needs_probe`, `correct`, `no_attempt`.
- Root-cause probing rather than defaulting to chapter-wide repetition.
- ZPD-style difficulty and mastery adjustments based on correctness/confusion.
- Cognitive-load rule: one micro-concept at a time.
- Lightweight text emotion signal changes the pedagogy for frustration/uncertainty.

### Interactive Learning
- One-minute active recall generated after teaching.
- Feynman task and edge-case task generators.
- Dual analogy payload available to the UI/agent.
- Level 2 curriculum grounding remains enforced by the teaching route.

### Persona Control
- Friendly Mentor
- Strict Exam Master
- Socratic Philosopher

### Memory & Assessment
- Persistent learner pedagogy state with recent topic memory.
- Spaced-repetition schedule generator (1/3/7/14 day review points).
- Session synthesis endpoint producing 5 takeaways + personalized homework + next micro-concept.

## API

- `GET /api/ai-tutor/pedagogy/state`
- `POST /api/ai-tutor/pedagogy/teach`
- `POST /api/ai-tutor/pedagogy/diagnose`
- `POST /api/ai-tutor/pedagogy/recall`
- `POST /api/ai-tutor/pedagogy/feynman`
- `POST /api/ai-tutor/pedagogy/synthesis`

The existing `/api/ai-tutor/chat` route is also augmented with the Level 3 pedagogy directive, so older clients receive the same teaching-policy foundation.

## Honest limitations

The learner model is an engineering heuristic, not a neuroscience model or an educational assessment standard. Emotion detection is intentionally lightweight and text-only. Mastery estimates should be calibrated against real student outcomes before being used for high-stakes grading. Visualizers are represented as next-layer assessment payloads rather than a full WebGL authoring system.

## Verification

Full backend regression after Level 3 integration: **93 passed**.
