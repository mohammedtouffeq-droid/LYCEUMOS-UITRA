"""
privacy_controls.py
--------------------
Two real, zero-cost account features:

1. Ghost Mode — per-contact toggles to hide online status, last-seen, and
   read receipts from specific connected learners (not a global on/off).
2. Incognito Profiles — multiple named aliases (e.g. Personal/Work/
   Anonymous) per account; whichever alias is active is what shows on the
   user's public profile.

Everything here reads/writes real tables through database.py. Nothing is
frontend-only state.
"""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import Optional

from deps import get_current_user
import database

router = APIRouter(prefix="/api/privacy", tags=["privacy"])


# ---------- Ghost Mode ----------

class GhostUpdate(BaseModel):
    hide_online: Optional[bool] = None
    hide_last_seen: Optional[bool] = None
    hide_read_receipts: Optional[bool] = None


@router.get("/ghost")
def ghost_list(user=Depends(get_current_user)):
    return {"contacts": database.ghost_list(user["user_id"])}


@router.put("/ghost/{contact_id}")
def ghost_update(contact_id: str, payload: GhostUpdate, user=Depends(get_current_user)):
    try:
        contacts = database.set_ghost_settings(
            user["user_id"], contact_id,
            hide_online=payload.hide_online,
            hide_last_seen=payload.hide_last_seen,
            hide_read_receipts=payload.hide_read_receipts,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    database.audit(user["user_id"], "ghost_settings_updated", "ghost_settings", metadata_json=contact_id)
    return {"contacts": contacts}


# ---------- Incognito Profiles (aliases) ----------

class AliasCreate(BaseModel):
    alias_name: str = Field(min_length=1, max_length=40)
    display_name: str = Field(min_length=1, max_length=80)
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    bio: Optional[str] = Field(default=None, max_length=500)


@router.get("/aliases")
def aliases_list(user=Depends(get_current_user)):
    return {"aliases": database.list_aliases(user["user_id"])}


@router.post("/aliases")
def aliases_create(payload: AliasCreate, user=Depends(get_current_user)):
    try:
        alias_id = database.create_alias(
            user["user_id"], payload.alias_name, payload.display_name,
            payload.avatar_url, payload.bio,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"aliases": database.list_aliases(user["user_id"]), "created_id": alias_id}


@router.post("/aliases/{alias_id}/activate")
def aliases_activate(alias_id: int, user=Depends(get_current_user)):
    try:
        aliases = database.activate_alias(user["user_id"], alias_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"aliases": aliases}


@router.delete("/aliases/{alias_id}")
def aliases_delete(alias_id: int, user=Depends(get_current_user)):
    try:
        aliases = database.delete_alias(user["user_id"], alias_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"aliases": aliases}
