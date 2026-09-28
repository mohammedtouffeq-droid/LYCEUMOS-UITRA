"""Model-serving abstraction for self-hosted Ollama or vLLM."""
from __future__ import annotations
from typing import Any, Iterable
from lyceum_ai_engine.core.config import config
from services.local_ai_runtime import text_chat


class LLMEngine:
    def __init__(self):
        self.backend = config.backend

    def chat(self, messages: list[dict[str, Any]], *, system: str, model: str | None = None,
             temperature: float = 0.2, max_tokens: int = 1600) -> str:
        return str(text_chat(messages, system=system, model=model, temperature=temperature, max_tokens=max_tokens))

    def stream(self, messages: list[dict[str, Any]], *, system: str, model: str | None = None,
               temperature: float = 0.2, max_tokens: int = 1600) -> Iterable[str]:
        result = text_chat(messages, system=system, model=model, temperature=temperature, max_tokens=max_tokens, stream=True)
        return result  # type: ignore[return-value]

    def health(self) -> dict[str, Any]:
        from services.local_ai_runtime import status
        return status()


engine = LLMEngine()
