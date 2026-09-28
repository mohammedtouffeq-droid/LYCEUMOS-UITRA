from services.adaptive_engine import sm2,bkt
from services.ai_runtime import resolve
from offline_engine import make_op,sync_envelope,retry_delay
import bci_adapter

def test_sm2_progresses():
    i,r,e=sm2(6,2,2.5,5); assert i>=6 and r==3 and e>=1.3

def test_bkt_bounds():
    assert .5 < bkt(.5,True) < 1
    assert 0 < bkt(.5,False) < .5

def test_ai_offline_fallback():
    r=resolve('Explain gravity','easy',lambda:(_ for _ in ()).throw(RuntimeError('down')))
    assert r.mode=='offline'

def test_bci_boundary():
    x=bci_adapter.device_capability('generic-eeg',True); assert x['raw_signal_storage'] is False and x['streaming_boundary'] is True

def test_offline_dedupe_retry():
    op=make_op('d','x','1','f','v',1); env=sync_envelope('d',[op,op]); assert len(env['operations'])==1 and retry_delay(10)==60
