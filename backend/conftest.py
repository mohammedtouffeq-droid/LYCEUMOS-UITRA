"""Keep test traffic local. Provider responses belong in mocks."""
import os
import socket
import pytest


@pytest.fixture(autouse=True)
def local_services_only(monkeypatch):
    for key in tuple(os.environ):
        if key.endswith("_API_KEY") or key in {"AI_PROVIDER", "OPENAI_BASE_URL"}:
            monkeypatch.delenv(key, raising=False)
    original = socket.socket.connect

    def local_connect(sock, address):
        if sock.family in (socket.AF_INET, socket.AF_INET6) and address[0] not in (
            "127.0.0.1", "localhost", "::1"
        ):
            raise OSError("External connections are disabled during unit tests")
        return original(sock, address)

    monkeypatch.setattr(socket.socket, "connect", local_connect)
