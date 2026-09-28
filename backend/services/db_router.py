"""Real SQLAlchemy shard + read-replica resolver.

Configuration is environment driven and safe-by-default: with no shard URLs it
falls back to DATABASE_URL, while production can define DATABASE_SHARD_<N>_URL
and DATABASE_READ_REPLICA_<N>_URL values.
"""
from __future__ import annotations
import hashlib, os
from dataclasses import dataclass
from threading import Lock
from typing import Iterator
from sqlalchemy import create_engine
from sqlalchemy.engine import Engine


def _normalize(url: str) -> str:
    return url.replace("postgres://", "postgresql://", 1) if url.startswith("postgres://") else url


def _csv(name: str) -> list[str]:
    return [x.strip() for x in os.getenv(name, "").split(",") if x.strip()]

@dataclass(frozen=True)
class RoutingSnapshot:
    shard_count: int
    replica_count: int
    write_hosts: tuple[str, ...]
    read_hosts: tuple[str, ...]

class ShardResolver:
    def __init__(self) -> None:
        self._lock = Lock()
        self._read_rr = 0
        self._engines: dict[str, Engine] = {}
        self._load()

    def _load(self) -> None:
        self._write_urls = []
        self._read_urls = []
        explicit_shards = _csv("DATABASE_SHARD_URLS")
        if explicit_shards:
            self._write_urls.extend(_normalize(x) for x in explicit_shards)
        else:
            idx = 0
            while os.getenv(f"DATABASE_SHARD_{idx}_URL"):
                self._write_urls.append(_normalize(os.environ[f"DATABASE_SHARD_{idx}_URL"]))
                idx += 1
        if not self._write_urls and os.getenv("DATABASE_URL"):
            self._write_urls = [_normalize(os.environ["DATABASE_URL"])]
        replicas = _csv("DATABASE_READ_REPLICA_URLS")
        if replicas:
            self._read_urls.extend(_normalize(x) for x in replicas)
        else:
            idx = 0
            while os.getenv(f"DATABASE_READ_REPLICA_{idx}_URL"):
                self._read_urls.append(_normalize(os.environ[f"DATABASE_READ_REPLICA_{idx}_URL"]))
                idx += 1
        self._shard_count = max(1, len(self._write_urls))

    @property
    def snapshot(self) -> RoutingSnapshot:
        return RoutingSnapshot(self._shard_count, len(self._read_urls), tuple(self._write_urls), tuple(self._read_urls))

    def shard_for(self, tenant_id: str | None) -> int:
        if self._shard_count == 1:
            return 0
        key = str(tenant_id or "default").encode()
        digest = hashlib.sha256(key).digest()
        return int.from_bytes(digest[:8], "big") % self._shard_count

    def engine_for(self, tenant_id: str | None = None, role: str = "read") -> Engine:
        role = role.lower()
        if role not in {"read", "write"}:
            raise ValueError("role must be read or write")
        if role == "write":
            url = self._write_urls[self.shard_for(tenant_id)]
        elif self._read_urls:
            with self._lock:
                url = self._read_urls[self._read_rr % len(self._read_urls)]
                self._read_rr += 1
        else:
            url = self._write_urls[self.shard_for(tenant_id)]
        key = f"{role}:{url}"
        if key not in self._engines:
            kwargs = {"pool_pre_ping": True}
            if not url.startswith("sqlite"):
                kwargs.update(pool_size=int(os.getenv("DB_POOL_SIZE", "10")), max_overflow=int(os.getenv("DB_MAX_OVERFLOW", "20")), pool_timeout=int(os.getenv("DB_POOL_TIMEOUT", "30")), pool_recycle=int(os.getenv("DB_POOL_RECYCLE", "1800")))
            self._engines[key] = create_engine(url, **kwargs)
        return self._engines[key]

    def session_engine(self, tenant_id: str | None, write: bool = False) -> Engine:
        return self.engine_for(tenant_id, "write" if write else "read")

resolver = ShardResolver()
