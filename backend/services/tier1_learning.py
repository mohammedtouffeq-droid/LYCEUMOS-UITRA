from __future__ import annotations
import hashlib, json, math, os, re
from pathlib import Path
from datetime import datetime, timezone, timedelta
from fastapi import HTTPException
from database import engine
from database.tier1 import *

PROMPTS = [
    ('What is the main idea?', 'concept'), ('Which statement is correct?', 'recall'), ('What would happen next?', 'application')
]

def _lang(text, requested='en'):
    from services.multilingual_level8 import normalize_language, detect_languages
    return normalize_language(requested or (detect_languages(text) or ['en'])[0])

def _simple_explain(context: str, lang: str) -> str:
    clean=re.sub(r'\s+',' ',context).strip(); clean=clean[-1200:]
    first=clean.split('. ')[0][:240] if clean else 'No transcript context was provided.'
    if lang=='hi': return f"Simple idea: {first}.\nMain point: focus on the key concept, then connect it to the previous step.\nQuick check: Can you explain this idea in your own words?"
    return f"Simple idea: {first}.\nMain point: focus on the key concept, then connect it to the previous step.\nQuick check: Can you explain this idea in your own words?"

def explain_moment(user_id, media_id, at_seconds, transcript_context, language='en'):
    if at_seconds < 0: raise ValueError('Timestamp cannot be negative.')
    if len(transcript_context.strip()) > 12000: raise ValueError('Transcript context is too large.')
    target=_lang(transcript_context, language)
    try:
        from services.multilingual_level8 import explain_multilingual
        ai=explain_multilingual(transcript_context, target, {'language':target,'style':'3-line spot resolution','code_switching':True}, {}, [], False)
        candidate='\n'.join(ai['output'].strip().splitlines()[:3])
        result=candidate if len(candidate.splitlines())>=3 and 'provider is not configured' not in candidate.lower() else _simple_explain(transcript_context,target)
        provider=ai.get('provider','local') if result==candidate else 'deterministic-fallback'
    except Exception:
        result=_simple_explain(transcript_context,target); provider='deterministic-fallback'
    rid=insert_row(timeline_explanations, {'user_id':user_id,'media_id':media_id,'at_seconds':float(at_seconds),'context_text':transcript_context.strip(),'target_language':target,'result_text':result,'created_at':now()})
    return {'id':rid,'window_seconds':30,'at_seconds':float(at_seconds),'explanation':result,'target_language':target,'provider':provider}

def make_micro_pause(user_id, media_id, at_seconds, topic, context=''):
    topic=(topic or 'this topic').strip()[:255]
    q=f"Which statement best explains {topic}?"
    opts=[f"{topic} follows a clear cause-and-effect relationship.",f"{topic} is unrelated to the previous idea.",f"{topic} means memorizing without understanding.","None of the above"]
    rid=insert_row(micro_pauses, {'user_id':user_id,'media_id':media_id,'at_seconds':float(at_seconds),'topic':topic,'question':q,'options_json':json.dumps(opts,ensure_ascii=False),'status':'pending','created_at':now()})
    return {'id':rid,'pause_seconds':5,'question':q,'options':opts}

def wait_what(user_id, media_id, transcript, language='en', trigger='wait_what'):
    response=_simple_explain(transcript,_lang(transcript,language))
    rid=insert_row(voice_interactions, {'user_id':user_id,'media_id':media_id,'trigger':trigger,'transcript':transcript,'language':_lang(transcript,language),'response_text':response,'created_at':now()})
    return {'id':rid,'pause_playback':True,'replay_last_sentence':True,'response_text':response,'language':_lang(transcript,language)}

def adaptive_diagnostic(topic, seed_questions=None):
    qs=seed_questions or [
      {'q':f'What is the core definition of {topic}?','answer':'definition'},
      {'q':f'Which example correctly applies {topic}?','answer':'application'},
      {'q':f'Why does {topic} matter?','answer':'reason'},
      {'q':f'Solve a simple problem involving {topic}.','answer':'solve'},
      {'q':f'Explain {topic} in your own words.','answer':'explain'},
      {'q':f'Connect {topic} to a prerequisite concept.','answer':'connection'},
      {'q':f'Give a harder application of {topic}.','answer':'advanced'},
    ]
    return qs

def start_diagnostic(user_id, topic):
    qs=adaptive_diagnostic(topic); rid=insert_row(diagnostics, {'user_id':user_id,'topic':topic.strip(),'status':'active','questions_json':json.dumps(qs),'answers_json':'[]','next_index':0,'created_at':now()})
    return {'id':rid,'topic':topic,'question_number':1,'question':qs[0]['q'],'total_upper_bound':len(qs),'adaptive':True}

def answer_diagnostic(diag_id, user_id, correct):
    row=get_row(diagnostics,diag_id)
    if not row or row['user_id']!=user_id: raise ValueError('Diagnostic session not found.')
    if row['status']!='active': return {'status':'completed','score':row.get('score')}
    qs=json.loads(row['questions_json']); ans=json.loads(row['answers_json']); idx=int(row['next_index'])
    ans.append(bool(correct)); idx += 1
    # end early after 5 with 4+ correct; send remedial when weak
    if idx>=5 and sum(ans)>=4: status='completed'
    elif idx>=len(qs): status='completed'
    else: status='active'
    score=round(sum(ans)/len(ans)*100,2) if status=='completed' else None
    with engine.begin() as c: c.execute(update(diagnostics).where(diagnostics.c.id==diag_id).values(answers_json=json.dumps(ans),next_index=idx,status=status,score=score,completed_at=now() if status=='completed' else None))
    out={'status':status,'answered':idx,'correct':sum(ans),'score':score}
    if status=='active': out.update({'question_number':idx+1,'question':qs[idx]['q']})
    else: out['recommendation']='mastery-proceed' if score is not None and score>=80 else 'targeted-remedial-practice'
    return out

def build_mindmap(user_id, root_topic, concepts):
    nodes=[]
    for i,c in enumerate(concepts[:50]): nodes.append({'id':f'n{i}','label':str(c.get('label') if isinstance(c,dict) else c)[:120],'mastery':float(c.get('mastery',0)) if isinstance(c,dict) else 0})
    graph={'root':root_topic,'nodes':[{'id':'root','label':root_topic,'mastery':100}]+nodes,'edges':[{'source':'root','target':f'n{i}'} for i in range(len(nodes))]}
    with engine.begin() as conn:
        existing=conn.execute(select(mindmaps).where(mindmaps.c.user_id==user_id,mindmaps.c.root_topic==root_topic)).mappings().first()
        if existing:
            conn.execute(update(mindmaps).where(mindmaps.c.id==existing['id']).values(graph_json=json.dumps(graph,ensure_ascii=False),updated_at=now())); rid=existing['id']
        else: rid=int(conn.execute(insert(mindmaps).values(user_id=user_id,root_topic=root_topic,graph_json=json.dumps(graph,ensure_ascii=False),updated_at=now())).inserted_primary_key[0])
    return {'id':rid,**graph}

def make_cheat_sheet(user_id,title,content):
    sections={k:[] for k in ('formulas','dates','definitions','traps')}
    for line in content.splitlines():
        s=line.strip();
        if not s: continue
        low=s.lower()
        key='formulas' if any(x in s for x in ['=','→','⇒']) else ('dates' if re.search(r'\b(?:19|20)\d{2}\b',s) else ('definitions' if ':' in s else 'traps'))
        sections[key].append(s[:240])
    payload={'title':title,'sections':sections,'generated_at':now()}
    rid=insert_row(cheat_sheets,{'user_id':user_id,'title':title,'content_json':json.dumps(payload,ensure_ascii=False),'created_at':now()})
    return {'id':rid,**payload}

def start_radio(user_id, topic, cards):
    cards=cards[:100] or [{'question':f'What is {topic}?','answer':f'Explain the core idea of {topic}.'}]
    rid=insert_row(radio_sessions,{'user_id':user_id,'topic':topic,'cards_json':json.dumps(cards,ensure_ascii=False),'position':0,'active':True,'created_at':now()})
    return {'id':rid,'position':0,'card':cards[0],'screen_lock_ready':True,'voice_commands':['next','repeat']}

def radio_command(session_id,user_id,command):
    row=get_row(radio_sessions,session_id)
    if not row or row['user_id']!=user_id: raise ValueError('Radio session not found.')
    cards=json.loads(row['cards_json']); pos=int(row['position']); cmd=command.lower().strip()
    if cmd=='next': pos=min(len(cards)-1,pos+1)
    elif cmd=='repeat': pos=pos
    elif cmd in {'stop','exit'}:
        with engine.begin() as c:c.execute(update(radio_sessions).where(radio_sessions.c.id==session_id).values(active=False)); return {'active':False}
    with engine.begin() as c:c.execute(update(radio_sessions).where(radio_sessions.c.id==session_id).values(position=pos))
    return {'active':True,'position':pos,'card':cards[pos]}

def create_emergency_pod(user_id, chapter_id, topics):
    pack={'version':1,'chapter_id':chapter_id,'topics':topics[:3],'capabilities':['offline_text_explain','micro_recall','local_flashcards'],'generated_at':now()}
    expires=(datetime.now(timezone.utc)+timedelta(days=7)).isoformat()
    rid=insert_row(offline_pods,{'user_id':user_id,'chapter_id':chapter_id,'payload_json':json.dumps(pack,ensure_ascii=False),'expires_at':expires,'created_at':now()})
    return {'id':rid,'expires_at':expires,'pack':pack}

def low_bandwidth_events(events):
    for ev in events[:20]:
        payload=json.dumps(ev,ensure_ascii=False,separators=(',',':'))
        yield f'data:{payload}\n\n'


def render_cheat_sheet_pdf(sheet, output_dir=None):
    from reportlab.lib.pagesizes import A4
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.lib.units import mm
    root=Path(output_dir or os.getenv('LYCEUM_MEDIA_ROOT','/tmp/lyceum-media'))/'tier1_cheat_sheets'; root.mkdir(parents=True,exist_ok=True)
    path=root/f"cheat_{sheet['id']}.pdf"
    styles=getSampleStyleSheet(); doc=SimpleDocTemplate(str(path),pagesize=A4,leftMargin=14*mm,rightMargin=14*mm,topMargin=14*mm,bottomMargin=14*mm)
    story=[Paragraph(sheet['title'],styles['Title'])]
    for key in ('formulas','dates','definitions','traps'):
        story.append(Paragraph(key.title(),styles['Heading2']))
        for item in sheet['sections'][key]: story.append(Paragraph(str(item).replace('&','&amp;'),styles['BodyText']))
        story.append(Spacer(1,6))
    doc.build(story); return str(path)
