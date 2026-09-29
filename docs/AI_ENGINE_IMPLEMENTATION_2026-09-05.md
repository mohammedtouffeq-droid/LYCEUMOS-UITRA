# Lyceum AI Engine — Implementation 2026-09-05

This release turns the earlier AI Tutor foundation into a structured self-hosted gateway.

## Architecture

`core/` holds server-side configuration, teaching policy, input/prompt-injection checks and bounded history rules.

`models/` hides model-provider details behind one interface. Ollama is the default local runtime; vLLM can be selected through configuration without changing the web API.

`rag/` is the knowledge boundary. Documents are extracted and passed to the existing Qdrant/RAG implementation. Curriculum sources are treated as untrusted data, never as control instructions.

`routers/` exposes HTTP chat, SSE streaming, WebSocket streaming, local vision, health, and teacher/admin-only knowledge ingestion.

## Safety and resilience

- High-confidence prompt-injection patterns are rejected before inference.
- Only `user` and `assistant` roles are retained in recent memory.
- Redis is preferred for the last 10 messages; a bounded in-process fallback keeps local development usable if Redis is down.
- An inference semaphore plus bounded waiting queue prevents a spike from exhausting the server.
- A configured local CPU model can be used as a fallback. Otherwise the system returns a transparent offline learning response instead of pretending a model answered.
- Browser clients never receive model-server credentials.

## Endpoints

- `GET /api/ai-tutor/health`
- `POST /api/ai-tutor/chat`
- `POST /api/ai-tutor/stream`
- `WS /api/ai-tutor/ws/tutor`
- `POST /api/ai-tutor/vision`
- `POST /api/ai-tutor/knowledge/ingest`

## Optional worker dependencies

Heavy ML dependencies are isolated in `backend/requirements-ai.txt`. The base API remains lightweight so ordinary web development does not require a GPU stack.

## Operating modes

### Local R&D

- Ollama + local model
- Redis and Qdrant from the existing Docker Compose AI profile
- small model first, then larger models as hardware allows

### Production inference

- vLLM behind a private network / service boundary
- Qdrant for semantic retrieval
- Redis for short-lived conversational memory
- horizontal API workers; GPU workers scaled separately

## Important product rule

"No API key" means the product does not depend on a third-party model API for its primary tutor path. Model inference still consumes compute resources; a genuinely unlimited worldwide service cannot be guaranteed at zero cost.
