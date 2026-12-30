"""
Lyceum Tier 2 — Streaming Multi-Model Socratic AI Tutor with Anti-Cheating & Mistake Diagnosis.

Key guarantees:
1. Strict Anti-Cheating Mode (`anti_cheat_exam` / `socratic_hint`): NEVER dumps the final numeric/letter answer;
   guides the student step-by-step and asks them to try the next step.
2. Mistake Diagnosis (`diagnose_mistake`): inspects the student's attempt, locates the exact step or unit/sign
   misconception, and gives a targeted correction hint before asking for an independent retry.
3. Honest Provenance: always reports `source: "live-ai:<provider>"` when a real configured LLM answers,
   or `source: "deterministic-socratic-fallback"` when no live API key is configured. Never fabricates AI claims.
"""
from __future__ import annotations

from typing import Callable, Iterable
from services.ai_provider import get_provider, list_configured_providers

# Optional test hook for deterministic offline unit tests: (prompt, system) -> Iterable[str]
_live_stream_hook: Callable[[str, str], Iterable[str]] | None = None


def set_live_stream_hook(fn: Callable[[str, str], Iterable[str]] | None) -> None:
    global _live_stream_hook
    _live_stream_hook = fn


MODE_PROMPTS = {
    "explain": (
        "Teach clearly step-by-step: (1) Core concept, (2) Formula/law with SI units, "
        "(3) Worked step-by-step reasoning, (4) One quick self-check question for the student."
    ),
    "socratic_hint": (
        "STRICT SOCRATIC HINT MODE: Do NOT reveal the final numerical or multiple-choice answer. "
        "Give ONLY the first guiding clue, remind the student of the relevant formula or rule, "
        "and ask ONE focused question so the student computes the next step themselves."
    ),
    "diagnose_mistake": (
        "MISTAKE DIAGNOSIS MODE: Compare the student's attempt against the valid concept/formula. "
        "Identify the EXACT misconception (sign error, wrong unit conversion, swapped formula term, or conceptual gap). "
        "Explain WHY that step went wrong, then ask the student to re-attempt without handing them the final answer."
    ),
    "anti_cheat_exam": (
        "STRICT ANTI-CHEATING EXAM COACH MODE: The student is preparing for an exam or assignment. "
        "Refuse to output the final solution directly. Instead, break the problem into 2–3 conceptual checkpoints, "
        "verify units/assumptions, and prompt the student to submit their own first step."
    ),
}


def build_socratic_system_prompt(
    *,
    teaching_mode: str = "explain",
    subject: str = "General",
    chapter: str = "",
    curriculum: str = "",
    language: str = "English",
) -> str:
    mode_rule = MODE_PROMPTS.get(teaching_mode, MODE_PROMPTS["explain"])
    ctx = f"Subject: {subject}."
    if chapter:
        ctx += f" Chapter: {chapter}."
    if curriculum:
        ctx += f" Curriculum/Board: {curriculum}."
    return (
        "You are Lyceum AI Tutor, a rigorous academic mentor for global school, board, JEE/NEET, and university learners.\n"
        f"{ctx} Respond in {language}.\n"
        f"{mode_rule}\n"
        "Never fabricate citations, textbook page numbers, or unverified video transcripts. "
        "Always check units and edge cases before finalizing mathematical or scientific reasoning."
    )


def _deterministic_socratic_fallback(
    question: str,
    *,
    teaching_mode: str,
    subject: str,
    chapter: str,
    student_attempt: str = "",
) -> str:
    topic_label = f"{subject} · {chapter}" if chapter else subject
    if teaching_mode == "anti_cheat_exam":
        return (
            f"[Anti-Cheating Exam Coach · {topic_label}]\n"
            "Live frontier AI is currently unconfigured on this server, so I am guiding you with structured exam scaffolding:\n"
            "1. List all given quantities and convert every quantity to consistent SI units first.\n"
            "2. Identify the governing law or formula connecting the given values to the unknown.\n"
            "3. Write your first intermediate step below — I will check your reasoning without spoiling the final answer."
        )
    if teaching_mode == "socratic_hint":
        return (
            f"[Socratic Hint · {topic_label}]\n"
            "Before looking at any final value, pause on Step 1:\n"
            "- What exact quantity is the question asking you to find, and what are its units?\n"
            "- Which formula or identity links your known values to that target?\n"
            "Reply with your Step 1 setup so we can check it together."
        )
    if teaching_mode == "diagnose_mistake":
        attempt_preview = (student_attempt or "").strip()
        if not attempt_preview:
            return (
                f"[Mistake Diagnosis · {topic_label}]\n"
                "Share your attempted steps (even a rough equation or value) so I can pinpoint the exact sign, unit, or formula misconception."
            )
        return (
            f"[Mistake Diagnosis · {topic_label}]\n"
            f"I received your attempt: \"{attempt_preview[:180]}\".\n"
            "Run this 3-point diagnostic check right now:\n"
            "1. Unit check: Are mass in kg, velocity in m/s (divide km/h by 3.6), and concentrations in mol/L?\n"
            "2. Sign & order check: Did you preserve signs (e.g., ad - bc, b^2 - 4ac, or B x A = -(A x B))?\n"
            "3. Substituted target check: Does your final expression answer the exact quantity requested?\n"
            "Connect a live AI provider key (GEMINI_API_KEY / GROQ_API_KEY / OPENROUTER_API_KEY) for deep free-form step grading."
        )
    return (
        f"[Structured Academic Guide · {topic_label}]\n"
        f"Question received: {question[:220]}\n"
        "No live external LLM key is active on this server yet (source: deterministic-socratic-fallback).\n"
        "For exact step-by-step computation on Mathematics, Physics, and Chemistry problems, use the verified deterministic solver, "
        "or configure GEMINI_API_KEY / GROQ_API_KEY / OPENROUTER_API_KEY in backend environment variables to enable live multi-model streaming."
    )


def socratic_stream(
    question: str,
    *,
    teaching_mode: str = "explain",
    subject: str = "General",
    chapter: str = "",
    curriculum: str = "",
    language: str = "English",
    student_attempt: str = "",
    preferred_provider: str | None = None,
) -> tuple[Iterable[str], dict]:
    mode = teaching_mode if teaching_mode in MODE_PROMPTS else "explain"
    system = build_socratic_system_prompt(
        teaching_mode=mode,
        subject=subject,
        chapter=chapter,
        curriculum=curriculum,
        language=language,
    )
    user_prompt = question.strip()
    if student_attempt.strip():
        user_prompt += f"\n\nStudent's current attempt:\n{student_attempt.strip()}"

    if _live_stream_hook is not None:
        return _live_stream_hook(user_prompt, system), {
            "source": "live-ai:test-hook",
            "provider": "test-hook",
            "model": "test-socratic-model",
            "teaching_mode": mode,
            "anti_cheat_enforced": mode in ("socratic_hint", "anti_cheat_exam", "diagnose_mistake"),
        }

    provider = get_provider(preferred_provider)
    if provider.name != "unconfigured":
        return provider.stream_generate(user_prompt, system=system, max_tokens=1600, temperature=0.25), {
            "source": f"live-ai:{provider.name}",
            "provider": provider.name,
            "model": provider.model,
            "teaching_mode": mode,
            "anti_cheat_enforced": mode in ("socratic_hint", "anti_cheat_exam", "diagnose_mistake"),
        }

    fallback_text = _deterministic_socratic_fallback(
        question,
        teaching_mode=mode,
        subject=subject,
        chapter=chapter,
        student_attempt=student_attempt,
    )

    def _chunks() -> Iterable[str]:
        words = fallback_text.split(" ")
        for idx in range(0, len(words), 6):
            piece = " ".join(words[idx : idx + 6])
            yield piece + (" " if idx + 6 < len(words) else "")

    return _chunks(), {
        "source": "deterministic-socratic-fallback",
        "provider": "none",
        "model": "none",
        "teaching_mode": mode,
        "anti_cheat_enforced": mode in ("socratic_hint", "anti_cheat_exam", "diagnose_mistake"),
        "available_providers": list_configured_providers(),
    }
