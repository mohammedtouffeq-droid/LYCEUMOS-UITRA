"""Small JSON-backed learner state for Level 3; Redis is optional through the API layer."""
from __future__ import annotations
from pathlib import Path
import json, os, threading
from .engine import PedagogyState

class LearnerStateStore:
    def __init__(self):
        p=Path(os.getenv("AI_PEDAGOGY_STATE_PATH","backend/.data/learner_pedagogy.json"))
        self.path=p if p.is_absolute() else Path(__file__).resolve().parents[3]/p
        self.lock=threading.RLock(); self.data={}; self._load()
    def _load(self):
        try:self.data=json.loads(self.path.read_text(encoding="utf-8"))
        except (FileNotFoundError, json.JSONDecodeError):self.data={}
    def get(self,user_id:str)->PedagogyState:
        with self.lock:
            raw=self.data.get(str(user_id),{})
            allowed={k:v for k,v in raw.items() if k in PedagogyState.__dataclass_fields__}
            return PedagogyState(**allowed)
    def save(self,user_id:str,state:PedagogyState):
        with self.lock:
            self.data[str(user_id)] = {k:getattr(state,k) for k in PedagogyState.__dataclass_fields__}
            self.path.parent.mkdir(parents=True,exist_ok=True)
            self.path.write_text(json.dumps(self.data,ensure_ascii=False,indent=2),encoding="utf-8")
STORE=LearnerStateStore()
