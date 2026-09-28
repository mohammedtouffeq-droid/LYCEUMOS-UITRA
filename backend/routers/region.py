from fastapi import APIRouter, Depends, Header
from deps import get_current_user
from region_runtime import available_regions, nearest_region, route_for_region
import database

router = APIRouter(prefix="/api/region", tags=["global-routing"])

@router.get("/route")
def region_route(user=Depends(get_current_user), x_lyceum_region: str | None = Header(default=None)):
    profile = database.get_global_profile(user["user_id"])
    requested = x_lyceum_region or nearest_region(profile.get("country_code"))
    target = route_for_region(requested)
    return {
        "selected_region": target.region,
        "edge_url": target.edge_url,
        "regional_database_configured": bool(target.database_url),
        "available_regions": available_regions(),
        "routing_mode": "configured-regional" if target.database_url else "single-primary-fallback",
    }

@router.get("/topology")
def topology(user=Depends(get_current_user)):
    return {
        "edge": "cloudflare-or-aws-global-routing",
        "regions": [
            {"id": "ap-south-1", "role": "india-south-asia"},
            {"id": "ap-northeast-1", "role": "japan-east-asia"},
            {"id": "ap-southeast-1", "role": "singapore-southeast-asia"},
            {"id": "ap-southeast-2", "role": "australia"},
            {"id": "eu-west-2", "role": "uk"},
            {"id": "eu-central-1", "role": "central-europe"},
            {"id": "us-east-1", "role": "americas"},
            {"id": "ca-central-1", "role": "canada"},
            {"id": "sa-east-1", "role": "south-america"},
        ],
        "database_strategy": "regional writer + read replicas; primary fallback when regional env is absent",
        "status": "configuration-driven",
    }
