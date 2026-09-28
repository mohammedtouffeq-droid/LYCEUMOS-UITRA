"""Level 3 pedagogy director: adaptive, Socratic, first-principles teaching."""
from __future__ import annotations
from dataclasses import dataclass, asdict
import re

@dataclass
class PedagogyState:
    hint_level: int = 1
    confusion: float = 0.0
    mastery: float = 0.5
    difficulty: float = 0.5
    micro_concept: str = ""
    persona: str = "friendly_mentor"
    emotion: str = "neutral"
    require_step_check: bool = False
    recent_topics: list[str] = None

@dataclass
class ErrorDiagnosis:
    category: str
    confidence: float
    evidence: str
    likely_root: str | None = None

INSTRUCTION_PATTERNS = re.compile(r"(?:why|how|what|explain|show|derive|prove|calculate|solve)\b", re.I)
CALC_PATTERNS = re.compile(r"(?:arithmetic|sign|decimal|carry|borrow|calculation|computed|=)\b", re.I)
MISREAD_PATTERNS = re.compile(r"(?:misread|read it wrong|thought it said|copied|question said)", re.I)
CONCEPT_PATTERNS = re.compile(r"(?:because|therefore|definition|meaning|concept|why.*work|formula.*mean)", re.I)
FRUSTRATION = re.compile(r"(?:ugh|argh|confused|don't get|dont get|not understanding|stupid|hard|annoying|frustrat|give up|😠|😤|😭)", re.I)

PERSONAS = {
    "strict_exam_master": "Be rigorous, exam-focused, concise, mark common traps, and demand step verification.",
    "friendly_mentor": "Be warm, encouraging, concrete, and never shame mistakes.",
    "socratic_philosopher": "Prefer probing questions, counterexamples, and reasoning over exposition.",
}

def detect_emotion(text: str) -> tuple[str, float]:
    if FRUSTRATION.search(text or ""):
        return "frustrated", 0.85
    low=(text or "").lower()
    if any(x in low for x in ("i'm stuck", "im stuck", "help me")):
        return "uncertain", 0.65
    if any(x in low for x in ("i understand", "got it", "makes sense")):
        return "confident", 0.65
    return "neutral", 0.5

def diagnose_error(student_answer: str, expected: str | None = None, question: str = "") -> ErrorDiagnosis:
    text = (student_answer or "").strip()
    if not text:
        return ErrorDiagnosis("no_attempt", 0.99, "No student answer was provided.")
    if MISREAD_PATTERNS.search(text):
        return ErrorDiagnosis("misread_question", 0.92, "Student indicates the prompt was interpreted/copied incorrectly.")
    if expected and text.replace(" ", "") == expected.replace(" ", ""):
        return ErrorDiagnosis("correct", 0.99, "Student answer matches the expected answer.")
    if CALC_PATTERNS.search(text) and re.search(r"\d", text):
        return ErrorDiagnosis("calculation_mistake", 0.66, "Numeric/operator language suggests an arithmetic or algebraic execution error.")
    if CONCEPT_PATTERNS.search(text) or any(x in text.lower() for x in ("because", "means", "is when")):
        return ErrorDiagnosis("conceptual_flaw", 0.72, "The response appears to contain a rule/definition misunderstanding.")
    return ErrorDiagnosis("needs_probe", 0.55, "More evidence is needed; ask a discriminating counter-question.")

def next_hint(level: int, *, reveal: bool = False) -> dict:
    level = max(1, min(3, int(level)))
    if level == 1:
        return {"level":1,"type":"nudge","instruction":"Give one small directional question; do not reveal the method."}
    if level == 2:
        return {"level":2,"type":"formula_or_rule","instruction":"Reveal the governing formula/rule and identify its symbols, but let the student substitute."}
    return {"level":3,"type":"partial_solution","instruction":"Reveal the next valid step only; stop before the final answer unless explicitly requested."}

def update_state(state: PedagogyState, *, correct: bool | None = None, confused: bool = False, error_category: str | None = None, topic: str | None = None) -> PedagogyState:
    if state.recent_topics is None:
        state.recent_topics=[]
    if topic:
        state.recent_topics=[topic]+[x for x in state.recent_topics if x!=topic]
        state.recent_topics=state.recent_topics[:12]
    if correct is True:
        state.mastery = min(1.0, state.mastery + 0.08)
        state.confusion = max(0.0, state.confusion - 0.12)
        state.hint_level = 1
        state.difficulty = min(1.0, state.difficulty + 0.05)
    elif correct is False:
        state.mastery = max(0.0, state.mastery - 0.05)
        state.confusion = min(1.0, state.confusion + 0.12)
        state.hint_level = min(3, state.hint_level + 1)
        state.difficulty = max(0.15, state.difficulty - 0.06)
    if confused:
        state.confusion = min(1.0, state.confusion + 0.14)
        state.difficulty = max(0.10, state.difficulty - 0.08)
    state.require_step_check = state.confusion > 0.45 or state.persona == "strict_exam_master"
    if getattr(state, "emotion", "") == "frustrated":
        state.difficulty = max(0.10, state.difficulty - 0.10)
        state.require_step_check = True
    return state

def feynman_prompt(topic: str) -> str:
    return f"Teach me {topic} as if I were a 10-year-old. Use your own words, one simple example, and one thing that would prove you understand it."

def build_directive(state: Any, topic: str = "") -> str:
    persona = PERSONAS.get(getattr(state, "persona", "friendly_mentor"), PERSONAS["friendly_mentor"])
    emotion_rule = "Student sounds frustrated: use micro-steps, simpler vocabulary, reassurance, and one question at a time." if getattr(state, "emotion", "") == "frustrated" else "Keep cognitive load low: teach one micro-concept before adding another."
    hint = next_hint(getattr(state, "hint_level", 0))
    diff = getattr(state, 'difficulty', 0.5)
    mast = getattr(state, 'mastery', 0.5)
    conf = getattr(state, 'confusion', 0.0)
    return "\n".join([
        "LEVEL 3 PEDAGOGY DIRECTIVE",
        persona,
        emotion_rule,
        "Use first-principles decomposition: identify what must be true before naming advanced shortcuts.",
        "Prefer a counter-question before a direct answer. Never withhold safety-critical or explicitly requested factual corrections.",
        f"Current difficulty: {diff:.2f}; mastery estimate: {mast:.2f}; confusion: {conf:.2f}.",
        f"Current hint policy: {hint['instruction']}",
        "When teaching an abstract idea, provide BOTH a real-world analogy and a technical/code analogy when useful.",
        "After teaching a micro-concept, give a one-minute active-recall check.",
        "Offer a counter-example or edge case after the learner demonstrates the core rule.",
        "If the learner gives a wrong answer, diagnose it as calculation_mistake, conceptual_flaw, misread_question, or needs_probe before escalating help.",
        "For multi-step problems, ask for/verify the next step before revealing later steps.",
        "Do not dump a full chapter when one root misconception can explain the doubt.",
        f"Micro-concept focus: {topic or 'derive from the curriculum evidence and student response.'}",
    ])

def to_dict(state: PedagogyState) -> dict:
    return asdict(state)
