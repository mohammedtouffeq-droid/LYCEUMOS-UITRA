import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from infra.database_runtime import normalize_url, TenantRouter
from sandbox_policy import policy

def test_postgres_normalization(): assert normalize_url('postgres://x')=='postgresql://x'
def test_tenant_router_has_safe_default(): assert TenantRouter().region_for('')
def test_sandbox_levels(): assert policy('student')['pids'] < policy('trusted')['pids']
