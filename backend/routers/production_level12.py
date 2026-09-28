from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from deps import get_current_user
from services.production_level12 import *
router=APIRouter()
class RouteReq(BaseModel): prompt:str=Field(min_length=1,max_length=20000); task:str='general'
class CacheReq(BaseModel): prompt:str; context:str=''; response:dict|str|list
class CanvasReq(BaseModel): session_id:str; seq:int; kind:str; payload:dict
@router.get('/api/production/level12/capabilities')
def caps(user=Depends(get_current_user)): return {'level':12,**health_snapshot(),'dynamic_model_router':True,'tiered_rate_limiting':True,'multi_region_ready':True,'enterprise_guardrails':True}
@router.post('/api/production/level12/route')
def route(p:RouteReq,user=Depends(get_current_user)): return route_request(p.prompt,p.task)
@router.post('/api/production/level12/pii-mask')
def pii(p:RouteReq,user=Depends(get_current_user)): return {'masked':mask_pii(p.prompt)}
@router.post('/api/production/level12/cache/get')
def cget(p:RouteReq,user=Depends(get_current_user)): return {'hit':(v:=cached_response(p.prompt)) is not None,'value':v}
@router.post('/api/production/level12/cache/set')
def cset(p:CacheReq,user=Depends(get_current_user)): store_response(p.prompt,p.response,p.context); return {'stored':True}
@router.post('/api/production/level12/canvas/event')
def cevent(p:CanvasReq,user=Depends(get_current_user)): return canvas_event(p.session_id,p.seq,p.kind,p.payload)
@router.get('/api/production/level12/health')
def health(user=Depends(get_current_user)): return health_snapshot()
