"""
Lyceum — Zero-Hardcode Production Email Delivery Service (Resend + SMTP/STARTTLS).

Priority order:
1. Optional test/instrumentation hook (used in isolated pytest runs; never leaks secrets).
2. Resend HTTPS API when RESEND_API_KEY and (LYCEUM_EMAIL_FROM or LYCEUM_OTP_FROM) are configured.
3. SMTP / STARTTLS when SMTP_HOST, SMTP_USER, and SMTP_PASSWORD are configured.
4. Honest unconfigured fallback (logs warning, returns delivered=False without exposing tokens).
"""
from __future__ import annotations

import json
import logging
import os
import smtplib
import urllib.error
import urllib.request
from email.message import EmailMessage
from typing import Callable

logger = logging.getLogger("educore.email_delivery")

# Signature: (to_email, subject, text_body) -> None
_test_email_hook: Callable[[str, str, str], None] | None = None


def set_test_email_hook(fn: Callable[[str, str, str], None] | None) -> None:
    global _test_email_hook
    _test_email_hook = fn


def _from_address() -> str:
    return (
        os.environ.get("LYCEUM_EMAIL_FROM", "").strip()
        or os.environ.get("LYCEUM_OTP_FROM", "").strip()
        or os.environ.get("SMTP_FROM", "").strip()
        or os.environ.get("SMTP_USER", "").strip()
    )


def get_email_delivery_status() -> dict:
    """Return non-sensitive delivery provider status (zero secrets or keys)."""
    resend_key = bool(os.environ.get("RESEND_API_KEY", "").strip())
    smtp_ready = bool(
        os.environ.get("SMTP_HOST", "").strip()
        and os.environ.get("SMTP_USER", "").strip()
        and os.environ.get("SMTP_PASSWORD", "").strip()
    )
    from_addr = bool(_from_address())
    if resend_key and from_addr:
        return {"configured": True, "provider": "resend", "from_configured": True}
    if smtp_ready and from_addr:
        return {"configured": True, "provider": "smtp", "from_configured": True}
    if _test_email_hook is not None:
        return {"configured": True, "provider": "test-hook", "from_configured": True}
    return {"configured": False, "provider": "none", "from_configured": from_addr}


def send_email(to_email: str, subject: str, text_body: str, html_body: str | None = None) -> dict:
    """Send a transactional email via configured provider. Never raises raw credentials."""
    recipient = (to_email or "").strip().lower()
    if not recipient or "@" not in recipient:
        return {"delivered": False, "provider": "none", "error": "Invalid recipient email."}

    if _test_email_hook is not None:
        _test_email_hook(recipient, subject, text_body)
        return {"delivered": True, "provider": "test-hook"}

    sender = _from_address()
    resend_key = os.environ.get("RESEND_API_KEY", "").strip()
    if resend_key and sender:
        payload: dict = {
            "from": sender,
            "to": [recipient],
            "subject": subject,
            "text": text_body,
        }
        if html_body:
            payload["html"] = html_body
        req = urllib.request.Request(
            "https://api.resend.com/emails",
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {resend_key}",
                "User-Agent": "LyceumOS/1.0",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=8) as resp:
                if 200 <= resp.status < 300:
                    return {"delivered": True, "provider": "resend"}
                logger.warning("Resend API returned HTTP %s", resp.status)
                return {"delivered": False, "provider": "resend", "error": f"HTTP {resp.status}"}
        except urllib.error.URLError as exc:
            logger.warning("Resend email dispatch failed: %s", type(exc).__name__)
            return {"delivered": False, "provider": "resend", "error": "Upstream email provider unavailable."}

    smtp_host = os.environ.get("SMTP_HOST", "").strip()
    smtp_user = os.environ.get("SMTP_USER", "").strip()
    smtp_pass = os.environ.get("SMTP_PASSWORD", "").strip()
    if smtp_host and smtp_user and smtp_pass and sender:
        smtp_port = int(os.environ.get("SMTP_PORT", "587").strip() or "587")
        use_ssl = os.environ.get("SMTP_SSL", "0").strip().lower() in {"1", "true", "yes"} or smtp_port == 465
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = sender
        msg["To"] = recipient
        msg.set_content(text_body)
        if html_body:
            msg.add_alternative(html_body, subtype="html")
        try:
            if use_ssl:
                with smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=10) as server:
                    server.login(smtp_user, smtp_pass)
                    server.send_message(msg)
            else:
                with smtplib.SMTP(smtp_host, smtp_port, timeout=10) as server:
                    server.ehlo()
                    server.starttls()
                    server.ehlo()
                    server.login(smtp_user, smtp_pass)
                    server.send_message(msg)
            return {"delivered": True, "provider": "smtp"}
        except Exception as exc:
            logger.warning("SMTP email dispatch failed: %s", type(exc).__name__)
            return {"delivered": False, "provider": "smtp", "error": "SMTP delivery failed."}

    logger.warning("Email delivery skipped (no RESEND_API_KEY or SMTP_* configured).")
    return {"delivered": False, "provider": "none", "error": "Email provider not configured."}
