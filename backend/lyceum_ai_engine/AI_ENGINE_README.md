# Lyceum AI Engine

Additive self-hosted AI layer for the international Lyceum platform.

## Layers

- `core/config.py` — model, GPU, queue, Redis, Qdrant settings.
- `core/system_prompts.py` — Socratic teaching rules and vision rules.
- `core/security.py` — length validation, high-confidence prompt-injection rejection, history sanitization.
- `models/llm_engine.py` — Ollama/vLLM abstraction.
- `models/vision_engine.py` — local vision adapter.
- `models/audio_engine.py` — local Whisper STT adapter.
- `rag/vector_store.py` + `rag/document_loader.py` — Qdrant/document-ingestion boundary.
- `routers/tutor_chat.py` — chat, SSE, WebSocket, vision, knowledge ingestion, health.

## Runtime policy

1. Default backend is self-hosted Ollama (`AI_BACKEND=ollama`).
2. Production can switch to vLLM by setting `AI_BACKEND=vllm` and `VLLM_BASE_URL`/`VLLM_MODEL`.
3. Redis is preferred for the last 10 tutor messages. A bounded process-memory fallback is used when Redis is unavailable.
4. Concurrency is capped by `AI_MAX_CONCURRENCY`; overflow requests are throttled instead of crashing the process.
5. Optional CPU fallback requires an explicitly configured local CPU-capable model via `AI_CPU_FALLBACK_ENABLED=true` and `AI_CPU_MODEL=...`.
6. No browser-visible model credentials are required.

## Endpoints

- `GET /api/ai-tutor/health`
- `POST /api/ai-tutor/chat`
- `POST /api/ai-tutor/stream` (SSE)
- `WS /api/ai-tutor/ws/tutor`
- `POST /api/ai-tutor/vision`
- `POST /api/ai-tutor/knowledge/ingest` (teacher/admin)

## Optional AI dependencies

Keep heavyweight GPU libraries out of the base web install. Use `requirements-ai.txt` on an AI worker/GPU host.
