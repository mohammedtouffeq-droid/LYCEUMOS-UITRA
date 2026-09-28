"""Lyceum Tutor Brain: pedagogy + memory + retrieval + local model."""
from __future__ import annotations
from typing import Any, Iterable
from services.local_ai_runtime import text_chat
from services.rag_engine import search

LEVELS={
 "basic":"Use very simple language, short sentences, and one concrete example.",
 "intermediate":"Teach like an excellent school teacher. Define important terms and connect ideas.",
 "advanced":"Give exam-level rigor, edge cases, checks, and related concepts.",
}

SYSTEM = """You are Lyceum AI Tutor, a patient international teacher.
Goals: teach understanding, not just answer dumping; use the student's requested language when clear;
use Socratic questions when productive; show safe step-by-step reasoning without exposing hidden chain-of-thought;
be honest about uncertainty; never fabricate textbook facts; distinguish source-grounded facts from general explanation.
For academic work, present: concept -> guided step -> check -> concise takeaway.
For code, prefer runnable examples and explain why they work.
For math/science, verify calculations and units before concluding.
"""

def answer(question: str, *, history: list[dict[str,Any]]|None=None, level: str="intermediate", subject: str|None=None) -> dict[str,Any]:
    sources=[]
    try:
        sources=search(question,limit=5,subject=subject)
    except Exception:
        sources=[]
    context="\n\n".join(f"[{i+1}] {s.get('title','Source')}: {s.get('chunk','')}" for i,s in enumerate(sources))
    system=SYSTEM+"\nLevel: "+LEVELS.get(level,LEVELS["intermediate"])
    if context:
        system += "\n\nCURRICULUM SOURCES (use as primary factual grounding when relevant):\n"+context
    messages=(history or [])[-16:]+[{"role":"user","content":question}]
    result=text_chat(messages,system=system,max_tokens=1800,temperature=0.2)
    return {"answer":result,"grounded":bool(sources),"sources":[{"title":s.get("title"),"source":s.get("source"),"score":s.get("score")} for s in sources],"mode":"self-hosted"}

def stream(question: str, *, history:list[dict[str,Any]]|None=None, level:str="intermediate", subject:str|None=None) -> tuple[Iterable[str], list[dict[str,Any]]]:
    sources=[]
    try: sources=search(question,limit=5,subject=subject)
    except Exception: sources=[]
    context="\n\n".join(f"[{i+1}] {s.get('title','Source')}: {s.get('chunk','')}" for i,s in enumerate(sources))
    system=SYSTEM+"\nLevel: "+LEVELS.get(level,LEVELS["intermediate"])
    if context: system += "\n\nCURRICULUM SOURCES:\n"+context
    messages=(history or [])[-16:]+[{"role":"user","content":question}]
    return text_chat(messages,system=system,stream=True,max_tokens=1800,temperature=0.2), sources
