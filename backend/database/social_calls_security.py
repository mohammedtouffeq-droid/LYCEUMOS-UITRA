"""
database.social_calls_security
------------------------------
[V24+] Advanced global learning surface: social graph (follow/friend/DM),
ghost mode & aliases, video/voice calls, account security (sessions, 2FA,
backup codes, login history), preferences, onboarding, bookmarks, and the
creator marketplace.
"""

from .core import Column, ForeignKey, Integer, String, Table, Text, UniqueConstraint, delete, engine, func, insert, json, metadata, secrets, select, update
from .auth_entitlement import get_profile
from .lms_core import get_user
from .global_services import blocked_user_ids, social_edges
from .learning_intelligence import create_notification
from .schema_core import profiles, users
from .schema_platform import _now, audit

# ===================== V24+ ADVANCED GLOBAL LEARNING =====================
# Additive tables for profile controls, social graph, security governance,
# personalization, adaptive learning, marketplace, credentials and runtime prefs.
advanced_profile = Table('advanced_profile', metadata,
    Column('user_id', String, ForeignKey('users.user_id'), primary_key=True),
    Column('cover_url', String), Column('pronouns', String), Column('location', String),
    Column('social_links_json', Text, nullable=False, server_default='{}'),
    Column('learning_interests_json', Text, nullable=False, server_default='[]'),
    Column('profile_theme', String, nullable=False, server_default='midnight'),
    Column('verified_status', String, nullable=False, server_default='unverified'),
    Column('verified_type', String),
    Column('field_privacy_json', Text, nullable=False, server_default='{}'),
    Column('created_at', String, nullable=False), Column('updated_at', String, nullable=False))


friend_requests = Table('friend_requests', metadata,
    Column('id', Integer, primary_key=True, autoincrement=True), Column('sender_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('receiver_id', String, ForeignKey('users.user_id'), nullable=False), Column('status', String, nullable=False, server_default='pending'), Column('created_at', String, nullable=False),
    UniqueConstraint('sender_id','receiver_id', name='uq_friend_request'))

# Social follow-request workflow. A follow is only active after the target
# accepts the request. DM access is separately enforced on mutual active follows.
follow_requests = Table('follow_requests', metadata,
    Column('id', Integer, primary_key=True, autoincrement=True),
    Column('sender_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('receiver_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('status', String, nullable=False, server_default='pending'),
    Column('created_at', String, nullable=False),
    Column('responded_at', String),
    UniqueConstraint('sender_id','receiver_id', name='uq_follow_request'))

direct_messages = Table('direct_messages', metadata,
    Column('id', Integer, primary_key=True, autoincrement=True), Column('sender_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('receiver_id', String, ForeignKey('users.user_id'), nullable=False), Column('body', Text, nullable=False), Column('kind', String, nullable=False, server_default='text'),
    Column('created_at', String, nullable=False), Column('read_at', String))

# [Ghost Mode] Per-contact privacy overrides: hide online status / last-seen /
# read-receipts from specific people without turning the feature off globally.
ghost_settings = Table('ghost_settings', metadata,
    Column('id', Integer, primary_key=True, autoincrement=True),
    Column('owner_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('contact_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('hide_online', Integer, nullable=False, server_default='0'),
    Column('hide_last_seen', Integer, nullable=False, server_default='0'),
    Column('hide_read_receipts', Integer, nullable=False, server_default='0'),
    Column('updated_at', String, nullable=False),
    UniqueConstraint('owner_id', 'contact_id', name='uq_ghost_contact'))

# [Incognito Profiles] Multiple named aliases per account (Personal/Work/
# Anonymous). Only one alias is active at a time; the active alias's
# display_name/avatar/bio are what other learners see.
profile_aliases = Table('profile_aliases', metadata,
    Column('id', Integer, primary_key=True, autoincrement=True),
    Column('user_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('alias_name', String, nullable=False),
    Column('display_name', String, nullable=False),
    Column('avatar_url', String),
    Column('bio', Text),
    Column('is_active', Integer, nullable=False, server_default='0'),
    Column('created_at', String, nullable=False))

call_sessions = Table('call_sessions', metadata,
    Column('id', String, primary_key=True), Column('kind', String, nullable=False),
    Column('host_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('target_user_id', String, ForeignKey('users.user_id')),
    Column('title', String, nullable=False, server_default='Lyceum Call'),
    Column('status', String, nullable=False, server_default='active'),
    Column('max_participants', Integer, nullable=False, server_default='6'),
    Column('created_at', String, nullable=False), Column('ended_at', String))

call_participants = Table('call_participants', metadata,
    Column('id', Integer, primary_key=True, autoincrement=True),
    Column('call_id', String, ForeignKey('call_sessions.id'), nullable=False),
    Column('user_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('joined_at', String, nullable=False), Column('left_at', String),
    Column('status', String, nullable=False, server_default='invited'),
    UniqueConstraint('call_id','user_id', name='uq_call_participant'))

call_safety_events = Table('call_safety_events', metadata,
    Column('id', Integer, primary_key=True, autoincrement=True),
    Column('call_id', String, ForeignKey('call_sessions.id'), nullable=False),
    Column('actor_user_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('target_user_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('action', String, nullable=False), Column('reason', Text), Column('created_at', String, nullable=False))

security_sessions = Table('security_sessions', metadata,
    Column('id', String, primary_key=True), Column('user_id', String, ForeignKey('users.user_id'), nullable=False), Column('jti', String),
    Column('ip', String), Column('user_agent', Text), Column('created_at', String, nullable=False), Column('last_seen_at', String, nullable=False), Column('revoked_at', String), Column('expires_at', String), Column('device_name', String), Column('device_type', String), Column('browser', String), Column('os', String))

login_events = Table('login_events', metadata,
    Column('id', Integer, primary_key=True, autoincrement=True), Column('user_id', String, ForeignKey('users.user_id')), Column('ip', String),
    Column('user_agent', Text), Column('success', Integer, nullable=False), Column('suspicious', Integer, nullable=False, server_default='0'), Column('reason', String), Column('created_at', String, nullable=False))

two_factor = Table('two_factor', metadata,
    Column('user_id', String, ForeignKey('users.user_id'), primary_key=True), Column('secret_enc', Text, nullable=False), Column('enabled', Integer, nullable=False, server_default='0'), Column('created_at', String, nullable=False), Column('updated_at', String, nullable=False))

backup_codes = Table('backup_codes', metadata,
    Column('id', Integer, primary_key=True, autoincrement=True), Column('user_id', String, ForeignKey('users.user_id'), nullable=False), Column('code_hash', String, nullable=False), Column('used_at', String), Column('created_at', String, nullable=False), UniqueConstraint('user_id','code_hash', name='uq_backup_code'))

pending_email_changes = Table('pending_email_changes', metadata,
    Column('id', Integer, primary_key=True, autoincrement=True), Column('user_id', String, ForeignKey('users.user_id'), nullable=False), Column('email', String, nullable=False), Column('token_hash', String, nullable=False), Column('expires_at', String, nullable=False), Column('verified_at', String), Column('created_at', String, nullable=False))

notification_preferences = Table('notification_preferences', metadata,
    Column('user_id', String, ForeignKey('users.user_id'), primary_key=True), Column('prefs_json', Text, nullable=False, server_default='{}'), Column('updated_at', String, nullable=False))
localization_preferences = Table('localization_preferences', metadata,
    Column('user_id', String, ForeignKey('users.user_id'), primary_key=True), Column('language', String, nullable=False, server_default='en'), Column('timezone', String, nullable=False, server_default='UTC'), Column('academic_calendar', String, nullable=False, server_default='global'), Column('updated_at', String, nullable=False))
accessibility_preferences = Table('accessibility_preferences', metadata,
    Column('user_id', String, ForeignKey('users.user_id'), primary_key=True), Column('font_scale', Integer, nullable=False, server_default='100'), Column('contrast', String, nullable=False, server_default='normal'), Column('screen_reader_mode', Integer, nullable=False, server_default='0'), Column('auto_theme', Integer, nullable=False, server_default='1'), Column('updated_at', String, nullable=False))

onboarding_state = Table('onboarding_state', metadata,
    Column('user_id', String, ForeignKey('users.user_id'), primary_key=True), Column('tour_complete', Integer, nullable=False, server_default='0'), Column('profile_progress', Integer, nullable=False, server_default='0'), Column('suggested_goals_json', Text, nullable=False, server_default='[]'), Column('referral_code', String, unique=True), Column('referred_by', String), Column('updated_at', String, nullable=False))

learning_bookmarks = Table('learning_bookmarks', metadata,
    Column('id', Integer, primary_key=True, autoincrement=True), Column('user_id', String, ForeignKey('users.user_id'), nullable=False), Column('entity_type', String, nullable=False), Column('entity_id', String, nullable=False), Column('title', String), Column('created_at', String, nullable=False), UniqueConstraint('user_id','entity_type','entity_id', name='uq_learning_bookmark'))

pomodoro_sessions = Table('pomodoro_sessions', metadata,
    Column('id', Integer, primary_key=True, autoincrement=True), Column('user_id', String, ForeignKey('users.user_id'), nullable=False), Column('planned_seconds', Integer, nullable=False), Column('actual_seconds', Integer, nullable=False, server_default='0'), Column('status', String, nullable=False, server_default='active'), Column('started_at', String, nullable=False), Column('ended_at', String))

behavior_events = Table('behavior_events', metadata,
    Column('id', Integer, primary_key=True, autoincrement=True), Column('user_id', String, ForeignKey('users.user_id'), nullable=False), Column('event_type', String, nullable=False), Column('value_json', Text), Column('created_at', String, nullable=False))

marketplace_listings = Table('marketplace_listings', metadata,
    Column('id', Integer, primary_key=True, autoincrement=True), Column('seller_id', String, ForeignKey('users.user_id'), nullable=False), Column('listing_type', String, nullable=False), Column('title', String, nullable=False), Column('description', Text), Column('price_cents', Integer, nullable=False, server_default='0'), Column('currency', String, nullable=False, server_default='USD'), Column('status', String, nullable=False, server_default='draft'), Column('created_at', String, nullable=False))

verification_requests = Table('verification_requests', metadata,
    Column('id', Integer, primary_key=True, autoincrement=True), Column('user_id', String, ForeignKey('users.user_id'), nullable=False), Column('kind', String, nullable=False), Column('institution_email', String), Column('status', String, nullable=False, server_default='pending'), Column('created_at', String, nullable=False), Column('reviewed_at', String))

ai_preferences = Table('ai_preferences', metadata,
    Column('user_id', String, ForeignKey('users.user_id'), primary_key=True), Column('provider_mode', String, nullable=False, server_default='auto'), Column('accent', String, nullable=False, server_default='neutral'), Column('speech_speed', String, nullable=False, server_default='1.0'), Column('persona', String, nullable=False, server_default='socratic'), Column('multimodal_sensitivity', Integer, nullable=False, server_default='70'), Column('bci_enabled', Integer, nullable=False, server_default='0'), Column('knowledge_weights_json', Text, nullable=False, server_default='{}'), Column('updated_at', String, nullable=False))

infrastructure_preferences = Table('infrastructure_preferences', metadata,
    Column('user_id', String, ForeignKey('users.user_id'), primary_key=True), Column('edge_mode', String, nullable=False, server_default='auto'), Column('sync_mode', String, nullable=False, server_default='eventual'), Column('low_bandwidth', Integer, nullable=False, server_default='0'), Column('compiler_timeout_seconds', Integer, nullable=False, server_default='10'), Column('compiler_memory_mb', Integer, nullable=False, server_default='256'), Column('lsp_enabled', Integer, nullable=False, server_default='1'), Column('allowed_languages_json', Text, nullable=False, server_default='["python","javascript","java","cpp","c","go","rust"]'), Column('updated_at', String, nullable=False))

def _json_load(value, fallback):
    try: return json.loads(value) if value else fallback
    except Exception: return fallback

def _get_or_create(table, keycol, user_id, defaults):
    with engine.begin() as conn:
        row=conn.execute(select(table).where(keycol==user_id)).mappings().first()
        if row: return dict(row)
        vals=dict(defaults); vals[keycol.name]=user_id
        if 'created_at' in table.c: vals.setdefault('created_at',_now())
        if 'updated_at' in table.c: vals.setdefault('updated_at',_now())
        conn.execute(insert(table).values(**vals))
    with engine.connect() as conn: return dict(conn.execute(select(table).where(keycol==user_id)).mappings().first())

def get_advanced_profile(uid):
    return _get_or_create(advanced_profile, advanced_profile.c.user_id, uid, {'social_links_json':'{}','learning_interests_json':'[]','field_privacy_json':'{}','profile_theme':'midnight','verified_status':'unverified'})

def save_advanced_profile(uid, data):
    clean={k:v for k,v in data.items() if k in {'cover_url','pronouns','location','social_links_json','learning_interests_json','profile_theme','field_privacy_json'} }
    for k in ('social_links','learning_interests','field_privacy'):
        if k in data: clean[k+'_json']=json.dumps(data[k],separators=(',',':'))
    clean['updated_at']=_now()
    with engine.begin() as conn:
        exists=conn.execute(select(advanced_profile.c.user_id).where(advanced_profile.c.user_id==uid)).first()
        if exists: conn.execute(update(advanced_profile).where(advanced_profile.c.user_id==uid).values(**clean))
        else: conn.execute(insert(advanced_profile).values(user_id=uid,created_at=_now(),**clean))
    return get_advanced_profile(uid)

def add_social_edge(actor,target,edge_type):
    if actor==target: raise ValueError('Cannot create a relationship with yourself.')
    with engine.begin() as conn:
        row=conn.execute(select(social_edges.c.id,social_edges.c.status).where(social_edges.c.actor_id==actor,social_edges.c.target_id==target,social_edges.c.edge_type==edge_type)).first()
        if row:
            if row[1] != 'active': conn.execute(update(social_edges).where(social_edges.c.id==row[0]).values(status='active',created_at=_now()))
            return int(row[0])
        r=conn.execute(insert(social_edges).values(actor_id=actor,target_id=target,edge_type=edge_type,status='active',created_at=_now()))
        return int(r.inserted_primary_key[0])

def remove_social_edge(actor,target,edge_type):
    with engine.begin() as conn:
        conn.execute(update(social_edges).where(social_edges.c.actor_id==actor,social_edges.c.target_id==target,social_edges.c.edge_type==edge_type).values(status='removed'))

def _active_follow(conn, actor, target):
    return bool(conn.execute(select(social_edges.c.id).where(
        social_edges.c.actor_id==actor, social_edges.c.target_id==target,
        social_edges.c.edge_type=='follow', social_edges.c.status=='active'
    )).first())

def are_mutual_follows(actor, target):
    if actor == target: return False
    with engine.connect() as conn:
        return _active_follow(conn, actor, target) and _active_follow(conn, target, actor)

def send_follow_request(sender, receiver):
    if sender == receiver: raise ValueError('Cannot follow yourself.')
    if not get_user(receiver): raise ValueError('User not found.')
    if are_mutual_follows(sender, receiver):
        return {'status':'connected','sender_id':sender,'receiver_id':receiver}
    with engine.begin() as conn:
        if _active_follow(conn, sender, receiver):
            return {'status':'following','sender_id':sender,'receiver_id':receiver}
        # An existing pending request in either direction determines the state.
        existing = conn.execute(select(follow_requests).where(
            follow_requests.c.sender_id==sender, follow_requests.c.receiver_id==receiver,
            follow_requests.c.status=='pending'
        )).mappings().first()
        if existing: return dict(existing)
        reverse = conn.execute(select(follow_requests).where(
            follow_requests.c.sender_id==receiver, follow_requests.c.receiver_id==sender,
            follow_requests.c.status=='pending'
        )).mappings().first()
        if reverse:
            now = _now()
            for a,b in ((sender,receiver),(receiver,sender)):
                edge = conn.execute(select(social_edges.c.id, social_edges.c.status).where(
                    social_edges.c.actor_id==a, social_edges.c.target_id==b, social_edges.c.edge_type=='follow'
                )).first()
                if edge:
                    if edge[1] != 'active':
                        conn.execute(update(social_edges).where(social_edges.c.id==edge[0]).values(status='active', created_at=now))
                else:
                    conn.execute(insert(social_edges).values(actor_id=a,target_id=b,edge_type='follow',status='active',created_at=now))
            conn.execute(update(follow_requests).where(follow_requests.c.id==reverse['id']).values(status='accepted',responded_at=now))
            result = {'status':'connected','sender_id':sender,'receiver_id':receiver}
        else:
            r=conn.execute(insert(follow_requests).values(sender_id=sender,receiver_id=receiver,status='pending',created_at=_now()))
            result = {'id':int(r.inserted_primary_key[0]),'sender_id':sender,'receiver_id':receiver,'status':'pending'}
    if result['status'] == 'connected':
        create_notification(receiver, 'New mutual connection', f'@{sender} is now connected with you.', 'social')
        create_notification(sender, 'Follow accepted', f'@{receiver} accepted your follow connection.', 'social')
    else:
        create_notification(receiver,'New follow request',f'@{sender} wants to connect with you.','follow_request')
    return result

def respond_follow_request(user_id, request_id, status):
    if status not in {'accepted','declined'}: raise ValueError('Invalid status.')
    with engine.begin() as conn:
        row=conn.execute(select(follow_requests).where(
            follow_requests.c.id==request_id, follow_requests.c.receiver_id==user_id,
            follow_requests.c.status=='pending'
        )).mappings().first()
        if not row: return False
        now=_now()
        conn.execute(update(follow_requests).where(follow_requests.c.id==request_id).values(status=status,responded_at=now))
        if status=='accepted':
            for a,b in ((row['sender_id'],row['receiver_id']),(row['receiver_id'],row['sender_id'])):
                edge = conn.execute(select(social_edges.c.id, social_edges.c.status).where(
                    social_edges.c.actor_id==a, social_edges.c.target_id==b, social_edges.c.edge_type=='follow'
                )).first()
                if edge:
                    if edge[1] != 'active':
                        conn.execute(update(social_edges).where(social_edges.c.id==edge[0]).values(status='active', created_at=now))
                else:
                    conn.execute(insert(social_edges).values(actor_id=a,target_id=b,edge_type='follow',status='active',created_at=now))
    if status=='accepted':
        create_notification(row['sender_id'],'Follow request accepted',f'@{user_id} accepted your follow request. You can now message each other.','social')
        create_notification(user_id,'Connected',f'You are now connected with @{row["sender_id"]}.','social')
    else:
        create_notification(row['sender_id'],'Follow request declined',f'@{user_id} declined your follow request.','social')
    return True

def list_follow_requests(uid, limit=30):
    with engine.connect() as conn:
        incoming=conn.execute(select(follow_requests).where(follow_requests.c.receiver_id==uid,follow_requests.c.status=='pending').order_by(follow_requests.c.id.desc()).limit(max(1,min(int(limit),100)))).mappings().all()
        outgoing=conn.execute(select(follow_requests).where(follow_requests.c.sender_id==uid,follow_requests.c.status=='pending').order_by(follow_requests.c.id.desc()).limit(max(1,min(int(limit),100)))).mappings().all()
    return {'incoming':[dict(r) for r in incoming], 'outgoing':[dict(r) for r in outgoing]}


def send_friend_request(sender,receiver):
    if sender==receiver: raise ValueError('Cannot add yourself.')
    with engine.begin() as conn:
        existing=conn.execute(select(friend_requests).where(friend_requests.c.sender_id==sender,friend_requests.c.receiver_id==receiver)).mappings().first()
        if existing: return dict(existing)
        rev=conn.execute(select(friend_requests).where(friend_requests.c.sender_id==receiver,friend_requests.c.receiver_id==sender,friend_requests.c.status=='accepted')).mappings().first()
        if rev: return {'status':'accepted','sender_id':sender,'receiver_id':receiver}
        r=conn.execute(insert(friend_requests).values(sender_id=sender,receiver_id=receiver,status='pending',created_at=_now()))
        return dict(conn.execute(select(friend_requests).where(friend_requests.c.id==r.inserted_primary_key[0])).mappings().first())

def respond_friend_request(user_id, request_id, status):
    with engine.begin() as conn:
        row=conn.execute(select(friend_requests).where(friend_requests.c.id==request_id,friend_requests.c.receiver_id==user_id)).mappings().first()
        if not row: return False
        conn.execute(update(friend_requests).where(friend_requests.c.id==request_id).values(status=status))
        if status=='accepted':
            for a,b in ((row['sender_id'],row['receiver_id']),(row['receiver_id'],row['sender_id'])):
                if not conn.execute(select(social_edges.c.id).where(social_edges.c.actor_id==a,social_edges.c.target_id==b,social_edges.c.edge_type=='friend')).first():
                    conn.execute(insert(social_edges).values(actor_id=a,target_id=b,edge_type='friend',status='active',created_at=_now()))
        return True

def social_snapshot(uid, limit=20):
    with engine.connect() as conn:
        follows=conn.execute(select(social_edges).where(social_edges.c.actor_id==uid,social_edges.c.edge_type=='follow',social_edges.c.status=='active')).mappings().all()
        followers=conn.execute(select(social_edges).where(social_edges.c.target_id==uid,social_edges.c.edge_type=='follow',social_edges.c.status=='active')).mappings().all()
        friends=conn.execute(select(social_edges).where(social_edges.c.actor_id==uid,social_edges.c.edge_type=='friend',social_edges.c.status=='active')).mappings().all()
        reqs=conn.execute(select(friend_requests).where(friend_requests.c.receiver_id==uid,friend_requests.c.status=='pending').order_by(friend_requests.c.id.desc()).limit(limit)).mappings().all()
        blocks=conn.execute(select(social_edges).where(social_edges.c.actor_id==uid,social_edges.c.edge_type.in_(['block','mute']),social_edges.c.status=='active')).mappings().all()
    fr=list_follow_requests(uid, limit)
    following_ids=[r['target_id'] for r in follows]; follower_ids=[r['actor_id'] for r in followers]
    connected=sorted(set(following_ids).intersection(follower_ids))
    return {'following':following_ids,'followers':follower_ids,'friends':[r['target_id'] for r in friends],
            'connected':connected,'pending_requests':[dict(r) for r in reqs],
            'follow_requests_incoming':fr['incoming'],'follow_requests_outgoing':fr['outgoing'],
            'blocks':[r['target_id'] for r in blocks if r['edge_type']=='block'],'mutes':[r['target_id'] for r in blocks if r['edge_type']=='mute']}

def send_dm(sender,receiver,body,kind='text'):
    if not body.strip(): raise ValueError('Message cannot be empty.')
    if sender == receiver: raise ValueError('Cannot message yourself.')
    if not are_mutual_follows(sender, receiver):
        raise ValueError('Messaging is available only after both learners follow each other.')
    with engine.begin() as conn:
        r=conn.execute(insert(direct_messages).values(sender_id=sender,receiver_id=receiver,body=body.strip(),kind=kind,created_at=_now()))
    create_notification(receiver,'New message',f'@{sender} sent you a message.','message')
    return int(r.inserted_primary_key[0])

def ghost_list(owner_id):
    """Every connected contact + this owner's current ghost flags for them.
    Only mutual-follow ('connected') contacts are relevant to Ghost Mode,
    since those are the only people who can DM/see live presence anyway."""
    snap = social_snapshot(owner_id)
    contact_ids = snap['connected']
    with engine.connect() as conn:
        rows = {r['contact_id']: dict(r) for r in conn.execute(
            select(ghost_settings).where(ghost_settings.c.owner_id == owner_id)).mappings().all()}
    out = []
    for cid in contact_ids:
        profile = get_profile(cid) or {}
        row = rows.get(cid, {})
        out.append({
            'contact_id': cid,
            'display_name': profile.get('display_name') or cid,
            'hide_online': bool(row.get('hide_online', 0)),
            'hide_last_seen': bool(row.get('hide_last_seen', 0)),
            'hide_read_receipts': bool(row.get('hide_read_receipts', 0)),
        })
    return out

def set_ghost_settings(owner_id, contact_id, hide_online=None, hide_last_seen=None, hide_read_receipts=None):
    if contact_id not in social_snapshot(owner_id)['connected']:
        raise ValueError('Ghost Mode only applies to learners you are connected with.')
    with engine.begin() as conn:
        existing = conn.execute(select(ghost_settings).where(
            ghost_settings.c.owner_id == owner_id, ghost_settings.c.contact_id == contact_id)).mappings().first()
        fields = {}
        if hide_online is not None: fields['hide_online'] = 1 if hide_online else 0
        if hide_last_seen is not None: fields['hide_last_seen'] = 1 if hide_last_seen else 0
        if hide_read_receipts is not None: fields['hide_read_receipts'] = 1 if hide_read_receipts else 0
        fields['updated_at'] = _now()
        if existing:
            conn.execute(update(ghost_settings).where(ghost_settings.c.id == existing['id']).values(**fields))
        else:
            conn.execute(insert(ghost_settings).values(owner_id=owner_id, contact_id=contact_id, **fields))
    return ghost_list(owner_id)

def is_hidden_from(owner_id, viewer_id, field):
    """True if `owner_id` has hidden `field` (online/last_seen/read_receipts) from `viewer_id`."""
    with engine.connect() as conn:
        row = conn.execute(select(ghost_settings).where(
            ghost_settings.c.owner_id == owner_id, ghost_settings.c.contact_id == viewer_id)).mappings().first()
    return bool(row and row.get(field, 0))

def list_aliases(user_id):
    with engine.connect() as conn:
        rows = conn.execute(select(profile_aliases).where(profile_aliases.c.user_id == user_id)
                             .order_by(profile_aliases.c.id)).mappings().all()
    return [dict(r) for r in rows]

def create_alias(user_id, alias_name, display_name, avatar_url=None, bio=None):
    alias_name = alias_name.strip()
    display_name = display_name.strip()
    if not alias_name or not display_name:
        raise ValueError('Alias name and display name are required.')
    existing = list_aliases(user_id)
    if len(existing) >= 5:
        raise ValueError('You can create up to 5 profile aliases.')
    with engine.begin() as conn:
        make_active = 1 if not existing else 0
        r = conn.execute(insert(profile_aliases).values(
            user_id=user_id, alias_name=alias_name, display_name=display_name,
            avatar_url=avatar_url, bio=bio, is_active=make_active, created_at=_now()))
    audit(user_id, 'alias_created', 'profile_alias')
    return int(r.inserted_primary_key[0])

def activate_alias(user_id, alias_id):
    aliases = list_aliases(user_id)
    if not any(a['id'] == alias_id for a in aliases):
        raise ValueError('Alias not found.')
    with engine.begin() as conn:
        conn.execute(update(profile_aliases).where(profile_aliases.c.user_id == user_id).values(is_active=0))
        conn.execute(update(profile_aliases).where(profile_aliases.c.id == alias_id).values(is_active=1))
        active = conn.execute(select(profile_aliases).where(profile_aliases.c.id == alias_id)).mappings().first()
        # The active alias becomes what other learners see on this user's public profile.
        conn.execute(update(profiles).where(profiles.c.user_id == user_id).values(
            display_name=active['display_name'], avatar_url=active['avatar_url'],
            bio=active['bio'] or '', updated_at=_now()))
    audit(user_id, 'alias_activated', 'profile_alias', alias_id)
    return list_aliases(user_id)

def delete_alias(user_id, alias_id):
    with engine.begin() as conn:
        row = conn.execute(select(profile_aliases).where(
            profile_aliases.c.id == alias_id, profile_aliases.c.user_id == user_id)).mappings().first()
        if not row:
            raise ValueError('Alias not found.')
        if row['is_active']:
            raise ValueError('Switch to another alias before deleting your active one.')
        conn.execute(delete(profile_aliases).where(profile_aliases.c.id == alias_id))
    return list_aliases(user_id)

def list_dms(uid, other, limit=50):
    if not are_mutual_follows(uid, other):
        raise ValueError('Messaging is available only after both learners follow each other.')
    with engine.connect() as conn:
        q=select(direct_messages).where(((direct_messages.c.sender_id==uid)&(direct_messages.c.receiver_id==other))|((direct_messages.c.sender_id==other)&(direct_messages.c.receiver_id==uid))).order_by(direct_messages.c.id.desc()).limit(limit)
        rows=conn.execute(q).mappings().all()
    return [dict(r) for r in reversed(rows)]

def _call_blocked(a, b):
    return b in blocked_user_ids(a) or a in blocked_user_ids(b)

def create_direct_call(host_id, target_id):
    if host_id == target_id: raise ValueError('Cannot call yourself.')
    if _call_blocked(host_id, target_id): raise ValueError('This call is unavailable because one learner has blocked the other.')
    if not are_mutual_follows(host_id, target_id): raise ValueError('Calls are available only after both learners follow each other.')
    call_id = secrets.token_urlsafe(18)
    now = _now()
    with engine.begin() as conn:
        conn.execute(insert(call_sessions).values(id=call_id,kind='direct',host_id=host_id,target_user_id=target_id,title='Private Lyceum Call',status='active',max_participants=2,created_at=now))
        for uid in (host_id,target_id):
            conn.execute(insert(call_participants).values(call_id=call_id,user_id=uid,joined_at=now,status='invited'))
    create_notification(target_id,'Incoming Lyceum call',f'@{host_id} is calling you.','call',call_id)
    return call_id

def create_class_call(host_id, title):
    call_id = secrets.token_urlsafe(18)
    now = _now()
    with engine.begin() as conn:
        conn.execute(insert(call_sessions).values(id=call_id,kind='class',host_id=host_id,title=title.strip() or 'Lyceum Live Class',status='active',max_participants=6,created_at=now))
        conn.execute(insert(call_participants).values(call_id=call_id,user_id=host_id,joined_at=now,status='joined'))
    return call_id

def get_call(call_id):
    with engine.connect() as conn:
        row=conn.execute(select(call_sessions).where(call_sessions.c.id==call_id)).mappings().first()
        return dict(row) if row else None

def join_call(user_id, call_id):
    call=get_call(call_id)
    if not call or call['status']!='active': raise ValueError('Call is no longer active.')
    if _call_blocked(user_id, call['host_id']): raise ValueError('You cannot join this call because a block is active.')
    if call['kind']=='direct' and user_id not in {call['host_id'],call['target_user_id']}: raise ValueError('This private call is restricted to its two participants.')
    with engine.begin() as conn:
        count=conn.execute(select(func.count()).select_from(call_participants).where(call_participants.c.call_id==call_id,call_participants.c.status.in_(['invited','joined']))).scalar_one()
        existing=conn.execute(select(call_participants.c.id).where(call_participants.c.call_id==call_id,call_participants.c.user_id==user_id)).scalar_one_or_none()
        if count >= int(call['max_participants']) and not existing: raise ValueError('This call is full.')
        if existing:
            conn.execute(update(call_participants).where(call_participants.c.id==existing).values(status='joined',left_at=None))
        else:
            conn.execute(insert(call_participants).values(call_id=call_id,user_id=user_id,joined_at=_now(),status='joined'))
    return call

def list_call_participants(call_id):
    with engine.connect() as conn:
        rows=conn.execute(select(call_participants, users.c.name.label('name')).join(users,users.c.user_id==call_participants.c.user_id).where(call_participants.c.call_id==call_id,call_participants.c.status.in_(['invited','joined'])).order_by(call_participants.c.id)).mappings().all()
    return [dict(r) for r in rows]

def is_call_participant(user_id, call_id):
    with engine.connect() as conn:
        return bool(conn.execute(select(call_participants.c.id).where(call_participants.c.call_id==call_id,call_participants.c.user_id==user_id,call_participants.c.status.in_(['invited','joined']))).first())

def leave_call(user_id, call_id):
    with engine.begin() as conn:
        result=conn.execute(update(call_participants).where(call_participants.c.call_id==call_id,call_participants.c.user_id==user_id,call_participants.c.status.in_(['invited','joined'])).values(status='left',left_at=_now()))
        return result.rowcount > 0

def end_call(user_id, call_id):
    with engine.begin() as conn:
        call=conn.execute(select(call_sessions).where(call_sessions.c.id==call_id)).mappings().first()
        if not call or call['host_id']!=user_id: return False
        now=_now()
        conn.execute(update(call_sessions).where(call_sessions.c.id==call_id).values(status='ended',ended_at=now))
        conn.execute(update(call_participants).where(call_participants.c.call_id==call_id,call_participants.c.status.in_(['invited','joined'])).values(status='left',left_at=now))
        return True

def call_safety_action(actor_id, call_id, target_id, action, reason=''):
    call=get_call(call_id)
    if not call or not is_call_participant(actor_id,call_id) or not is_call_participant(target_id,call_id):
        raise ValueError('Both learners must be participants in the call.')
    if action not in {'block','report'}: raise ValueError('Unsupported safety action.')
    with engine.begin() as conn:
        now=_now()
        conn.execute(insert(call_safety_events).values(call_id=call_id,actor_user_id=actor_id,target_user_id=target_id,action=action,reason=str(reason or '')[:1000],created_at=now))
        conn.execute(update(call_sessions).where(call_sessions.c.id==call_id).values(status='ended',ended_at=now))
        conn.execute(update(call_participants).where(call_participants.c.call_id==call_id,call_participants.c.status.in_(['invited','joined'])).values(status='left',left_at=now))
    # A report immediately becomes a hard block for the reporter. This does not
    # silently ban the other account globally; global removal stays an admin/moderation decision.
    add_social_edge(actor_id,target_id,'block')
    remove_social_edge(actor_id,target_id,'follow'); remove_social_edge(target_id,actor_id,'follow')
    if action=='report':
        create_notification(actor_id,'Report submitted','The account has been blocked for you while the report is reviewed.','safety')
        create_notification(target_id,'Call ended','The call is unavailable between these accounts.','safety')
    return True

def register_security_session(uid,jti,ip,ua,expires_at=None):
    sid=secrets.token_hex(16); now=_now()
    from .phase2_security import device_info
    d=device_info(ua or '')
    with engine.begin() as conn:
        values=dict(id=sid,user_id=uid,jti=jti,ip=ip,user_agent=ua or '',created_at=now,last_seen_at=now)
        if expires_at is not None:
            try:
                from datetime import datetime, timezone
                if isinstance(expires_at,(int,float)): expires_at=datetime.fromtimestamp(expires_at,tz=timezone.utc).isoformat()
            except Exception: pass
        for k,v in {'expires_at':expires_at, 'device_name':d.get('device_type'), 'device_type':d.get('device_type'), 'browser':d.get('browser'), 'os':d.get('os')}.items():
            if k in security_sessions.c: values[k]=v
        conn.execute(insert(security_sessions).values(**values))
    return sid

def touch_security_session(jti):
    if not jti: return
    with engine.begin() as conn:
        conn.execute(update(security_sessions).where(security_sessions.c.jti==jti,security_sessions.c.revoked_at.is_(None)).values(last_seen_at=_now()))

def list_security_sessions(uid):
    with engine.connect() as conn: return [dict(r) for r in conn.execute(select(security_sessions).where(security_sessions.c.user_id==uid,security_sessions.c.revoked_at.is_(None)).order_by(security_sessions.c.last_seen_at.desc())).mappings().all()]

def revoke_security_session(uid, session_id):
    with engine.connect() as conn:
        row=conn.execute(select(security_sessions).where(security_sessions.c.id==session_id, security_sessions.c.user_id==uid, security_sessions.c.revoked_at.is_(None))).mappings().first()
    if not row: return False
    if row.get('jti'):
        import auth
        auth.revoke_token_for_jti(row['jti'])
    with engine.begin() as conn:
        result=conn.execute(update(security_sessions).where(security_sessions.c.id==session_id, security_sessions.c.user_id==uid, security_sessions.c.revoked_at.is_(None)).values(revoked_at=_now()))
        return result.rowcount==1

def revoke_all_sessions(uid, except_jti=None):
    with engine.begin() as conn:
        rows=conn.execute(select(security_sessions).where(security_sessions.c.user_id==uid,security_sessions.c.revoked_at.is_(None))).mappings().all(); now=_now(); count=0
        for r in rows:
            if except_jti and r['jti']==except_jti: continue
            if r['jti']:
                import auth
                auth.revoke_token_for_jti(r['jti'])
            conn.execute(update(security_sessions).where(security_sessions.c.id==r['id']).values(revoked_at=now)); count+=1
        return count

def log_login_event(uid,ip,ua,success,suspicious=False,reason=None):
    with engine.begin() as conn: conn.execute(insert(login_events).values(user_id=uid,ip=ip,user_agent=ua or '',success=1 if success else 0,suspicious=1 if suspicious else 0,reason=reason,created_at=_now()))
    if suspicious and uid: create_notification(uid,'Suspicious login detected',reason or 'A login looked unusual. Review Security > Login history.','security')

def list_login_events(uid,limit=30):
    with engine.connect() as conn: return [dict(r) for r in conn.execute(select(login_events).where(login_events.c.user_id==uid).order_by(login_events.c.id.desc()).limit(limit)).mappings().all()]

def get_two_factor(uid):
    with engine.connect() as conn:
        r=conn.execute(select(two_factor).where(two_factor.c.user_id==uid)).mappings().first(); return dict(r) if r else None

def upsert_two_factor(uid, secret_enc, enabled=False):
    now=_now()
    with engine.begin() as conn:
        r=conn.execute(select(two_factor.c.user_id).where(two_factor.c.user_id==uid)).first()
        if r: conn.execute(update(two_factor).where(two_factor.c.user_id==uid).values(secret_enc=secret_enc,enabled=1 if enabled else 0,updated_at=now))
        else: conn.execute(insert(two_factor).values(user_id=uid,secret_enc=secret_enc,enabled=1 if enabled else 0,created_at=now,updated_at=now))

def replace_backup_codes(uid, hashes):
    with engine.begin() as conn:
        conn.execute(backup_codes.delete().where(backup_codes.c.user_id==uid))
        for h in hashes: conn.execute(insert(backup_codes).values(user_id=uid,code_hash=h,created_at=_now()))

def consume_backup_code(uid, code_hash):
    with engine.begin() as conn:
        row=conn.execute(select(backup_codes).where(backup_codes.c.user_id==uid,backup_codes.c.code_hash==code_hash,backup_codes.c.used_at.is_(None))).mappings().first()
        if not row: return False
        conn.execute(update(backup_codes).where(backup_codes.c.id==row['id']).values(used_at=_now())); return True

def preference_get(table, uid, key): return _get_or_create(table, table.c[key], uid, {})
def preference_set(table, uid, data, key='user_id'):
    data=dict(data); data['updated_at']=_now()
    with engine.begin() as conn:
        if conn.execute(select(table.c[key]).where(table.c[key]==uid)).first(): conn.execute(update(table).where(table.c[key]==uid).values(**{k:v for k,v in data.items() if k in table.c}))
        else: conn.execute(insert(table).values(**{key:uid,**{k:v for k,v in data.items() if k in table.c}}))
    return preference_get(table,uid,key)

def onboarding_get(uid):
    row=_get_or_create(onboarding_state,onboarding_state.c.user_id,uid,{'tour_complete':0,'profile_progress':0,'suggested_goals_json':'[]','referral_code':'LYC-'+secrets.token_hex(4).upper()})
    return {**row,'suggested_goals':_json_load(row.get('suggested_goals_json'),'[]')}

def onboarding_recompute(uid):
    p=get_profile(uid); a=get_advanced_profile(uid); filled=sum(bool(v) for v in [p.get('display_name'),p.get('bio'),p.get('education'),p.get('institution'),a.get('cover_url'),a.get('pronouns'),a.get('location'),_json_load(a.get('learning_interests_json'),'[]')]); progress=min(100,int(filled/8*100))
    with engine.begin() as conn: conn.execute(update(onboarding_state).where(onboarding_state.c.user_id==uid).values(profile_progress=progress,updated_at=_now()))
    return onboarding_get(uid)

def bookmark(uid,etype,eid,title=None):
    with engine.begin() as conn:
        exists=conn.execute(select(learning_bookmarks.c.id).where(learning_bookmarks.c.user_id==uid,learning_bookmarks.c.entity_type==etype,learning_bookmarks.c.entity_id==str(eid))).first()
        if exists: return int(exists[0])
        r=conn.execute(insert(learning_bookmarks).values(user_id=uid,entity_type=etype,entity_id=str(eid),title=title,created_at=_now())); return int(r.inserted_primary_key[0])

def list_bookmarks(uid,limit=50):
    with engine.connect() as conn: return [dict(r) for r in conn.execute(select(learning_bookmarks).where(learning_bookmarks.c.user_id==uid).order_by(learning_bookmarks.c.id.desc()).limit(limit))]

def log_behavior(uid,event_type,value):
    with engine.begin() as conn: conn.execute(insert(behavior_events).values(user_id=uid,event_type=event_type,value_json=json.dumps(value or {}),created_at=_now()))

def create_marketplace_listing(uid,listing):
    with engine.begin() as conn:
        r=conn.execute(insert(marketplace_listings).values(seller_id=uid,listing_type=listing['listing_type'],title=listing['title'],description=listing.get('description'),price_cents=int(listing.get('price_cents',0)),currency=listing.get('currency','USD'),status='published',created_at=_now()))
        return int(r.inserted_primary_key[0])

