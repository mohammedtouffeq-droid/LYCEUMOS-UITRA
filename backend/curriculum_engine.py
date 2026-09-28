"""Versioned curriculum catalog and learning-asset engine."""
from pathlib import Path
import json, re
from typing import Any
DATA=Path(__file__).parent/'curriculum_data'/'packs.json'
def load_catalog()->dict[str,Any]: return json.loads(DATA.read_text(encoding='utf-8'))
def list_packs():
    return [{k:p[k] for k in ('id','name','country','region','level','source')}|{'subjects':len(p['subjects']),'content_units':sum(len(s['units']) for s in p['subjects']),'topics':sum(len(u['topics']) for s in p['subjects'] for u in s['units'])} for p in load_catalog()['packs']]
def get_pack(pack_id): return next((p for p in load_catalog()['packs'] if p['id']==pack_id),None)
def search(pack_id,q):
    p=get_pack(pack_id); q=q.lower().strip(); out=[]
    if not p:return []
    for s in p['subjects']:
      for u in s['units']:
       for t in u['topics']:
        if not q or q in f'{s["name"]} {u["name"]} {t}'.lower(): out.append({'subject':s['name'],'unit':u['name'],'topic':t})
    return out[:100]
def all_topics(pack_id):
    p=get_pack(pack_id)
    if not p:return []
    return [{'subject_id':s['id'],'subject':s['name'],'unit':u['name'],'topics':u['topics']} for s in p['subjects'] for u in s['units']]
def topic_assets(pack_id):
    p = get_pack(pack_id)
    if not p:
        return []
    
    # Try importing rich pedagogical knowledge vault
    try:
        from curriculum_data.topic_curriculum_vault import get_vault_topic
    except Exception:
        get_vault_topic = lambda _: None

    assets = []
    for s in p['subjects']:
        for u in s['units']:
            for t in u['topics']:
                slug = re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')
                vault = get_vault_topic(slug) or get_vault_topic(t)
                
                outline = vault['outline'] if vault else [
                    f'Define and identify {t}.',
                    f'Connect {t} to the wider {u["name"]} unit.',
                    f'Work through a guided example for {t}.',
                    f'Finish with exam-style application.'
                ]
                solved_example = vault['solved_example'] if vault else (
                    f'Worked-example template for {t}: identify the known information → choose the relevant rule/method → work step by step → check the result.'
                )
                practice = [
                    vault['check_in']['question'],
                    f'Apply the formula to an alternate test problem for {t}.',
                    f'State the key principles of {t} in exam format.'
                ] if vault else [
                    f'Explain {t} in your own words.',
                    f'Give one example of {t}.',
                    f'Answer an exam-style question on {t}.'
                ]

                assets.append({
                    'id': f'{pack_id}:{slug}',
                    'subject': s['name'],
                    'unit': u['name'],
                    'topic': t,
                    'lesson': {'title': f'Learn {t}', 'outline': outline},
                    'practice': practice,
                    'solved_example': solved_example,
                    'resources': {
                        'official': p['source'],
                        'video_search': f'https://www.youtube.com/results?search_query={slug}+{re.sub(r"[^a-z0-9]+","+",s["name"].lower()).strip("+")}'
                    },
                    'downloads': {
                        'notes': f'/api/curriculum/packs/{pack_id}/topics/{slug}/notes.md'
                    }
                })
    return assets

