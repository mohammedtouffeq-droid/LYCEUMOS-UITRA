from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from deps import get_current_user
from services import phase2_future as svc

router=APIRouter(prefix="/api/future-v22",tags=["future-phase2"])
class Spatial(BaseModel): kind:str
class Swarm(BaseModel): topic:str=Field(min_length=2,max_length=200); accuracy:float=Field(ge=0,le=1); response_time_seconds:float=Field(ge=0,le=7200)
class Credential(BaseModel): credential:dict
class Verify(BaseModel): credential:dict; proof:dict
class Decay(BaseModel): records:list[dict]=Field(default_factory=list,max_length=500)
class Wellbeing(BaseModel): energy:int=Field(ge=1,le=5); motivation:int=Field(ge=1,le=5); stress:int=Field(ge=1,le=5)
@router.get('/spatial/experiences')
def spatial_list(user=Depends(get_current_user)): return {"experiences":list(svc.SPATIAL_EXPERIENCES)}
@router.post('/spatial/manifest')
def spatial(p:Spatial,user=Depends(get_current_user)):
    try:return svc.spatial_manifest(p.kind)
    except ValueError as e: raise HTTPException(400,str(e))
@router.post('/swarm/plan')
def swarm(p:Swarm,user=Depends(get_current_user)): return svc.swarm_plan(p.model_dump(),p.topic)
@router.post('/credentials/prove')
def prove(p:Credential,user=Depends(get_current_user)):
    c=dict(p.credential); c.setdefault('holder_id',user['user_id']); return svc.credential_proof(c)
@router.post('/credentials/verify')
def verify(p:Verify,user=Depends(get_current_user)): return svc.verify_credential(p.credential,p.proof)
@router.post('/memory/decay')
def decay(p:Decay,user=Depends(get_current_user)): return {"predictions":svc.decay_prediction(p.records)}
@router.post('/wellbeing/checkin')
def wellbeing(p:Wellbeing,user=Depends(get_current_user)): return svc.wellbeing_response(p.model_dump())
@router.get('/mesh/manifest')
def mesh(user=Depends(get_current_user)): return svc.mesh_manifest()
