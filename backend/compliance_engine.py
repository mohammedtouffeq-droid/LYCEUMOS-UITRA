"""Privacy/compliance primitives for GDPR, CCPA/CPRA and India's DPDP.

This module operationalizes common rights (access, correction, deletion,
portability, consent withdrawal, sale/share opt-out) without claiming that code
alone is legal certification. Regional policy remains configurable.
"""
from __future__ import annotations
import json, os
from datetime import datetime, timezone
import database

REGION_POLICY = {
    "EU": {"frameworks":["GDPR"], "data_rights":["access","rectify","erasure","restriction","portability","object","consent_withdrawal"], "default_region":"eu-central-1"},
    "US-CA": {"frameworks":["CCPA","CPRA"], "data_rights":["know","delete","correct","opt_out_sale_share","limit_sensitive_use","non_discrimination"], "default_region":"us-east-1"},
    "IN": {"frameworks":["DPDP"], "data_rights":["access","correction","erasure","consent_withdrawal","grievance"], "default_region":"ap-south-1"},
    "DEFAULT": {"frameworks":["privacy-by-design"], "data_rights":["access","correction","deletion","portability","consent_withdrawal"], "default_region":"ap-south-1"},
}

def normalize_jurisdiction(country: str | None, region: str | None = None):
    c=(country or "").upper(); r=(region or "").upper()
    if c in {"DE","FR","ES","IT","NL","BE","IE","PT","AT","SE","DK","FI","PL","CZ","RO","HU","GR"} or r in {"EU","EEA"}: return "EU"
    if c == "US" and r in {"CA","CALIFORNIA"}: return "US-CA"
    if c == "IN": return "IN"
    return "DEFAULT"

def policy_for(country, region=None):
    key=normalize_jurisdiction(country,region)
    return {"jurisdiction":key, **REGION_POLICY[key]}

def consent(user_id, consent_type, granted, version="2026-08-27", source="settings"):
    return database.record_privacy_consent(user_id, consent_type, granted, version, source)

def privacy_request(user_id, kind, details=None):
    allowed={"access","export","rectify","delete","opt_out_sale_share","withdraw_consent","grievance"}
    if kind not in allowed: raise ValueError("Unsupported privacy request.")
    return database.create_privacy_request(user_id, kind, details or {})

def export_user_data(user_id):
    return database.export_user_data(user_id)
