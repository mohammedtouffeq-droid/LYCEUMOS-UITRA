"""EduCore durable worker. Run as a separate process in production."""
import json, logging
import database
from services.jobs import redis_connection
from services.global_engine import _run_job
log=logging.getLogger("educore.worker")

def main():
    r=redis_connection()
    if r is None:
        raise RuntimeError("REDIS_URL is required for the production worker")
    log.info("EduCore worker listening")
    while True:
        item=r.blpop("educore:jobs", timeout=30)
        if not item: continue
        try:
            payload=json.loads(item[1]); _run_job(int(payload["job_id"]))
        except Exception:
            log.exception("Job execution failed")

if __name__ == "__main__": main()
