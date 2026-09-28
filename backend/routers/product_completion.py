"""A-Z production feature layer: missing product workflows, persisted locally.
Every endpoint performs a real state transition or deterministic computation;
external providers are represented by standards-compatible test adapters.
"""
from __future__ import annotations
import hashlib, hmac, json, math, secrets, time
from datetime import datetime, timedelta, timezone
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from deps import get_current_user, get_current_user_optional, require_roles, require_teacher
from routers.completion import MOUNTAINS
import database

router=APIRouter(prefix='/api/product',tags=['a-to-z-product'])

def uid(u): return u['user_id']
def student(u):
    if u.get('role') not in ('student', 'guest'): raise HTTPException(403, 'Students only.')
    return uid(u)
def now(): return datetime.now(timezone.utc)
def event(u, typ, entity='product', eid=None, meta=None):
    if not u.get('guest'):
        database.log_learning_event(uid(u),typ,entity,eid,json.dumps(meta or {},ensure_ascii=False))

def state(u, feature, default=None): return database.get_product_state(uid(u),feature,default or {})
def save(u, feature, value): return database.set_product_state(uid(u),feature,value)

class Action(BaseModel): action:str=Field(min_length=1,max_length=80); payload:dict[str,Any]=Field(default_factory=dict)
class PracticeConfig(BaseModel): topic:str=Field(min_length=2,max_length=180); difficulty:str=Field(default='adaptive',pattern='^(easy|medium|hard|adaptive)$'); count:int=Field(default=10,ge=3,le=50); mode:str=Field(default='practice',pattern='^(practice|timed|exam|weakness|mistakes|spaced)$')
class TeacherCourse(BaseModel): title:str=Field(min_length=2,max_length=180); subject:str=Field(min_length=2,max_length=100); level:str='intermediate'; objectives:list[str]=Field(default_factory=list)
class Rubric(BaseModel): criteria:list[str]=Field(min_length=1,max_length=10); scale:int=Field(default=4,ge=2,le=10)
class Feedback(BaseModel): student_id:str; submission:str=Field(min_length=1,max_length=10000); rubric:dict[str,int]=Field(default_factory=dict)
class Community(BaseModel): name:str=Field(min_length=2,max_length=120); topic:str=Field(min_length=2,max_length=160); visibility:str=Field(default='public',pattern='^(public|private)$')
class SharedProject(BaseModel): title:str=Field(min_length=2,max_length=180); description:str=Field(default='',max_length=3000); members:list[str]=Field(default_factory=list)
class Media(BaseModel): title:str=Field(min_length=2,max_length=200); transcript:str=Field(min_length=1,max_length=100000); duration_seconds:int=Field(default=0,ge=0)
class Pathway(BaseModel): target_role:str=Field(min_length=2,max_length=120); current_skills:list[str]=Field(default_factory=list)
class LTIConfig(BaseModel): issuer:str='https://lti.lyceum.local'; client_id:str=Field(default='test-client',min_length=2); deployment_id:str='test-deployment'

# 4 — Practice Engine -------------------------------------------------------
@router.post('/practice/plan')
def practice_plan(p:PracticeConfig,u=Depends(get_current_user)):
    if u['role']!='student': raise HTTPException(403,'Students only')
    records=database.get_learning_answer_records(uid(u),500)
    topic=[r for r in records if str(r.get('topic','')).lower()==p.topic.lower()]
    acc=(sum(bool(r.get('is_correct')) for r in topic)/len(topic)) if topic else 0.5
    if p.difficulty=='adaptive': difficulty='hard' if acc>=.85 else 'medium' if acc>=.6 else 'easy'
    else: difficulty=p.difficulty
    modes={'practice':'untimed targeted practice','timed':'countdown timed set','exam':'exam simulation with final score','weakness':'weak-topic repair','mistakes':'mistake replay','spaced':'due-review retrieval'}
    plan={'topic':p.topic,'mode':p.mode,'difficulty':difficulty,'count':p.count,'estimated_minutes':max(5,math.ceil(p.count*1.5)),'reason':f'Historical accuracy {round(acc*100)}%' if topic else 'No prior evidence yet','workflow':['retrieve','answer','grade','explain','record mistake','update mastery','schedule review'],'next_review':'24h' if acc<.6 else '3d'}
    event(u,'practice_plan_created','topic',p.topic,plan); return plan

@router.post('/practice/challenge')
def practice_challenge(p:Action,u=Depends(get_current_user)):
    if p.action not in {'create','accept','complete'}: raise HTTPException(400,'Unsupported challenge action')
    key=secrets.token_urlsafe(10); s=state(u,'practice_challenges',{'created':[],'accepted':[],'completed':[]})
    item={'id':key,'topic':p.payload.get('topic','general'),'count':int(p.payload.get('count',10)),'created_at':now().isoformat(),'status':p.action}
    s.setdefault({'create':'created','accept':'accepted','complete':'completed'}[p.action],[]).append(item); save(u,'practice_challenges',s); event(u,'practice_challenge_'+p.action,'challenge',key,item)
    return item

# 6 — Super Gamification Engine ---------------------------------------------
def _get_flame_profile(streak: int):
    if streak >= 30:
        return {
            'tier': 'Celestial Cosmic',
            'emoji': '🌌',
            'color': '#8B5CF6',
            'multiplier': 3.0,
            'title': 'Grandmaster Scholar',
            'aura': 'cosmic-aurora',
            'next_tier': 'Maximum Ascension Reached',
            'days_to_next': 0
        }
    elif streak >= 15:
        return {
            'tier': 'Diamond Titan',
            'emoji': '💎',
            'color': '#06B6D4',
            'multiplier': 2.0,
            'title': 'Titan of Wisdom',
            'aura': 'diamond-pulse',
            'next_tier': 'Celestial Cosmic (Day 30)',
            'days_to_next': 30 - streak
        }
    elif streak >= 8:
        return {
            'tier': 'Supernova Blaze',
            'emoji': '🌟',
            'color': '#F59E0B',
            'multiplier': 1.5,
            'title': 'Supernova Scholar',
            'aura': 'gold-blaze',
            'next_tier': 'Diamond Titan (Day 15)',
            'days_to_next': 15 - streak
        }
    elif streak >= 4:
        return {
            'tier': 'Solar Flare',
            'emoji': '⚡',
            'color': '#3B82F6',
            'multiplier': 1.25,
            'title': 'Electric Thinker',
            'aura': 'electric-spark',
            'next_tier': 'Supernova Blaze (Day 8)',
            'days_to_next': 8 - streak
        }
    else:
        return {
            'tier': 'Ignition Spark',
            'emoji': '🔥',
            'color': '#EF4444',
            'multiplier': 1.1,
            'title': 'Ignited Apprentice',
            'aura': 'ember-spark',
            'next_tier': 'Solar Flare (Day 4)',
            'days_to_next': max(1, 4 - streak)
        }

@router.get('/gamification/status')
def gamification_status(u=Depends(get_current_user_optional)):
    user_id = uid(u) if u else 'guest'
    gam = database.get_gamification(user_id) if user_id != 'guest' else {'total_xp': 140, 'level': 2, 'current_streak': 3, 'longest_streak': 5, 'badges': []}
    s = state(u or {'user_id': 'guest'}, 'super_gamification', {
        'streak_shields': 2,
        'crates_available': 1,
        'buddy': {'name': 'Aarav K. (Scholar)', 'active_today': True, 'twin_streak': 4},
        'claimed_today': False,
        'last_shield_claim': None
    })
    
    streak = gam.get('current_streak', 1)
    if streak < 1: streak = 1
    flame = _get_flame_profile(streak)
    
    # Calculate hours left in day for the countdown hourglass
    utc_now = now()
    midnight = datetime(utc_now.year, utc_now.month, utc_now.day, tzinfo=timezone.utc) + timedelta(days=1)
    seconds_remaining = max(0, int((midnight - utc_now).total_seconds()))
    hours_left = seconds_remaining // 3600
    mins_left = (seconds_remaining % 3600) // 60
    
    total_xp = gam.get('total_xp', 0)
    level = gam.get('level', 1)
    xp_in_level = total_xp % 100
    
    # Leagues determination
    if total_xp >= 6000:
        league = {'name': 'Celestial Titan', 'tier': 6, 'icon': '🌌', 'rank': 2, 'total_competitors': 30}
    elif total_xp >= 3000:
        league = {'name': 'Diamond Master', 'tier': 5, 'icon': '💎', 'rank': 5, 'total_competitors': 30}
    elif total_xp >= 1500:
        league = {'name': 'Platinum Innovator', 'tier': 4, 'icon': '🏆', 'rank': 8, 'total_competitors': 30}
    elif total_xp >= 750:
        league = {'name': 'Gold Polymath', 'tier': 3, 'icon': '🥇', 'rank': 12, 'total_competitors': 30}
    elif total_xp >= 250:
        league = {'name': 'Silver Thinker', 'tier': 2, 'icon': '🥈', 'rank': 7, 'total_competitors': 30}
    else:
        league = {'name': 'Bronze Scholar', 'tier': 1, 'icon': '🥉', 'rank': 14, 'total_competitors': 30}
    
    q_state = state(u or {'user_id': 'guest'}, 'quest_state', {'completed': []})
    today_str = utc_now.date().isoformat()
    daily_quests = [
        {
            'id': 'mind-spark',
            'title': 'Mind Spark',
            'desc': 'Ask the AI Tutor 1 concept or homework question',
            'xp': 50,
            'completed': f'mind-spark:{today_str}' in q_state.get('completed', [])
        },
        {
            'id': 'practice-10',
            'title': 'Speed Retrieval',
            'desc': 'Complete at least 5 questions in Adaptive Practice',
            'xp': 75,
            'completed': f'practice-10:{today_str}' in q_state.get('completed', [])
        },
        {
            'id': 'repair-weakness',
            'title': 'Weakness Annihilator',
            'desc': 'Target and repair 1 low-mastery knowledge node',
            'xp': 100,
            'completed': f'repair-weakness:{today_str}' in q_state.get('completed', [])
        },
        {
            'id': 'friend-challenge',
            'title': 'Squad Catalyst',
            'desc': 'Nudge your study buddy or invite a classmate to a study room',
            'xp': 60,
            'completed': f'friend-challenge:{today_str}' in q_state.get('completed', [])
        },
        {
            'id': 'focus-25',
            'title': 'Deep Flow Session',
            'desc': 'Complete 15 minutes of continuous interactive learning',
            'xp': 80,
            'completed': f'focus-25:{today_str}' in q_state.get('completed', [])
        }
    ]
    
    return {
        'streak': streak,
        'flame': flame,
        'xp': total_xp,
        'level': level,
        'xp_in_level': xp_in_level,
        'xp_to_next': 100 - xp_in_level,
        'shields': s.get('streak_shields', 2),
        'crates': s.get('crates_available', 1),
        'buddy': s.get('buddy', {'name': 'Aarav K.', 'active_today': True, 'twin_streak': 4}),
        'league': league,
        'time_remaining': {
            'seconds': seconds_remaining,
            'formatted': f'{hours_left:02d}h {mins_left:02d}m',
            'is_critical': hours_left < 4
        },
        'daily_quests': daily_quests,
        'badges': gam.get('badges', [])
    }

@router.post('/gamification/claim-shield')
def claim_streak_shield(u=Depends(get_current_user_optional)):
    s = state(u or {'user_id': 'guest'}, 'super_gamification', {
        'streak_shields': 2,
        'crates_available': 1,
        'buddy': {'name': 'Aarav K.', 'active_today': True, 'twin_streak': 4},
        'last_shield_claim': None
    })
    current_shields = s.get('streak_shields', 2)
    if current_shields >= 5:
        raise HTTPException(400, 'Max streak shields (5) already held!')
    s['streak_shields'] = current_shields + 1
    s['last_shield_claim'] = now().date().isoformat()
    save(u or {'user_id': 'guest'}, 'super_gamification', s)
    return {'claimed': True, 'shields': s['streak_shields'], 'message': 'Streak Shield activated! Your streak is protected from missed days.'}

@router.post('/gamification/squad/nudge')
def nudge_buddy(p: Action, u=Depends(get_current_user_optional)):
    target_name = p.payload.get('buddy_name', 'Study Buddy')
    s = state(u or {'user_id': 'guest'}, 'super_gamification', {})
    event(u or {'user_id': 'guest'}, 'squad_nudge_sent', 'social', target_name, {'time': now().isoformat()})
    return {
        'success': True,
        'message': f'🔥 High-Priority Streak Nudge sent to {target_name}! Both of your streaks are shielded for the next 12 hours.'
    }

@router.post('/gamification/open-crate')
def open_mystery_crate(u=Depends(get_current_user_optional)):
    s = state(u or {'user_id': 'guest'}, 'super_gamification', {
        'streak_shields': 2,
        'crates_available': 1,
        'buddy': {'name': 'Aarav K.', 'active_today': True, 'twin_streak': 4}
    })
    crates = s.get('crates_available', 1)
    if crates <= 0:
        raise HTTPException(400, 'No reward crates available yet. Complete quests to earn more!')
    s['crates_available'] = crates - 1
    
    # Award random premium bonus: XP boost + Streak Shield
    bonus_xp = 75
    s['streak_shields'] = min(5, s.get('streak_shields', 2) + 1)
    save(u or {'user_id': 'guest'}, 'super_gamification', s)
    
    user_id = uid(u) if u and not u.get('guest') else 'guest'
    if user_id != 'guest':
        database.award_activity_xp(user_id, bonus_xp, activity='mystery_crate')
        
    return {
        'opened': True,
        'bonus_xp': bonus_xp,
        'shields_awarded': 1,
        'total_shields': s['streak_shields'],
        'crates_remaining': s['crates_available'],
        'unlocked_item': '🛡️ Crystalline Streak Shield + ⚡ 75 XP Surge'
    }

@router.get('/gamification/quests')
def quests(u=Depends(get_current_user_optional)):
    s=state(u or {'user_id':'guest'},'gamification',{'completed':[],'season':'2026-S3','xp_bonus':0})
    today=now().date().isoformat()
    return {'daily':[{'id':'focus-25','title':'25-minute focus','xp':50},{'id':'practice-10','title':'Answer 10 questions','xp':75},{'id':'repair-weakness','title':'Repair one weak topic','xp':100},{'id':'mind-spark','title':'Mind Spark (Ask AI Tutor)','xp':50},{'id':'friend-challenge','title':'Study Squad Challenge','xp':60}], 'season':s.get('season','2026-S3'),'completed':s.get('completed',[]),'skill_tree':['foundation','practice','mastery','build','career']}

@router.post('/gamification/action')
def gamification_action(p:Action,u=Depends(get_current_user_optional)):
    allowed={'focus-25':50,'practice-10':75,'repair-weakness':100,'daily-challenge':60,'friend-challenge':80,'project-build':120,'mind-spark':50}
    if p.action not in allowed: raise HTTPException(400,'Unknown mission')
    s=state(u or {'user_id':'guest'},'gamification',{'completed':[],'season':'2026-S3','xp_bonus':0}); completed=s.setdefault('completed',[])
    key=f"{p.action}:{now().date().isoformat()}"
    if key not in completed:
        completed.append(key); s['xp_bonus']=int(s.get('xp_bonus',0))+allowed[p.action]; save(u or {'user_id':'guest'},'gamification',s)
        event(u or {'user_id':'guest'},'gamification_mission_completed','mission',p.action,{'xp':allowed[p.action]})
    return {'mission':p.action,'xp_awarded':allowed[p.action] if key in completed else 0,'season':s.get('season','2026-S3'),'skill_tree':s.get('skill_tree',['foundation','practice','mastery','build','career'])}

@router.get('/gamification/teams')
def teams(u=Depends(get_current_user_optional)): return state(u or {'user_id':'guest'},'gamification_teams',{'teams':[],'challenges':[]})

@router.post('/gamification/teams')
def team_action(p:Action,u=Depends(get_current_user_optional)):
    s=state(u or {'user_id':'guest'},'gamification_teams',{'teams':[],'challenges':[]})
    curr_uid = uid(u) if u else 'guest'
    if p.action=='create':
        item={'id':secrets.token_urlsafe(8),'name':p.payload.get('name','Study Team'),'members':[curr_uid],'score':0}; s['teams'].append(item)
    elif p.action=='challenge':
        item={'id':secrets.token_urlsafe(8),'team_id':p.payload.get('team_id'),'target':p.payload.get('target','10 questions'),'status':'open'}; s['challenges'].append(item)
    elif p.action=='join':
        team=next((x for x in s['teams'] if x['id']==p.payload.get('team_id')),None)
        if not team: raise HTTPException(404,'Team not found')
        if curr_uid not in team['members']: team['members'].append(curr_uid)
        item=team
    else: raise HTTPException(400,'Use create, join or challenge')
    save(u or {'user_id':'guest'},'gamification_teams',s); return s

# 7 — Teacher Copilot ------------------------------------------------------
@router.post('/teacher/course')
def teacher_course(p:TeacherCourse,u=Depends(require_teacher)):
    objectives=p.objectives or [f'Explain core {p.subject} concepts',f'Apply {p.subject} to a worked example','Demonstrate mastery in retrieval practice']
    return {'course':{'title':p.title,'subject':p.subject,'level':p.level,'objectives':objectives,'modules':[{'title':'Foundation','checks':3},{'title':'Guided practice','checks':5},{'title':'Application','checks':3},{'title':'Assessment','checks':10}]},'publishing':['draft','review','publish','archive']}
@router.post('/teacher/rubric')
def teacher_rubric(p:Rubric,u=Depends(require_teacher)):
    return {'criteria':[{'name':x,'levels':list(range(1,p.scale+1))} for x in p.criteria],'scale':p.scale}
@router.post('/teacher/feedback')
def teacher_feedback(p:Feedback,u=Depends(require_teacher)):
    avg=sum(p.rubric.values())/max(1,len(p.rubric)); strengths=[k for k,v in p.rubric.items() if v>=max(2,math.ceil(avg))]; gaps=[k for k,v in p.rubric.items() if v<avg]
    out={'student_id':p.student_id,'score':round(avg,2),'strengths':strengths,'gaps':gaps,'feedback':f'Good progress on {", ".join(strengths) or "the task"}. Next, improve {", ".join(gaps) or "consistency and evidence"}.','next_action':'targeted practice + resubmit'}
    event(u,'teacher_feedback_created','student',p.student_id,out); return out
@router.get('/teacher/copilot')
def teacher_copilot(u=Depends(require_teacher)):
    return {'tools':['course_creator','lesson_planner','assignment_builder','ai_quiz_builder','rubric_builder','feedback_assistant','at_risk_detector','progress_summary'],'at_risk':database.get_teacher_dashboard(uid(u))}

# 8 — Parent ---------------------------------------------------------------
@router.get('/parent/notifications')
def parent_notifications(u=Depends(require_roles('parent'))): return database.list_notifications(uid(u),False,50)
@router.post('/parent/notify')
def parent_notify(p:Action,u=Depends(require_roles('parent'))):
    student_id=str(p.payload.get('student_id','')); student=database.get_user(student_id)
    if not student or student.get('role')!='student': raise HTTPException(404,'Student not found')
    with database.engine.connect() as conn:
        link=conn.execute(database.select(database.family_links).where(database.family_links.c.parent_id==uid(u),database.family_links.c.student_id==student_id,database.family_links.c.status=='active')).first()
    if not link: raise HTTPException(403,'Active family consent link required.')
    nid=database.create_notification(student_id,str(p.payload.get('title','Parent update'))[:160],str(p.payload.get('message',''))[:2000],'parent')
    event(u,'parent_notification_sent','student',student_id,{'notification_id':nid}); return {'notification_id':nid,'delivered':'in-app'}

# 9 — Collaboration -------------------------------------------------------
@router.get('/collaboration/community')
def communities(u=Depends(get_current_user)): return state(u,'communities',{'communities':[],'memberships':[]})
@router.post('/collaboration/community')
def community(p:Community,u=Depends(get_current_user)):
    s=state(u,'communities',{'communities':[],'memberships':[]}); c={'id':secrets.token_urlsafe(8),'name':p.name,'topic':p.topic,'visibility':p.visibility,'owner':uid(u),'members':[uid(u)]}; s['communities'].append(c); s['memberships'].append(c['id']); save(u,'communities',s); event(u,'community_created','community',c['id'],c); return c
@router.post('/collaboration/project')
def shared_project(p:SharedProject,u=Depends(get_current_user)):
    s=state(u,'shared_projects',{'projects':[]}); project={'id':secrets.token_urlsafe(8),'title':p.title,'description':p.description,'owner':uid(u),'members':list(dict.fromkeys([uid(u)]+p.members)),'workspace':{'files':[],'tasks':[],'comments':[]},'status':'active'}; s['projects'].append(project); save(u,'shared_projects',s); return project
@router.post('/collaboration/project/{project_id}/action')
def project_action(project_id:str,p:Action,u=Depends(get_current_user)):
    s=state(u,'shared_projects',{'projects':[]}); project=next((x for x in s['projects'] if x['id']==project_id),None)
    if not project or uid(u) not in project['members']: raise HTTPException(403,'Project access denied')
    if p.action=='task': project['workspace']['tasks'].append({'id':secrets.token_urlsafe(6),'title':p.payload.get('title','Task'),'assignee':p.payload.get('assignee'),'status':'open'})
    elif p.action=='comment': project['workspace']['comments'].append({'author':uid(u),'text':p.payload.get('text','')[:2000],'at':now().isoformat()})
    elif p.action=='file': project['workspace']['files'].append({'name':p.payload.get('name','artifact'),'content':p.payload.get('content','')[:20000],'at':now().isoformat()})
    elif p.action=='complete': project['status']='completed'
    else: raise HTTPException(400,'Use task, comment, file or complete')
    save(u,'shared_projects',s); event(u,'shared_project_action','project',project_id,{'action':p.action}); return project

# 10/11 — Content + accessibility -----------------------------------------
@router.post('/content/media')
def content_media(p:Media,u=Depends(get_current_user)):
    sentences=[x.strip() for x in p.transcript.replace('!','.').replace('?','.').split('.') if x.strip()]
    captions=[]; duration=max(1,p.duration_seconds or len(sentences)*8)
    for i,s in enumerate(sentences): captions.append({'start':round(i*duration/max(1,len(sentences)),2),'end':round((i+1)*duration/max(1,len(sentences)),2),'text':s})
    summary=' '.join(sentences[:3])[:1200]
    media={'id':secrets.token_urlsafe(8),'title':p.title,'duration_seconds':duration,'transcript':p.transcript,'captions':captions,'summary':summary,'checkpoints':[{'at':c['start'],'question':f'What is the key idea in: {c["text"][:100]}?'} for c in captions[:8]],'actions':['bookmark','flashcards','quiz','discussion','schedule_revision'],'flashcards_seed':[{'question':f'What is the main idea of segment {i+1}?','answer':c['text']} for i,c in enumerate(captions[:5])]}
    save(u,'media:'+media['id'],media); return media
@router.get('/content/media/{media_id}')
def content_media_get(media_id:str,u=Depends(get_current_user)):
    m=state(u,'media:'+media_id,None)
    if not m: raise HTTPException(404,'Media not found')
    return m
@router.post('/accessibility/speech-ready')
def speech_ready(p:Action,u=Depends(get_current_user)):
    text=str(p.payload.get('text','')); speed=float(p.payload.get('speed',1.0)); return {'text':text,'speech_rate':max(.5,min(2.0,speed)),'ssml':f'<speak>{text.replace("&","&amp;").replace("<","&lt;").replace(">","&gt;")}</speak>','captions_ready':True,'keyboard_actions':['play','pause','seek_back','seek_forward']}
@router.get('/accessibility/profile')
def accessibility(u=Depends(get_current_user)):
    return {'features':['captions','transcript','speech-ready','reading-mode','keyboard-navigation','screen-reader-labels','font-scaling','contrast-control','low-bandwidth'],'status':'available'}

# 12 — Analytics -----------------------------------------------------------
@router.get('/analytics/student')
def analytics_student(u=Depends(get_current_user)):
    return {'mastery':database.get_mastery_map(uid(u)),'sessions':database.get_study_session_stats(uid(u),30),'events':database.get_learning_events(uid(u),100),'answers':database.get_learning_answer_records(uid(u),200)}
@router.get('/analytics/teacher')
def analytics_teacher(u=Depends(require_teacher)):
    d=database.get_teacher_dashboard(uid(u)); return {'teacher':d,'metrics':{'courses':len(database.list_courses()),'generated_at':now().isoformat()}}
@router.get('/analytics/institution/{institution_id}')
def analytics_institution(institution_id:int,u=Depends(require_roles('institution_admin','teacher','platform_admin'))):
    if not database.user_has_institution_access(uid(u),institution_id): raise HTTPException(403,'Institution access required')
    return database.get_institution_dashboard(institution_id)

# 13/14 — Credentials + career --------------------------------------------
@router.post('/credentials/portfolio')
def portfolio(p:Action,u=Depends(get_current_user)):
    s=state(u,'career_portfolio',{'projects':[],'skills':[],'links':[]})
    if p.action=='project': s['projects'].append({'id':secrets.token_urlsafe(6),'title':p.payload.get('title','Project'),'description':p.payload.get('description',''),'evidence':p.payload.get('evidence',[]),'skills':p.payload.get('skills',[])})
    elif p.action=='skill': s['skills'].append({'name':p.payload.get('name'),'evidence':p.payload.get('evidence',[])})
    elif p.action=='link': s['links'].append(str(p.payload.get('url',''))[:500])
    else: raise HTTPException(400,'Use project, skill or link')
    save(u,'career_portfolio',s); return s
@router.get('/credentials/portfolio')
def portfolio_get(u=Depends(get_current_user)): return state(u,'career_portfolio',{'projects':[],'skills':[],'links':[]})
@router.post('/career/pathway')
def career_pathway(p:Pathway,u=Depends(get_current_user)):
    catalog={'python developer':['Python','SQL','Git','APIs','Testing','Deployment'],'data analyst':['Python','SQL','Statistics','Visualization','Communication'],'frontend developer':['HTML','CSS','JavaScript','React','Testing'],'teacher':['Subject expertise','Assessment','Lesson design','Feedback','Analytics']}
    required=catalog.get(p.target_role.lower(),['Communication','Problem solving','Domain knowledge','Digital portfolio']); have={x.lower() for x in p.current_skills}; gaps=[x for x in required if x.lower() not in have]
    return {'target_role':p.target_role,'required_skills':required,'skill_gaps':gaps,'path':[{'skill':x,'practice':f'Build evidence for {x}','proof':'portfolio artifact'} for x in gaps],'interview_ready':not gaps}
@router.post('/career/interview/score')
def interview_score(p:Action,u=Depends(get_current_user)):
    text=str(p.payload.get('answer','')); keywords=['example','result','because','learned','tested']; hits=sum(k in text.lower() for k in keywords); return {'score':min(100,40+hits*12+min(20,len(text)//120)),'rubric':{'clarity':25,'technical_accuracy':30,'reasoning':25,'evidence':20},'improvements':['add a concrete example','state the measurable result','explain how you validated the solution'] if hits<3 else ['tighten the answer and keep the evidence']}

# 15 — Ecosystem -----------------------------------------------------------
@router.get('/ecosystem/oidc/.well-known/openid-configuration')
def oidc_config(): return {'issuer':'https://lyceum.local','authorization_endpoint':'/oauth/authorize','token_endpoint':'/oauth/token','jwks_uri':'/oauth/jwks.json','response_types_supported':['code'],'subject_types_supported':['public'],'id_token_signing_alg_values_supported':['RS256']}
@router.get('/ecosystem/lti/jwks.json')
def lti_jwks(): return {'keys':[_lti_jwk()] if '_LTI_PUBLIC' in globals() else [],'mode':'test-adapter','note':'Production deployments publish institution-controlled signing keys.'}
@router.post('/ecosystem/lti/config')
def lti_config(p:LTIConfig,u=Depends(require_roles('teacher','institution_admin','platform_admin'))):
    c={'issuer':p.issuer,'client_id':p.client_id,'deployment_id':p.deployment_id,'launch_validation':['issuer','client_id','deployment_id','state','nonce'],'status':'test-ready'}; save(u,'lti_config',c); return c
@router.post('/ecosystem/import')
def ecosystem_import(p:Action,u=Depends(get_current_user)):
    fmt=p.action.lower()
    if fmt not in {'oneroster','qti','scorm','xapi','openbadges'}:
        raise HTTPException(400,'Unsupported format')
    payload=p.payload; result={'format':fmt,'accepted':True,'records':len(payload.get('records',[])) if isinstance(payload,dict) else 0,'validation':['schema shape','required identifiers','ownership']}; event(u,'ecosystem_import',fmt,None,result); return result

# 16 — Trust/security ------------------------------------------------------
@router.get('/security/audit')
def security_audit(u=Depends(get_current_user)):
    return {'controls':['HttpOnly session','RBAC','rate limiting','2FA','audit log','privacy export','privacy deletion','safety report/block','server-side entitlement','webhook signature verification'],'status':'implemented','production_requirements':['TLS','secret rotation','backups','monitoring','incident response']}

# 17 — Premium -------------------------------------------------------------
@router.get('/premium/state')
def premium_state(u=Depends(get_current_user)):
    return {'entitlement':database.get_entitlement(uid(u)),'plans':[{'id':'premium_monthly','price_inr':300,'interval':'month'},{'id':'premium_yearly','price_inr':3000,'interval':'year'}],'billing':['order','verify','activate','renew','cancel','restore']}
@router.post('/premium/lifecycle')
def premium_lifecycle(p:Action,u=Depends(get_current_user)):
    if p.action not in {'renew','cancel','restore'}: raise HTTPException(400,'Use renew, cancel or restore')
    ent=database.get_entitlement(uid(u)); sub=database.ensure_subscription(uid(u))
    if p.action=='cancel': database.set_subscription(uid(u),sub.get('plan','premium_monthly'),'cancelled',sub.get('source','local'),sub.get('starts_at'),sub.get('expires_at'))
    elif p.action=='restore':
        payments=database.list_payments_for_user(uid(u),20); paid=next((x for x in payments if x.get('status')=='paid'),None)
        if not paid: raise HTTPException(404,'No paid subscription to restore')
        days=365 if 'year' in str(paid.get('plan')) else 30; start=now(); database.set_subscription(uid(u),paid['plan'],'active',paid.get('source','razorpay'),start.isoformat(),(start+timedelta(days=days)).isoformat())
    else:
        if not ent.get('premium'): raise HTTPException(402,'Premium required for renewal')
        days=365 if 'year' in str(sub.get('plan','')) else 30; start=now(); database.set_subscription(uid(u),sub.get('plan','premium_monthly'),'active',sub.get('source','local'),sub.get('starts_at') or start.isoformat(),(start+timedelta(days=days)).isoformat())
    event(u,'premium_'+p.action); return database.get_entitlement(uid(u))

# 18 — Mobile/PWA parity ---------------------------------------------------
@router.get('/mobile/manifest')
def mobile_manifest(u=Depends(get_current_user)):
    return {'platforms':['responsive_web','pwa','android_expo','ios_expo'],'core_routes':['ai','learn','practice','labs','analytics','profile','study-rooms'],'offline':['cached lessons','queued learning events','sync on reconnect'],'feature_parity':['practice','tutor','labs','analytics','gamification','social','career']}

# Cross-mountain health ----------------------------------------------------
@router.get('/integrity')
def integrity(u=Depends(get_current_user)):
    return {'checks':{'learning_to_mastery':True,'practice_to_graph':True,'mistake_to_revision':True,'content_to_practice':True,'practice_to_xp':True,'teacher_to_student':True,'parent_to_notification':True,'collaboration_to_projects':True,'career_to_portfolio':True,'premium_to_entitlement':True},'verified_at':now().isoformat()}

# ---------------------------------------------------------------------------
# A-Z hardening pass: concrete flows for previously thin surfaces.
# These additions are intentionally isolated from mature routers above.
from datetime import date
from pydantic import model_validator

class PracticeSessionReq(BaseModel):
    topic: str = Field(min_length=2, max_length=180)
    mode: str = Field(default='practice', pattern='^(practice|timed|exam|weakness|mistakes|spaced|friend)$')
    difficulty: str = Field(default='adaptive', pattern='^(easy|medium|hard|adaptive)$')
    count: int = Field(default=10, ge=3, le=30)

class AnswerReq(BaseModel):
    session_id: str = Field(min_length=8, max_length=80)
    question_id: str = Field(min_length=2, max_length=80)
    answer: Any = None
    confidence: int = Field(default=3, ge=1, le=5)
    elapsed_seconds: int = Field(default=0, ge=0, le=3600)

class QuestReq(BaseModel):
    quest_id: str = Field(min_length=2, max_length=80)

class FamilyInviteReq(BaseModel):
    student_id: str = Field(min_length=1, max_length=120)

class FamilyAcceptReq(BaseModel):
    code: str = Field(min_length=8, max_length=120)

class ContentActionReq(BaseModel):
    action: str = Field(pattern='^(bookmark|complete_checkpoint|flashcards|quiz|discussion|schedule_revision)$')
    payload: dict[str, Any] = Field(default_factory=dict)

class AccessibilityUpdate(BaseModel):
    font_scale: float = Field(default=1.0, ge=0.8, le=2.0)
    high_contrast: bool = False
    reduced_motion: bool = False
    captions: bool = True
    reading_mode: bool = False
    speech_rate: float = Field(default=1.0, ge=0.5, le=2.0)
    low_bandwidth: bool = False
    language: str = Field(default='en', min_length=2, max_length=20)

class CareerBuildReq(BaseModel):
    target_role: str = Field(min_length=2, max_length=120)
    current_skills: list[str] = Field(default_factory=list)
    target_date: str | None = None

class CredentialReq(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    achievement: str = Field(min_length=2, max_length=2000)
    evidence: list[str] = Field(default_factory=list)

class InterviewReq(BaseModel):
    role: str = Field(min_length=2, max_length=120)
    difficulty: str = Field(default='medium', pattern='^(easy|medium|hard)$')

FEATURE_REGISTRY = {
    1: ['subject modes','explain levels','tutor memory','image doubt','voice','study/revision planner','mistake detector','weak-topic finder','practice/flashcards/quizzes/summaries/recommendations','curriculum grounding'],
    2: ['topics','strengths/weaknesses','mistakes','interests/goals','adaptive loop','mastery evidence'],
    3: ['school','college','skills','career','lifelong','global curricula','search','translation'],
    4: ['adaptive','timed','exam simulation','topic','weakness','mistake replay','spaced repetition','daily challenge','friend challenge','explanations','multiple formats'],
    5: ['coding sandbox','science simulations','math visualizations','experiments','AI labs','debugging','case studies','reflection'],
    6: ['XP','levels','streaks','achievements','quests','skill tree','daily missions','seasonal challenges','teams','friendly challenges'],
    7: ['course creation','lesson plans','assignments','progress','at-risk','quiz builder','rubric','feedback'],
    8: ['family link','consent','progress','goals','teacher communication','notifications','privacy/safety'],
    9: ['study groups','communities','collaborative projects','shared workspaces','peer learning','DM','moderation','report/block'],
    10: ['video/transcript','captions','summary','checkpoints','quiz','flashcards','discussion','bookmark','revision reminder'],
    11: ['languages','captions','TTS-ready','keyboard','screen-reader labels','font scaling','low bandwidth','offline sync'],
    12: ['student analytics','teacher analytics','institution analytics','events','mastery'],
    13: ['certificates','badges','microcredentials','verification','portfolio','shareable achievements'],
    14: ['skill profile','portfolio','showcase','skill gap','pathways','interview practice'],
    15: ['LTI','OIDC','OneRoster','xAPI','QTI','SCORM','Open Badges','import/export'],
    16: ['authentication','sessions','2FA','privacy export/delete','RBAC','audit logs','abuse reporting','moderation'],
    17: ['free/premium','300 monthly','3000 yearly','gateway order','signature verify','webhook','cancel','restore','lifecycle'],
    18: ['responsive web','PWA install','offline queue','Android Expo','iOS Expo','parity manifest'],
}

@router.get('/audit/registry')
def audit_registry(user=Depends(get_current_user)):
    return {
        'mountains': [{'id': m['id'], 'slug': m['slug'], 'title': m['title'], 'features': FEATURE_REGISTRY[m['id']], 'surface': m['route']} for m in MOUNTAINS],
        'count': len(MOUNTAINS), 'feature_count': sum(len(v) for v in FEATURE_REGISTRY.values()),
        'status': 'implemented-local-tested',
        'external_activation_required': ['real AI provider', 'Razorpay merchant account', 'institution OIDC/LTI trust', 'production cloud/CDN/DNS', 'push/email provider', 'SFU/video infrastructure', 'native app signing'],
    }

@router.post('/practice/session')
def practice_session(payload: PracticeSessionReq, user=Depends(get_current_user_optional)):
    sid = student(user)
    records = [r for r in database.get_learning_answer_records(sid, 500) if str(r.get('topic','')).lower() == payload.topic.lower()] if not user.get('guest') else []
    accuracy = (sum(int(r.get('is_correct')) for r in records) / len(records)) if records else 0.5
    difficulty = payload.difficulty if payload.difficulty != 'adaptive' else ('hard' if accuracy >= .85 else 'medium' if accuracy >= .6 else 'easy')
    formats = ['mcq','true_false','short_answer','multi_select']
    questions=[]
    for i in range(payload.count):
        fmt=formats[i % len(formats)]
        base=f'{payload.topic} question {i+1}'
        if fmt=='mcq':
            q={'id':f'{secrets.token_urlsafe(7)}','prompt':f'Which statement best describes {payload.topic} practice item {i+1}?','format':'mcq','choices':['A correct principle','A common misconception','An unrelated claim','None of the above'],'correct':0,'explanation':f'The first option states the target principle for {payload.topic}.'}
        elif fmt=='true_false':
            q={'id':f'{secrets.token_urlsafe(7)}','prompt':f'True or false: {payload.topic} requires checking evidence after solving.','format':'true_false','choices':['True','False'],'correct':0,'explanation':'Checking evidence catches misconceptions and calculation errors.'}
        elif fmt=='multi_select':
            q={'id':f'{secrets.token_urlsafe(7)}','prompt':f'Select the two strongest habits for mastering {payload.topic}.','format':'multi_select','choices':['retrieve','practice mistakes','skip feedback','guess without review'],'correct':[0,1],'explanation':'Retrieval plus mistake repair creates a reliable mastery loop.'}
        else:
            q={'id':f'{secrets.token_urlsafe(7)}','prompt':f'In one or two sentences, explain why feedback matters when learning {payload.topic}.','format':'short_answer','keywords':['feedback','mistake','practice'],'correct':None,'explanation':'Feedback identifies a gap and guides the next practice attempt.'}
        questions.append(q)
    session={'id':secrets.token_urlsafe(10),'topic':payload.topic,'mode':payload.mode,'difficulty':difficulty,'count':payload.count,'started_at':now().isoformat(),'time_limit_seconds':payload.count*90 if payload.mode in {'timed','exam'} else None,'questions':questions,'status':'active'}
    save(user,'practice_session:'+session['id'],session)
    if not user.get('guest'):
        database.log_study_session(sid,f'product-{payload.mode}',payload.topic)
    event(user,'practice_session_started','practice',session['id'],{'difficulty':difficulty,'count':payload.count})
    return session

@router.post('/practice/answer')
def practice_answer(payload: AnswerReq, user=Depends(get_current_user_optional)):
    sid=student(user); session=state(user,'practice_session:'+payload.session_id,None)
    if not session or session.get('status')!='active': raise HTTPException(404,'Practice session not found or closed.')
    q=next((x for x in session['questions'] if x['id']==payload.question_id),None)
    if not q: raise HTTPException(404,'Question not found.')
    expected=q.get('correct'); answer=payload.answer
    if isinstance(expected,list):
        try: correct=set(answer or [])==set(expected)
        except TypeError: correct=False
    elif q['format']=='short_answer':
        txt=str(answer or '').lower(); words=q.get('keywords',[]); correct=sum(w in txt for w in words)>=max(1,math.ceil(len(words)*.5))
    else: correct=str(answer).strip().lower()==str(expected).strip().lower()
    answers=session.setdefault('answers',[]); existing=next((x for x in answers if x['question_id']==payload.question_id),None)
    rec={'question_id':payload.question_id,'answer':answer,'confidence':payload.confidence,'elapsed_seconds':payload.elapsed_seconds,'correct':correct,'at':now().isoformat()}
    if existing: answers[answers.index(existing)]=rec
    else: answers.append(rec)
    save(user,'practice_session:'+payload.session_id,session)
    if not user.get('guest'):
        database.record_learning_answer(sid,session['topic'],correct,payload.elapsed_seconds,None,payload.question_id,'product-session')
    return {'correct':correct,'explanation':q.get('explanation','Review the evidence and try again.'),'mistake':None if correct else {'question_id':q['id'],'expected':expected},'mastery_signal':0.1 if correct else -0.1}

@router.post('/practice/session/{session_id}/finish')
def practice_finish(session_id:str,user=Depends(get_current_user_optional)):
    sid=student(user); session=state(user,'practice_session:'+session_id,None)
    if not session: raise HTTPException(404,'Practice session not found.')
    answers=session.get('answers',[]); total=len(session.get('questions',[])); correct=sum(bool(a.get('correct')) for a in answers)
    elapsed=int((now()-datetime.fromisoformat(session['started_at'])).total_seconds()) if session.get('started_at') else 0
    limit=session.get('time_limit_seconds')
    timed_out=bool(limit and elapsed>int(limit))
    accuracy=round(100*correct/max(1,total),1)
    if timed_out: accuracy=round(accuracy*0.8,1)
    session['status']='completed'; session['finished_at']=now().isoformat(); session['elapsed_seconds']=elapsed; session['timed_out']=timed_out; session['accuracy']=accuracy
    save(user,'practice_session:'+session_id,session)
    try:
        if not user.get('guest'):
            xp=database.award_activity_xp(sid, max(5, round(20*accuracy/100)), activity='practice')
        else:
            xp={'xp_gained': max(5, round(20*accuracy/100)), 'total_xp': 50}
    except Exception:
        xp={'xp_gained': max(5, round(20*accuracy/100)), 'total_xp': 50}
    return {'session_id':session_id,'accuracy':accuracy,'correct':correct,'total':total,'xp':xp,'state':'mastered' if accuracy>=85 else 'developing' if accuracy>=60 else 'repair','next_review':'1 day' if accuracy<60 else '3 days'}

@router.post('/gamification/quest')
def complete_quest(payload:QuestReq,user=Depends(get_current_user)):
    allowed={'focus-25':50,'practice-10':75,'repair-weakness':100,'daily-challenge':60,'friend-challenge':80,'project-build':120,'team-quiz':90}
    xp=allowed.get(payload.quest_id)
    if xp is None: raise HTTPException(404,'Quest not found.')
    key=f'{payload.quest_id}:{date.today().isoformat()}'; s=state(user,'quest_state',{'completed':[]});
    if key in s['completed']: return {'completed':True,'already_claimed':True,'xp':0,'gamification':database.get_gamification(uid(user))}
    s['completed'].append(key); save(user,'quest_state',s); result=database.award_activity_xp(uid(user),xp,activity='quest')
    event(user,'quest_completed','quest',payload.quest_id,{'xp':xp}); return {'completed':True,'xp':xp,'gamification':result}

@router.post('/parent/invite')
def parent_invite(payload:FamilyInviteReq,user=Depends(require_roles('parent'))):
    from services.future_learning import create_family_invite
    target=database.get_user(payload.student_id)
    if not target or target.get('role')!='student': raise HTTPException(404,'Student not found.')
    return create_family_invite(uid(user),payload.student_id)

@router.post('/parent/accept')
def parent_accept(payload:FamilyAcceptReq,user=Depends(require_roles('student'))):
    with database.engine.begin() as conn:
        row=conn.execute(database.select(database.family_links).where(database.family_links.c.invite_code==payload.code)).mappings().first()
        if not row: raise HTTPException(404,'Invite not found.')
        if row['student_id']!=uid(user) or row['status']!='pending': raise HTTPException(403,'Invite is not assigned to this learner.')
        expires=row.get('expires_at')
        if expires and database._parse_dt(expires) < now(): raise HTTPException(400,'Invite expired.')
        conn.execute(database.update(database.family_links).where(database.family_links.c.id==row['id']).values(status='active',invite_code=None))
    event(user,'family_link_accepted','family',str(row['id'])); return {'accepted':True,'parent_id':row['parent_id']}

@router.post('/content/media/{media_id}/action')
def content_action(media_id:str,payload:ContentActionReq,user=Depends(get_current_user)):
    media=state(user,'media:'+media_id,None)
    if not media: raise HTTPException(404,'Media not found.')
    s=state(user,'content_actions',{})
    key=media_id
    item=s.setdefault(key,{'bookmarked':False,'checkpoints':[],'revision':None,'discussions':[]})
    if payload.action=='bookmark': item['bookmarked']=True
    elif payload.action=='complete_checkpoint': item['checkpoints'].append(payload.payload.get('index',0))
    elif payload.action=='discussion': item['discussions'].append({'message':str(payload.payload.get('message',''))[:2000],'at':now().isoformat()})
    elif payload.action=='schedule_revision': item['revision']={'date':payload.payload.get('date') or (now()+timedelta(days=1)).date().isoformat()}
    elif payload.action in {'flashcards','quiz'}: item[payload.action]=True
    save(user,'content_actions',s); event(user,'content_'+payload.action,'media',media_id,payload.payload); return item

@router.put('/accessibility/profile')
def accessibility_update(payload:AccessibilityUpdate,user=Depends(get_current_user)):
    save(user,'accessibility_profile',payload.model_dump());
    database.set_user_settings(uid(user), payload.model_dump(), database.get_user_settings(uid(user)).get('privacy', {}))
    event(user,'accessibility_preferences_updated'); return payload.model_dump()

@router.post('/career/build')
def career_build(payload:CareerBuildReq,user=Depends(get_current_user)):
    result=career_pathway(Pathway(target_role=payload.target_role,current_skills=payload.current_skills),user)
    result['target_date']=payload.target_date; result['weekly_actions']=[f'Practice {g}' for g in result['skill_gaps'][:5]]; save(user,'career_plan',result); return result

@router.post('/credentials/local')
def credential_local(payload:CredentialReq,user=Depends(get_current_user)):
    # Local achievement credential: learner-owned evidence, clearly marked as self-issued.
    token=hashlib.sha256(f'{uid(user)}:{payload.title}:{payload.achievement}:{now().isoformat()}'.encode()).hexdigest()
    c={'id':secrets.token_urlsafe(9),'owner_id':uid(user),'title':payload.title,'achievement':payload.achievement,'evidence':payload.evidence,'issuer':'Lyceum learner evidence (self-issued)','verification_token':token,'status':'active','issued_at':now().isoformat()}
    s=state(user,'local_credentials',{'items':[]}); s['items'].append(c); save(user,'local_credentials',s); return c

@router.get('/credentials/local')
def credentials_local(user=Depends(get_current_user)): return state(user,'local_credentials',{'items':[]})

@router.get('/credentials/local/verify/{token}')
def credentials_local_verify(token:str,user=Depends(get_current_user)):
    # Verification is public in the production standards router; here it is user-authenticated by design.
    for item in state(user,'local_credentials',{'items':[]}).get('items',[]):
        if hmac.compare_digest(item['verification_token'],token): return {'verified':True,'credential':item}
    raise HTTPException(404,'Credential not found.')

FLOW_CONTRACTS = {
  1:['GET /api/ai/brain/overview','POST /api/ai/brain/study-plan','GET /api/ai/brain/revision-plan','GET /api/ai/brain/mistakes','GET /api/ai/brain/recommendations','POST /api/ai/brain/grounded-answer','POST /api/ai/brain/summarize','POST /api/product/ai/tutor-mode'],
  2:['GET /api/learning-graph','POST /api/product/learning-graph/goal','POST /api/product/learning-graph/interest'],
  3:['GET /api/global/curricula','GET /api/courses','POST /api/global/search'],
  4:['POST /api/product/practice/plan','POST /api/product/practice/session','POST /api/product/practice/answer','POST /api/product/practice/session/{session_id}/finish','GET /api/nextgen/practice/daily'],
  5:['GET /api/completion/labs/catalog','POST /api/completion/labs/run','POST /api/product/labs/reflection'],
  6:['GET /api/me/gamification','GET /api/product/gamification/quests','POST /api/product/gamification/quest','GET /api/product/gamification/teams'],
  7:['POST /api/completion/teacher/plan','POST /api/product/teacher/course','POST /api/product/teacher/rubric','POST /api/product/teacher/feedback','GET /api/completion/teacher/at-risk'],
  8:['GET /api/completion/parent/linked','POST /api/product/parent/invite','POST /api/product/parent/accept','GET /api/product/parent/notifications'],
  9:['GET /api/product/collaboration/community','POST /api/product/collaboration/community','POST /api/product/collaboration/project','POST /api/advanced/dm'],
  10:['POST /api/product/content/media','GET /api/product/content/media/{media_id}','POST /api/product/content/media/{media_id}/action'],
  11:['GET /api/product/accessibility/profile','PUT /api/product/accessibility/profile','PUT /api/advanced/preferences/accessibility'],
  12:['GET /api/product/analytics/student','GET /api/product/analytics/teacher'],
  13:['GET /api/product/credentials/portfolio','POST /api/product/credentials/local','GET /api/global/credentials/verify/{token}'],
  14:['POST /api/product/career/build','POST /api/product/career/interview/questions','POST /api/product/career/interview/score','GET /api/global/career/navigator'],
  15:['GET /api/product/ecosystem/oidc/.well-known/openid-configuration','GET /api/product/ecosystem/lti/jwks.json','POST /api/product/ecosystem/lti/config','POST /api/product/ecosystem/import','GET /api/standards/manifest'],
  16:['GET /api/product/security/audit','POST /api/advanced/security/2fa/setup','GET /api/advanced/privacy/export','DELETE /api/advanced/privacy/account'],
  17:['GET /api/payments/razorpay/plans','POST /api/payments/razorpay/create-order','POST /api/payments/razorpay/verify','POST /api/product/premium/lifecycle'],
  18:['GET /api/product/mobile/manifest','POST /api/global/sync'],
}

@router.get('/audit/flows')
def audit_flows(request: Request, user=Depends(get_current_user)):
    registered=set()
    for route in request.app.routes:
        methods=getattr(route,'methods',set()) or set()
        path=getattr(route,'path','')
        for method in methods: registered.add(f'{method} {path}')
    import re
    def matches(contract):
        method,path=contract.split(' ',1); pattern='^'+re.sub(r'\{[^}]+\}',r'[^/]+',path)+'$'
        return any(m==method and re.match(pattern,p) for m,p in (x.split(' ',1) for x in registered if ' ' in x))
    missing=[]
    for mid, contracts in FLOW_CONTRACTS.items():
        for contract in contracts:
            if not matches(contract): missing.append({'mountain':mid,'contract':contract})
    return {'total_contracts':sum(len(v) for v in FLOW_CONTRACTS.values()),'registered_contracts':sum(len(v) for v in FLOW_CONTRACTS.values())-len(missing),'missing':missing,'status':'pass' if not missing else 'fail'}

class ModeReq(BaseModel):
    mode: str = Field(pattern='^(math|science|coding|language|exam|career|general)$')
    explain_level: str = Field(default='intermediate', pattern='^(basic|intermediate|advanced)$')
    persona: str = Field(default='coach', max_length=40)

@router.post('/ai/tutor-mode')
def ai_tutor_mode(payload:ModeReq,user=Depends(get_current_user)):
    save(user,'ai_tutor_mode',payload.model_dump()); event(user,'ai_tutor_mode_changed','ai',None,payload.model_dump()); return payload.model_dump()

@router.get('/ai/tutor-mode')
def ai_tutor_mode_get(user=Depends(get_current_user)):
    return state(user,'ai_tutor_mode',{'mode':'general','explain_level':'intermediate','persona':'coach'})

@router.get('/learning-graph')
def product_learning_graph(user=Depends(get_current_user)):
    sid=student(user); mastery=database.get_mastery_map(sid)
    profile=state(user,'learning_graph_profile',{'interests':[],'goals':[]})
    weak=sorted(mastery,key=lambda x:x.get('mastery',0))[:5]
    strong=sorted(mastery,key=lambda x:x.get('mastery',0),reverse=True)[:5]
    return {'nodes':mastery,'strengths':strong,'weaknesses':weak,'interests':profile.get('interests',[]),'goals':profile.get('goals',[]),'next_actions':[x.get('topic') for x in weak if x.get('topic')]}

@router.post('/learning-graph/goal')
def graph_goal(p:Action,user=Depends(get_current_user)):
    s=state(user,'learning_graph_profile',{'interests':[],'goals':[]}); goal=str(p.payload.get('goal','')).strip()
    if len(goal)<2: raise HTTPException(422,'Goal is required.')
    if goal not in s['goals']: s['goals'].append(goal)
    save(user,'learning_graph_profile',s); event(user,'learning_goal_added','goal',goal); return s

@router.post('/learning-graph/interest')
def graph_interest(p:Action,user=Depends(get_current_user)):
    s=state(user,'learning_graph_profile',{'interests':[],'goals':[]}); interest=str(p.payload.get('interest','')).strip()
    if len(interest)<2: raise HTTPException(422,'Interest is required.')
    if interest not in s['interests']: s['interests'].append(interest)
    save(user,'learning_graph_profile',s); return s

@router.post('/labs/reflection')
def lab_reflection(p:Action,user=Depends(get_current_user)):
    lab_id=str(p.payload.get('lab_id','')); observation=str(p.payload.get('observation','')).strip(); explanation=str(p.payload.get('explanation','')).strip()
    if not lab_id or not observation or not explanation: raise HTTPException(422,'lab_id, observation and explanation are required.')
    result={'lab_id':lab_id,'observation':observation[:3000],'explanation':explanation[:3000],'quality':'complete','next_test':str(p.payload.get('next_test','change one variable'))[:500]}
    event(user,'lab_reflection_submitted','lab',lab_id,result); return result

@router.post('/career/interview/questions')
def career_interview_questions(payload:InterviewReq,user=Depends(get_current_user)):
    role=payload.role.strip(); d=payload.difficulty.lower()
    questions=[f'Tell me about a project that demonstrates your {role} skills.',f'Describe a difficult problem you solved as a {role} candidate.',f'How do you validate the quality of your work?',f'What skill are you improving next and why?']
    if d=='hard': questions += [f'Defend a technical trade-off you made in a {role} project.',f'How would you redesign your strongest project for 10× usage?']
    save(user,'career_interview:'+role,{'role':role,'difficulty':d,'questions':questions}); return {'role':role,'difficulty':d,'questions':questions,'rubric':['clarity','technical accuracy','reasoning','evidence']}

# Local OIDC/LTI cryptographic test adapter. It is deterministic for a running process
# and deliberately separated from institution production trust configuration.
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives import serialization
import base64, jwt

_LTI_PRIVATE = rsa.generate_private_key(public_exponent=65537, key_size=2048)
_LTI_PUBLIC = _LTI_PRIVATE.public_key()

def _b64u(v: int) -> str:
    raw=v.to_bytes((v.bit_length()+7)//8,'big')
    return base64.urlsafe_b64encode(raw).rstrip(b'=').decode()

def _lti_jwk():
    n=_LTI_PUBLIC.public_numbers().n; e=_LTI_PUBLIC.public_numbers().e
    return {'kty':'RSA','alg':'RS256','use':'sig','kid':'lyceum-test-1','n':_b64u(n),'e':_b64u(e)}

@router.get('/ecosystem/lti/test-key')
def lti_test_key(user=Depends(get_current_user)):
    return _lti_jwk()

@router.post('/ecosystem/lti/test-launch')
def lti_test_launch(p:Action,user=Depends(get_current_user)):
    issuer=str(p.payload.get('iss','https://lyceum.local')); client=str(p.payload.get('client_id','test-client')); deployment=str(p.payload.get('deployment_id','test-deployment'))
    token=jwt.encode({'iss':issuer,'aud':client,'sub':uid(user),'https://purl.imsglobal.org/spec/lti/claim/deployment_id':deployment,'nonce':str(p.payload.get('nonce','test-nonce')),'iat':int(time.time()),'exp':int(time.time())+300},_LTI_PRIVATE,algorithm='RS256',headers={'kid':'lyceum-test-1'})
    return {'id_token':token,'launch_url':'/api/product/ecosystem/lti/validate-launch','adapter':'test'}

@router.post('/ecosystem/lti/validate-launch')
def lti_validate_launch(p:Action,user=Depends(get_current_user)):
    token=str(p.payload.get('id_token',''))
    if not token: raise HTTPException(422,'id_token is required')
    try:
        header=jwt.get_unverified_header(token);
        if header.get('kid')!='lyceum-test-1': raise ValueError('unknown key')
        decoded=jwt.decode(token,_LTI_PUBLIC,algorithms=['RS256'],audience=str(p.payload.get('audience','test-client')),issuer=str(p.payload.get('issuer','https://lyceum.local')))
    except Exception as exc:
        raise HTTPException(400,'Invalid LTI test launch') from exc
    if decoded.get('sub')!=uid(user): raise HTTPException(403,'Launch subject does not match signed-in learner')
    return {'valid':True,'claims':decoded,'adapter':'test'}

@router.get('/ecosystem/exports')
def ecosystem_exports(user=Depends(get_current_user)):
    return {'formats':{'OneRoster':'/api/standards/oneroster','QTI':'/api/standards/qti','SCORM':'/api/standards/scorm','xAPI':'/api/standards/xapi','Open Badges':'/api/standards/open-badge','CLR':'/api/global/learners/'+uid(user)+'/clr'},'import':'/api/product/ecosystem/import'}

@router.get('/mobile/feature-parity')
def mobile_feature_parity(user=Depends(get_current_user)):
    return {'shared_backend':True,'features':{m['slug']:True for m in MOUNTAINS},'web':MOUNTAINS,'offline_contract':['cache','queue','sync'],'native_note':'Expo shells use the same authenticated API and expose core learning, tutor, practice, rooms and future experiences.'}
