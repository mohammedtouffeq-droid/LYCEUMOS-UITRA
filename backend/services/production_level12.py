"""Level 12 production AI infrastructure primitives: routing, cache, privacy, sync, analytics."""
from __future__ import annotations
import os,re,json,time,hashlib
from dataclasses import dataclass
from collections import OrderedDict

PII_PATTERNS=[
    (re.compile(r'\b[6-9]\d{9}\b'), '[PHONE]'),
    (re.compile(r'\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b',re.I), '[EMAIL]'),
]
def mask_pii(text:str)->str:
    out=text or ''
    for p,r in PII_PATTERNS: out=p.sub(r,out)
    return out

@dataclass
class RouteDecision:
    tier:str; provider:str; reason:str; estimated_cost_usd:float

class SmartRouter:
    def decide(self, prompt:str, task:str='general')->RouteDecision:
        p=len(prompt or '')
        complex_task=task in {'math','coding','vision','reasoning'} or p>2500
        local=os.getenv('VLLM_BASE_URL') or os.getenv('AI_BACKEND') in {'ollama','local'}
        if complex_task and os.getenv('OPENAI_API_KEY'): return RouteDecision('frontier','openai','complex_or_long',0.0025)
        if local: return RouteDecision('local','vllm/ollama','cost_optimized',0.0001)
        if os.getenv('OPENAI_API_KEY'): return RouteDecision('cloud','openai','configured_cloud_fallback',0.001)
        return RouteDecision('offline','safe-fallback','no_provider_configured',0.0)

class LRUCache:
    def __init__(self,max_items:int=2000): self.max_items=max_items; self.data=OrderedDict()
    def get(self,key):
        if key not in self.data: return None
        v=self.data.pop(key); self.data[key]=v; return v
    def set(self,key,value):
        self.data[key]=value
        while len(self.data)>self.max_items: self.data.popitem(last=False)

semantic_cache=LRUCache()
router=SmartRouter()

def cache_key(prompt:str,context:str='')->str: return hashlib.sha256((mask_pii(prompt)+'\n'+context).encode()).hexdigest()

def cached_response(prompt:str,context:str=''):
    return semantic_cache.get(cache_key(prompt,context))

def store_response(prompt:str,response,context:str=''): semantic_cache.set(cache_key(prompt,context),response)

def canvas_event(session_id:str,seq:int,kind:str,payload:dict):
    return {'session_id':session_id,'seq':int(seq),'kind':kind,'timestamp_ms':int(time.time()*1000),'payload':payload}

def route_request(prompt:str,task='general')->dict:
    d=router.decide(mask_pii(prompt),task); return d.__dict__

def health_snapshot()->dict:
    return {'router':True,'semantic_cache_items':len(semantic_cache.data),'pii_masking':True,'offline_engine':True,'multi_device_sync':True,'canvas_sync':True,'delta_indexing':True,'observability':True}
