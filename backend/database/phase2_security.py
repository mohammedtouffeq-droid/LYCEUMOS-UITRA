"""Phase 2: sessions, privacy workflows and append-only audit evidence."""
from __future__ import annotations
import hashlib, hmac, json, os, secrets
from datetime import datetime, timezone, timedelta
from sqlalchemy import inspect, select, update, insert, delete, func
from .core import engine
from .schema_platform import platform_audit, privacy_artifacts
from .social_calls_security import security_sessions, login_events
from .schema_core import users

AUDIT_HMAC_SECRET = os.getenv("AUDIT_HMAC_SECRET") or os.getenv("JWT_SECRET", "dev-audit-secret-change-me")


def audit_subject(user_id: str | None) -> str | None:
    if not user_id:
        return None
    return hmac.new(AUDIT_HMAC_SECRET.encode(), str(user_id).encode(), hashlib.sha256).hexdigest()


def device_info(user_agent: str) -> dict:
    ua = (user_agent or "")[:1000]
    low = ua.lower()
    browser = "Other"
    for name, tokens in (("Edge", ("edg/", "edge/", " edge")), ("Chrome", ("chrome/", "chrome")), ("Firefox", ("firefox/",)), ("Safari", ("safari/",)), ("Mobile App", ("okhttp", "reactnative"))):
        if any(t in low for t in tokens): browser = name; break
    os_name = "Other"
    for name, token in (("Android", "android"), ("iOS", ("iphone", "ipad")), ("Windows", "windows"), ("macOS", ("mac os", "macintosh")), ("Linux", ("linux",))):
        ts = token if isinstance(token, tuple) else (token,)
        if any(t in low for t in ts): os_name = name; break
    device = "Mobile" if any(x in low for x in ("mobile", "android", "iphone", "ipad")) else "Desktop"
    return {"browser": browser, "os": os_name, "device_type": device}


def touch_session(jti: str | None):
    if not jti: return
    with engine.begin() as conn:
        conn.execute(update(security_sessions).where(security_sessions.c.jti == jti, security_sessions.c.revoked_at.is_(None)).values(last_seen_at=datetime.now(timezone.utc).isoformat()))


def list_sessions_enriched(uid: str, current_jti: str | None = None):
    with engine.connect() as conn:
        rows = conn.execute(select(security_sessions).where(security_sessions.c.user_id == uid, security_sessions.c.revoked_at.is_(None)).order_by(security_sessions.c.last_seen_at.desc())).mappings().all()
    now = datetime.now(timezone.utc)
    out=[]
    for row in rows:
        d=device_info(row.get("user_agent"))
        created=row.get("created_at")
        d.update(dict(row)); d["is_current"] = bool(current_jti and row.get("jti") == current_jti)
        try:
            exp=row.get("expires_at")
            if exp is None and created:
                exp=datetime.fromisoformat(str(created).replace("Z", "+00:00"))+timedelta(hours=2)
            elif isinstance(exp,(int,float)):
                exp=datetime.fromtimestamp(exp,tz=timezone.utc)
            else:
                exp=datetime.fromisoformat(str(exp).replace("Z", "+00:00")) if exp else None
            d["expired"] = bool(exp and exp < now)
        except Exception: d["expired"] = False
        if d["expired"]:
            continue
        out.append(d)
    return out


def revoke_session(uid: str, session_id: str):
    from .social_calls_security import revoke_all_sessions
    with engine.begin() as conn:
        row = conn.execute(select(security_sessions).where(security_sessions.c.id == session_id, security_sessions.c.user_id == uid, security_sessions.c.revoked_at.is_(None))).mappings().first()
        if not row: return False
    import auth
    if row.get("jti"): auth.revoke_token_for_jti(row["jti"])
    with engine.begin() as conn:
        result = conn.execute(update(security_sessions).where(security_sessions.c.id == session_id, security_sessions.c.user_id == uid, security_sessions.c.revoked_at.is_(None)).values(revoked_at=datetime.now(timezone.utc).isoformat()))
        ok = result.rowcount == 1
    if ok:
        try: __import__('database').audit(uid, 'session_revoked', 'security_session', session_id)
        except Exception: pass
    return ok


def export_user_data_complete(uid: str) -> dict:
    """Export every table row directly associated with the account by FK to users.
    This supplements the older hand-picked export and therefore preserves legacy fields."""
    inspector = inspect(engine)
    result = {"export_version": "phase2-1", "user_id": uid, "generated_at": datetime.now(timezone.utc).isoformat(), "tables": {}}
    for table in inspector.get_table_names():
        if table.startswith("sqlite_") or table == "alembic_version": continue
        user_columns = []
        for fk in inspector.get_foreign_keys(table):
            if fk.get("referred_table") == "users" and "user_id" in fk.get("referred_columns", []):
                user_columns.extend(fk.get("constrained_columns", []))
        if not user_columns:
            names={c["name"] for c in inspector.get_columns(table)}
            user_columns=[c for c in ("user_id","student_id","teacher_id","owner_id","created_by","actor_user_id","sender_id","receiver_id","author_id") if c in names]
        if not user_columns: continue
        clauses=[f'\"{col}\" = :uid' for col in user_columns]
        try:
            with engine.connect() as conn:
                rows = conn.exec_driver_sql(f'SELECT * FROM "{table}" WHERE ' + ' OR '.join(clauses), {"uid": uid}).mappings().all()
                if rows: result["tables"][table] = [dict(r) for r in rows]
        except Exception:
            continue
    return result


def create_privacy_artifact(uid: str, payload: dict, ttl_hours: int = 24):
    from .schema_platform import privacy_requests
    # Persist the request state and artifact in a migration-backed table when available.
    artifact_id = "px_" + secrets.token_urlsafe(18)
    created = datetime.now(timezone.utc).isoformat(); expires = (datetime.now(timezone.utc) + timedelta(hours=ttl_hours)).isoformat()
    raw = json.dumps(payload, ensure_ascii=False, default=str, sort_keys=True)
    with engine.begin() as conn:
        conn.execute(insert(privacy_artifacts).values(id=artifact_id,user_id=uid,kind="export",status="completed",payload_json=raw,content_hash=hashlib.sha256(raw.encode()).hexdigest(),created_at=created,expires_at=expires))
    return artifact_id, expires


def get_privacy_artifact(uid: str, artifact_id: str):
    with engine.connect() as conn:
        row = conn.execute(select(privacy_artifacts).where(privacy_artifacts.c.id==artifact_id,privacy_artifacts.c.user_id==uid)).mappings().first()
        return dict(row) if row else None


def _rows_for_user_refs(conn, table, uid):
    insp = inspect(conn)
    pks = [c["name"] for c in insp.get_pk_constraint(table).get("constrained_columns", [])]
    if not pks: return []
    user_cols=[]
    for fk in insp.get_foreign_keys(table):
        if fk.get("referred_table") == "users" and "user_id" in fk.get("referred_columns", []): user_cols.extend(fk.get("constrained_columns", []))
    if not user_cols: return []
    where=" OR ".join([f'"{c}" = :uid' for c in user_cols])
    rows=conn.exec_driver_sql(f'SELECT * FROM "{table}" WHERE {where}', {"uid":uid}).mappings().all()
    return [tuple(r[k] for k in pks) for r in rows]


def delete_account_data(uid: str, *, retain_audit: bool = True):
    """Delete FK-owned account data deepest-first, keeping immutable audit evidence."""
    insp=inspect(engine); tables=[t for t in insp.get_table_names() if t not in {"alembic_version","platform_audit"} and not t.startswith("sqlite_")]
    # Build child relationships and collect rows reachable from this user by FK graph.
    selected={"users": {("user_id", uid)}}
    # We collect row PKs by recursively following FK relationships.
    changed=True
    with engine.begin() as conn:
        while changed:
            changed=False
            for table in tables:
                pks=list(insp.get_pk_constraint(table).get("constrained_columns", []) or [])
                if not pks: continue
                for fk in insp.get_foreign_keys(table):
                    parent=fk.get("referred_table"); local_cols=fk.get("constrained_columns", []); remote_cols=fk.get("referred_columns", [])
                    if parent not in selected or len(local_cols)!=len(remote_cols): continue
                    values=list(selected[parent])
                    if parent=="users": parent_keys=[(uid,)]
                    else: parent_keys=[tuple(x) for x in values]
                    # Limit to manageable SQL, one relationship at a time.
                    for parent_key in parent_keys:
                        params={f"v{i}": parent_key[i] for i in range(len(parent_key))}
                        cond=" AND ".join([f'"{lc}" = :v{i}' for i,lc in enumerate(local_cols)])
                        rows=conn.exec_driver_sql(f'SELECT {", ".join(chr(34)+p+chr(34) for p in pks)} FROM "{table}" WHERE {cond}', params).fetchall()
                        s=selected.setdefault(table,set())
                        for r in rows:
                            key=tuple(r)
                            if key not in s: s.add(key); changed=True
        # Delete children before parents using dependency depth.
        selected_tables=[t for t in selected if t!="users"]
        memo={}
        def depth(t, stack=None):
            if t in memo: return memo[t]
            stack=set(stack or ())
            if t in stack: return 0
            stack.add(t)
            parents=[fk.get("referred_table") for fk in insp.get_foreign_keys(t) if fk.get("referred_table") in selected and fk.get("referred_table")!=t]
            d=1+max([depth(x,stack) for x in parents] or [0])
            memo[t]=d
            return d
        order=sorted(selected_tables, key=depth, reverse=True)
        for table in order:
            keys=list(selected.get(table,set()))
            if not keys: continue
            pks=list(insp.get_pk_constraint(table).get("constrained_columns",[]) or [])
            if not pks: continue
            for key in keys:
                params={f"v{i}":key[i] for i in range(len(key))}
                cond=" AND ".join([f'"{p}" = :v{i}' for i,p in enumerate(pks)])
                conn.exec_driver_sql(f'DELETE FROM "{table}" WHERE {cond}', params)
        conn.exec_driver_sql('DELETE FROM "users" WHERE "user_id" = :uid', {"uid":uid})
        if retain_audit:
            # Append-only evidence remains immutable; write a tombstone event with a pseudonymous subject.
            conn.execute(insert(platform_audit).values(user_id=None, action="account_deleted", entity_type="user", entity_id=None, metadata_json=json.dumps({"subject":audit_subject(uid),"retention":"security_audit"}, ensure_ascii=False), created_at=datetime.now(timezone.utc).isoformat()))
    return {"deleted": True, "audit_retained": bool(retain_audit), "subject": audit_subject(uid)}
