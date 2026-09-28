"""Structured-ish observability helpers with privacy-safe defaults."""
import logging, time
from contextlib import contextmanager

log = logging.getLogger("educore.observability")

@contextmanager
def timed_operation(name: str, **fields):
    start = time.perf_counter()
    try:
        yield
    finally:
        elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
        safe = {k: v for k, v in fields.items() if k not in {"password", "token", "authorization", "content"}}
        log.info("operation=%s elapsed_ms=%s %s", name, elapsed_ms, safe)
