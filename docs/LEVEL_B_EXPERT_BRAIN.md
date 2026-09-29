# Level B — Expert Brain

Lyceum now has a deterministic-first expert routing layer. The AI Tutor classifies a request before inference and selects a model role plus specialized tools.

## Routes

- `general` → fast model / normal conversation
- `simple_math` → fast model + SymPy preflight when expression is safely extractable
- `advanced_math` → reasoning model + SymPy preflight + verification
- `coding` → coding model + secure sandbox; the chat path can execute a generated fenced block and perform one repair pass on runtime failure
- `vision` → vision model + verification
- `rag_tutor` → hybrid dense+sparse retrieval + reranker + tutor engine
- `diagram` → Mermaid source, with optional image-generation provider
- `pdf_notes` → document/RAG path + ReportLab PDF renderer

## Fallback policy

Specialized failures are returned transparently. The main tutor may continue with an explanation, but the system never fabricates a tool result.

## Local-first

Ollama remains the default and requires no vendor API key. vLLM is supported for private production inference. Optional OpenAI image generation is only used when `OPENAI_API_KEY` is configured.

## Sandbox

The production Docker image is locked down with no network, read-only filesystem, dropped capabilities, memory/CPU/PID limits, and non-root execution. The universal image contains Python, Node.js, Java runtime, and g++ for language-specific execution. The API only enables non-Python execution when `SANDBOX_RUNTIME=docker`.

## Acceptance verification

- Level B dedicated tests: 11 passed
- Full backend suite: 156 passed
- Python compileall: passed
- Alembic heads: exactly one head (`20260905_120_level5_verification`)

A live model-quality benchmark is still a deployment/runtime measurement, not something that can be honestly inferred from source code alone.
