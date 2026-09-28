from __future__ import annotations
import json, re, math
from sqlalchemy import select
from database import engine
from database.tier34 import tier34_now, tier34_insert, tier34_get, tier34_update, voice_visual_sessions


def _norm(s: str) -> str:
    return re.sub(r'\s+', ' ', (s or '').strip())


def _scene(title='Voice Visual Canvas'):
    return {'title':title[:255], 'kind':'diagram', 'nodes':[], 'edges':[], 'highlights':[], 'explanations':[], 'equations':[], 'revision':0}


def _node(scene, label, x, y, kind='concept'):
    label=_norm(label)[:120]
    existing=next((n for n in scene['nodes'] if n['label'].lower()==label.lower()),None)
    if existing: return existing
    nid='n'+str(len(scene['nodes'])+1)
    item={'id':nid,'label':label,'x':float(max(0,min(1000,x))),'y':float(max(0,min(700,y))),'kind':kind,'draggable':True}
    scene['nodes'].append(item); return item


def _flowchart(scene, topic: str):
    topic=_norm(topic).strip(' .:') or 'Concept'
    parts=[p.strip() for p in re.split(r'\s*(?:->|→|then|next|followed by)\s*',topic,flags=re.I) if p.strip()]
    if len(parts)<2:
        parts=[f'Input: {topic}', 'Process', f'Output: {topic} result']
    y=100
    created=[]
    for i,p in enumerate(parts[:10]):
        created.append(_node(scene,p,140,y))
        y+=150
    for a,b in zip(created,created[1:]):
        if not any(e['from']==a['id'] and e['to']==b['id'] for e in scene['edges']):
            scene['edges'].append({'id':f'e{len(scene["edges"])+1}','from':a['id'],'to':b['id'],'label':'next'})
    return {'action':'flowchart','created_nodes':[n['label'] for n in created]}


def _process_command(scene: dict, command: str, language: str='en'):
    c=_norm(command)
    low=c.lower()
    actions=[]
    m=re.search(r'(?:draw|make|create)\s+(?:a\s+)?(?:flowchart|flow chart)\s*(?:of|for)?\s*(.*)$', c, re.I)
    if m:
        actions.append(_flowchart(scene,m.group(1)))
    else:
        m=re.search(r'(?:add|include|insert)\s+(?:a\s+)?(?:node|box)?\s*(?:called|named)?\s+(.+)$', c, re.I)
        if m:
            n=_node(scene,m.group(1),120+((len(scene['nodes'])%4)*210),120+((len(scene['nodes'])//4)*150)); actions.append({'action':'add_node','node':n['label']})
        m2=re.search(r'(?:connect|link)\s+(.+?)\s+(?:to|with|and)\s+(.+)$', c, re.I)
        if m2:
            a=_node(scene,m2.group(1),120,120); b=_node(scene,m2.group(2),420,120)
            if not any(e['from']==a['id'] and e['to']==b['id'] for e in scene['edges']):
                scene['edges'].append({'id':f'e{len(scene["edges"])+1}','from':a['id'],'to':b['id'],'label':'link'})
            actions.append({'action':'connect','from':a['label'],'to':b['label']})
        m3=re.search(r'(?:highlight|focus on|highlight karo)\s+(.+)$', c, re.I)
        if m3:
            label=_norm(m3.group(1)); n=_node(scene,label,300,350); n['highlighted']=True
            if n['id'] not in scene['highlights']: scene['highlights'].append(n['id'])
            actions.append({'action':'highlight','node':label})
        m4=re.search(r'(?:explain|samjha|explain karo)\s+(.+?)(?:\s+in\s+(hindi|hinglish|english|urdu|marathi|tamil|telugu))?$', c, re.I)
        if m4:
            target=_norm(m4.group(1)); lang=(m4.group(2) or language or 'en').lower()
            text = f"{target}: break this into small steps, identify the key relation, then verify it with an example." if lang=='en' else f"{target}: isko chhote steps mein samjho, main relation identify karo, phir example se verify karo."
            scene['explanations'].append({'target':target,'language':lang,'text':text})
            actions.append({'action':'explain','target':target,'language':lang})
        eq=re.search(r'(?:show|add|draw)\s+(?:equation|formula)\s*[:\-]?\s*(.+)$', c, re.I)
        if eq:
            latex=_norm(eq.group(1))[:500]
            scene['equations'].append({'id':f'eq{len(scene["equations"])+1}','latex':latex})
            actions.append({'action':'equation','latex':latex})
    scene['revision']=int(scene.get('revision',0))+1
    return actions


def start_voice_visual(user_id: str, title: str='Voice Visual Canvas', language: str='en'):
    now=tier34_now(); scene=_scene(title)
    sid=tier34_insert(voice_visual_sessions,{'user_id':user_id,'title':title[:255],'language':language[:32],'scene_json':json.dumps(scene,ensure_ascii=False),'command_history_json':'[]','status':'active','created_at':now,'updated_at':now})
    return {'id':sid,'status':'active','scene':scene}


def apply_voice_visual_command(user_id: str, session_id: int, command: str):
    row=tier34_get(voice_visual_sessions,session_id)
    if not row or row['user_id']!=user_id: raise ValueError('Voice visual session not found')
    scene=json.loads(row['scene_json']); history=json.loads(row['command_history_json'] or '[]')
    actions=_process_command(scene,command,row['language'])
    if not actions: raise ValueError('Command not understood. Try: “draw a flowchart of photosynthesis”, “add a node called chlorophyll”, or “connect chlorophyll to sunlight”.')
    history.append({'command':_norm(command)[:2000],'actions':actions,'at':tier34_now()})
    tier34_update(voice_visual_sessions,session_id,scene_json=json.dumps(scene,ensure_ascii=False),command_history_json=json.dumps(history[-100:],ensure_ascii=False),updated_at=tier34_now())
    return {'id':session_id,'scene':scene,'actions':actions}


def get_voice_visual(user_id: str, session_id: int):
    row=tier34_get(voice_visual_sessions,session_id)
    if not row or row['user_id']!=user_id: raise ValueError('Voice visual session not found')
    return {'id':session_id,'status':row['status'],'scene':json.loads(row['scene_json']),'history':json.loads(row['command_history_json'] or '[]')}
