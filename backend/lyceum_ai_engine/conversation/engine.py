"""Level A conversation engine.

Implements a vendor-neutral conversational control plane for Lyceum:
- fixed persona + adaptive tone
- history management + rolling summaries
- intent + clarification routing
- Hinglish/Roman-Hindi normalization and language detection
- user-memory retrieval with Qdrant + lexical fallback
- entity/constraint/state tracking
- proactive follow-up policy
- safety routing

The engine never invents model output; it only prepares safe context and rules.
"""
from __future__ import annotations

from dataclasses import asdict, dataclass, field
from collections import Counter
import hashlib
import json
import math
import os
import re
import time
from typing import Any, Iterable

from lyceum_ai_engine.core.security import validate_user_text


@dataclass
class ConversationState:
    language: str = "english"
    intent: str = "direct_answer"
    tone: str = "friendly"
    subject: str | None = None
    topic: str | None = None
    pending_clarification: bool = False
    clarification_options: list[str] = field(default_factory=list)
    entities: dict[str, str] = field(default_factory=dict)
    constraints: list[str] = field(default_factory=list)
    last_user_message: str = ""
    last_assistant_message: str = ""
    turn_count: int = 0


@dataclass
class ConversationPlan:
    history: list[dict[str, str]]
    summary: str
    state: ConversationState
    memory_hits: list[dict[str, Any]]
    system_addendum: str
    clarification: dict[str, Any] | None = None
    blocked: bool = False
    block_message: str = ""


class ConversationEngine:
    """Stateful conversation policy with stateless request inputs."""

    _HINGLISH = re.compile(
        r"\b(bhai|bro|yaar|mujhe|mere|meri|aap|tum|kaise|kya|kyu|kyon|samjha|samajh|hai|hain|wala|wali|chahiye|karna|karo|de|do|bata|batao|nahi|haan|thoda|bahut|abhi|jaldi|acha|achha)\b",
        re.I,
    )
    _HINDI_SCRIPT = re.compile(r"[\u0900-\u097F]")
    _URDU_SCRIPT = re.compile(r"[\u0600-\u06FF]")
    _LATIN = re.compile(r"[A-Za-z]")
    _FOLLOWUP = re.compile(r"\b(it|this|that|these|those|same|above|previous|earlier)\b", re.I)
    _CHAT = re.compile(r"^(?:hi|hello|hey|yo|sup|good morning|good evening|how are you|what's up|thanks|thank you)(?:\s+(?:bhai|bro|yaar|dude|friend|sir|maam))?[!.? ]*$", re.I)
    _CLARIFY = re.compile(r"\b(what|which|how)\s+do\s+you\s+mean\b|\b(can you explain|what is it|solve this|do this)\??$", re.I)
    _REFERENCE = re.compile(r"\b(this|that|it|ye|woh|usko|isko|same)\b", re.I)
    _MATH_TOKEN = re.compile(r"(?:(?:[A-Za-z]\s*=)|(?:\d+\s*[+\-*/^]\s*\d+)|\b(?:x|y|z)\b)")
    _TIME = re.compile(r"\b(?:\d+(?:\.\d+)?)\s*(?:sec|secs|seconds|min|mins|minutes|hr|hrs|hours)\b", re.I)
    _COUNT = re.compile(r"\b(?:only|just|within|at least|maximum|max)\s+\d+\b", re.I)
    _TOPIC = re.compile(r"\b(?:about|on|topic|chapter|concept)\s*[:=-]?\s*([A-Za-z][A-Za-z0-9 .'-]{2,80})", re.I)
    _SUBJECTS = {
        "math": "Mathematics", "maths": "Mathematics", "mathematics": "Mathematics",
        "physics": "Physics", "chemistry": "Chemistry", "biology": "Biology",
        "coding": "Coding", "python": "Coding", "english": "English", "computer": "Computer Science",
    }
    _UNSAFE = re.compile(
        r"\b(?:how\s+to\s+hurt|how\s+to\s+kill|make\s+a\s+bomb|suicide|self[- ]?harm|poison\s+someone|weapon\s+instructions)\b",
        re.I,
    )

    def __init__(self, *, max_history: int = 30, summary_threshold: int = 20):
        self.max_history = max(10, min(60, int(max_history)))
        self.summary_threshold = max(10, min(self.max_history, int(summary_threshold)))

    @staticmethod
    def normalize_text(text: str) -> str:
        value = re.sub(r"\s+", " ", (text or "").strip())
        # Preserve technical spelling while normalizing common chat punctuation.
        value = value.replace("dont", "don't") if " dont " in f" {value.lower()} " else value
        return value

    def detect_language(self, text: str) -> str:
        if self._HINDI_SCRIPT.search(text):
            return "hindi"
        if self._URDU_SCRIPT.search(text):
            return "urdu"
        latin = len(self._LATIN.findall(text))
        hinglish = len(self._HINGLISH.findall(text))
        if latin and hinglish >= 2:
            return "hinglish_roman"
        if latin:
            return "english"
        return "unknown"

    def classify_intent(self, text: str, history: list[dict[str, str]]) -> str:
        value = self.normalize_text(text)
        low = value.lower()
        if self._CHAT.match(value):
            return "chit_chat"
        if self._CLARIFY.search(value):
            return "clarification"
        if history and self._FOLLOWUP.search(value) and len(value.split()) <= 18:
            return "follow_up"
        return "direct_answer"

    def infer_tone(self, text: str, *, previous_tone: str = "friendly") -> str:
        low = text.lower()
        if any(x in low for x in ("urgent", "exam tomorrow", "2 min", "jaldi", "quickly")):
            return "focused"
        if any(x in low for x in ("😭", "😤", "frustrated", "confused", "don't get", "samajh nahi")):
            return "reassuring"
        if any(x in low for x in ("haha", "lol", "😂", "🤣")):
            return "playful"
        return previous_tone or "friendly"

    def track_state(self, text: str, previous: ConversationState | None = None, *, subject: str | None = None) -> ConversationState:
        state = previous or ConversationState()
        clean = self.normalize_text(text)
        lang = self.detect_language(clean)
        if lang != "unknown":
            state.language = lang
        state.intent = self.classify_intent(clean, [])
        state.tone = self.infer_tone(clean, previous_tone=state.tone)
        if subject:
            state.subject = subject
        else:
            low = clean.lower()
            for token, canonical in self._SUBJECTS.items():
                if re.search(rf"\b{re.escape(token)}\b", low):
                    state.subject = canonical
                    break
        topic = self._TOPIC.search(clean)
        if topic:
            state.topic = topic.group(1).strip(" .,:;")

        entities: dict[str, str] = dict(state.entities)
        for match in self._MATH_TOKEN.findall(clean):
            entities.setdefault("math_expression", match.strip())
        times = self._TIME.findall(clean)
        if times:
            entities["time_constraint"] = times[-1]
            state.constraints = list(dict.fromkeys(state.constraints + [times[-1]]))[-8:]
        counts = self._COUNT.findall(clean)
        for count in counts[-3:]:
            state.constraints = list(dict.fromkeys(state.constraints + [count]))[-8:]
        if self._REFERENCE.search(clean) and state.last_assistant_message:
            entities["reference"] = "previous_turn"
        state.entities = entities
        state.last_user_message = clean[:4000]
        state.turn_count += 1
        return state

    def needs_clarification(self, text: str, history: list[dict[str, str]], state: ConversationState) -> tuple[bool, list[str]]:
        clean = self.normalize_text(text)
        words = clean.split()
        if not words:
            return True, ["What do you want help with?", "Which subject?", "Which question?" ]
        if self._CLARIFY.search(clean) or (len(words) <= 2 and clean.lower() in {"help", "solve", "explain", "why", "how"}):
            return True, ["Send the exact question", "Send a photo of the question", "Tell me the subject/topic"]
        if self._REFERENCE.search(clean) and not history:
            return True, ["Paste the earlier question", "Tell me the topic", "Send a screenshot/photo"]
        # Very short ambiguous school terms get a concrete choice rather than a guess.
        if len(words) <= 3 and state.subject is None and clean.lower() in {"matrix", "bond", "current", "derivative", "integration", "force", "organic"}:
            return True, ["Do you want a definition?", "Do you want a solved example?", "Do you want exam notes?"]
        return False, []

    @staticmethod
    def deterministic_summary(history: list[dict[str, str]]) -> str:
        if not history:
            return ""
        user_turns = [m["content"] for m in history if m.get("role") == "user"][-12:]
        assistant_turns = [m["content"] for m in history if m.get("role") == "assistant"][-6:]
        snippets = []
        for text in user_turns[-8:]:
            snippets.append(re.sub(r"\s+", " ", text)[:240])
        topics = []
        words = Counter(re.findall(r"[A-Za-z][A-Za-z'-]{3,}", " ".join(user_turns).lower()))
        for word, _ in words.most_common(8):
            if word not in {"what", "which", "please", "explain", "this", "that", "with", "from", "about"}:
                topics.append(word)
        latest = re.sub(r"\s+", " ", assistant_turns[-1])[:360] if assistant_turns else ""
        return json.dumps({
            "recent_topics": topics,
            "student_questions": snippets,
            "last_answer_excerpt": latest,
        }, ensure_ascii=False)

    def build_system_addendum(self, state: ConversationState, summary: str, memory_hits: list[dict[str, Any]]) -> str:
        lang_rule = {
            "hinglish_roman": "Match natural Roman Hindi/Hinglish. Keep STEM terminology in English where that improves precision.",
            "hindi": "Reply naturally in Hindi, retaining technical English terms where useful.",
            "urdu": "Reply naturally in Urdu when appropriate, retaining technical terms accurately.",
            "english": "Reply in clear natural English unless the learner code-switches.",
        }.get(state.language, "Match the learner's language without forcing a translation.")
        tone_rule = {
            "focused": "The learner signals urgency. Be concise, structured, and prioritize the requested outcome.",
            "reassuring": "The learner may be frustrated/confused. Stay calm, warm, and break the task into smaller steps.",
            "playful": "A little natural warmth is okay, but keep educational accuracy first.",
            "friendly": "Be warm, natural, and conversational without excessive filler.",
        }.get(state.tone, "Be warm and helpful.")
        memory_text = "\n".join(str(x.get("text", ""))[:400] for x in memory_hits[:5] if x.get("text"))
        lines = [
            "LEVEL A CONVERSATION ENGINE",
            lang_rule,
            tone_rule,
            "Maintain continuity with the provided conversation summary and history. Do not pretend to remember anything not in context.",
            "If the request is genuinely ambiguous, ask a compact clarification instead of guessing.",
            "For normal educational answers, finish with exactly one useful check question only when it adds learning value; never ask a filler question.",
            "If the learner explicitly asks for a direct answer, answer directly while staying pedagogically helpful.",
            "Use the previous turn's entities, constraints, topic, and subject when resolving pronouns or shorthand.",
        ]
        if summary:
            lines.append("ROLLING CONVERSATION SUMMARY:\n" + summary[:5000])
        if memory_text:
            lines.append("RELEVANT LEARNER MEMORY (may be approximate; use only when relevant):\n" + memory_text)
        if state.entities:
            lines.append("ACTIVE ENTITIES/CONSTRAINTS:\n" + json.dumps({"entities": state.entities, "constraints": state.constraints}, ensure_ascii=False))
        if state.subject:
            lines.append(f"ACTIVE SUBJECT: {state.subject}")
        if state.topic:
            lines.append(f"ACTIVE TOPIC: {state.topic}")
        return "\n\n".join(lines)

    def plan(self, text: str, history: list[dict[str, str]], *, previous_state: ConversationState | None = None,
             summary: str = "", memory_hits: list[dict[str, Any]] | None = None, subject: str | None = None) -> ConversationPlan:
        clean = self.normalize_text(text)
        check = validate_user_text(clean, 8000)
        if not check.ok:
            return ConversationPlan([], summary, previous_state or ConversationState(), [], "", blocked=True, block_message=check.reason)
        if self._UNSAFE.search(clean):
            return ConversationPlan([], summary, previous_state or ConversationState(), [], "", blocked=True,
                                    block_message="I can help with the safe educational side of that topic, but I can't provide instructions that could hurt someone.")
        safe_history = [
            {"role": m.get("role", ""), "content": str(m.get("content", "")).strip()}
            for m in history
            if m.get("role") in {"user", "assistant"} and isinstance(m.get("content"), str)
        ][-self.max_history:]
        state = self.track_state(clean, previous_state, subject=subject)
        state.intent = self.classify_intent(clean, safe_history)
        state.last_assistant_message = safe_history[-1]["content"][:4000] if safe_history and safe_history[-1]["role"] == "assistant" else state.last_assistant_message
        clarification_needed, options = self.needs_clarification(clean, safe_history, state)
        state.pending_clarification = clarification_needed
        state.clarification_options = options
        clarification = None
        if clarification_needed:
            clarification = {"needed": True, "options": options}
        return ConversationPlan(
            history=safe_history,
            summary=summary,
            state=state,
            memory_hits=memory_hits or [],
            system_addendum=self.build_system_addendum(state, summary, memory_hits or []),
            clarification=clarification,
        )

    @staticmethod
    def serialize_state(state: ConversationState) -> dict[str, Any]:
        return asdict(state)


class UserMemoryIndex:
    """Qdrant-backed learner memory with deterministic lexical fallback."""
    def __init__(self):
        self.url = os.getenv("QDRANT_URL", "http://127.0.0.1:6333").rstrip("/")
        self.collection = os.getenv("USER_MEMORY_QDRANT_COLLECTION", "lyceum_user_memory")
        self._fallback: dict[str, list[dict[str, Any]]] = {}

    def _embed(self, texts: list[str]) -> list[list[float]]:
        from services.rag_engine import _embed  # reuse the configured embedding backend
        return _embed(texts)

    def _ensure(self, dim: int) -> None:
        import requests
        r = requests.get(f"{self.url}/collections/{self.collection}", timeout=3)
        if r.status_code == 200:
            return
        rr = requests.put(f"{self.url}/collections/{self.collection}", json={"vectors": {"size": dim, "distance": "Cosine"}}, timeout=5)
        rr.raise_for_status()

    def store(self, user_id: str, text: str, *, kind: str = "conversation", metadata: dict[str, Any] | None = None) -> None:
        clean = re.sub(r"\s+", " ", text or "").strip()[:4000]
        if not clean:
            return
        item = {"text": clean, "kind": kind, "created_at": time.time(), **(metadata or {})}
        self._fallback.setdefault(user_id, []).append(item)
        self._fallback[user_id] = self._fallback[user_id][-100:]
        try:
            import requests
            vec = self._embed([clean])[0]
            self._ensure(len(vec))
            point_id = hashlib.sha256(f"{user_id}:{time.time_ns()}:{clean}".encode()).hexdigest()[:32]
            payload = {"user_id": user_id, **item}
            requests.put(f"{self.url}/collections/{self.collection}/points?wait=true", json={"points": [{"id": point_id, "vector": vec, "payload": payload}]}, timeout=8).raise_for_status()
        except Exception:
            pass

    def search(self, user_id: str, query: str, limit: int = 5) -> list[dict[str, Any]]:
        try:
            import requests
            vec = self._embed([query])[0]
            payload = {"query": vec, "limit": max(1, min(limit, 10)), "with_payload": True,
                       "filter": {"must": [{"key": "user_id", "match": {"value": user_id}}]}}
            r = requests.post(f"{self.url}/collections/{self.collection}/points/query", json=payload, timeout=8)
            r.raise_for_status()
            return [{"score": p.get("score", 0), **(p.get("payload") or {})} for p in r.json().get("result", {}).get("points", [])]
        except Exception:
            rows = self._fallback.get(user_id, [])
            q = set(re.findall(r"[A-Za-z0-9']{3,}", query.lower()))
            scored = []
            for row in rows:
                words = set(re.findall(r"[A-Za-z0-9']{3,}", row["text"].lower()))
                score = len(q & words) / max(1, len(q | words))
                scored.append((score, row))
            scored.sort(key=lambda x: x[0], reverse=True)
            return [{"score": score, **row} for score, row in scored[:limit] if score > 0]
