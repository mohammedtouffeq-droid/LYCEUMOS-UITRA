"""Region-aware runtime routing primitives.

The application remains compatible with a single PostgreSQL database. When
REGION_DATABASE_URLS_JSON is supplied, the service can select a regional
read/write endpoint for region-aware components while the edge layer routes
requests to the nearest healthy API region.
"""
from __future__ import annotations
import json, os
from dataclasses import dataclass
from typing import Dict

DEFAULT_REGION = os.getenv("LYCEUM_DEFAULT_REGION", "ap-south-1")

@dataclass(frozen=True)
class RegionTarget:
    region: str
    database_url: str | None
    edge_url: str | None


def _load_map(name: str) -> Dict[str, str]:
    raw = os.getenv(name, "{}")
    try:
        value = json.loads(raw)
        return {str(k): str(v) for k, v in value.items() if v}
    except Exception:
        return {}


def available_regions() -> list[str]:
    db = _load_map("REGION_DATABASE_URLS_JSON")
    edges = _load_map("REGION_EDGE_URLS_JSON")
    return sorted(set(db) | set(edges) | {DEFAULT_REGION})


def route_for_region(region: str | None = None) -> RegionTarget:
    region = (region or DEFAULT_REGION).strip() or DEFAULT_REGION
    db = _load_map("REGION_DATABASE_URLS_JSON").get(region)
    edge = _load_map("REGION_EDGE_URLS_JSON").get(region)
    return RegionTarget(region=region, database_url=db, edge_url=edge)


def nearest_region(country_code: str | None) -> str:
    mapping = {
        "IN":"ap-south-1", "PK":"ap-south-1", "BD":"ap-south-1", "NP":"ap-south-1",
        "JP":"ap-northeast-1", "SG":"ap-southeast-1", "AU":"ap-southeast-2",
        "GB":"eu-west-2", "DE":"eu-central-1", "FR":"eu-west-3",
        "US":"us-east-1", "CA":"ca-central-1", "BR":"sa-east-1",
    }
    cc = (country_code or "").upper().strip()
    return mapping.get(cc, DEFAULT_REGION)
