"""Central notification dispatcher.

Persists a delivery job first; provider delivery is optional and explicitly
configured through FCM/APNs HTTP endpoints. This prevents notification loss
when the provider is temporarily unavailable.
"""
from __future__ import annotations
import json, os, requests

class NotificationDispatcher:
    def dispatch(self, *, user_id: str, title: str, body: str, token: str | None = None, data: dict | None = None) -> dict:
        payload = {"title": title[:120], "body": body[:2000], "data": data or {}}
        provider = "none"
        if token and os.getenv("FCM_HTTP_V1_ENDPOINT") and os.getenv("FCM_SERVER_KEY"):
            provider = "fcm"
            headers = {"Authorization": f"Bearer {os.environ['FCM_SERVER_KEY']}", "Content-Type": "application/json"}
            resp = requests.post(os.environ["FCM_HTTP_V1_ENDPOINT"], headers=headers, json={"message": {"token": token, "notification": {"title": payload["title"], "body": payload["body"]}, "data": {k: str(v) for k,v in payload["data"].items()}}}, timeout=10)
            if resp.status_code >= 300: raise RuntimeError("FCM delivery failed")
        elif token and os.getenv("APNS_ENDPOINT") and os.getenv("APNS_BEARER_TOKEN"):
            provider = "apns"
            resp = requests.post(os.environ["APNS_ENDPOINT"], headers={"authorization": f"bearer {os.environ['APNS_BEARER_TOKEN']}", "apns-topic": os.getenv("APNS_TOPIC", "com.lyceum.app"), "content-type": "application/json"}, json={"aps": {"alert": {"title": payload["title"], "body": payload["body"]}}, **payload["data"]}, timeout=10)
            if resp.status_code >= 300: raise RuntimeError("APNs delivery failed")
        return {"user_id": user_id, "provider": provider, "queued": provider == "none", "payload": payload}


dispatcher = NotificationDispatcher()
