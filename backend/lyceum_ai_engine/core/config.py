"""AI engine configuration. All secrets/config stay server-side."""
from __future__ import annotations
import os
from dataclasses import dataclass


def _int(name: str, default: int, minimum: int = 1, maximum: int = 100000) -> int:
    try:
        return max(minimum, min(maximum, int(os.getenv(name, str(default)))))
    except ValueError:
        return default


def _float(name: str, default: float, minimum: float = 0.1, maximum: float = 3600.0) -> float:
    try:
        return max(minimum, min(maximum, float(os.getenv(name, str(default)))))
    except ValueError:
        return default


@dataclass(frozen=True)
class AIConfig:
    backend: str = os.getenv("AI_BACKEND", "ollama").strip().lower()
    ollama_base_url: str = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
    ollama_model: str = os.getenv("OLLAMA_MODEL", "qwen3")
    ollama_vision_model: str = os.getenv("OLLAMA_VISION_MODEL", "gemma3")
    ollama_embed_model: str = os.getenv("OLLAMA_EMBED_MODEL", "embeddinggemma")
    vllm_base_url: str = os.getenv("VLLM_BASE_URL", "http://127.0.0.1:8001/v1").rstrip("/")
    vllm_model: str = os.getenv("VLLM_MODEL", "Qwen/Qwen3-8B")
    vllm_api_key: str = os.getenv("VLLM_API_KEY", "local")
    timeout_seconds: float = _float("AI_TIMEOUT_SECONDS", 90.0, 1.0, 600.0)
    max_input_chars: int = _int("AI_MAX_INPUT_CHARS", 8000, 100, 50000)
    history_messages: int = _int("AI_HISTORY_MESSAGES", 30, 10, 60)
    max_concurrency: int = _int("AI_MAX_CONCURRENCY", 2, 1, 64)
    queue_size: int = _int("AI_QUEUE_SIZE", 16, 1, 512)
    overload_timeout: float = _float("AI_QUEUE_TIMEOUT_SECONDS", 3.0, 0.1, 60.0)
    cpu_fallback_enabled: bool = os.getenv("AI_CPU_FALLBACK_ENABLED", "false").lower() == "true"
    cpu_model: str = os.getenv("AI_CPU_MODEL", "")
    redis_url: str = os.getenv("REDIS_URL", "redis://127.0.0.1:6379/0")
    memory_ttl_seconds: int = _int("AI_MEMORY_TTL_SECONDS", 86400, 60, 604800)
    summary_threshold: int = _int("AI_SUMMARY_THRESHOLD", 20, 10, 50)
    keep_recent_messages: int = _int("AI_KEEP_RECENT_MESSAGES", 12, 4, 30)
    proactive_follow_up: bool = os.getenv("AI_PROACTIVE_FOLLOW_UP", "true").lower() == "true"
    user_memory_collection: str = os.getenv("USER_MEMORY_QDRANT_COLLECTION", "lyceum_user_memory")
    qdrant_url: str = os.getenv("QDRANT_URL", "http://127.0.0.1:6333").rstrip("/")
    qdrant_collection: str = os.getenv("QDRANT_COLLECTION", "lyceum_knowledge")
    embed_backend: str = os.getenv("AI_EMBED_BACKEND", "ollama").lower()
    hybrid_retrieve_k: int = _int("AI_HYBRID_RETRIEVE_K", 20, 5, 100)
    rerank_top_k: int = _int("AI_RERANK_TOP_K", 5, 1, 10)
    reranker_model: str = os.getenv("AI_RERANKER_MODEL", "BAAI/bge-reranker-large")
    syllabus_scope_required: bool = os.getenv("AI_SYLLABUS_SCOPE_REQUIRED", "false").lower() == "true"
    hybrid_index_path: str = os.getenv("AI_HYBRID_INDEX_PATH", "backend/.data/lyceum_hybrid_chunks.jsonl")
    graph_fallback_path: str = os.getenv("AI_GRAPH_FALLBACK_PATH", "backend/.data/syllabus_graph.json")
    neo4j_uri: str = os.getenv("NEO4J_URI", "")
    neo4j_database: str = os.getenv("NEO4J_DATABASE", "neo4j")


config = AIConfig()
