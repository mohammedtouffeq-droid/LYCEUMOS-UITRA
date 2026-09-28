"""Offline-first sync primitives using an operation-based, deterministic merge.

Each operation is immutable and idempotent. When two devices edit the same
field, the operation with the greatest (logical_clock, device_id, op_id) wins.
This is an LWW-style CRDT, suitable for study state/settings metadata.
"""
from __future__ import annotations
import hashlib, json, time


def make_op(device_id, entity, entity_id, field, value, logical_clock):
    op_id=hashlib.sha256(f"{device_id}|{entity}|{entity_id}|{field}|{logical_clock}|{json.dumps(value,sort_keys=True)}".encode()).hexdigest()
    return {"op_id":op_id,"device_id":device_id,"entity":entity,"entity_id":str(entity_id),"field":field,"value":value,"logical_clock":int(logical_clock),"created_at":time.time()}


def merge(base, operations):
    state=dict(base or {})
    winners={}
    for op in operations:
        if not all(k in op for k in ("op_id","device_id","entity","entity_id","field","logical_clock")):
            continue
        key=(op["entity"],str(op["entity_id"]),op["field"])
        rank=(int(op["logical_clock"]),str(op["device_id"]),str(op["op_id"]))
        old=winners.get(key)
        if old is None or rank>old[0]: winners[key]=(rank,op)
    for key,(_,op) in winners.items(): state["|".join(key)]=op.get("value")
    return state

def sync_envelope(device_id, operations, version=1):
    seen=set(); unique=[]
    for op in operations:
        oid=op.get('op_id')
        if oid and oid not in seen: seen.add(oid); unique.append(op)
    return {'protocol_version':int(version),'device_id':device_id,'operations':unique}

def retry_delay(attempt:int, base_seconds:float=1.0, cap_seconds:float=60.0):
    return min(cap_seconds, base_seconds*(2**max(0,int(attempt))))
