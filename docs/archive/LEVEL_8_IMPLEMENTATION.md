# Lyceum Level 8 — Multilingual Teacher

Cumulative upgrade over Levels 1–7.

## Implemented
- Natural code-switching prompt/policy for regional-language + English STEM classrooms.
- Native-script and Romanized-input detection for major supported Indian languages.
- Cross-language retrieval/reranking endpoint so source chunks can remain in curriculum language while the requested teaching language changes.
- Technical-term guardrails for equations, code, SI units, variables, chemistry symbols, and common science/math vocabulary.
- Region-aware analogy hints and dialect-resilience hooks.
- Multilingual Teacher web UI.
- Provider adapters remain server-side; API keys never enter browser code.

## Runtime endpoints
- `GET /api/i18n/level8/capabilities`
- `POST /api/i18n/level8/explain`
- `POST /api/i18n/level8/retrieve`

## Configuration
- `OPENAI_API_KEY`
- `OPENAI_MULTILINGUAL_MODEL` (optional)
- `LYCEUM_MULTILINGUAL_EMBEDDING` (default `bge-m3` metadata)
- `LYCEUM_MULTILINGUAL_STT` (default `whisper-large-v3` metadata)
- `LYCEUM_MULTILINGUAL_TTS` (default provider adapter metadata)

Provider names are configuration targets, not claims that external vendor accounts are active. Voice accent synthesis remains an adapter capability and should be benchmarked per supported locale before launch.
