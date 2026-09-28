import os, sys, uuid
sys.path.insert(0, os.path.dirname(__file__))
from lyceum_ai_engine.api_gateway import capabilities, new_api_key, hash_key, route_request, validate_messages

def test_api_capabilities_are_explicit():
    caps=capabilities(); assert caps['level']=='G'; assert len(caps['modules'])==20; assert caps['scaling']['max_users_claimed'] is None

def test_key_is_prefix_and_hash_not_reversible():
    raw,h=new_api_key(); assert raw.startswith('lyceum_sec_'); assert h==hash_key(raw); assert raw != h

def test_router_keeps_image_generation_suppressed_for_normal_chat():
    r=route_request([{'role':'user','content':'Explain photosynthesis'}]); assert r['route'] not in {'image_generation','image_edit'}

def test_router_detects_image_input():
    r=route_request([{'role':'user','content':[{'type':'text','text':'check this notebook'},{'type':'image_url','image_url':{'url':'data:image/png;base64,x'}}]}]); assert r['modality']=='vision'

def test_message_validation_rejects_bad_roles():
    try: validate_messages([{'role':'tool','content':'x'}])
    except ValueError: return
    assert False
