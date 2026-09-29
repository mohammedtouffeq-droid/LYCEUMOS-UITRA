# Lyceum Phase 2 — Personal Learning Graph

## What is implemented
The Personal Learning Graph is an evidence-driven learner model exposed through `/api/learning-graph`.

### Learner state
- Topic mastery derived from quiz answers and direct learning answers.
- Recent accuracy and evidence confidence.
- Attempts and optional response-time evidence.
- Weak/developing/mastered/unseen topic states.
- Explicit learner-entered interests and study goals as graph annotations.

### Knowledge graph
- Topics are course notes with stable note IDs.
- Curriculum sequence creates weak prerequisite/sequence edges.
- Textual topic overlap strengthens prerequisite confidence.
- A low-mastery prior topic can be marked as a blocking prerequisite.

### Adaptive loop
`learn -> practice -> detect-gap -> repair -> retest -> master`

Recommendations are deterministic and explainable: blocking prerequisites first, then weakest repair targets, then new/interest-aligned topics with no evidence.

## API
- `GET /api/learning-graph`
- `GET /api/learning-graph/topic/{note_id}`
- `GET /api/learning-graph/recommendations`

All routes require a student session. Unauthorized requests fail closed through the shared auth dependency.

## UI
A dedicated **Learning Graph** navigation entry and `/learning-graph` page provide:
- topic mastery map
- repair targets
- mastered topics
- adaptive next actions
- selected-topic details
- explainability panel
- direct practice links

## Verification
- Full backend regression suite: **54 passed**
- FastAPI route registry: **279 total / 279 unique path+method combinations**
- TypeScript/TSX syntax: **27 files parsed successfully**
- Python compile: PASS
- ZIP integrity: PASS

The Next.js production bundle remains separately dependent on installing npm dependencies; this workspace has no reliable npm registry access, so no false build certification is claimed.
