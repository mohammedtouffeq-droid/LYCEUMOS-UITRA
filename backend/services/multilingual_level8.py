"""Production multilingual teaching engine for Lyceum Level 8.

Design goals:
- 30 launch languages, with an India-first language set.
- Native-script + Romanized input understanding.
- Teaching-vs-translation intent routing.
- Provider abstraction: OpenAI, Gemini, Groq, or local deterministic fallback.
- Learning Graph/RAG context injection without trusting client-supplied security data.
- Technical/code/math guardrails.
- Natural code-switching and regional analogy controls.
- Cross-lingual semantic retrieval when an embedding provider is configured,
  with deterministic BM25/character fallback otherwise.
- Response verification that checks structural invariants and can optionally
  use a second AI verification pass.
- Voice-ready contracts for the future Level 7/8 voice teacher.
"""
from __future__ import annotations

import hashlib
import json
import math
import os
import re
from dataclasses import dataclass
from typing import Any, Dict, Iterable, List, Optional, Sequence, Tuple

import requests

SUPPORTED_LANGUAGES = {
    # India-first launch set
    "en": "English",
    "hi": "Hindi",
    "ur": "Urdu",
    "bn": "Bengali",
    "ta": "Tamil",
    "te": "Telugu",
    "mr": "Marathi",
    "gu": "Gujarati",
    "kn": "Kannada",
    "ml": "Malayalam",
    "pa": "Punjabi",
    "or": "Odia",
    "as": "Assamese",
    "ne": "Nepali",
    "mai": "Maithili",
    "bho": "Bhojpuri",
    "kok": "Konkani",
    "sd": "Sindhi",
    "sa": "Sanskrit",
    "ks": "Kashmiri",
    # Global expansion from the same API contract
    "ar": "Arabic",
    "zh": "Mandarin Chinese",
    "es": "Spanish",
    "fr": "French",
    "de": "German",
    "pt": "Portuguese",
    "ru": "Russian",
    "ja": "Japanese",
    "ko": "Korean",
    "it": "Italian",
}

LANGUAGE_ALIASES = {
    "hin": "hi", "hindi": "hi", "हिंदी": "hi",
    "urd": "ur", "urdu": "ur", "اردو": "ur",
    "ben": "bn", "bengali": "bn", "বাংলা": "bn",
    "tam": "ta", "tamil": "ta", "தமிழ்": "ta",
    "tel": "te", "telugu": "te", "తెలుగు": "te",
    "mar": "mr", "marathi": "mr", "मराठी": "mr",
    "guj": "gu", "gujarati": "gu", "ગુજરાતી": "gu",
    "kan": "kn", "kannada": "kn", "ಕನ್ನಡ": "kn",
    "mal": "ml", "malayalam": "ml", "മലയാളം": "ml",
    "pun": "pa", "punjabi": "pa", "ਪੰਜਾਬੀ": "pa",
    "ori": "or", "odia": "or", "ଓଡ଼ିଆ": "or",
    "asm": "as", "assamese": "as", "অসমীয়া": "as",
    "nep": "ne", "nepali": "ne", "नेपाली": "ne",
    "mai": "mai", "maithili": "mai", "मैथिली": "mai",
    "bho": "bho", "bhojpuri": "bho", "भोजपुरी": "bho",
    "kok": "kok", "konkani": "kok", "कोंकणी": "kok",
    "snd": "sd", "sindhi": "sd", "سنڌي": "sd",
    "san": "sa", "sanskrit": "sa", "संस्कृत": "sa",
    "kas": "ks", "kashmiri": "ks", "کٲشُر": "ks",
    "eng": "en", "english": "en",
    "ara": "ar", "arabic": "ar", "العربية": "ar",
    "zho": "zh", "mandarin": "zh", "chinese": "zh", "中文": "zh",
    "spa": "es", "spanish": "es", "español": "es",
    "fra": "fr", "french": "fr", "français": "fr",
    "deu": "de", "german": "de", "deutsch": "de",
    "por": "pt", "portuguese": "pt",
    "rus": "ru", "russian": "ru",
    "jpn": "ja", "japanese": "ja", "日本語": "ja",
    "kor": "ko", "korean": "ko", "한국어": "ko",
    "ita": "it", "italian": "it",
}

SCRIPT_RANGES = {
    "devanagari": r"[\u0900-\u097F]",
    "bengali": r"[\u0980-\u09FF]",
    "gurmukhi": r"[\u0A00-\u0A7F]",
    "gujarati": r"[\u0A80-\u0AFF]",
    "oriya": r"[\u0B00-\u0B7F]",
    "tamil": r"[\u0B80-\u0BFF]",
    "telugu": r"[\u0C00-\u0C7F]",
    "kannada": r"[\u0C80-\u0CFF]",
    "malayalam": r"[\u0D00-\u0D7F]",
    "arabic": r"[\u0600-\u06FF]",
    "sinhala": r"[\u0D80-\u0DFF]",
    "cyrillic": r"[\u0400-\u04FF]",
    "han": r"[\u3400-\u9FFF]",
    "hiragana_katakana": r"[\u3040-\u30FF]",
    "hangul": r"[\uAC00-\uD7AF]",
    "latin": r"[A-Za-z]",
}

SCRIPT_LANGUAGE_HINTS = {
    "devanagari": ["hi", "mr", "ne", "mai", "bho", "sa"],
    "bengali": ["bn", "as"],
    "gurmukhi": ["pa"],
    "gujarati": ["gu"],
    "oriya": ["or"],
    "tamil": ["ta"],
    "telugu": ["te"],
    "kannada": ["kn"],
    "malayalam": ["ml"],
    "arabic": ["ur", "sd", "ks", "ar"],
    "cyrillic": ["ru"],
    "han": ["zh"],
    "hiragana_katakana": ["ja"],
    "hangul": ["ko"],
}

ROMAN_LANGUAGE_CLUES = {
    "hi": {"kya", "hai", "hain", "kaise", "kyun", "kyu", "matlab", "mujhe", "aap", "mera", "meri", "yeh", "woh", "se", "ko"},
    "ur": {"kya", "hai", "hain", "kaise", "kyun", "mujhe", "aap", "mera", "meri", "janab", "yani"},
    "bn": {"ki", "keno", "kemon", "amar", "ami", "tumi", "eta", "hobe", "ache"},
    "mr": {"ka", "kay", "kasa", "kashi", "majha", "mala", "tumhi", "ahe", "aahe"},
    "gu": {"shu", "kem", "chhe", "che", "mara", "mane", "tame", "aavde"},
    "pa": {"ki", "kive", "kiven", "hai", "haan", "mera", "meri", "tusi", "mainu", "ji"},
    "ta": {"enna", "epdi", "eppadi", "seri", "illa", "irukku", "naan", "nee", "ungal"},
    "te": {"enti", "ela", "enduku", "ante", "mari", "avunu", "naaku", "meeru"},
    "kn": {"enu", "hege", "yaake", "nanage", "neevu", "ide", "illa", "andre"},
    "ml": {"entha", "engane", "enthukondu", "enikku", "ningal", "anu", "alla", "sheri"},
    "bho": {"ka", "ba", "kaise", "hamar", "tohar", "baate", "bada", "raha"},
    "ne": {"ke", "kasto", "kina", "malai", "timi", "tapai", "ho", "cha"},
}

DOMAIN_TERM_POLICY = {
    "retain": [
        "velocity", "acceleration", "momentum", "kinetic energy", "potential energy",
        "force", "friction", "vector", "scalar", "integration", "differentiation",
        "derivative", "matrix", "probability", "photosynthesis", "thermodynamics",
        "circuit", "resistance", "voltage", "current", "algorithm", "variable", "function",
        "mitosis", "meiosis", "mole", "molarity", "pH", "DNA", "RNA", "ecosystem",
        "Newton's laws", "Ohm's law", "SQL", "API", "HTTP", "JSON", "React", "Next.js",
    ],
    "code": ["python", "javascript", "typescript", "html", "css", "sql", "api", "json", "react", "next.js", "numpy", "sympy", "pandas"],
}

CODE_TOKEN_RE = re.compile(r"```.*?```|`[^`]+`", re.DOTALL)
LATEX_RE = re.compile(r"\\(?:frac|sqrt|sum|int|alpha|beta|gamma|theta|lambda|sin|cos|tan)\b[^\n]*|\$[^$]+\$")
UNIT_RE = re.compile(r"\b\d+(?:\.\d+)?\s?(?:km/h|m/s(?:\^?2)?|kg|g|mg|N|J|W|V|A|Ω|ohm|Pa|mol|M|Hz|K|°C|cm|mm|km|L|mL)\b", re.I)
CHEMICAL_RE = re.compile(r"\b(?:H2O|CO2|O2|N2|NaCl|HCl|H2SO4|CH4|NH3|C6H12O6)\b")


@dataclass(frozen=True)
class ProviderResult:
    text: str
    provider: str
    model: str
    latency_ms: int


def normalize_language(value: str | None) -> str:
    raw = (value or "en").strip().lower().replace("_", "-")
    if raw in LANGUAGE_ALIASES:
        return LANGUAGE_ALIASES[raw]
    code = raw.split("-")[0]
    return code if code in SUPPORTED_LANGUAGES else "en"


def detect_script(text: str) -> str:
    scores = {name: len(re.findall(pattern, text)) for name, pattern in SCRIPT_RANGES.items()}
    # Latin is the normal Romanized fallback; pick the strongest non-latin script.
    best, best_count = max(scores.items(), key=lambda item: item[1])
    if best_count <= 0:
        return "latin"
    if best != "latin" and best_count >= max(2, scores.get("latin", 0) * 0.15):
        return best
    return "latin"


def _tokenize(text: str) -> List[str]:
    return re.findall(r"[\w]+(?:['-][\w]+)?", text.lower(), flags=re.UNICODE)


def detect_languages(text: str) -> List[str]:
    script = detect_script(text)
    candidates: List[str] = []
    if script in SCRIPT_LANGUAGE_HINTS:
        candidates.extend(SCRIPT_LANGUAGE_HINTS[script])

    tokens = set(_tokenize(text))
    for lang, clues in ROMAN_LANGUAGE_CLUES.items():
        overlap = len(tokens & clues)
        if overlap >= 1:
            candidates.append(lang)

    # Common English + STEM/code markers are useful for mixed-language input.
    english_markers = {"what", "why", "how", "is", "are", "the", "and", "explain", "define", "calculate", "code", "formula", "show"}
    tech_tokens = {t.lower() for t in DOMAIN_TERM_POLICY["retain"] + DOMAIN_TERM_POLICY["code"] for t in _tokenize(t)}
    if tokens & english_markers or tokens & tech_tokens:
        candidates.append("en")

    # For unsupported/ambiguous Roman input, English is the safe default.
    return list(dict.fromkeys(candidates)) or ["en"]


def teaching_intent(text: str) -> str:
    x = text.lower().strip()
    if re.search(r"\b(translate|translation|meaning|ka matlab|arth|anuvad|tarjuma)\b", x):
        return "translation"
    if re.search(r"\b(explain|teach|samjha|samjhao|why|how|concept|example|derive|solve|learn)\b", x):
        return "teaching"
    if re.search(r"\b(summarize|summary|short|brief|notes)\b", x):
        return "summarization"
    if re.search(r"\b(quiz|question|test|mcq|practice)\b", x):
        return "assessment"
    return "teaching"


def _term_inventory(text: str) -> Dict[str, List[str]]:
    return {
        "code": CODE_TOKEN_RE.findall(text),
        "latex": LATEX_RE.findall(text),
        "units": UNIT_RE.findall(text),
        "chemicals": CHEMICAL_RE.findall(text),
    }


def _sha(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def build_prompt(
    text: str,
    source: str,
    target: str,
    student_profile: Dict[str, Any] | None = None,
    learning_context: Dict[str, Any] | None = None,
    intent: str | None = None,
    retrieval_context: Sequence[Dict[str, Any]] | None = None,
    regional_context: str | None = None,
) -> str:
    profile = student_profile or {}
    graph = learning_context or {}
    intent = intent or teaching_intent(text)
    medium = profile.get("medium", "english-medium")
    style = profile.get("style", profile.get("mode", "natural-code-switching"))
    region = profile.get("region", "india")
    native_script = profile.get("script_preference", "auto")
    retrieved = retrieval_context or []
    context_text = "\n".join(f"- {item.get('title') or item.get('id')}: {item.get('text','')}" for item in retrieved[:6])
    retained = ", ".join(DOMAIN_TERM_POLICY["retain"][:45])
    graph_hint = json.dumps(graph, ensure_ascii=False)[:7000] if graph else "{}"
    region_hint = regional_context or region
    return f"""You are Lyceum's multilingual teacher for a global education platform.
You are not a literal translation engine. Your job is to teach accurately and naturally.

SOURCE LANGUAGE: {SUPPORTED_LANGUAGES.get(source, 'English')}
TARGET LANGUAGE: {SUPPORTED_LANGUAGES.get(target, 'English')}
INTENT: {intent}
LEARNER STYLE: {style}
ACADEMIC MEDIUM: {medium}
SCRIPT PREFERENCE: {native_script}
REGION CONTEXT: {region_hint}

STRICT EDUCATIONAL RULES
1. Preserve factual meaning. Do not invent facts, examples, citations, results, formulas, or syllabus claims.
2. Keep equations, code, variable names, API names, chemical symbols, SI units, numbers, URLs, and LaTeX unchanged unless the learner explicitly asks to transform them.
3. For English-medium STEM learners, keep familiar technical terms in English when a literal translation would make the concept less clear.
4. Understand Romanized language and native script as equivalent when the meaning is clear.
5. Natural code-switching is allowed. Match the learner's demonstrated style without stereotyping a region or dialect.
6. A regional analogy is optional and should appear only when it improves understanding.
7. Prefer teacher-style explanation: concept -> simple explanation -> example -> quick check question.
8. For translation intent, translate faithfully first; add teaching context only when requested.
9. Never claim to know accent, emotion, identity, or dialect certainty from text alone.
10. Do not answer an academic question with a confident guess when the context is insufficient; state the limitation and ask for the missing detail.

TECHNICAL TERMS TO PRESERVE WHEN PRESENT
{retained}

PERSONAL LEARNING GRAPH CONTEXT (server-selected, may be empty)
{graph_hint}

RELEVANT CROSS-LINGUAL LEARNING CONTEXT
{context_text or '[none]'}

STUDENT MESSAGE
{text}"""


def _provider_name() -> str:
    return (os.getenv("LYCEUM_AI_PROVIDER") or os.getenv("LYCEUM_MULTILINGUAL_PROVIDER") or "auto").strip().lower()


def _request_json(url: str, headers: Dict[str, str], payload: Dict[str, Any], timeout: int = 45) -> Dict[str, Any]:
    response = requests.post(url, headers=headers, json=payload, timeout=timeout)
    response.raise_for_status()
    data = response.json()
    if not isinstance(data, dict):
        raise RuntimeError("AI provider returned an invalid response payload.")
    return data


def _openai(prompt: str) -> ProviderResult:
    key = os.getenv("OPENAI_API_KEY")
    if not key:
        raise RuntimeError("OPENAI_API_KEY not configured")
    model = os.getenv("LYCEUM_MULTILINGUAL_MODEL", os.getenv("OPENAI_MODEL", "gpt-4.1-mini"))
    started = __import__("time").perf_counter()
    data = _request_json(
        "https://api.openai.com/v1/responses",
        {"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
        {"model": model, "input": prompt},
    )
    output = (data.get("output_text") or "").strip()
    if not output:
        for item in data.get("output", []):
            for content in item.get("content", []):
                if content.get("type") == "output_text":
                    output += content.get("text", "")
        output = output.strip()
    if not output:
        raise RuntimeError("OpenAI returned no text")
    return ProviderResult(output, "openai", model, int((__import__("time").perf_counter() - started) * 1000))


def _groq(prompt: str) -> ProviderResult:
    key = os.getenv("GROQ_API_KEY")
    if not key:
        raise RuntimeError("GROQ_API_KEY not configured")
    model = os.getenv("LYCEUM_MULTILINGUAL_MODEL", os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile"))
    started = __import__("time").perf_counter()
    data = _request_json(
        "https://api.groq.com/openai/v1/chat/completions",
        {"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
        {"model": model, "messages": [{"role": "user", "content": prompt}], "temperature": 0.2},
    )
    output = str((data.get("choices") or [{}])[0].get("message", {}).get("content", "")).strip()
    if not output:
        raise RuntimeError("Groq returned no text")
    return ProviderResult(output, "groq", model, int((__import__("time").perf_counter() - started) * 1000))


def _gemini(prompt: str) -> ProviderResult:
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        raise RuntimeError("GEMINI_API_KEY not configured")
    model = os.getenv("LYCEUM_MULTILINGUAL_MODEL", os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite"))
    started = __import__("time").perf_counter()
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}"
    data = _request_json(
        url,
        {"Content-Type": "application/json"},
        {"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"temperature": 0.2}},
    )
    pieces = []
    for candidate in data.get("candidates", []):
        for part in candidate.get("content", {}).get("parts", []):
            if part.get("text"):
                pieces.append(part["text"])
    output = "\n".join(pieces).strip()
    if not output:
        raise RuntimeError("Gemini returned no text")
    return ProviderResult(output, "gemini", model, int((__import__("time").perf_counter() - started) * 1000))


def _local_fallback(prompt: str) -> ProviderResult:
    # Safe fallback: never invent an AI explanation. It exposes the detected
    # learning intent and asks the frontend to use a configured AI provider.
    started = __import__("time").perf_counter()
    text = prompt.split("STUDENT MESSAGE\n", 1)[-1].strip()
    out = f"I can understand this multilingual learning request, but the AI teacher provider is not configured yet. Your message was detected as: {text[:240]}"
    return ProviderResult(out, "local-fallback", "none", int((__import__("time").perf_counter() - started) * 1000))


def _provider_candidates() -> List[str]:
    selected = _provider_name()
    if selected in {"openai", "gemini", "groq", "local"}:
        return [selected]
    return [
        name for name, key in (("gemini", "GEMINI_API_KEY"), ("groq", "GROQ_API_KEY"), ("openai", "OPENAI_API_KEY"))
        if os.getenv(key)
    ] or ["local"]


def generate_with_provider(prompt: str) -> ProviderResult:
    errors: List[str] = []
    adapters = {"openai": _openai, "groq": _groq, "gemini": _gemini, "local": _local_fallback}
    for name in _provider_candidates():
        try:
            return adapters[name](prompt)
        except Exception as exc:  # fallback is intentional for configured provider chains
            errors.append(f"{name}: {str(exc)[:160]}")
    raise RuntimeError("No multilingual AI provider succeeded: " + " | ".join(errors))


def prepare_input(text: str, preferred_language: str | None = None, profile: Dict[str, Any] | None = None) -> Dict[str, Any]:
    languages = detect_languages(text)
    profile = profile or {}
    target = normalize_language(preferred_language or profile.get("language") or profile.get("preferred_language"))
    return {
        "text": text,
        "detected_languages": languages,
        "primary_detected_language": languages[0] if languages else "en",
        "target_language": target,
        "script": detect_script(text),
        "intent": teaching_intent(text),
    }


def build_learning_context(profile: Dict[str, Any] | None = None, graph_context: Dict[str, Any] | None = None) -> Dict[str, Any]:
    """Sanitize context before it enters an LLM prompt."""
    profile = profile or {}
    ctx = graph_context or {}
    return {
        "language": normalize_language(profile.get("language") or profile.get("preferred_language")),
        "medium": str(profile.get("medium", "english-medium"))[:80],
        "style": str(profile.get("style", profile.get("mode", "natural-code-switching")))[:100],
        "region": str(profile.get("region", "india"))[:80],
        "weak_subjects": list(ctx.get("weak_subjects", []))[:10],
        "weak_topics": list(ctx.get("weak_topics", []))[:20],
        "goals": list(ctx.get("goals", []))[:10],
        "mastery": dict(ctx.get("mastery", {})) if isinstance(ctx.get("mastery", {}), dict) else {},
    }


def verify_response(source: str, output: str, target_language: str, intent: str, use_ai: bool | None = None) -> Dict[str, Any]:
    inventory = _term_inventory(source)
    issues: List[str] = []
    # Structural invariants: code/math/units/chemical symbols should survive translation.
    for bucket, values in inventory.items():
        missing = [v for v in values if v not in output]
        if missing:
            issues.append(f"{bucket}_changed_or_missing:{len(missing)}")
    if len(output.strip()) < 8:
        issues.append("response_too_short")
    if intent == "translation" and not output.strip():
        issues.append("empty_translation")
    structural_pass = not issues

    ai_verifier = bool(use_ai) if use_ai is not None else os.getenv("LYCEUM_ENABLE_AI_VERIFIER", "0") == "1"
    ai_result = None
    if ai_verifier and _provider_name() != "local":
        verifier_prompt = f"""Verify this multilingual educational response.
Target language: {SUPPORTED_LANGUAGES.get(target_language, target_language)}
Intent: {intent}
Student source: {source}
Assistant response: {output}
Return JSON only with keys: pass (boolean), issues (array of strings), reason (string).
Be conservative: flag factual uncertainty or changed code/equations/units, but do not punish natural code-switching."""
        try:
            checked = generate_with_provider(verifier_prompt)
            raw = checked.text.strip()
            if raw.startswith("```"):
                raw = re.sub(r"^```(?:json)?|```$", "", raw).strip()
            ai_result = json.loads(raw)
            if not isinstance(ai_result, dict):
                ai_result = {"pass": False, "issues": ["invalid_verifier_payload"], "reason": "Verifier returned non-object JSON."}
        except Exception as exc:
            ai_result = {"pass": None, "issues": ["verifier_unavailable"], "reason": str(exc)[:180]}
    final_pass = structural_pass and not (ai_result and ai_result.get("pass") is False)
    return {
        "passed": final_pass,
        "structural_passed": structural_pass,
        "issues": issues,
        "ai_verification": ai_result,
        "verification_level": "structural+ai" if ai_result is not None else "structural",
    }


def explain_multilingual(
    text: str,
    preferred_language: str | None = None,
    profile: Dict[str, Any] | None = None,
    learning_context: Dict[str, Any] | None = None,
    retrieval_context: Sequence[Dict[str, Any]] | None = None,
    verify: bool | None = None,
) -> Dict[str, Any]:
    prepared = prepare_input(text, preferred_language, profile)
    source = prepared["primary_detected_language"]
    target = prepared["target_language"]
    context = build_learning_context(profile, learning_context)
    prompt = build_prompt(text, source, target, profile, context, prepared["intent"], retrieval_context)
    provider_result = generate_with_provider(prompt)
    verification = verify_response(text, provider_result.text, target, prepared["intent"], verify)
    return {
        **prepared,
        "output": provider_result.text,
        "provider": provider_result.provider,
        "model": provider_result.model,
        "latency_ms": provider_result.latency_ms,
        "technical_terms_policy": "retain-stable-terms",
        "code_switching": bool((profile or {}).get("code_switching", True)),
        "verification": verification,
        "context_used": {"learning_graph": bool(learning_context), "retrieval_chunks": len(retrieval_context or [])},
    }


def _ngram_profile(text: str, n: int = 3) -> Dict[str, float]:
    s = " ".join(_tokenize(text))
    grams = [s[i:i+n] for i in range(max(0, len(s)-n+1))]
    counts: Dict[str, float] = {}
    for gram in grams:
        counts[gram] = counts.get(gram, 0.0) + 1.0
    return counts


def _cosine(a: Dict[str, float], b: Dict[str, float]) -> float:
    if not a or not b:
        return 0.0
    dot = sum(v * b.get(k, 0.0) for k, v in a.items())
    na = math.sqrt(sum(v*v for v in a.values()))
    nb = math.sqrt(sum(v*v for v in b.values()))
    return dot / (na * nb) if na and nb else 0.0


def _lexical_score(query: str, body: str) -> float:
    q = set(_tokenize(query))
    d = _tokenize(body)
    if not q or not d:
        return 0.0
    tf = {t: d.count(t) for t in set(d)}
    score = 0.0
    for token in q:
        if token in tf:
            score += 1.0 + math.log1p(tf[token])
    # Character n-grams make Romanized variants and spelling differences less brittle.
    score += 2.5 * _cosine(_ngram_profile(query), _ngram_profile(body))
    return score


def _embedding_provider() -> str:
    return (os.getenv("LYCEUM_EMBEDDING_PROVIDER") or os.getenv("LYCEUM_MULTILINGUAL_EMBEDDING_PROVIDER") or "auto").lower()


def _embed_openai(texts: List[str]) -> List[List[float]]:
    key = os.getenv("OPENAI_API_KEY")
    if not key:
        raise RuntimeError("OPENAI_API_KEY not configured")
    model = os.getenv("LYCEUM_EMBEDDING_MODEL", "text-embedding-3-small")
    data = _request_json("https://api.openai.com/v1/embeddings", {"Authorization": f"Bearer {key}", "Content-Type": "application/json"}, {"model": model, "input": texts})
    return [row["embedding"] for row in sorted(data.get("data", []), key=lambda x: x.get("index", 0))]


def _embed_gemini(texts: List[str]) -> List[List[float]]:
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        raise RuntimeError("GEMINI_API_KEY not configured")
    model = os.getenv("LYCEUM_EMBEDDING_MODEL", "gemini-embedding-001")
    vectors = []
    for text in texts:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:embedContent?key={key}"
        data = _request_json(url, {"Content-Type": "application/json"}, {"content": {"parts": [{"text": text}]}})
        vectors.append(data["embedding"]["values"])
    return vectors


def _embedding_vectors(texts: List[str]) -> Tuple[str, List[List[float]]]:
    providers = [_embedding_provider()] if _embedding_provider() != "auto" else []
    if not providers:
        if os.getenv("OPENAI_API_KEY"):
            providers.append("openai")
        if os.getenv("GEMINI_API_KEY"):
            providers.append("gemini")
    for provider in providers:
        try:
            vectors = _embed_openai(texts) if provider == "openai" else _embed_gemini(texts) if provider == "gemini" else []
            if vectors and len(vectors) == len(texts):
                return provider, vectors
        except Exception:
            continue
    return "fallback", []


def _vector_cosine(a: Sequence[float], b: Sequence[float]) -> float:
    dot = sum(x*y for x, y in zip(a, b))
    na = math.sqrt(sum(x*x for x in a)); nb = math.sqrt(sum(y*y for y in b))
    return dot/(na*nb) if na and nb else 0.0


def cross_lingual_query(
    query: str,
    target_language: str,
    chunks: List[Dict[str, Any]] | None = None,
    top_k: int = 8,
) -> Dict[str, Any]:
    target = normalize_language(target_language)
    source_languages = detect_languages(query)
    chunks = chunks or []
    top_k = max(1, min(int(top_k), 25))
    texts = [str(chunk.get("text", "")) for chunk in chunks]
    provider, vectors = _embedding_vectors([query] + texts) if chunks else ("fallback", [])
    scored: List[Dict[str, Any]] = []
    if vectors and len(vectors) == len(chunks) + 1:
        qv = vectors[0]
        for idx, chunk in enumerate(chunks, start=1):
            lexical = _lexical_score(query, texts[idx-1])
            semantic = _vector_cosine(qv, vectors[idx])
            score = 0.80 * semantic + 0.20 * min(1.0, lexical / 8.0)
            scored.append({"score": round(score, 6), "semantic_score": round(semantic, 6), "lexical_score": round(lexical, 6), **chunk})
        mode = f"multilingual-embeddings:{provider}+lexical-rerank"
    else:
        for chunk in chunks:
            body = str(chunk.get("text", ""))
            lexical = _lexical_score(query, body)
            scored.append({"score": round(lexical, 6), "semantic_score": None, "lexical_score": round(lexical, 6), **chunk})
        mode = "deterministic-cross-lingual-rerank"
    scored.sort(key=lambda x: x["score"], reverse=True)
    return {
        "query": query,
        "detected_languages": source_languages,
        "target_language": target,
        "matches": scored[:top_k],
        "retrieval_mode": mode,
        "semantic_provider": provider,
    }


def voice_contract() -> Dict[str, Any]:
    return {
        "status": "voice-ready-contract",
        "stt_languages": list(SUPPORTED_LANGUAGES.keys()),
        "tts_languages": list(SUPPORTED_LANGUAGES.keys()),
        "pipeline": ["audio", "speech-to-text", "language-detection", "multilingual-teacher", "verification", "text-to-speech"],
        "providers": {
            "stt": os.getenv("LYCEUM_MULTILINGUAL_STT", "provider-adapter"),
            "tts": os.getenv("LYCEUM_MULTILINGUAL_TTS", "provider-adapter"),
        },
    }


def capability_matrix() -> Dict[str, Any]:
    return {
        "level": 8,
        "name": "Multilingual Teacher",
        "supported_language_count": len(SUPPORTED_LANGUAGES),
        "supported_languages": SUPPORTED_LANGUAGES,
        "india_launch_languages": ["hi", "ur", "bn", "ta", "te", "mr", "gu", "kn", "ml", "pa", "or", "as", "ne", "mai", "bho", "kok", "sd", "sa", "ks", "en"],
        "natural_code_switching": True,
        "romanized_input": True,
        "native_script_detection": True,
        "translation_intent_routing": True,
        "cross_lingual_semantic_retrieval": True,
        "embedding_provider": _embedding_provider() if _embedding_provider() != "auto" else "auto(openai/gemini)+deterministic-fallback",
        "regional_analogy_engine": True,
        "technical_term_guardrail": True,
        "response_verification": True,
        "learning_graph_context": True,
        "provider_abstraction": ["gemini", "groq", "openai", "local-fallback"],
        "voice_pipeline_contract": True,
        "speech_provider": os.getenv("LYCEUM_MULTILINGUAL_STT", "provider-adapter"),
        "tts_provider": os.getenv("LYCEUM_MULTILINGUAL_TTS", "provider-adapter"),
    }
