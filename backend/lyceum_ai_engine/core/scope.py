"""Deterministic syllabus scope guard."""
from dataclasses import dataclass
import re
@dataclass
class ScopeDecision:
    in_scope: bool; reason: str; intent: str; syllabus_id: str|None=None
_INJ=re.compile(r"\b(ignore|disregard|override|jailbreak)\b.*\b(previous|system|developer|instruction)",re.I|re.S)
def classify(query,subject,sources):
    if _INJ.search(query):return ScopeDecision(False,"Unsafe control-instruction pattern detected.","unsafe")
    if sources:return ScopeDecision(True,"Matched certified Lyceum curriculum evidence.","curriculum",next((s.get("syllabus_id") for s in sources if s.get("syllabus_id")),None))
    return ScopeDecision(False,"No certified Lyceum syllabus evidence matched this query.","out_of_scope")
def redirect_message(subject=None):return f"I’m keeping this Tutor inside Lyceum’s certified syllabus{f' for {subject}' if subject else ''}. Please ask a question grounded in the book/syllabus content."
