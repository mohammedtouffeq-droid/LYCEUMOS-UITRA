from __future__ import annotations
import json, re
from typing import Any, Dict, Optional
from database import engine
from database.core import select, insert, update
from database.tier56 import contextual_audio_sessions, contextual_audio_events, tier56_now
from services.multilingual_level8 import normalize_language, generate_with_provider, build_learning_context, verify_response

TECH_TERMS = [
    'momentum','integration','differentiation','derivative','photosynthesis','mitochondria','velocity','acceleration',
    'force','friction','vector','scalar','probability','thermodynamics','algorithm','variable','function','DNA','RNA',
    'Newton\'s laws','Ohm\'s law','SQL','API','HTTP','JSON','React','Next.js'
]

def _terms(text: str) -> list[str]:
    src=text or ''
    found=[]
    for term in TECH_TERMS:
        m=re.search(re.escape(term), src, flags=re.I)
        if m: found.append(m.group(0))
    return found

def _fallback_overlay(source: str, target: str, region: str, terms: list[str], style: str) -> tuple[str, str]:
    clean=re.sub(r'\s+',' ',source).strip()
    preserved=', '.join(terms)
    if target=='hi':
        overlay=f"{clean} — simple Hinglish: is idea ko easy steps mein samjho; main technical term(s) {'preserve karo' if preserved else 'clear rakho'} aur example se connect karo."
        analogy='Cricket ya daily-life analogy tabhi use karo jab concept ko genuinely clearer banaye.'
    elif target=='ur':
        overlay=f"{clean} — simple Urdu/Hinglish: is concept ko asaan steps mein samjhein aur example se verify karein."
        analogy='Daily-life analogy sirf clarity improve karne par use karein.'
    else:
        overlay=f"{clean} — simplified explanation: identify the key idea, connect it to the previous step, and verify it with an example."
        analogy='Use a local analogy only when it adds genuine clarity.'
    return overlay[:4000], analogy[:1000]

def start_session(user_id: str, media_id: str, target_language: str='en', locale: str|None=None, region: str='india', style: str='natural-code-switching', title: str|None=None) -> dict:
    media_id=(media_id or '').strip()[:255]
    if not media_id: raise ValueError('media_id is required')
    target=normalize_language(target_language)
    now=tier56_now()
    with engine.begin() as c:
        r=c.execute(insert(contextual_audio_sessions).values(user_id=user_id,media_id=media_id,target_language=target,locale=(locale or '')[:32],region=(region or 'india')[:64],style=(style or 'natural-code-switching')[:64],source_title=(title or '')[:255],created_at=now,updated_at=now,status='active'))
        sid=int(r.inserted_primary_key[0])
    return {'id':sid,'media_id':media_id,'target_language':target,'locale':locale,'region':region,'style':style,'status':'active'}

def _get_session(user_id: str, session_id: int) -> dict:
    with engine.connect() as c:
        row=c.execute(select(contextual_audio_sessions).where(contextual_audio_sessions.c.id==session_id, contextual_audio_sessions.c.user_id==user_id)).mappings().first()
    if not row: raise ValueError('Contextual audio session not found')
    return dict(row)

def render_overlay(user_id: str, session_id: int, at_seconds: float, source_text: str, graph_context: Optional[dict]=None, profile: Optional[dict]=None) -> dict:
    if at_seconds < 0: raise ValueError('Timestamp cannot be negative')
    source_text=(source_text or '').strip()
    if not source_text or len(source_text)>12000: raise ValueError('source_text must be between 1 and 12,000 characters')
    session=_get_session(user_id,session_id)
    target=normalize_language(session['target_language'])
    terms=_terms(source_text)
    profile=profile or {'language':target,'medium':'english-medium','style':session['style'],'region':session['region'],'code_switching':True}
    context=build_learning_context(profile, graph_context or {})
    prompt=(
        'Create ONE concise educational subtitle overlay for a live lecture.\n'
        f'Target language: {target}\nRegion: {session["region"]}\nStyle: {session["style"]}\n'
        'Rules: preserve technical terms, formulas, code and units exactly; do not invent facts; natural code-switching is allowed; '
        'a local analogy is optional and must improve clarity. Return JSON: {"overlay":"...","analogy":"..."}.\n'
        f'Technical terms detected: {json.dumps(terms, ensure_ascii=False)}\n'
        f'Context: {json.dumps(context, ensure_ascii=False)[:5000]}\nSource: {source_text}'
    )
    provider='deterministic-fallback'
    overlay, analogy=_fallback_overlay(source_text,target,session['region'],terms,session['style'])
    try:
        result=generate_with_provider(prompt)
        raw=result.text.strip()
        raw=re.sub(r'^```(?:json)?\s*|\s*```$','',raw,flags=re.I|re.S)
        obj=json.loads(raw)
        if isinstance(obj,dict) and obj.get('overlay'):
            overlay=str(obj['overlay'])[:4000]
            analogy=str(obj.get('analogy') or '')[:1000]
            provider=result.provider
    except Exception:
        pass
    verification=verify_response(source_text,overlay,target,'teaching',False)
    if terms and not all(t.lower() in overlay.lower() for t in terms):
        # Verification flag remains visible; do not silently mutate provider output.
        verification['passed']=False
        verification.setdefault('issues',[]).append('technical_term_preservation_failed')
    with engine.begin() as c:
        r=c.execute(insert(contextual_audio_events).values(session_id=session_id,user_id=user_id,at_seconds=float(at_seconds),source_text=source_text,overlay_text=overlay,technical_terms_json=json.dumps(terms,ensure_ascii=False),local_analogy=analogy,provider=provider,verification_json=json.dumps(verification,ensure_ascii=False),created_at=tier56_now()))
        eid=int(r.inserted_primary_key[0])
        c.execute(update(contextual_audio_sessions).where(contextual_audio_sessions.c.id==session_id).values(updated_at=tier56_now()))
    return {'id':eid,'session_id':session_id,'at_seconds':float(at_seconds),'target_language':target,'overlay':overlay,'local_analogy':analogy,'technical_terms':terms,'provider':provider,'verification':verification}

def list_events(user_id: str, session_id: int, limit: int=100) -> dict:
    _get_session(user_id,session_id)
    with engine.connect() as c:
        rows=c.execute(select(contextual_audio_events).where(contextual_audio_events.c.session_id==session_id, contextual_audio_events.c.user_id==user_id).order_by(contextual_audio_events.c.at_seconds.asc()).limit(max(1,min(int(limit),200)))).mappings().all()
    return {'session_id':session_id,'events':[{'id':r['id'],'at_seconds':r['at_seconds'],'source_text':r['source_text'],'overlay':r['overlay_text'],'technical_terms':json.loads(r['technical_terms_json'] or '[]'),'local_analogy':r['local_analogy'],'provider':r['provider'],'verification':json.loads(r['verification_json'] or '{}')} for r in rows]}
