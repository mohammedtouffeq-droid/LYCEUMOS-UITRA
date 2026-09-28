"""
database.product_state
----------------------
Generic key-value product-feature-state store used by newer features that
don't yet warrant a dedicated table.
"""

from datetime import datetime, timezone
from .core import Column, ForeignKey, Integer, String, Table, Text, UniqueConstraint, delete, engine, insert, json, metadata, select, update
from .social_calls_security import _json_load

def _ps_now(): return datetime.now(timezone.utc).isoformat()

# ===================== A-Z PRODUCT STATE =====================
# Generic, audited JSON state for additive product features that evolve faster
# than the relational core. Each feature has an explicit user-scoped record.
product_feature_state = Table('product_feature_state', metadata,
    Column('id', Integer, primary_key=True, autoincrement=True),
    Column('user_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('feature', String, nullable=False),
    Column('state_json', Text, nullable=False, server_default='{}'),
    Column('updated_at', String, nullable=False),
    UniqueConstraint('user_id','feature', name='uq_product_feature_state'))

def get_product_state(user_id, feature, default=None):
    with engine.connect() as conn:
        row=conn.execute(select(product_feature_state).where(product_feature_state.c.user_id==user_id, product_feature_state.c.feature==feature)).mappings().first()
        if row:
            return _json_load(row['state_json'], default if default is not None else {})
    return default if default is not None else {}

def set_product_state(user_id, feature, state):
    now=_ps_now(); payload=json.dumps(state,ensure_ascii=False)
    with engine.begin() as conn:
        row=conn.execute(select(product_feature_state.c.id).where(product_feature_state.c.user_id==user_id, product_feature_state.c.feature==feature)).first()
        if row:
            conn.execute(update(product_feature_state).where(product_feature_state.c.id==row[0]).values(state_json=payload,updated_at=now))
        else:
            conn.execute(insert(product_feature_state).values(user_id=user_id,feature=feature,state_json=payload,updated_at=now))
    return state

def delete_product_state(user_id, feature=None):
    with engine.begin() as conn:
        q=delete(product_feature_state).where(product_feature_state.c.user_id==user_id)
        if feature: q=q.where(product_feature_state.c.feature==feature)
        conn.execute(q)


# ==========================================================================
# Batch 1 — zero-cost study tools (no AI / paid API involved anywhere below)
# Flashcards+spaced repetition, formula sheets, topic checklist, chapter
# progress, PYQ bank, custom quiz builder + timed mock tests, mistake
# notebook, note tags, and a pomodoro session log reader.
# ==========================================================================

