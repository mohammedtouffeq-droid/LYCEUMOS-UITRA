from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from deps import get_current_user
import database
from region_runtime import nearest_region, route_for_region
from localization_engine import locale_catalog, translate
from compliance_engine import policy_for, consent, privacy_request, export_user_data
from billing_engine import quote, BASE_PRICES_INR
from offline_engine import make_op, merge
from bci_adapter import validate_signal

router=APIRouter(prefix='/api/globalization',tags=['globalization'])

class RegionBody(BaseModel):
    country_code:str=Field(min_length=2,max_length=2)
    data_region:str|None=None
    processing_region:str|None=None
class TranslateBody(BaseModel):
    text:str=Field(min_length=1,max_length=12000); source_language:str='en'; target_language:str; level:str='same'
class ConsentBody(BaseModel):
    consent_type:str=Field(min_length=2,max_length=120); granted:bool; policy_version:str='2026-08-27'; source:str='settings'
class PrivacyBody(BaseModel):
    request_type:str; details:dict={}
class QuoteBody(BaseModel):
    plan:str; currency:str='INR'; country_code:str='IN'
class OfflineOpBody(BaseModel):
    device_id:str; entity:str; entity_id:str; field:str; value:object; logical_clock:int=0
class OfflineMergeBody(BaseModel):
    base:dict={}; operations:list[dict]=[]
class BCIConsentBody(BaseModel): enabled:bool
class BCISignalBody(BaseModel): metric:str; value:float; source:str='external-bci'

@router.get('/locales')
def locales(user=Depends(get_current_user)): return {'locales':locale_catalog()}

@router.post('/translate')
def dynamic_translate(payload:TranslateBody,user=Depends(get_current_user)):
    try: return translate(payload.text,payload.source_language,payload.target_language,payload.level)
    except ValueError as e: raise HTTPException(400,str(e))
    except RuntimeError as e: raise HTTPException(503,str(e))

@router.post('/region')
def region(payload:RegionBody,user=Depends(get_current_user)):
    data=nearest_region(payload.country_code)
    selected=payload.data_region or data
    database.set_global_profile(user['user_id'],{'country_code':payload.country_code,'language':'en','timezone':'UTC','currency':'INR' if payload.country_code.upper()=='IN' else 'USD'})
    return database.set_region_residency(user['user_id'],payload.country_code,selected,payload.processing_region or selected)

@router.get('/region')
def region_get(user=Depends(get_current_user)):
    profile=database.get_global_profile(user['user_id']); r=database.get_region_residency(user['user_id'])
    if not r: r={'data_region':nearest_region(profile.get('country_code')),'processing_region':nearest_region(profile.get('country_code')),'country_code':profile.get('country_code','')}
    target=route_for_region(r['processing_region'])
    return {**r,'edge_url':target.edge_url,'regional_database_configured':bool(target.database_url)}

@router.get('/privacy/policy')
def privacy_policy(user=Depends(get_current_user)):
    p=database.get_global_profile(user['user_id']); return policy_for(p.get('country_code'),p.get('region_code'))

@router.post('/privacy/consent')
def privacy_consent(payload:ConsentBody,user=Depends(get_current_user)):
    return {'id':consent(user['user_id'],payload.consent_type,payload.granted,payload.policy_version,payload.source),'granted':payload.granted}

@router.get('/privacy/consent')
def privacy_consent_list(user=Depends(get_current_user)): return {'consents':database.list_privacy_consents(user['user_id'])}

@router.post('/privacy/request')
def privacy_request_api(payload:PrivacyBody,user=Depends(get_current_user)):
    try:return {'request_id':privacy_request(user['user_id'],payload.request_type,payload.details),'status':'received'}
    except ValueError as e: raise HTTPException(400,str(e))

@router.get('/privacy/export')
def privacy_export(user=Depends(get_current_user)): return export_user_data(user['user_id'])

@router.get('/billing/plans')
def billing_plans(user=Depends(get_current_user)):
    return {'plans':{k:str(v) for k,v in BASE_PRICES_INR.items()},'base_currency':'INR','supported_currencies':['INR','USD','EUR','GBP','AED','AUD','CAD','JPY'],'tax':'jurisdiction-aware reference quote; final tax/invoice should come from configured billing provider'}

@router.post('/billing/quote')
def billing_quote(payload:QuoteBody,user=Depends(get_current_user)):
    try:return quote(payload.plan,payload.currency,payload.country_code)
    except ValueError as e: raise HTTPException(400,str(e))

@router.post('/offline/op')
def offline_op(payload:OfflineOpBody,user=Depends(get_current_user)):
    op = make_op(payload.device_id,payload.entity,payload.entity_id,payload.field,payload.value,payload.logical_clock)
    database.enqueue_offline(user['user_id'], op['op_id'], op)
    return op

@router.post('/offline/merge')
def offline_merge(payload:OfflineMergeBody,user=Depends(get_current_user)):
    for op in payload.operations:
        if isinstance(op, dict) and op.get('op_id'):
            database.enqueue_offline(user['user_id'], str(op['op_id']), op)
    merged=merge(payload.base,payload.operations)
    return {'state':merged,'operations_received':len(payload.operations),'merge':'deterministic-lww-crdt','queued_for_audit':len(payload.operations)}

@router.post('/bci/consent')
def bci_consent(payload:BCIConsentBody,user=Depends(get_current_user)):
    return database.set_bci_consent(user['user_id'],payload.enabled)

@router.post('/bci/signal')
def bci_signal(payload:BCISignalBody,user=Depends(get_current_user)):
    try:return validate_signal(user['user_id'],database.get_bci_consent(user['user_id']).get('enabled')==1,payload.metric,payload.value,payload.source)
    except PermissionError as e: raise HTTPException(403,str(e))
    except ValueError as e: raise HTTPException(400,str(e))
