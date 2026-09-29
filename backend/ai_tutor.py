"""Provider-backed AI tutor with a deterministic offline study fallback.
Real AI requires an API provider key; the fallback never pretends to be an LLM.
"""
import os, logging, requests
logger=logging.getLogger('educore')
LEVEL_INSTRUCTIONS={
'basic':'Use very simple words, short sentences and one analogy.',
'intermediate':'Teach like a good school teacher and define advanced terms.',
'advanced':'Give exam-level detail, working, edge cases and related concepts.'}

def _offline_reply(student_message:str)->str:
    text=student_message.strip()
    if not text: return 'Please type a study question.'
    return ("Offline Tutor mode: I can help you break this into steps, but a local language model is not configured. "
            "For a full AI explanation, configure an AI provider in the backend. Your question was: " + text[:800])

def get_tutor_reply(history:list,student_message:str,explain_level:str='intermediate')->str:
    provider=os.getenv('AI_PROVIDER','').lower(); key=(os.getenv('ANTHROPIC_API_KEY','') if provider in ('','anthropic') else os.getenv('OPENAI_API_KEY','') if provider=='openai' else os.getenv('GEMINI_API_KEY','') if provider=='gemini' else '')
    if not key: return _offline_reply(student_message)
    if provider in ('','anthropic'):
      payload={'model':os.getenv('ANTHROPIC_MODEL','claude-sonnet-4-6'),'max_tokens':1200,'system':f'You are EduCore personal tutor. {LEVEL_INSTRUCTIONS.get(explain_level,LEVEL_INSTRUCTIONS["intermediate"])} Solve study questions step by step and stay focused on education.','messages':list(history)+[{'role':'user','content':student_message}]}
      headers={'x-api-key':key,'anthropic-version':'2023-06-01','content-type':'application/json'}; url='https://api.anthropic.com/v1/messages'
      try:
       r=requests.post(url,json=payload,headers=headers,timeout=45); r.raise_for_status(); d=r.json(); return '\n'.join(x.get('text','') for x in d.get('content',[]) if x.get('type')=='text').strip() or _offline_reply(student_message)
      except Exception: logger.exception('Anthropic tutor failure')
    elif provider=='openai':
      payload={'model':os.getenv('OPENAI_MODEL','gpt-4.1-mini'),'messages':[{'role':'system','content':f'You are EduCore personal tutor. {LEVEL_INSTRUCTIONS.get(explain_level,LEVEL_INSTRUCTIONS["intermediate"])}'}]+list(history)+[{'role':'user','content':student_message}],'max_tokens':1200}
      try:
       r=requests.post('https://api.openai.com/v1/chat/completions',json=payload,headers={'Authorization':'Bearer '+key,'Content-Type':'application/json'},timeout=45); r.raise_for_status(); return r.json()['choices'][0]['message']['content']
      except Exception: logger.exception('OpenAI tutor failure')

    elif provider=='gemini':
      payload={'contents':[{'role':'user','parts':[{'text':student_message}]}],'systemInstruction':{'parts':[{'text':f'You are EduCore personal tutor. {LEVEL_INSTRUCTIONS.get(explain_level,LEVEL_INSTRUCTIONS["intermediate"])}'}]},'generationConfig':{'maxOutputTokens':1200}}
      try:
       r=requests.post(f'https://generativelanguage.googleapis.com/v1beta/models/{os.getenv("GEMINI_MODEL", os.getenv("AI_MODEL","gemini-3.5-flash-lite"))}:generateContent',params={'key':key},json=payload,timeout=45); r.raise_for_status(); d=r.json(); return ''.join(p.get('text','') for p in (d.get('candidates') or [{}])[0].get('content',{}).get('parts',[])).strip() or _offline_reply(student_message)
      except Exception: logger.exception('Gemini tutor failure')
    return 'The configured AI provider is unavailable right now. Please retry later.'
