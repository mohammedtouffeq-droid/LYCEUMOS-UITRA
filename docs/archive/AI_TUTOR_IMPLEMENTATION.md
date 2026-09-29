# Lyceum AI Tutor — Self-Hosted Foundation

## What is now implemented

- Vendor-neutral tutor orchestration with a self-hosted primary path.
- Ollama local inference without vendor API keys.
- vLLM OpenAI-compatible inference path for production GPU serving.
- Streaming-ready tutor endpoint (`/api/tutor/stream`).
- Per-user tutor history remains in the existing PostgreSQL/SQLite layer.
- Optional Qdrant knowledge base for curriculum retrieval.
- Ollama embeddings for semantic retrieval.
- PDF/TXT/Markdown ingestion endpoint.
- Vision Tutor endpoint for image questions through a local multimodal model.
- Pedagogical guardrails: teaching-first, uncertainty, source grounding, stepwise explanations, no fabricated facts.
- `/api/tutor/status` for runtime health.

## Local R&D

1. Start the platform plus AI lab:

   `docker compose --profile ai up --build`

2. In the Ollama container, pull the text, vision and embedding models selected in `.env`.

3. Open the existing `/tutor` page. The browser only speaks to the Lyceum backend; it never talks directly to Ollama or Qdrant.

## Production direction

- Keep the `AIProvider` boundary and replace the local single-node Ollama process with vLLM behind a private network/load balancer.
- Move Qdrant to managed/private infrastructure or a hardened self-hosted cluster.
- Add a document-processing worker for large curriculum packs.
- Add model routing (small/large/vision) and queue/backpressure before opening worldwide access.
- Add evaluation datasets, citation checks, hallucination tests, multilingual tutoring evaluations, and abuse/safety filters before calling the agent production-ready.

## Zero-cost reality

The software stack can be open-source and locally runnable, but inference still consumes compute. A truly worldwide, high-concurrency service cannot be guaranteed at zero infrastructure cost. The architecture is deliberately designed so local free R&D can graduate into GPU serving without rewriting the application.
