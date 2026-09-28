"""
ai_flashcards.py  [V3]
-----------------------
Generates simple question/answer flashcards from a note's content, for the
"Smart Revision System" — feature #8. Kept deliberately separate from
ai_quiz.py because flashcards are short recall prompts, not MCQs — different
prompt, different shape.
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


def _demo_flashcards(topic: str, count: int = 1):
    count = max(1, min(int(count), 20))
    return [{"question": f"[DEMO MODE] What is {topic}? ({i + 1})", "answer": "Set ANTHROPIC_API_KEY for real flashcards."} for i in range(count)]


def _validate_flashcards(items, requested_count):
    if not isinstance(items, list):
        return []
    valid = []
    for card in items[:requested_count]:
        if not isinstance(card, dict):
            continue
        q, a = card.get("question"), card.get("answer")
        if isinstance(q, str) and isinstance(a, str) and q.strip() and a.strip():
            valid.append({"question": q.strip(), "answer": a.strip()})
    return valid


def generate_flashcards_from_notes(notes_content: str, num_cards: int = 8):
    try:
        num_cards = max(1, min(int(num_cards), 20))
    except (TypeError, ValueError):
        num_cards = 8
    notes_content = (notes_content or "").strip()[:50000]
    if not notes_content:
        return []
    if not API_KEY:
        return _demo_flashcards(notes_content[:40], num_cards)

    system_prompt = (
        f"You are an expert teacher making spaced-repetition flashcards from study notes. "
        f"Generate exactly {num_cards} flashcards based ONLY on the notes given. "
        f"Each flashcard should test ONE small fact, definition, or concept — short question, "
        f"short answer (1-2 sentences max). Cover the most important/testable points, not trivia. "
        f"Respond with ONLY valid JSON, no other text, no markdown fences, in this exact format:\n"
        f'{{"flashcards": [{{"question": "...", "answer": "..."}}]}}'
    )

    payload = {
        "model": MODEL,
        "max_tokens": 1500,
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
        cleaned = re.sub(r"^```json|```$", "", raw_text.strip(), flags=re.MULTILINE).strip()
        parsed = json.loads(cleaned)
        valid = _validate_flashcards(parsed.get("flashcards", []), num_cards)
        return valid if valid else _demo_flashcards("this topic", num_cards)
    except Exception as e:
        logger.error("AI flashcard generation failed: %s", e, exc_info=True)
        return _demo_flashcards("this topic", num_cards)
