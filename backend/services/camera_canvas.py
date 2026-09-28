from __future__ import annotations
import json, math, re
from typing import Any
from services.vision_level6 import prepare_image, ocr_bundle
from services.local_ai_runtime import vision_chat
import database

MAX_SCENE_NODES = 100
MAX_SCENE_EDGES = 200

_CANVAS_PROMPT = r'''
You are Lyceum's Camera-to-Interactive-Canvas vision parser. Convert the supplied handwritten note, geometry diagram, coordinate graph, physics setup, or textbook sketch into an editable structured canvas.

Return ONLY valid JSON with this exact top-level shape:
{
  "title": "...",
  "kind": "geometry|graph|physics|math|other",
  "confidence": 0.0,
  "nodes": [
    {"id":"A","type":"point|vector|label|object","x":0.0,"y":0.0,"label":"A","draggable":true}
  ],
  "edges": [
    {"id":"AB","a":"A","b":"B","type":"segment|ray|vector|line","label":"AB","style":"solid"}
  ],
  "constraints": [
    {"type":"horizontal|vertical|fixed_length|right_angle|parallel|perpendicular","a":"A","b":"B","value":null}
  ],
  "equations": [
    {"id":"eq1","latex":"AB=5","label":"Length AB"}
  ],
  "labels": ["Triangle ABC"],
  "uncertainties": ["..."]
}

Coordinate convention: x increases right, y increases downward. Use a normalized 0..1000 canvas when exact pixel values are unknown. Preserve labels from the image. Do not invent unlabeled points or equations. Only add a constraint when the visual evidence supports it.
'''

def _json_from_model(text: str) -> dict[str, Any]:
    cleaned = re.sub(r'^```(?:json)?\s*', '', text.strip(), flags=re.I)
    cleaned = re.sub(r'\s*```$', '', cleaned)
    try:
        value = json.loads(cleaned)
        return value if isinstance(value, dict) else {}
    except Exception:
        m = re.search(r'\{.*\}', cleaned, flags=re.S)
        if m:
            try:
                value = json.loads(m.group(0))
                return value if isinstance(value, dict) else {}
            except Exception:
                pass
    return {}

def _num(value: Any, default: float | None = None) -> float | None:
    try:
        f = float(value)
        return f if math.isfinite(f) else default
    except Exception:
        return default

def _normalize_scene(raw: dict[str, Any]) -> dict[str, Any]:
    scene = {
        'title': str(raw.get('title') or 'Interactive Canvas')[:255],
        'kind': raw.get('kind') if raw.get('kind') in {'geometry','graph','physics','math','other'} else 'other',
        'confidence': max(0.0, min(1.0, _num(raw.get('confidence'), 0.0) or 0.0)),
        'nodes': [], 'edges': [], 'constraints': [], 'equations': [],
        'labels': [str(x)[:255] for x in raw.get('labels', []) if isinstance(x, (str,int,float))][:50],
        'uncertainties': [str(x)[:500] for x in raw.get('uncertainties', []) if isinstance(x, (str,int,float))][:20],
    }
    seen = set()
    for node in raw.get('nodes', [])[:MAX_SCENE_NODES]:
        if not isinstance(node, dict):
            continue
        nid = str(node.get('id') or '').strip()[:64]
        if not nid or nid in seen:
            continue
        x, y = _num(node.get('x')), _num(node.get('y'))
        if x is None or y is None:
            continue
        seen.add(nid)
        scene['nodes'].append({'id': nid, 'type': str(node.get('type') or 'point')[:30], 'x': max(0,min(1000,x)), 'y': max(0,min(1000,y)), 'label': str(node.get('label') or nid)[:80], 'draggable': bool(node.get('draggable', True))})
    ids = {n['id'] for n in scene['nodes']}
    for i, edge in enumerate(raw.get('edges', [])[:MAX_SCENE_EDGES]):
        if not isinstance(edge, dict): continue
        a,b = str(edge.get('a') or ''), str(edge.get('b') or '')
        if a not in ids or b not in ids or a == b: continue
        scene['edges'].append({'id': str(edge.get('id') or f'e{i+1}')[:64], 'a':a,'b':b,'type':str(edge.get('type') or 'segment')[:30], 'label':str(edge.get('label') or '')[:80], 'style':str(edge.get('style') or 'solid')[:20]})
    for c in raw.get('constraints', [])[:100]:
        if not isinstance(c, dict): continue
        a,b=str(c.get('a') or ''),str(c.get('b') or '')
        if a in ids and b in ids and c.get('type') in {'horizontal','vertical','fixed_length','right_angle','parallel','perpendicular'}:
            scene['constraints'].append({'type':c['type'],'a':a,'b':b,'value':_num(c.get('value'))})
    for i,e in enumerate(raw.get('equations', [])[:100]):
        if not isinstance(e, dict): continue
        latex=str(e.get('latex') or '').strip()
        if latex:
            scene['equations'].append({'id':str(e.get('id') or f'eq{i+1}')[:64],'latex':latex[:1000],'label':str(e.get('label') or '')[:120]})
    return scene

def _recompute(scene: dict[str, Any]) -> dict[str, Any]:
    nodes = {n['id']: n for n in scene.get('nodes', [])}
    derived = []
    for edge in scene.get('edges', []):
        a,b=nodes.get(edge['a']),nodes.get(edge['b'])
        if not a or not b: continue
        dx=b['x']-a['x']; dy=b['y']-a['y']; dist=math.hypot(dx,dy)
        angle=math.degrees(math.atan2(-dy,dx))
        derived.append({'edge_id':edge['id'],'a':edge['a'],'b':edge['b'],'length_canvas':round(dist,3),'angle_degrees':round(angle,3)})
    for c in scene.get('constraints', []):
        a,b=nodes.get(c['a']),nodes.get(c['b'])
        if not a or not b: continue
        if c['type']=='horizontal': b['y']=a['y']
        elif c['type']=='vertical': b['x']=a['x']
        elif c['type']=='fixed_length' and c.get('value') and c['value']>0:
            dx=b['x']-a['x']; dy=b['y']-a['y']; d=math.hypot(dx,dy)
            if d<1e-9: b['x']=a['x']+c['value']; b['y']=a['y']
            else:
                scale=float(c['value'])/d; b['x']=max(0,min(1000,a['x']+dx*scale)); b['y']=max(0,min(1000,a['y']+dy*scale))
    scene['derived'] = derived
    return scene

def analyze_to_canvas(raw: bytes, question: str = '', filename: str='image') -> dict[str, Any]:
    prepared = prepare_image(raw)
    ocr = ocr_bundle(prepared)
    prompt = _CANVAS_PROMPT + '\nOCR candidate text (may be wrong):\n' + ocr.get('text','')[:12000] + '\nUser request: ' + (question.strip()[:3000] or 'Convert this into an editable interactive canvas.')
    model = vision_chat(prompt, prepared.jpeg_bytes, filename=filename)
    scene = _normalize_scene(_json_from_model(model))
    _recompute(scene)
    scene['pipeline']={'ocr':ocr,'preprocessing':{'width':prepared.width,'height':prepared.height,'rotation':prepared.rotation,'perspective_corrected':prepared.perspective_corrected,'shadow_reduced':prepared.shadow_reduced},'editable':True}
    return scene

def create_canvas_session(user_id: str, raw: bytes, question: str, filename: str) -> dict[str, Any]:
    scene = analyze_to_canvas(raw, question, filename)
    now=database.canvas_now()
    sid=database.insert_session({'user_id':user_id,'title':scene['title'],'source_filename':filename[:255],'scene_json':json.dumps(scene,ensure_ascii=False),'history_json':'[]','status':'ready','confidence':scene['confidence'],'created_at':now,'updated_at':now})
    return {'id':sid,'scene':scene,'status':'ready'}

def get_user_session(user_id: str, session_id: int) -> dict[str, Any]:
    row=database.get_session(session_id)
    if not row or row['user_id']!=user_id: raise ValueError('Canvas session not found')
    return {'id':session_id,'status':row['status'],'confidence':row['confidence'],'scene':json.loads(row['scene_json']),'history':json.loads(row['history_json'] or '[]')}

def move_node(user_id: str, session_id: int, node_id: str, x: float, y: float) -> dict[str, Any]:
    row=database.get_session(session_id)
    if not row or row['user_id']!=user_id: raise ValueError('Canvas session not found')
    scene=json.loads(row['scene_json']); history=json.loads(row['history_json'] or '[]')
    target=next((n for n in scene.get('nodes',[]) if n['id']==node_id),None)
    if not target: raise ValueError('Canvas node not found')
    history.append({'node_id':node_id,'from':{'x':target['x'],'y':target['y']},'to':{'x':x,'y':y},'at':database.canvas_now()})
    target['x']=max(0,min(1000,float(x))); target['y']=max(0,min(1000,float(y)))
    _recompute(scene)
    database.update_session(session_id,scene_json=json.dumps(scene,ensure_ascii=False),history_json=json.dumps(history[-100:],ensure_ascii=False))
    return {'id':session_id,'node_id':node_id,'scene':scene}
