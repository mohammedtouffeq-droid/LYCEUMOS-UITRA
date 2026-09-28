from __future__ import annotations
import json
from sqlalchemy import select, insert
from database import engine, award_activity_xp
from database.tier34 import tier34_now, tier34_insert, tier34_get, tier34_update, micro_goal_sessions, micro_goal_awards, micro_goal_unlocks

REWARDS = {
    'focus_1': {'type':'theme','label':'Starlight Study Theme','minutes':15,'metadata':{'theme':'starlight'}},
    'focus_2': {'type':'badge','label':'Deep Focus Badge','minutes':30,'metadata':{'badge':'deep_focus'}},
    'focus_4': {'type':'avatar','label':'Focus Aura Avatar Frame','minutes':60,'metadata':{'frame':'focus_aura'}},
    'focus_8': {'type':'voice','label':'Premium Voice Trial Token','minutes':120,'metadata':{'voice_trials':1}},
    'focus_16': {'type':'theme','label':'Nebula Learning Universe Theme','minutes':240,'metadata':{'theme':'nebula'}},
}

def _claim_blocks(user_id: str, session_id: int, old_blocks: int, new_blocks: int):
    claimed=[]
    if new_blocks<=old_blocks: return claimed
    with engine.begin() as conn:
        current = conn.execute(select(micro_goal_sessions.c.rewarded_blocks, micro_goal_sessions.c.user_id).where(micro_goal_sessions.c.id==session_id)).first()
        if not current or current.user_id != user_id or int(current.rewarded_blocks) != old_blocks:
            return claimed
        for block in range(old_blocks+1, new_blocks+1):
            try:
                with conn.begin_nested():
                    conn.execute(insert(micro_goal_awards).values(session_id=session_id,user_id=user_id,block_number=block,xp_awarded=25,created_at=tier34_now()))
                    claimed.append(block)
            except Exception:
                # Unique(session, block) means an already-claimed reward is safely ignored.
                pass
    return claimed

def start_micro_goal(user_id: str, planned_minutes: int = 60):
    planned_minutes=max(15,min(int(planned_minutes),360)); now=tier34_now()
    sid=tier34_insert(micro_goal_sessions,{'user_id':user_id,'planned_minutes':planned_minutes,'focused_seconds':0,'distraction_seconds':0,'rewarded_blocks':0,'reward_points':0,'milestones_json':'[]','status':'active','started_at':now,'updated_at':now})
    return {'id':sid,'status':'active','planned_minutes':planned_minutes,'focused_seconds':0,'distraction_seconds':0,'reward_points':0,'next_reward_seconds':900}

def _unlock_rewards(user_id: str, blocks: int, milestones: list[str]):
    unlocked=[]
    for code,reward in REWARDS.items():
        required=reward['minutes']//15
        if blocks<required or code in milestones: continue
        with engine.begin() as conn:
            exists=conn.execute(select(micro_goal_unlocks.c.id).where(micro_goal_unlocks.c.user_id==user_id,micro_goal_unlocks.c.reward_code==code)).first()
            if exists:
                milestones.append(code); continue
            conn.execute(insert(micro_goal_unlocks).values(user_id=user_id,reward_code=code,reward_type=reward['type'],label=reward['label'],metadata_json=json.dumps(reward['metadata'],ensure_ascii=False),unlocked_at=tier34_now()))
            milestones.append(code); unlocked.append({'code':code,**reward})
    return unlocked

def tick_micro_goal(user_id: str, session_id: int, focused_seconds: int, distraction_seconds: int):
    row=tier34_get(micro_goal_sessions,session_id)
    if not row or row['user_id']!=user_id: raise ValueError('Micro-goal session not found')
    if row['status']!='active': return {'id':session_id,'status':row['status'],'reward_points':row['reward_points']}
    focused_seconds=max(0,min(int(focused_seconds),900)); distraction_seconds=max(0,min(int(distraction_seconds),900))
    new_focused=int(row['focused_seconds'])+focused_seconds; new_distraction=int(row['distraction_seconds'])+distraction_seconds
    old_blocks=int(row['rewarded_blocks']); target_blocks=new_focused//900
    claimed=_claim_blocks(user_id,session_id,old_blocks,target_blocks)
    xp_awarded=len(claimed)*25
    if xp_awarded: award_activity_xp(user_id,xp_awarded,activity='micro_goal_focus')
    # Reload before updating so another concurrent tick cannot overwrite a newer total blindly.
    fresh=tier34_get(micro_goal_sessions,session_id) or row
    milestones=json.loads(fresh['milestones_json'] or '[]')
    new_points=int(fresh['reward_points'])+xp_awarded
    unlocked=_unlock_rewards(user_id,target_blocks,milestones)
    status='completed' if new_focused>=int(fresh['planned_minutes'])*60 else 'active'
    tier34_update(micro_goal_sessions,session_id,focused_seconds=new_focused,distraction_seconds=new_distraction,rewarded_blocks=max(int(fresh['rewarded_blocks']),target_blocks),reward_points=new_points,milestones_json=json.dumps(milestones,ensure_ascii=False),status=status,updated_at=tier34_now(),completed_at=tier34_now() if status=='completed' else None)
    return {'id':session_id,'status':status,'planned_minutes':fresh['planned_minutes'],'focused_seconds':new_focused,'distraction_seconds':new_distraction,'rewarded_blocks':max(int(fresh['rewarded_blocks']),target_blocks),'reward_points':new_points,'xp_awarded':xp_awarded,'unlocked_rewards':unlocked,'next_reward_seconds':max(0,(target_blocks+1)*900-new_focused)}

def list_unlocks(user_id: str):
    with engine.connect() as c:
        rows=c.execute(select(micro_goal_unlocks).where(micro_goal_unlocks.c.user_id==user_id).order_by(micro_goal_unlocks.c.id.asc())).mappings().all()
    return [{'code':r['reward_code'],'type':r['reward_type'],'label':r['label'],'metadata':json.loads(r['metadata_json'] or '{}'),'unlocked_at':r['unlocked_at']} for r in rows]
