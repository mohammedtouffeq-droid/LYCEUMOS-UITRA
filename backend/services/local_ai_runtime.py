"""Self-hosted AI runtime for Lyceum.

Primary mode: Ollama local HTTP API (no API key required on localhost).
Production mode: vLLM OpenAI-compatible endpoint, also with no vendor key required
inside a private network. The application never exposes model server credentials
or URLs to the browser.
"""
from __future__ import annotations
import base64, json, os
from typing import Any, Iterable
import requests


def backend_mode() -> str:
    return os.getenv("AI_BACKEND", "ollama").strip().lower()


def _timeout() -> tuple[float, float]:
    try:
        connect_t = float(os.getenv("AI_CONNECT_TIMEOUT_SECONDS", "2.5"))
        read_t = float(os.getenv("AI_TIMEOUT_SECONDS", "90"))
        return (connect_t, read_t)
    except ValueError:
        return (2.5, 90.0)


def _ollama_url(path: str) -> str:
    base = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
    return base + path


def _vllm_base() -> str:
    return os.getenv("VLLM_BASE_URL", "http://127.0.0.1:8001/v1").rstrip("/")


def text_chat(messages: list[dict[str, Any]], *, system: str = "", stream: bool = False,
              model: str | None = None, temperature: float = 0.25,
              max_tokens: int = 1400) -> str | Iterable[str]:
    mode = backend_mode()
    if mode == "ollama":
        payload_messages = ([{"role": "system", "content": system}] if system else []) + messages
        payload = {
            "model": model or os.getenv("OLLAMA_MODEL", "qwen3"),
            "messages": payload_messages,
            "stream": stream,
            "options": {"temperature": temperature},
        }
        if max_tokens:
            payload["options"]["num_predict"] = int(max_tokens)
        r = requests.post(_ollama_url("/api/chat"), json=payload, timeout=_timeout(), stream=stream)
        r.raise_for_status()
        if not stream:
            data = r.json()
            return ((data.get("message") or {}).get("content") or "").strip()

        def gen() -> Iterable[str]:
            for line in r.iter_lines(decode_unicode=True):
                if not line:
                    continue
                data = json.loads(line)
                if data.get("error"):
                    raise RuntimeError(str(data["error"]))
                content = ((data.get("message") or {}).get("content") or "")
                if content:
                    yield content
                if data.get("done"):
                    break
        return gen()

    if mode in ("vllm", "openai_compat"):
        payload_messages = ([{"role": "system", "content": system}] if system else []) + messages
        payload = {
            "model": model or os.getenv("VLLM_MODEL", "Qwen/Qwen3-8B"),
            "messages": payload_messages,
            "stream": stream,
            "temperature": temperature,
            "max_tokens": int(max_tokens),
        }
        r = requests.post(
            _vllm_base() + "/chat/completions",
            json=payload,
            headers={"Authorization": "Bearer " + os.getenv("VLLM_API_KEY", "local")},
            timeout=_timeout(),
            stream=stream,
        )
        r.raise_for_status()
        if not stream:
            data = r.json()
            return data["choices"][0]["message"]["content"].strip()

        def gen() -> Iterable[str]:
            for raw in r.iter_lines(decode_unicode=True):
                if not raw or not raw.startswith("data:"):
                    continue
                payload_line = raw[5:].strip()
                if payload_line == "[DONE]":
                    break
                data = json.loads(payload_line)
                delta = data.get("choices", [{}])[0].get("delta", {})
                content = delta.get("content") or ""
                if content:
                    yield content
        return gen()

    raise RuntimeError(f"Unsupported AI_BACKEND: {mode}")


def vision_chat(question: str, image_bytes: bytes, *, filename: str = "image") -> str:
    mode = backend_mode()
    image_b64 = base64.b64encode(image_bytes).decode("ascii")
    model = os.getenv("OLLAMA_VISION_MODEL", "gemma3") if mode == "ollama" else os.getenv("VLLM_VISION_MODEL", os.getenv("VLLM_MODEL", "Qwen/Qwen2.5-VL-7B-Instruct"))
    system = (
        "You are Lyceum Vision Tutor. Analyze the student's educational image carefully. "
        "Do not claim certainty when text is unreadable. Explain the visible work step-by-step, "
        "protect student privacy, and never invent missing content."
    )
    if mode == "ollama":
        payload = {
            "model": model,
            "messages": [{"role": "system", "content": system}, {
                "role": "user", "content": question.strip() or "Explain this study image.", "images": [image_b64]
            }],
            "stream": False,
        }
        r = requests.post(_ollama_url("/api/chat"), json=payload, timeout=_timeout())
        r.raise_for_status()
        return ((r.json().get("message") or {}).get("content") or "").strip()

    if mode in ("vllm", "openai_compat"):
        data_uri = "data:application/octet-stream;base64," + image_b64
        payload = {
            "model": model,
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": [
                {"type": "text", "text": question.strip() or "Explain this study image."},
                {"type": "image_url", "image_url": {"url": data_uri}},
            ]}],
            "temperature": 0.2,
            "max_tokens": 1600,
        }
        r = requests.post(_vllm_base()+"/chat/completions", json=payload,
                          headers={"Authorization": "Bearer " + os.getenv("VLLM_API_KEY", "local")}, timeout=_timeout())
        r.raise_for_status()
        return r.json()["choices"][0]["message"]["content"].strip()

    raise RuntimeError(f"Unsupported AI_BACKEND: {mode}")


def status() -> dict[str, Any]:
    mode = backend_mode()
    result: dict[str, Any] = {"backend": mode, "configured": False, "model": None}
    try:
        if mode == "ollama":
            r = requests.get(_ollama_url("/api/tags"), timeout=2.5)
            r.raise_for_status()
            models = [x.get("name") for x in r.json().get("models", [])]
            result.update({"configured": True, "model": os.getenv("OLLAMA_MODEL", "qwen3"), "available_models": models, "vision_model": os.getenv("OLLAMA_VISION_MODEL", "gemma3")})
        elif mode in ("vllm", "openai_compat"):
            r = requests.get(_vllm_base()+"/models", headers={"Authorization": "Bearer "+os.getenv("VLLM_API_KEY", "local")}, timeout=2.5)
            r.raise_for_status()
            models = [x.get("id") for x in r.json().get("data", [])]
            result.update({"configured": True, "model": os.getenv("VLLM_MODEL"), "available_models": models})
    except Exception as exc:
        result["error"] = str(exc)
    return result
