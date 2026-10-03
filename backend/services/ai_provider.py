"""Vendor-neutral AI provider boundary with real optional HTTP adapters.

Set AI_PROVIDER=gemini (recommended for the zero-budget MVP), anthropic, or openai
and provide the matching deployment secret. If no provider is configured, the
system returns an explicit unconfigured state rather than pretending AI work happened.
"""
from typing import Protocol, Any
import os
import requests

class AIProvider(Protocol):
    name: str
    def generate(self, prompt: str, *, system: str = "", **kwargs: Any) -> str: ...

class UnconfiguredProvider:
    name = "unconfigured"
    def generate(self, prompt: str, *, system: str = "", **kwargs: Any) -> str:
        return "AI provider is not configured. Set AI_PROVIDER and the provider API key before enabling this workflow."

class AnthropicProvider:
    name = "anthropic"
    def __init__(self, api_key: str, model: str):
        self.api_key, self.model = api_key, model
    def generate(self, prompt: str, *, system: str = "", **kwargs: Any) -> str:
        payload={"model":self.model,"max_tokens":int(kwargs.get("max_tokens",2000)),"messages":[{"role":"user","content":prompt}]}
        if system: payload["system"]=system
        r=requests.post("https://api.anthropic.com/v1/messages",json=payload,headers={"x-api-key":self.api_key,"anthropic-version":"2023-06-01","content-type":"application/json"},timeout=60)
        r.raise_for_status()
        data=r.json()
        return "\n".join(x.get("text","") for x in data.get("content",[]) if x.get("type")=="text").strip()

class OpenAIProvider:
    name = "openai"
    def __init__(self, api_key: str, model: str):
        self.api_key, self.model = api_key, model
    def generate(self, prompt: str, *, system: str = "", **kwargs: Any) -> str:
        messages=[]
        if system: messages.append({"role":"system","content":system})
        messages.append({"role":"user","content":prompt})
        payload={"model":self.model,"messages":messages,"max_tokens":int(kwargs.get("max_tokens",2000))}
        r=requests.post("https://api.openai.com/v1/chat/completions",json=payload,headers={"Authorization":f"Bearer {self.api_key}","Content-Type":"application/json"},timeout=60)
        r.raise_for_status()
        data=r.json()
        return data["choices"][0]["message"]["content"].strip()

class GeminiProvider:
    name = "gemini"
    def __init__(self, api_key: str, model: str):
        self.api_key = api_key
        self.model = model or "gemini-3.5-flash-lite"
    def generate(self, prompt: str, *, system: str = "", **kwargs: Any) -> str:
        models_to_try = [self.model, "gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-flash-lite-latest", "gemini-3.1-flash-lite", "gemini-3.8-flash"]
        seen = set()
        deduped_models = [m for m in models_to_try if not (m in seen or seen.add(m))]
        for m in deduped_models:
            try:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent"
                payload: dict = {"contents": [{"role": "user", "parts": [{"text": prompt}]}]}
                if system:
                    payload["systemInstruction"] = {"parts": [{"text": system}]}
                payload["generationConfig"] = {"maxOutputTokens": int(kwargs.get("max_tokens", 2000))}
                r = requests.post(url, params={"key": self.api_key}, json=payload, timeout=25)
                if r.status_code == 200:
                    data = r.json()
                    candidates = data.get("candidates") or []
                    if candidates:
                        parts = candidates[0].get("content", {}).get("parts", [])
                        text = "".join(p.get("text", "") for p in parts).strip()
                        if text:
                            return text
            except Exception:
                continue
        return ""

def get_provider() -> AIProvider:
    provider=os.getenv("AI_PROVIDER", "").lower().strip()
    if provider == "anthropic" and os.getenv("ANTHROPIC_API_KEY"):
        return AnthropicProvider(os.environ["ANTHROPIC_API_KEY"], os.getenv("AI_MODEL", "claude-sonnet-4-6"))
    if provider == "openai" and os.getenv("OPENAI_API_KEY"):
        return OpenAIProvider(os.environ["OPENAI_API_KEY"], os.getenv("AI_MODEL", "gpt-4o-mini"))
    if provider == "gemini" and os.getenv("GEMINI_API_KEY"):
        return GeminiProvider(os.environ["GEMINI_API_KEY"], os.getenv("AI_MODEL", os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")))
    return UnconfiguredProvider()
