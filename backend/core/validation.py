"""Strict Pydantic validation primitives used by production-facing APIs."""
from __future__ import annotations
from typing import Any, TypeVar
from pydantic import BaseModel, ConfigDict, Field, ValidationError

T = TypeVar("T")

class StrictModel(BaseModel):
    """Reject unknown fields and coerce as little as practical at API boundaries."""
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, validate_assignment=True)

class PageRequest(StrictModel):
    limit: int = Field(default=50, ge=1, le=500)
    cursor: str | None = Field(default=None, max_length=256)

class IdempotencyHeaders(StrictModel):
    idempotency_key: str = Field(min_length=8, max_length=128, pattern=r"^[A-Za-z0-9._:-]+$")

def validate_model(model: type[T], payload: Any) -> T:
    return model.model_validate(payload)

__all__ = ["StrictModel", "PageRequest", "IdempotencyHeaders", "ValidationError", "validate_model"]
