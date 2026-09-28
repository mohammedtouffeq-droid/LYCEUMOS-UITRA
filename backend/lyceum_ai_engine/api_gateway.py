"""Level G — public Lyceum AI API gateway primitives.

OpenAI-compatible request envelope, tenant/API-key isolation, deterministic
modality routing, Redis/in-process rate limiting, session persistence, usage
metering and webhook job records. Heavy work remains behind the existing
Level A-F engines.
"""
from __future__ import annotations
import hashlib, hmac, os, secrets, time, uuid
from datetime import datetime, timezone
from dataclasses import dataclass
from typing import Any
from lyceum_ai_engine.multimodal.router import decide_visual_route
from lyceum_ai_engine.expert_brain import ExpertRouter
from core.rate_limit import limiter

API_KEY_PREFIX = "lyceum_sec_"
DEFAULT_FREE_RPM = 60
DEFAULT_PAID_RPM = 1000
MAX_MESSAGES = 100
MAX_MESSAGE_CHARS = 20000


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def hash_key(raw: str) -> str:
    pepper = os.getenv("LYCEUM_API_KEY_PEPPER", "dev-only-pepper")
    return hashlib.sha256((pepper + raw).encode()).hexdigest()


def new_api_key() -> tuple[str, str]:
    raw = API_KEY_PREFIX + secrets.token_urlsafe(32)
    return raw, hash_key(raw)


def validate_messages(messages: list[dict[str, Any]]) -> None:
    if not messages or len(messages) > MAX_MESSAGES:
        raise ValueError("messages must contain 1..100 items")
    total = 0
    for m in messages:
        if m.get("role") not in {"system", "user", "assistant"}:
            raise ValueError("unsupported message role")
        content = m.get("content", "")
        if not isinstance(content, (str, list, dict)):
            raise ValueError("message content must be text or multimodal JSON")
        total += len(str(content))
    if total > MAX_MESSAGE_CHARS:
        raise ValueError("combined message content is too large")


def last_user_text(messages: list[dict[str, Any]]) -> str:
    for m in reversed(messages):
        if m.get("role") == "user":
            content = m.get("content", "")
            if isinstance(content, str):
                return content
            return str(content)
    return ""


def has_image(messages: list[dict[str, Any]]) -> bool:
    for m in messages:
        c = m.get("content")
        if isinstance(c, list):
            for part in c:
                if isinstance(part, dict) and part.get("type") in {"image_url", "input_image"}:
                    return True
        elif isinstance(c, dict) and c.get("type") in {"image_url", "input_image"}:
            return True
    return False


def route_request(messages: list[dict[str, Any]], requested_model: str | None = None) -> dict[str, Any]:
    text = last_user_text(messages)
    if has_image(messages):
        visual = decide_visual_route(text, has_image=True)
        route = "vision" if visual.route not in {"image_edit", "image_generation"} else visual.route
        return {"route": route, "modality": "vision", "tool": visual.tool, "reason": visual.reason, "confidence": visual.confidence}
    expert = __import__("lyceum_ai_engine.expert_brain", fromlist=["route"]).route(text)
    from lyceum_ai_engine.expert_brain import model_for
    return {"route": expert.route, "modality": "text", "tool": expert.tools[0] if expert.tools else "none", "model_role": expert.model_role,
            "model": requested_model or model_for(expert), "reason": expert.reason, "confidence": expert.confidence}


def openai_chat_response(*, content: str, model: str, request_id: str, usage: dict[str, int], route: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": request_id,
        "object": "chat.completion",
        "created": int(time.time()),
        "model": model,
        "choices": [{"index": 0, "message": {"role": "assistant", "content": content}, "finish_reason": "stop"}],
        "usage": usage,
        "lyceum": {"route": route, "api_version": "v1", "verified": None},
    }


def estimate_tokens(text: str) -> int:
    # Conservative deterministic estimate for metering when provider-native
    # token counts are unavailable. Not presented as exact model tokenization.
    return max(1, (len(text) + 3) // 4)


@dataclass(frozen=True)
class TenantContext:
    key_id: str
    tenant_id: str
    plan: str
    session_id: str | None
    rate_limit_rpm: int
    namespace: str


def make_tenant_context(key_id: str, tenant_id: str, plan: str, session_id: str | None) -> TenantContext:
    rpm = DEFAULT_PAID_RPM if plan in {"paid", "enterprise"} else DEFAULT_FREE_RPM
    return TenantContext(key_id, tenant_id, plan, session_id, rpm, f"tenant:{tenant_id}")


def safe_webhook(url: str) -> bool:
    if not url.startswith(("https://", "http://")):
        return False
    lowered = url.lower()
    blocked = ("localhost", "127.0.0.1", "0.0.0.0", "[::1]")
    return not any(x in lowered for x in blocked)


def capabilities() -> dict[str, Any]:
    return {
        "level": "G",
        "api": {"base_path": "/v1", "chat_completions": True, "openai_compatible_envelope": True},
        "modules": [
            "unified_api_gateway", "api_key_auth", "redis_rate_limit", "global_lb_ready", "tls_termination_boundary",
            "intent_inspector", "dynamic_modality_router", "unified_json_response", "async_job_records", "webhook_dispatch_contract",
            "tenant_isolation", "remote_context_injection", "vector_namespace_partitioning", "session_persistence",
            "python_js_flutter_swift_http_compatibility", "embeddable_widget_contract", "lti_connector_contract", "chrome_extension_contract", "analytics_metering", "swagger_openapi"
        ],
        "limits": {"free_rpm": DEFAULT_FREE_RPM, "paid_rpm": DEFAULT_PAID_RPM},
        "security": {"api_key_prefix": API_KEY_PREFIX, "key_hashing": "sha256+pepper", "raw_keys_never_persisted": True},
        "scaling": {"max_users_claimed": None, "depends_on": ["API replicas", "model serving capacity", "DB/Redis throughput", "network/CDN"]},
    }
