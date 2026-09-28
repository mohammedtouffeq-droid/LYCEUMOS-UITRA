from fastapi import APIRouter
from i18n import get
router=APIRouter(prefix='/api/i18n',tags=['localization'])
@router.get('/{lang}')
def translations(lang:str): return {'language':lang,'strings':get(lang)}
