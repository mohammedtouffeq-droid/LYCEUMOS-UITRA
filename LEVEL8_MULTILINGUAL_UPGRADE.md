# Lyceum Level 8 — Production Multilingual Upgrade

This upgrade keeps V23 as the master codebase and strengthens the existing multilingual Level-8 implementation.

Implemented backend capabilities:
- 30 launch languages, including an India-first 20-language set.
- Native script detection and Romanized-language detection.
- Language aliases and normalization (`hi`, `Hindi`, `en-IN`, etc.).
- Teaching / translation / summarization / assessment intent routing.
- Server-side learner language profile persistence.
- AI provider abstraction for Gemini, Groq, OpenAI, plus deterministic local fallback.
- Learning Graph context injection from persisted mastery and study goals.
- Cross-lingual retrieval with optional multilingual embeddings and deterministic lexical/character fallback.
- Technical-term, code, LaTeX, units and chemical-symbol response verification.
- Optional second AI verification pass through `LYCEUM_ENABLE_AI_VERIFIER=1`.
- Natural code-switching and regional-analogy controls.
- Future voice-teacher contract for STT -> teacher -> verification -> TTS.

New API surface:
- `GET /api/i18n/level8/languages`
- `POST /api/i18n/level8/detect`
- `GET /api/i18n/level8/profile`
- `PUT /api/i18n/level8/profile`
- `POST /api/i18n/level8/explain`
- `POST /api/i18n/level8/retrieve`
- `GET /api/i18n/level8/voice-contract`
- Existing `GET /api/i18n/level8/capabilities` retained and expanded.

Database migration:
- `20260910_194_level8_multilingual.py`

Verification completed:
- Level-8 tests: 8 passed.
- Full backend suite: 200 passed.
- Alembic fresh upgrade -> downgrade -> upgrade: passed.
- Migration fields verified in `profiles`.
- Route inventory: 628 registrations, 628 unique, 0 duplicates.
