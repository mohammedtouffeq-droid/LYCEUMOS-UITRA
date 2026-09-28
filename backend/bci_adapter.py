"""Privacy-first, vendor-neutral BCI readiness boundary; not a medical or hardware integration."""
from __future__ import annotations
from datetime import datetime, timezone
import database
ALLOWED_METRICS={'focus_estimate','fatigue_estimate','attention_stability'}
SUPPORTED_DEVICE_CLASSES={'generic-eeg','opencbi-compatible','research-device'}
def validate_signal(user_id, consented, metric, value, source='external-bci'):
    if not consented: raise PermissionError('BCI processing requires explicit opt-in consent.')
    if metric not in ALLOWED_METRICS: raise ValueError('Unsupported normalized metric.')
    value=float(value)
    if not 0<=value<=1: raise ValueError('Metric must be between 0 and 1.')
    return database.store_bci_signal(user_id,metric,value,source)
def normalize_summary(payload:dict):
    return {k:float(v) for k,v in payload.items() if k in ALLOWED_METRICS and 0<=float(v)<=1}
def device_capability(device_type:str,consented:bool):
    return {'device_type':device_type,'consented':consented,'raw_signal_storage':False,'streaming_boundary':consented and device_type in SUPPORTED_DEVICE_CLASSES,'timestamp':datetime.now(timezone.utc).isoformat()}
