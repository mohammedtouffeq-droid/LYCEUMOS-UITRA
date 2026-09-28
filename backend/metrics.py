"""Low-overhead Prometheus instrumentation for Lyceum.
Counters are process-local for request telemetry; durable business/job telemetry
is exported from the database when available. No user PII is put into labels.
"""
from collections import defaultdict
from threading import Lock
from time import perf_counter

LOCK=Lock(); REQUESTS=0; ERRORS=0; LATENCY_MS=0.0
STATUS=defaultdict(int); PATH_REQUESTS=defaultdict(int); PATH_ERRORS=defaultdict(int)
LATENCY_BUCKETS=(0.05,0.1,0.25,0.5,1,2,5,10,float('inf')); PATH_LAT=defaultdict(lambda:[0]*len(LATENCY_BUCKETS))
CUSTOM=defaultdict(float)

def record(ms:float,error:bool=False,method='GET',path='/',status=200):
    global REQUESTS,ERRORS,LATENCY_MS
    with LOCK:
        REQUESTS+=1; ERRORS+=1 if error else 0; LATENCY_MS+=ms
        STATUS[int(status)]+=1; key=f'{method} {path}'
        PATH_REQUESTS[key]+=1
        if error: PATH_ERRORS[key]+=1
        for i,b in enumerate(LATENCY_BUCKETS):
            if ms/1000 <= b: PATH_LAT[key][i]+=1; break

def record_metric(name:str,value:float=1.0):
    with LOCK: CUSTOM[name]+=float(value)

def _esc(v): return str(v).replace('\\','\\\\').replace('"','\\"').replace('\n','')

def prometheus():
    with LOCK:
        req=REQUESTS; err=ERRORS; lat=LATENCY_MS; status=dict(STATUS); paths=dict(PATH_REQUESTS); errors=dict(PATH_ERRORS); buckets={k:list(v) for k,v in PATH_LAT.items()}; custom=dict(CUSTOM)
    lines=['# HELP http_requests_total Total HTTP requests.','# TYPE http_requests_total counter']
    for st,n in sorted(status.items()): lines.append(f'http_requests_total{{status="{st}"}} {n}')
    lines += ['# HELP http_requests_5xx_total Total HTTP 5xx responses.','# TYPE http_requests_5xx_total counter']
    lines.append(f'http_requests_5xx_total {sum(n for st,n in status.items() if st>=500)}')
    lines += ['# HELP http_request_duration_seconds HTTP request latency buckets.','# TYPE http_request_duration_seconds histogram']
    for key,vals in sorted(buckets.items()):
        method,path=key.split(' ',1); total=0
        for bound,count in zip(LATENCY_BUCKETS,vals):
            total+=count; le='+Inf' if bound==float('inf') else str(bound)
            lines.append(f'http_request_duration_seconds_bucket{{method="{_esc(method)}",path="{_esc(path)}",le="{le}"}} {total}')
        lines.append(f'http_request_duration_seconds_count{{method="{_esc(method)}",path="{_esc(path)}"}} {sum(vals)}')
    lines += [f'educore_requests_total {req}',f'educore_errors_total {err}',f'educore_request_latency_ms_total {lat:.3f}',f'educore_request_latency_ms_avg {(lat/req if req else 0):.3f}']
    for name,val in sorted(custom.items()): lines.append(f'lyceum_{name} {val}')
    # Durable operational metrics. Fail closed: /metrics must remain available if DB is down.
    try:
        import database
        from sqlalchemy import select, func
        with database.engine.connect() as conn:
            lines.append('lyceum_db_health 1')
            dlq=int(conn.execute(select(database.dead_letter_jobs.c.id).where(database.dead_letter_jobs.c.status.in_(['dead','queued']))).all().__len__())
            lines.append(f'lyceum_dlq_depth {dlq}')
            oldest=conn.execute(select(database.dead_letter_jobs.c.failed_at).where(database.dead_letter_jobs.c.status.in_(['dead','queued'])).order_by(database.dead_letter_jobs.c.failed_at.asc()).limit(1)).scalar_one_or_none()
            if oldest:
                from datetime import datetime,timezone
                try: age=max(0,(datetime.now(timezone.utc)-datetime.fromisoformat(str(oldest).replace('Z','+00:00'))).total_seconds())
                except Exception: age=0
            else: age=0
            lines.append(f'lyceum_queue_age_seconds {age:.3f}')
            for metric in ('db_latency_ms','db_retries','ai_latency_ms','ai_failures','search_latency_ms','pdf_jobs','sms_failures','assignment_grading_ms'):
                val=conn.execute(database.select(func.coalesce(func.sum(database.telemetry_events.c.value),0)).where(database.telemetry_events.c.metric==metric)).scalar_one()
                lines.append(f'lyceum_{metric} {float(val or 0)}')
    except Exception:
        lines.append('lyceum_db_health 0')
    return '\n'.join(lines)+'\n'
