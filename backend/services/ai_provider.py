"""Vendor-neutral multi-model AI provider boundary with real HTTP + streaming adapters.

Supports (auto-detected or via AI_PROVIDER):
- Gemini (GEMINI_API_KEY)
- Groq (GROQ_API_KEY)
- OpenRouter (OPENROUTER_API_KEY)
- OpenAI (OPENAI_API_KEY)
- Anthropic (ANTHROPIC_API_KEY)

If no provider API key is configured, returns an explicit UnconfiguredProvider
rather than pretending live LLM inference occurred.
"""
from __future__ import annotations

import json
import os
from typing import Any, Iterable, Protocol

import requests


class AIProvider(Protocol):
    name: str
    model: str
    def generate(self, prompt: str, *, system: str = "", **kwargs: Any) -> str: ...
    def stream_generate(self, prompt: str, *, system: str = "", **kwargs: Any) -> Iterable[str]: ...


class UnconfiguredProvider:
    name = "unconfigured"
    model = "none"

    def generate(self, prompt: str, *, system: str = "", **kwargs: Any) -> str:
        return "AI provider is not configured. Set GEMINI_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY."

    def stream_generate(self, prompt: str, *, system: str = "", **kwargs: Any) -> Iterable[str]:
        yield self.generate(prompt, system=system, **kwargs)


class OpenAICompatibleProvider:
    """Shared adapter for OpenAI, Groq, and OpenRouter chat-completions + SSE streaming."""

    def __init__(self, name: str, base_url: str, api_key: str, model: str, extra_headers: dict[str, str] | None = None):
        self.name = name
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.model = model
        self.extra_headers = extra_headers or {}

    def _headers(self) -> dict[str, str]:
        h = {"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"}
        h.update(self.extra_headers)
        return h

    def _messages(self, prompt: str, system: str) -> list[dict[str, str]]:
        msgs: list[dict[str, str]] = []
        if system:
            msgs.append({"role": "system", "content": system})
        msgs.append({"role": "user", "content": prompt})
        return msgs

    def generate(self, prompt: str, *, system: str = "", **kwargs: Any) -> str:
        payload = {
            "model": self.model,
            "messages": self._messages(prompt, system),
            "max_tokens": int(kwargs.get("max_tokens", 1800)),
            "temperature": float(kwargs.get("temperature", 0.25)),
        }
        r = requests.post(f"{self.base_url}/chat/completions", json=payload, headers=self._headers(), timeout=45)
        r.raise_for_status()
        data = r.json()
        return data["choices"][0]["message"]["content"].strip()

    def stream_generate(self, prompt: str, *, system: str = "", **kwargs: Any) -> Iterable[str]:
        payload = {
            "model": self.model,
            "messages": self._messages(prompt, system),
            "max_tokens": int(kwargs.get("max_tokens", 1800)),
            "temperature": float(kwargs.get("temperature", 0.25)),
            "stream": True,
        }
        with requests.post(f"{self.base_url}/chat/completions", json=payload, headers=self._headers(), stream=True, timeout=60) as r:
            r.raise_for_status()
            for raw_line in r.iter_lines(decode_unicode=True):
                if not raw_line or not raw_line.startswith("data:"):
                    continue
                chunk = raw_line[5:].strip()
                if chunk == "[DONE]":
                    break
                try:
                    evt = json.loads(chunk)
                    delta = evt.get("choices", [{}])[0].get("delta", {}).get("content")
                    if delta:
                        yield delta
                except ValueError:
                    continue


class OpenAIProvider(OpenAICompatibleProvider):
    """Backward-compatible OpenAI adapter preserving OpenAIProvider(api_key, model) signature."""

    def __init__(self, api_key: str, model: str):
        super().__init__("openai", "https://api.openai.com/v1", api_key, model)


class AnthropicProvider:
    name = "anthropic"

    def __init__(self, api_key: str, model: str):
        self.api_key, self.model = api_key, model

    def generate(self, prompt: str, *, system: str = "", **kwargs: Any) -> str:
        payload: dict[str, Any] = {
            "model": self.model,
            "max_tokens": int(kwargs.get("max_tokens", 1800)),
            "messages": [{"role": "user", "content": prompt}],
        }
        if system:
            payload["system"] = system
        r = requests.post(
            "https://api.anthropic.com/v1/messages",
            json=payload,
            headers={"x-api-key": self.api_key, "anthropic-version": "2023-06-01", "content-type": "application/json"},
            timeout=60,
        )
        r.raise_for_status()
        data = r.json()
        return "\n".join(x.get("text", "") for x in data.get("content", []) if x.get("type") == "text").strip()

    def stream_generate(self, prompt: str, *, system: str = "", **kwargs: Any) -> Iterable[str]:
        text = self.generate(prompt, system=system, **kwargs)
        for token in text.split(" "):
            yield token + " "


class GeminiProvider:
    name = "gemini"

    def __init__(self, api_key: str, model: str):
        self.api_key = api_key
        self.model = model or "gemini-2.5-flash"

    def generate(self, prompt: str, *, system: str = "", **kwargs: Any) -> str:
        models_to_try = [self.model, "gemini-2.5-flash", "gemini-2.0-flash", "gemini-flash-lite-latest"]
        seen: set[str] = set()
        for m in [x for x in models_to_try if x and not (x in seen or seen.add(x))]:
            try:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent"
                payload: dict[str, Any] = {
                    "contents": [{"role": "user", "parts": [{"text": prompt}]}],
                    "generationConfig": {"maxOutputTokens": int(kwargs.get("max_tokens", 1800))},
                }
                if system:
                    payload["systemInstruction"] = {"parts": [{"text": system}]}
                r = requests.post(url, params={"key": self.api_key}, json=payload, timeout=25)
                if r.status_code == 200:
                    data = r.json()
                    parts = (data.get("candidates") or [{}])[0].get("content", {}).get("parts", [])
                    text = "".join(p.get("text", "") for p in parts).strip()
                    if text:
                        self.model = m
                        return text
            except Exception:
                continue
        return ""

    def stream_generate(self, prompt: str, *, system: str = "", **kwargs: Any) -> Iterable[str]:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:streamGenerateContent"
        payload: dict[str, Any] = {
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"maxOutputTokens": int(kwargs.get("max_tokens", 1800))},
        }
        if system:
            payload["systemInstruction"] = {"parts": [{"text": system}]}
        try:
            with requests.post(url, params={"key": self.api_key, "alt": "sse"}, json=payload, stream=True, timeout=45) as r:
                if r.status_code != 200:
                    fallback = self.generate(prompt, system=system, **kwargs)
                    if fallback:
                        yield fallback
                    return
                for raw_line in r.iter_lines(decode_unicode=True):
                    if not raw_line or not raw_line.startswith("data:"):
                        continue
                    try:
                        evt = json.loads(raw_line[5:].strip())
                        parts = (evt.get("candidates") or [{}])[0].get("content", {}).get("parts", [])
                        for p in parts:
                            if p.get("text"):
                                yield p["text"]
                    except ValueError:
                        continue
        except Exception:
            fallback = self.generate(prompt, system=system, **kwargs)
            if fallback:
                yield fallback


def list_configured_providers() -> list[dict[str, str]]:
    """Return non-sensitive metadata of configured live AI providers (zero API keys)."""
    out: list[dict[str, str]] = []
    if os.getenv("GEMINI_API_KEY", "").strip():
        out.append({"provider": "gemini", "model": os.getenv("GEMINI_MODEL", "gemini-2.5-flash")})
    if os.getenv("GROQ_API_KEY", "").strip():
        out.append({"provider": "groq", "model": os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")})
    if os.getenv("OPENROUTER_API_KEY", "").strip():
        out.append({"provider": "openrouter", "model": os.getenv("OPENROUTER_MODEL", "qwen/qwen-2.5-72b-instruct")})
    if os.getenv("OPENAI_API_KEY", "").strip():
        out.append({"provider": "openai", "model": os.getenv("AI_MODEL", "gpt-4o-mini")})
    if os.getenv("ANTHROPIC_API_KEY", "").strip():
        out.append({"provider": "anthropic", "model": os.getenv("AI_MODEL", "claude-sonnet-4-6")})
    return out


def get_provider(preferred: str | None = None) -> AIProvider:
    pref = (preferred or os.getenv("AI_PROVIDER", "")).lower().strip()
    builders = {
        "gemini": lambda: GeminiProvider(os.environ["GEMINI_API_KEY"], os.getenv("GEMINI_MODEL", "gemini-2.5-flash"))
        if os.getenv("GEMINI_API_KEY", "").strip()
        else None,
        "groq": lambda: OpenAICompatibleProvider(
            "groq", "https://api.groq.com/openai/v1", os.environ["GROQ_API_KEY"], os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
        )
        if os.getenv("GROQ_API_KEY", "").strip()
        else None,
        "openrouter": lambda: OpenAICompatibleProvider(
            "openrouter",
            "https://openrouter.ai/api/v1",
            os.environ["OPENROUTER_API_KEY"],
            os.getenv("OPENROUTER_MODEL", "qwen/qwen-2.5-72b-instruct"),
            {"HTTP-Referer": "https://lyceumos-uitra-murex.vercel.app", "X-Title": "Lyceum Learning OS"},
        )
        if os.getenv("OPENROUTER_API_KEY", "").strip()
        else None,
        "openai": lambda: OpenAICompatibleProvider(
            "openai", "https://api.openai.com/v1", os.environ["OPENAI_API_KEY"], os.getenv("AI_MODEL", "gpt-4o-mini")
        )
        if os.getenv("OPENAI_API_KEY", "").strip()
        else None,
        "anthropic": lambda: AnthropicProvider(os.environ["ANTHROPIC_API_KEY"], os.getenv("AI_MODEL", "claude-sonnet-4-6"))
        if os.getenv("ANTHROPIC_API_KEY", "").strip()
        else None,
    }
    if pref in builders:
        inst = builders[pref]()
        if inst is not None:
            return inst
    for key in ("gemini", "groq", "openrouter", "openai", "anthropic"):
        inst = builders[key]()
        if inst is not None:
            return inst
    return UnconfiguredProvider()
