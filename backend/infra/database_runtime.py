"""Database runtime policy: pooling, role routing, region/tenant boundaries.
This module does not create cloud infrastructure; it makes deployment policy explicit.
"""
import os
from dataclasses import dataclass
from sqlalchemy import create_engine, text

@dataclass(frozen=True)
class DBPolicy:
    pool_size: int = int(os.getenv('DB_POOL_SIZE','10'))
    max_overflow: int = int(os.getenv('DB_MAX_OVERFLOW','20'))
    pool_timeout: int = int(os.getenv('DB_POOL_TIMEOUT','30'))
    pool_recycle: int = int(os.getenv('DB_POOL_RECYCLE','1800'))

def normalize_url(url: str) -> str:
    return url.replace('postgres://','postgresql://',1) if url.startswith('postgres://') else url

def url_for(role='write', region=None):
    role = role.lower()
    if role not in {'write','read'}: raise ValueError('role must be read or write')
    region = (region or os.getenv('LYCEUM_REGION','')).upper().replace('-','_')
    key = f'DATABASE_{role.upper()}_URL' + (f'_{region}' if region else '')
    return normalize_url(os.getenv(key) or os.getenv('DATABASE_URL',''))

def build_engine(url: str):
    if not url: raise RuntimeError('Database URL is not configured')
    if url.startswith('sqlite'):
        return create_engine(url, pool_pre_ping=True)
    p=DBPolicy()
    return create_engine(url, pool_pre_ping=True, pool_size=p.pool_size, max_overflow=p.max_overflow,
                         pool_timeout=p.pool_timeout, pool_recycle=p.pool_recycle)

def healthcheck(engine):
    with engine.connect() as c: c.execute(text('SELECT 1'))
    return True

class TenantRouter:
    """Deterministic routing boundary; tenant IDs are never used as raw SQL."""
    def region_for(self, tenant_id, default=None):
        if not tenant_id: return default or os.getenv('LYCEUM_REGION','default')
        # Mapping belongs in controlled config/service, not client input.
        return os.getenv(f'TENANT_REGION_{str(tenant_id).upper()}', default or os.getenv('LYCEUM_REGION','default'))
