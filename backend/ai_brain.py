"""Lyceum AI Brain orchestration.

The brain combines deterministic learning intelligence with an optional model
provider. Deterministic decisions always work without vendor keys; model-backed
text is clearly marked as provider-backed and never fabricated as AI output.
"""
from __future__ import annotations
from datetime import date, timedelta
from typing import Any
import json
import os

import database
from services.ai_provider import AnthropicProvider, OpenAIProvider, GeminiProvider


def _provider():
    name = os.getenv("AI_PROVIDER", "").strip().lower()
    if name == "anthropic" and os.getenv("ANTHROPIC_API_KEY"):
        return AnthropicProvider(os.environ["ANTHROPIC_API_KEY"], os.getenv("AI_MODEL", "claude-sonnet-4-6"))
    if name == "openai" and os.getenv("OPENAI_API_KEY"):
        return OpenAIProvider(os.environ["OPENAI_API_KEY"], os.getenv("AI_MODEL", "gpt-4o-mini"))
    if name == "gemini" and os.getenv("GEMINI_API_KEY"):
        return GeminiProvider(os.environ["GEMINI_API_KEY"], os.getenv("AI_MODEL", "gemini-2.5-flash"))
    return None


def brain_overview(student_id: str) -> dict[str, Any]:
    analytics = database.get_topic_analytics(student_id)
    mastery = database.get_mastery_map(student_id)
    due = database.get_due_revisions(student_id)
    plan = database.get_smart_study_plan(student_id)
    goals = database.list_study_goals(student_id)
    weakest = analytics["topics"][:5]
    strongest = list(reversed(analytics["topics"][-5:])) if analytics["topics"] else []
    recommendations = database.get_personal_learning_path(student_id, limit=8)
    return {
        "mode": "hybrid-deterministic",
        "provider_configured": _provider() is not None,
        "mastery": mastery,
        "analytics": analytics,
        "weak_topics": weakest,
        "strong_topics": strongest,
        "due_revisions": due,
        "study_plan": plan,
        "goals": goals,
        "recommendations": recommendations,
        "capabilities": {
            "personal_tutor": True,
            "subject_tutor_modes": True,
            "explain_levels": ["basic", "intermediate", "advanced"],
            "image_doubt_solving": True,
            "voice_learning": True,
            "study_planner": True,
            "revision_planner": True,
            "mistake_detector": bool(analytics["topics"]),
            "weak_topic_finder": bool(analytics["topics"]),
            "practice_generation": True,
            "flashcards": True,
            "quiz_generation": True,
            "summaries": True,
            "recommendations": True,
            "curriculum_grounding": True,
        },
    }


def study_plan(student_id: str, daily_minutes: int = 30) -> dict[str, Any]:
    minutes = max(10, min(int(daily_minutes), 240))
    base = database.get_smart_study_plan(student_id)
    due_bundle = database.get_due_revisions(student_id)
    due = due_bundle.get("due_today", []) + due_bundle.get("due_tomorrow", [])
    weak = database.get_weakest_topic(student_id)
    segments: list[dict[str, Any]] = []
    remaining = minutes
    if due:
        revision_minutes = min(20, max(10, minutes // 3))
        segments.append({"type": "revision", "minutes": revision_minutes, "priority": "high", "items": due[:3]})
        remaining -= revision_minutes
    if weak and remaining > 0:
        practice_minutes = min(35, max(10, remaining // 2))
        segments.append({"type": "practice", "minutes": practice_minutes, "priority": "high", "topic": weak["topic"], "note_id": weak.get("note_id"), "difficulty": "easy" if weak.get("level") == "weak" else "medium"})
        remaining -= practice_minutes
    next_topic = base.get("next_topic")
    if next_topic and remaining > 0:
        segments.append({"type": "learn", "minutes": remaining, "priority": "medium", "topic": next_topic.get("topic"), "note_id": next_topic.get("note_id")})
    return {
        "daily_minutes": minutes,
        "segments": segments,
        "message": "Your plan prioritizes overdue revision, then your weakest topic, then the next best learning step.",
        "source": "learning-intelligence",
    }


def revision_plan(student_id: str) -> dict[str, Any]:
    due_bundle = database.get_due_revisions(student_id)
    today = [{**item, "action": "review-now", "reason": "Due or overdue for spaced repetition."} for item in due_bundle.get("due_today", [])]
    upcoming = [{**item, "action": "prepare", "reason": "Scheduled soon."} for item in (due_bundle.get("due_tomorrow", []) + due_bundle.get("upcoming", []))[:10]]
    return {"today": today, "upcoming": upcoming, "algorithm": "adaptive-spaced-repetition", "generated_on": date.today().isoformat()}


def mistakes(student_id: str) -> dict[str, Any]:
    analytics = database.get_topic_analytics(student_id)["topics"]
    weak = [
        {"topic": x["topic"], "subject": x["subject"], "accuracy": x["accuracy"], "level": x["level"], "action": "review-and-retest"}
        for x in analytics if x["accuracy"] < 75
    ]
    return {"mistakes": weak[:12], "count": len(weak), "message": "Topics below 75% are treated as repair targets until new evidence shows improvement."}


def recommendations(student_id: str) -> dict[str, Any]:
    path = database.get_personal_learning_path(student_id, limit=10)
    return {"next_topic": path.get("next_topic"), "items": path.get("recommendations", []), "message": path.get("message")}


def grounded_answer(student_id: str, question: str, note_id: int | None = None, level: str = "intermediate") -> dict[str, Any]:
    question = (question or "").strip()
    if not question:
        raise ValueError("Question is required.")
    context = ""
    source = None
    if note_id:
        note = database.get_note(note_id)
        if not note:
            raise ValueError("Note not found.")
        context = str(note.get("content") or "")[:50000]
        source = {"note_id": note["id"], "title": note["title"]}

    provider = _provider()
    if provider:
        prompt = f"Student question: {question}\n"
        if context:
            prompt += f"Use ONLY this curriculum note as the factual source:\n{context}\n"
        system = (
            "You are Lyceum AI Brain, a careful educational tutor. "
            "Answer at the requested level. When curriculum context is provided, do not introduce facts that conflict with it. "
            "Say when the source is insufficient."
        )
        answer = provider.generate(prompt, system=system, max_tokens=1600)
        return {"mode": "provider", "provider": provider.name, "answer": answer, "source": source, "grounded": bool(source)}

    # Deterministic safe fallback: never call this an AI-generated answer.
    level_text = {"basic": "Use simple words and short steps.", "advanced": "Use exam-level structure and include checks.", "intermediate": "Use teacher-style explanation and define important terms."}.get(level, "Use teacher-style explanation.")
    answer = (
        f"Study mode (offline): {level_text}\n\n"
        f"Question: {question}\n\n"
        "Start with these steps:\n"
        "1. Identify what is given.\n2. Identify what must be found.\n3. Select the rule/concept.\n4. Work the steps.\n5. Check the result."
    )
    if context:
        answer += "\n\nCurriculum source attached: " + str(source["title"])
    return {"mode": "offline", "provider": "none", "answer": answer, "source": source, "grounded": bool(source)}


def summarize(student_id: str, text: str, style: str = "exam") -> dict[str, Any]:
    text = (text or "").strip()[:50000]
    if not text:
        raise ValueError("Text is required.")
    provider = _provider()
    if provider:
        style_hint = {"exam": "focus on definitions, formulas, key facts and likely test points", "easy": "use very simple words and examples", "revision": "produce compact bullet-point revision notes"}.get(style, "make a clear study summary")
        answer = provider.generate(text, system=f"You are Lyceum AI Brain. {style_hint}. Never invent facts not present in the source.", max_tokens=1800)
        return {"mode": "provider", "provider": provider.name, "summary": answer}
    lines = [x.strip() for x in text.splitlines() if x.strip()]
    selected = lines[:12]
    return {"mode": "offline", "provider": "none", "summary": "\n".join(f"• {x[:300]}" for x in selected), "note": "This is an offline extraction-style summary. Configure a model provider for semantic AI summarization."}
