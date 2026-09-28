"""HTTP security and request-tracing middleware for EduCore."""
from __future__ import annotations
import re
import secrets
import time
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        raw_request_id = request.headers.get("X-Request-ID", "")
        request_id = raw_request_id.strip() if re.fullmatch(r"[A-Za-z0-9._:-]{1,128}", raw_request_id.strip()) else secrets.token_hex(12)
        request.state.request_id = request_id
        started = time.perf_counter()
        response: Response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(self), microphone=(self), geolocation=()"
        response.headers.setdefault(
            "Content-Security-Policy",
            "default-src 'self'; frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
        )
        response.headers["Cache-Control"] = "no-store" if request.url.path.startswith("/api/auth/") else response.headers.get("Cache-Control", "no-cache")
        if request.url.scheme == "https":
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        if request.url.path.startswith("/api/"):
            response.headers["X-API-Elapsed-Ms"] = str(round((time.perf_counter() - started) * 1000, 2))
        return response
