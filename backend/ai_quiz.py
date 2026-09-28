"""
ai_quiz.py
----------
Ye file "AI Question Generator" ka core hai (jo document mein feature #5 tha).
Teacher notes daalta hai, ye AI se automatically MCQ quiz banwata hai —
strict JSON format mein, taaki hum use directly database mein save kar sakein.
"""

import os
import json
import re
import requests
import logging

logger = logging.getLogger("educore")

API_KEY = os.environ.get("ANTHROPIC_API_KEY", "")
API_URL = "https://api.anthropic.com/v1/messages"
MODEL = "claude-sonnet-4-6"


def _demo_questions(topic: str, count: int = 1):
    """API key na ho to deterministic demo questions dete hain."""
    count = max(1, min(int(count), 20))
    return [
        {
            "question_text": f"[DEMO MODE] Question {i + 1}: What is the main topic of this note?",
            "option_a": topic or "The note topic", "option_b": "An unrelated topic",
            "option_c": "A random example", "option_d": "None of these",
            "correct_option": "A",
            "explanation": "Set ANTHROPIC_API_KEY to generate real AI questions.",
        }
        for i in range(count)
    ]


def _validate_questions(items, requested_count):
    if not isinstance(items, list):
        return []
    valid = []
    for q in items[:requested_count]:
        if not isinstance(q, dict):
            continue
        required = ("question_text", "option_a", "option_b", "option_c", "option_d", "correct_option")
        if any(not isinstance(q.get(k), str) or not q[k].strip() for k in required):
            continue
        correct = q["correct_option"].strip().upper()
        if correct not in {"A", "B", "C", "D"}:
            continue
        valid.append({
            "question_text": q["question_text"].strip(),
            "option_a": q["option_a"].strip(), "option_b": q["option_b"].strip(),
            "option_c": q["option_c"].strip(), "option_d": q["option_d"].strip(),
            "correct_option": correct,
            "explanation": str(q.get("explanation", "")).strip(),
        })
    return valid


DIFFICULTY_INSTRUCTIONS = {
    "easy": (
        "Keep questions EASY — test direct recall of definitions and simple facts stated "
        "plainly in the notes. Avoid multi-step reasoning."
    ),
    "medium": (
        "Keep questions at MEDIUM difficulty — require understanding and simple application "
        "of the concept, not just word-for-word recall."
    ),
    "hard": (
        "Make questions HARD — require applying the concept to a new example, comparing two "
        "ideas from the notes, or multi-step reasoning. Distractor options should be plausible, "
        "not obviously wrong."
    ),
}


def generate_quiz_from_notes(notes_content: str, num_questions: int = 5, difficulty: str = "medium"):
    """
    Notes ka text AI ko bhejta hai, wapas milta hai ek list of MCQ questions —
    har question mein 4 options, sahi jawab, aur ek chhoti si explanation.

    [V2] `difficulty` — "easy" / "medium" / "hard" — feature #7 (Adaptive Learning)
    builds on this: it will pick the difficulty automatically based on the
    student's analytics instead of the teacher choosing it manually.
    """
    try:
        num_questions = max(1, min(int(num_questions), 20))
    except (TypeError, ValueError):
        num_questions = 5
    notes_content = (notes_content or "").strip()[:50000]
    if not notes_content:
        return []
    if not API_KEY:
        return _demo_questions(notes_content[:40], num_questions)

    difficulty = difficulty if difficulty in DIFFICULTY_INSTRUCTIONS else "medium"

    system_prompt = (
        f"You are an expert teacher creating a multiple-choice quiz from study notes. "
        f"Generate exactly {num_questions} MCQ questions based ONLY on the notes given. "
        f"{DIFFICULTY_INSTRUCTIONS[difficulty]} "
        f"Each question must have 4 options (A, B, C, D), one correct answer, and a short "
        f"explanation of why it's correct. "
        f"Respond with ONLY valid JSON, no other text, no markdown fences, in this exact format:\n"
        f'{{"questions": [{{"question_text": "...", "option_a": "...", "option_b": "...", '
        f'"option_c": "...", "option_d": "...", "correct_option": "A", "explanation": "..."}}]}}'
    )

    payload = {
        "model": MODEL,
        "max_tokens": 2000,
        "system": system_prompt,
        "messages": [{"role": "user", "content": f"Notes:\n{notes_content}"}],
    }
    headers = {
        "x-api-key": API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
    }

    try:
        response = requests.post(API_URL, json=payload, headers=headers, timeout=45)
        response.raise_for_status()
        data = response.json()
        text_parts = [b["text"] for b in data.get("content", []) if b.get("type") == "text"]
        raw_text = "\n".join(text_parts)

        # AI kabhi kabhi ```json ... ``` fences daal deta hai, unhe hata dete hain
        cleaned = re.sub(r"^```json|```$", "", raw_text.strip(), flags=re.MULTILINE).strip()
        parsed = json.loads(cleaned)
        valid = _validate_questions(parsed.get("questions", []), num_questions)
        return valid if len(valid) >= 1 else _demo_questions("this topic", num_questions)
    except Exception as e:
        logger.error("AI quiz generation failed: %s", e, exc_info=True)
        return _demo_questions("this topic", num_questions)
