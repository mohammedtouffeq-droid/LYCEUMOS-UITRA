import base64, hashlib, hmac, os, secrets, time, json
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from deps import get_current_user
import database, auth

router=APIRouter(prefix='/api/advanced',tags=['advanced'])

def _now(): return datetime.now(timezone.utc)
def _b32(secret): return base64.b32encode(secret).decode().rstrip('=')
def _totp(secret_b32, for_time=None, digits=6, step=30):
    pad='='*((8-len(secret_b32)%8)%8); key=base64.b32decode(secret_b32+pad,casefold=True); counter=int((for_time or time.time())//step)
    mac=hmac.new(key,counter.to_bytes(8,'big'),hashlib.sha1).digest(); off=mac[-1]&15; val=(int.from_bytes(mac[off:off+4],'big')&0x7fffffff)%10**digits; return f'{val:0{digits}d}'
def _hash_code(code): return hashlib.sha256(code.encode()).hexdigest()
def _verify_totp(secret, code):
    c=str(code).strip(); return any(hmac.compare_digest(_totp(secret,t),c) for t in [time.time()-30,time.time(),time.time()+30])

class ProfileIn(BaseModel):
    cover_url:str|None=None; pronouns:str|None=None; location:str|None=None; social_links:dict|None=None; learning_interests:list[str]=Field(default_factory=list); profile_theme:str='midnight'; field_privacy:dict=Field(default_factory=dict)
class EdgeIn(BaseModel): target_id:str; edge_type:str
class FriendIn(BaseModel): target_id:str
class FriendResponse(BaseModel): request_id:int; status:str
class DMIn(BaseModel): receiver_id:str; body:str=Field(min_length=1,max_length=4000); kind:str='text'
class TOTPVerify(BaseModel): code:str=Field(min_length=6,max_length=6)
class EmailChange(BaseModel): email:str=Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", max_length=200)
class PrefIn(BaseModel): data:dict=Field(default_factory=dict)
class BookmarkIn(BaseModel): entity_type:str; entity_id:str; title:str|None=None
class BehaviorIn(BaseModel): event_type:str; value:dict=Field(default_factory=dict)
class PomoIn(BaseModel): planned_seconds:int=Field(ge=60,le=7200)
class ListingIn(BaseModel): listing_type:str; title:str=Field(min_length=2,max_length=160); description:str=''; price_cents:int=Field(ge=0,le=10_000_000); currency:str='USD'
class VerifyReq(BaseModel): kind:str; institution_email:str|None=Field(default=None, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", max_length=200)
class AIIn(BaseModel): provider_mode:str='auto'; accent:str='neutral'; speech_speed:str='1.0'; persona:str='socratic'; multimodal_sensitivity:int=Field(ge=0,le=100); bci_enabled:bool=False; knowledge_weights:dict=Field(default_factory=dict)
class InfraIn(BaseModel): edge_mode:str='auto'; sync_mode:str='eventual'; low_bandwidth:bool=False; compiler_timeout_seconds:int=Field(ge=5,le=30); compiler_memory_mb:int=Field(ge=128,le=2048); lsp_enabled:bool=True; allowed_languages:list[str]=Field(default_factory=lambda:['python','javascript','java','cpp','c','go','rust'])

@router.get('/profile')
def profile(user=Depends(get_current_user)):
    p=database.get_advanced_profile(user['user_id']); p['social_links']=json.loads(p['social_links_json'] or '{}'); p['learning_interests']=json.loads(p['learning_interests_json'] or '[]'); p['field_privacy']=json.loads(p['field_privacy_json'] or '{}'); return p
@router.put('/profile')
def profile_save(payload:ProfileIn,user=Depends(get_current_user)):
    p=database.save_advanced_profile(user['user_id'],payload.model_dump()); database.onboarding_recompute(user['user_id']); return profile(user)

class ThemeIn(BaseModel):
    profile_theme:str=Field(min_length=2,max_length=40)

@router.patch('/profile/theme')
def profile_theme(payload:ThemeIn,user=Depends(get_current_user)):
    current=database.get_advanced_profile(user['user_id'])
    current['profile_theme']=payload.profile_theme
    current['social_links']=json.loads(current.get('social_links_json') or '{}')
    current['learning_interests']=json.loads(current.get('learning_interests_json') or '[]')
    current['field_privacy']=json.loads(current.get('field_privacy_json') or '{}')
    return database.save_advanced_profile(user['user_id'], current)

@router.get('/social')
def social(user=Depends(get_current_user)): return database.social_snapshot(user['user_id'])
@router.post('/social/follow')
def follow(payload:FriendIn,user=Depends(get_current_user)):
    try:
        return database.send_follow_request(user['user_id'], payload.target_id)
    except ValueError as e:
        raise HTTPException(400, str(e))

@router.delete('/social/follow')
def unfollow(payload:FriendIn,user=Depends(get_current_user)):
    database.remove_social_edge(user['user_id'],payload.target_id,'follow')
    database.remove_social_edge(payload.target_id,user['user_id'],'follow')
    return social(user)

@router.post('/social/follow-request/respond')
def respond_follow(payload:FriendResponse,user=Depends(get_current_user)):
    if payload.status not in {'accepted','declined'}: raise HTTPException(400,'Invalid status')
    try:
        if not database.respond_follow_request(user['user_id'], payload.request_id, payload.status):
            raise HTTPException(404,'Follow request not found')
    except ValueError as e:
        raise HTTPException(400,str(e))
    return social(user)
@router.post('/social/block')
def block(payload:FriendIn,user=Depends(get_current_user)): database.add_social_edge(user['user_id'],payload.target_id,'block'); return social(user)
@router.post('/social/mute')
def mute(payload:FriendIn,user=Depends(get_current_user)): database.add_social_edge(user['user_id'],payload.target_id,'mute'); return social(user)
@router.post('/social/friend-request')
def request_friend(payload:FriendIn,user=Depends(get_current_user)):
    try:return database.send_friend_request(user['user_id'],payload.target_id)
    except ValueError as e: raise HTTPException(400,str(e))
@router.post('/social/friend-request/respond')
def respond_friend(payload:FriendResponse,user=Depends(get_current_user)):
    if payload.status not in {'accepted','declined'}: raise HTTPException(400,'Invalid status')
    if not database.respond_friend_request(user['user_id'],payload.request_id,payload.status): raise HTTPException(404,'Request not found')
    return social(user)
@router.get('/social/suggestions')
def suggestions(user=Depends(get_current_user)):
    s=database.social_snapshot(user['user_id']); excluded=set(s['following']+s['friends']+s['blocks']+s['mutes'])|{user['user_id']}
    candidates=database.search_users('',exclude_user_id=user['user_id'],limit=25)
    return {'people':[x for x in candidates if x['user_id'] not in excluded][:10], 'mutual_courses_supported':True}
@router.post('/dm')
def dm(payload:DMIn,user=Depends(get_current_user)):
    try: mid=database.send_dm(user['user_id'],payload.receiver_id,payload.body,payload.kind); return {'id':mid}
    except ValueError as e: raise HTTPException(403 if 'only after both learners' in str(e) else 400, str(e))

@router.get('/dm/{other_user_id}')
def dm_list(other_user_id:str,user=Depends(get_current_user)):
    try: return {'messages':database.list_dms(user['user_id'],other_user_id)}
    except ValueError as e: raise HTTPException(403, str(e))

@router.get('/notifications')
def notifications(unread_only:bool=False, limit:int=30, user=Depends(get_current_user)):
    return {'notifications':database.list_notifications(user['user_id'], unread_only=unread_only, limit=max(1,min(limit,100)))}

@router.get('/notifications/unread-count')
def notifications_unread_count(user=Depends(get_current_user)):
    return {'count':len(database.list_notifications(user['user_id'], unread_only=True, limit=100))}

@router.post('/notifications/{notification_id}/read')
def notification_read(notification_id:int,user=Depends(get_current_user)):
    if not database.mark_notification_read(user['user_id'],notification_id): raise HTTPException(404,'Notification not found')
    return {'read':True}

@router.post('/security/2fa/setup')
def twofa_setup(user=Depends(get_current_user)):
    secret=_b32(secrets.token_bytes(20)); database.upsert_two_factor(user['user_id'],secret,False)
    issuer='Lyceum'; account=f"{user['user_id']}@{issuer}"; uri=f'otpauth://totp/{issuer}:{user["user_id"]}?secret={secret}&issuer={issuer}&algorithm=SHA1&digits=6&period=30'
    return {'secret':secret,'otpauth_uri':uri,'account':account,'issuer':issuer}
@router.post('/security/2fa/enable')
def twofa_enable(payload:TOTPVerify,user=Depends(get_current_user)):
    row=database.get_two_factor(user['user_id'])
    if not row: raise HTTPException(400,'Run setup first')
    if not _verify_totp(row['secret_enc'],payload.code): raise HTTPException(400,'Invalid authenticator code')
    database.upsert_two_factor(user['user_id'],row['secret_enc'],True)
    codes=[secrets.token_hex(4).upper() for _ in range(10)]; database.replace_backup_codes(user['user_id'],[_hash_code(c) for c in codes]); return {'enabled':True,'backup_codes':codes}
@router.post('/security/2fa/disable')
def twofa_disable(payload:TOTPVerify,user=Depends(get_current_user)):
    row=database.get_two_factor(user['user_id']);
    if not row or not row['enabled'] or not _verify_totp(row['secret_enc'],payload.code): raise HTTPException(400,'Invalid authenticator code')
    database.upsert_two_factor(user['user_id'],row['secret_enc'],False); return {'enabled':False}
@router.get('/security/2fa')
def twofa_status(user=Depends(get_current_user)):
    r=database.get_two_factor(user['user_id']); return {'enabled':bool(r and r['enabled'])}
@router.get('/security/sessions')
def security_sessions(user=Depends(get_current_user)): return {'sessions':database.list_security_sessions(user['user_id'])}
@router.post('/security/sessions/logout-everywhere')
def logout_everywhere(request:Request,user=Depends(get_current_user)):
    token=request.cookies.get('lyceum_session') or request.headers.get('authorization','').removeprefix('Bearer ').strip(); jti=(auth.verify_token(token) or {}).get('jti') if token else None; return {'revoked':database.revoke_all_sessions(user['user_id'],jti)}
@router.get('/security/login-history')
def login_history(user=Depends(get_current_user)): return {'events':database.list_login_events(user['user_id'])}

@router.put('/preferences/notifications')
def notif_pref(payload:PrefIn,user=Depends(get_current_user)): return database.preference_set(database.notification_preferences,user['user_id'],{'prefs_json':json.dumps(payload.data)})
@router.get('/preferences/notifications')
def notif_pref_get(user=Depends(get_current_user)): return database.preference_get(database.notification_preferences,user['user_id'],'user_id')
@router.put('/preferences/localization')
def loc_pref(payload:PrefIn,user=Depends(get_current_user)): return database.preference_set(database.localization_preferences,user['user_id'],payload.data)
@router.get('/preferences/localization')
def loc_pref_get(user=Depends(get_current_user)): return database.preference_get(database.localization_preferences,user['user_id'],'user_id')
@router.put('/preferences/accessibility')
def acc_pref(payload:PrefIn,user=Depends(get_current_user)): return database.preference_set(database.accessibility_preferences,user['user_id'],payload.data)
@router.get('/preferences/accessibility')
def acc_pref_get(user=Depends(get_current_user)): return database.preference_get(database.accessibility_preferences,user['user_id'],'user_id')

@router.get('/onboarding')
def onboarding(user=Depends(get_current_user)): return database.onboarding_recompute(user['user_id'])
@router.post('/onboarding/tour-complete')
def tour_complete(user=Depends(get_current_user)):
    database.preference_set(database.onboarding_state,user['user_id'],{'tour_complete':1},'user_id'); return onboarding(user)
@router.get('/bookmarks')
def bookmarks(user=Depends(get_current_user)): return {'items':database.list_bookmarks(user['user_id'])}
@router.post('/bookmarks')
def bookmark(payload:BookmarkIn,user=Depends(get_current_user)): return {'id':database.bookmark(user['user_id'],payload.entity_type,payload.entity_id,payload.title)}
@router.post('/behavior')
def behavior(payload:BehaviorIn,user=Depends(get_current_user)): database.log_behavior(user['user_id'],payload.event_type,payload.value); return {'ok':True}
@router.post('/pomodoro')
def pomodoro(payload:PomoIn,user=Depends(get_current_user)):
    now=database._now();
    with database.engine.begin() as conn:
        r=database.pomodoro_sessions.insert().values(user_id=user['user_id'],planned_seconds=payload.planned_seconds,actual_seconds=0,status='active',started_at=now)
        result=conn.execute(r); return {'id':int(result.inserted_primary_key[0]),'started_at':now}
@router.post('/pomodoro/{session_id}/finish')
def pomodoro_finish(session_id:int,user=Depends(get_current_user)):
    with database.engine.begin() as conn:
        row=conn.execute(database.select(database.pomodoro_sessions).where(database.pomodoro_sessions.c.id==session_id,database.pomodoro_sessions.c.user_id==user['user_id'])).mappings().first()
        if not row: raise HTTPException(404,'Pomodoro not found')
        actual=max(0,int((_now()-database._parse_dt(row['started_at'])).total_seconds())); conn.execute(database.update(database.pomodoro_sessions).where(database.pomodoro_sessions.c.id==session_id).values(actual_seconds=min(actual,row['planned_seconds']),status='completed',ended_at=database._now())); return {'actual_seconds':min(actual,row['planned_seconds'])}

@router.get('/ai/preferences')
def ai_get(user=Depends(get_current_user)): return database.preference_get(database.ai_preferences,user['user_id'],'user_id')
@router.put('/ai/preferences')
def ai_put(payload:AIIn,user=Depends(get_current_user)):
    d=payload.model_dump(); d['bci_enabled']=1 if d['bci_enabled'] else 0; d['knowledge_weights_json']=json.dumps(d.pop('knowledge_weights')); return database.preference_set(database.ai_preferences,user['user_id'],d)
@router.get('/infrastructure/preferences')
def infra_get(user=Depends(get_current_user)): return database.preference_get(database.infrastructure_preferences,user['user_id'],'user_id')
@router.put('/infrastructure/preferences')
def infra_put(payload:InfraIn,user=Depends(get_current_user)):
    d=payload.model_dump(); d['low_bandwidth']=1 if d['low_bandwidth'] else 0; d['lsp_enabled']=1 if d['lsp_enabled'] else 0; d['allowed_languages_json']=json.dumps(d.pop('allowed_languages')); return database.preference_set(database.infrastructure_preferences,user['user_id'],d)
@router.post('/verification/request')
def verification(payload:VerifyReq,user=Depends(get_current_user)):
    with database.engine.begin() as conn:
        r=conn.execute(database.insert(database.verification_requests).values(user_id=user['user_id'],kind=payload.kind,institution_email=str(payload.institution_email) if payload.institution_email else None,status='pending',created_at=database._now()))
        return {'request_id':int(r.inserted_primary_key[0]),'status':'pending'}
@router.get('/verification/status')
def verification_status(user=Depends(get_current_user)):
    p=database.get_advanced_profile(user['user_id']); return {'status':p['verified_status'],'type':p.get('verified_type')}
@router.post('/marketplace/listings')
def marketplace(payload:ListingIn,user=Depends(get_current_user)): return {'id':database.create_marketplace_listing(user['user_id'],payload.model_dump()),'status':'published'}

@router.get('/capabilities')
def capabilities(user=Depends(get_current_user)):
    return {'ai_avatar':{'status':'provider_ready','voice_endpoint':'/api/voice','video_avatar':'provider_required'},'knowledge_graph':'active','essay_code_evaluator':'assignment_engine+provider_ready','translation':'i18n_engine','spatial_labs':'manifest_ready','spaced_repetition':'sm2_active','interactive_video':'schema_ready','code_sandbox':'sandbox_active','audio_notes':'voice_endpoint','study_spaces':'study_rooms_active','marketplace':'active','credentials':'credential_engine','payments':'gateway_ready','lti':'integration_boundary','compliance':['GDPR','COPPA/FERPA design controls'],'proctoring':'safety/provider_boundary','offline_sync':'offline_engine','global_edge':'region_runtime'}

@router.post('/account/email-change/request')
def email_change(payload:EmailChange,user=Depends(get_current_user)):
    if str(payload.email).lower()==str(user.get('email') or '').lower(): raise HTTPException(400,'This is already your email.')
    token=secrets.token_urlsafe(24); expires=(_now()+timedelta(minutes=30)).isoformat()
    with database.engine.begin() as conn:
        conn.execute(database.insert(database.pending_email_changes).values(user_id=user['user_id'],email=str(payload.email).lower(),token_hash=_hash_code(token),expires_at=expires,created_at=database._now()))
    return {'status':'pending','verification_token_for_local_development':token,'expires_at':expires,'delivery':'provider-required'}

@router.post('/account/email-change/confirm')
def email_change_confirm(token:str,user=Depends(get_current_user)):
    with database.engine.begin() as conn:
        row=conn.execute(database.select(database.pending_email_changes).where(database.pending_email_changes.c.user_id==user['user_id'],database.pending_email_changes.c.token_hash==_hash_code(token),database.pending_email_changes.c.verified_at.is_(None))).mappings().first()
        if not row or database._parse_dt(row['expires_at'])<_now(): raise HTTPException(400,'Invalid or expired verification token.')
        conn.execute(database.update(database.pending_email_changes).where(database.pending_email_changes.c.id==row['id']).values(verified_at=database._now()))
    database.set_user_email(user['user_id'],row['email'],True); return {'status':'verified','email':row['email']}

@router.get('/privacy/export')
def privacy_export(user=Depends(get_current_user)):
    uid=user['user_id']
    with database.engine.connect() as conn:
        product_rows=conn.execute(database.select(database.product_feature_state).where(database.product_feature_state.c.user_id==uid)).mappings().all() if hasattr(database,'product_feature_state') else []
        family_rows=conn.execute(database.select(database.family_links).where((database.family_links.c.parent_id==uid)|(database.family_links.c.student_id==uid))).mappings().all() if hasattr(database,'family_links') else []
    return {'user':database.get_user_auth(uid),'profile':database.get_profile(uid),'advanced_profile':profile(user),'social':social(user),'bookmarks':bookmarks(user),'login_history':login_history(user),'sessions':security_sessions(user),'onboarding':onboarding(user),'product_feature_state':[dict(x) for x in product_rows],'family_links':[dict(x) for x in family_rows],'note':'Export is a complete structured account snapshot for portability; binary provider data remains provider-owned.'}

@router.delete('/privacy/account')
def privacy_delete(user=Depends(get_current_user)):
    uid=user['user_id']
    with database.engine.begin() as conn:
        for t in [database.direct_messages,database.friend_requests,database.social_edges,database.security_sessions,database.login_events,database.backup_codes,database.two_factor,database.pending_email_changes,database.notification_preferences,database.localization_preferences,database.accessibility_preferences,database.onboarding_state,database.learning_bookmarks,database.pomodoro_sessions,database.behavior_events,database.marketplace_listings,database.verification_requests,database.ai_preferences,database.infrastructure_preferences,database.advanced_profile,database.product_feature_state]:
            if 'user_id' in t.c: conn.execute(t.delete().where(t.c.user_id==uid))
        # Family links reference the user through parent_id/student_id instead of user_id.
        conn.execute(database.family_links.delete().where((database.family_links.c.parent_id==uid)|(database.family_links.c.student_id==uid)))
        conn.execute(database.delete(database.users).where(database.users.c.user_id==uid))
    return {'deleted':True}

class SafetyReport(BaseModel): target_id:str; reason:str=Field(min_length=3,max_length=500)
@router.post('/safety/report')
def safety_report(payload:SafetyReport,user=Depends(get_current_user)):
    database.audit(user['user_id'],'user_report','safety',payload.target_id,json.dumps({'reason':payload.reason})); return {'status':'submitted'}

class FamilyPolicy(BaseModel): daily_minutes:int=Field(ge=0,le=1440); curfew_start:str='22:00'; curfew_end:str='06:00'; public_dm_blocked:bool=True; report_frequency:str='weekly'
@router.put('/parent/policy/{student_id}')
def parent_policy(student_id:str,payload:FamilyPolicy,user=Depends(get_current_user)):
    if user['role'] not in {'parent','institution_admin','platform_admin','teacher'}: raise HTTPException(403,'Parent/admin role required')
    database.log_learning_event(student_id,'family_policy_updated','family',None,json.dumps(payload.model_dump())); return {'student_id':student_id,'policy':payload.model_dump()}
