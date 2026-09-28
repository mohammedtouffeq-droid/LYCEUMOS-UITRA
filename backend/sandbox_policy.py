"""Central sandbox policy and audit model."""
import os, json, hashlib, tempfile
from datetime import datetime, timezone
from pathlib import Path
TRUST_LEVELS={'student':{'timeout':3,'memory':'128m','pids':32},'trusted':{'timeout':5,'memory':'256m','pids':64}}

def policy(level='student'):
    if level not in TRUST_LEVELS: raise ValueError('unknown trust level')
    return TRUST_LEVELS[level].copy()

def audit(event, code, status, detail=''):
    default_log = str(Path(tempfile.gettempdir()) / 'lyceum_sandbox_audit.jsonl') if os.name == 'nt' else '/tmp/lyceum_sandbox_audit.jsonl'
    path=Path(os.getenv('SANDBOX_AUDIT_LOG', default_log))
    path.parent.mkdir(parents=True, exist_ok=True)
    record={'ts':datetime.now(timezone.utc).isoformat(),'event':event,'status':status,
            'code_sha256':hashlib.sha256(code.encode()).hexdigest(),'detail':detail[:300]}
    with path.open('a',encoding='utf8') as f: f.write(json.dumps(record)+'\n')
