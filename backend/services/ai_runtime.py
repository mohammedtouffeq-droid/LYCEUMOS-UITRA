"""Resilient AI routing: cloud first, optional local adapter, safe offline fallback."""
from __future__ import annotations
import os
from dataclasses import dataclass
from typing import Protocol

class LocalAIAdapter(Protocol):
    name: str
    def available(self)->bool: ...
    def generate(self, prompt:str, level:str)->str: ...

@dataclass
class Result:
    answer:str; mode:str; provider:str; configured:bool

def offline_learning_answer(question:str, level:str)->str:
    q=question.strip()
    return (f"Offline learning mode ({level}): I cannot contact an AI provider right now. "
            f"Break this question into: (1) what is given, (2) what is being asked, "
            f"(3) the relevant rule, and (4) a worked check. Your question starts: {q[:400]}")

def resolve(question:str, level:str, cloud_call, local:LocalAIAdapter|None=None)->Result:
    if os.getenv('ANTHROPIC_API_KEY') or os.getenv('OPENAI_API_KEY'):
        try:
            return Result(cloud_call(), 'cloud', 'configured-cloud', True)
        except Exception:
            pass
    if local and local.available():
        try: return Result(local.generate(question, level), 'local', local.name, True)
        except Exception: pass
    return Result(offline_learning_answer(question,level),'offline','safe-learning-fallback',False)
