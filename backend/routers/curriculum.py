from fastapi import APIRouter,HTTPException
from fastapi.responses import PlainTextResponse,Response
from curriculum_engine import list_packs,get_pack,search,all_topics,topic_assets
router=APIRouter(prefix='/api/curriculum',tags=['curriculum'])
@router.get('/packs')
def packs(): return {'version':'2026.08.1','packs':list_packs()}
@router.get('/packs/{pack_id}')
def pack(pack_id:str):
 p=get_pack(pack_id)
 if not p: raise HTTPException(404,'Curriculum pack not found')
 return p
@router.get('/packs/{pack_id}/topics')
def topics(pack_id:str):
 if not get_pack(pack_id): raise HTTPException(404,'Curriculum pack not found')
 return {'pack_id':pack_id,'topics':all_topics(pack_id)}
@router.get('/packs/{pack_id}/assets')
def assets(pack_id:str):
 if not get_pack(pack_id): raise HTTPException(404,'Curriculum pack not found')
 return {'pack_id':pack_id,'assets':topic_assets(pack_id)}
@router.get('/packs/{pack_id}/search')
def pack_search(pack_id:str,q:str=''):
 if not get_pack(pack_id): raise HTTPException(404,'Curriculum pack not found')
 return {'pack_id':pack_id,'results':search(pack_id,q)}
@router.get('/packs/{pack_id}/topics/{topic_slug}/notes.md',response_class=PlainTextResponse)
def notes(pack_id:str,topic_slug:str):
 for a in topic_assets(pack_id):
  if a['id'].endswith(':'+topic_slug):
   return f"# {a['topic']}\n\n## Lesson outline\n"+'\n'.join('- '+x for x in a['lesson']['outline'])+f"\n\n## Practice\n"+'\n'.join('- '+x for x in a['practice'])+f"\n\n## Worked method\n{a['solved_example']}\n"
 raise HTTPException(404,'Topic not found')

@router.get('/packs/{pack_id}/topics/{topic_slug}/notes.pdf')
def notes_pdf(pack_id:str,topic_slug:str):
 from reportlab.lib.pagesizes import A4
 from reportlab.pdfgen import canvas
 import io
 for a in topic_assets(pack_id):
  if a['id'].endswith(':'+topic_slug):
   b=io.BytesIO(); c=canvas.Canvas(b,pagesize=A4); w,h=A4; y=h-50
   lines=[a['topic'],'','Lesson outline:']+['- '+x for x in a['lesson']['outline']]+['','Practice:']+['- '+x for x in a['practice']]+['','Worked method:',a['solved_example']]
   for line in lines:
    for chunk in [line[i:i+100] for i in range(0,len(line),100)] or ['']:
     if y<50: c.showPage(); y=h-50
     c.drawString(45,y,chunk); y-=15
   c.save(); return Response(b.getvalue(),media_type='application/pdf',headers={'Content-Disposition':f'attachment; filename="{topic_slug}.pdf"'})
 raise HTTPException(404,'Topic not found')
