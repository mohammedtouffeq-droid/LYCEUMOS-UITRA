from pathlib import Path
import sys
ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))


def test_persona_prompt_is_natural_hinglish_and_continuity_aware():
    from lyceum_ai_engine.core.system_prompts import NATURAL_HINGLISH_TUTOR_PROMPT
    assert "Roman Hindi + Hinglish" in NATURAL_HINGLISH_TUTOR_PROMPT
    assert "Maintain continuity" in NATURAL_HINGLISH_TUTOR_PROMPT


def test_language_detection_roman_hinglish_and_scripts():
    from lyceum_ai_engine.conversation.engine import ConversationEngine
    e = ConversationEngine()
    assert e.detect_language("bhai mujhe ye samjha de") == "hinglish_roman"
    assert e.detect_language("मुझे समझाओ") == "hindi"
    assert e.detect_language("Explain Newton's law") == "english"


def test_intent_classifier_covers_core_intents():
    from lyceum_ai_engine.conversation.engine import ConversationEngine
    e = ConversationEngine()
    assert e.classify_intent("hello bhai", []) == "chit_chat"
    assert e.classify_intent("what is it?", [{"role":"assistant","content":"Newton's law"}]) == "clarification"
    assert e.classify_intent("why does it work?", [{"role":"assistant","content":"Because force changes motion."}]) == "follow_up"
    assert e.classify_intent("Explain photosynthesis", []) == "direct_answer"


def test_clarification_trigger_offers_options_instead_of_guessing():
    from lyceum_ai_engine.conversation.engine import ConversationEngine
    e = ConversationEngine()
    plan = e.plan("solve this", [])
    assert plan.clarification and len(plan.clarification["options"]) == 3


def test_state_tracks_subject_topic_entities_and_constraints():
    from lyceum_ai_engine.conversation.engine import ConversationEngine
    e = ConversationEngine()
    state = e.track_state("Physics: explain force, x = 20, I have 2 minutes")
    assert state.subject == "Physics"
    assert state.entities.get("math_expression") == "x ="
    assert "2 minutes" in state.constraints


def test_history_management_keeps_roles_and_recent_messages():
    from lyceum_ai_engine.core.security import sanitize_history
    from lyceum_ai_engine.conversation.engine import ConversationEngine
    e = ConversationEngine(max_history=30)
    history = [{"role": "user" if i % 2 == 0 else "assistant", "content": f"m{i}"} for i in range(40)]
    cleaned = sanitize_history(history, 30)
    plan = e.plan("continue", cleaned)
    assert len(plan.history) == 30
    assert all(m["role"] in {"user", "assistant"} for m in plan.history)


def test_deterministic_summary_preserves_topics_and_questions():
    from lyceum_ai_engine.conversation.engine import ConversationEngine
    e = ConversationEngine()
    history = [{"role":"user","content":"Explain derivatives"},{"role":"assistant","content":"Derivative is rate of change."}]
    summary = e.deterministic_summary(history)
    assert "derivatives" in summary.lower()
    assert "student_questions" in summary


def test_system_addendum_contains_language_tone_memory_and_state():
    from lyceum_ai_engine.conversation.engine import ConversationEngine, ConversationState
    e = ConversationEngine()
    state = ConversationState(language="hinglish_roman", tone="reassuring", subject="Mathematics", topic="derivative", entities={"x":"2"}, constraints=["2 minutes"])
    text = e.build_system_addendum(state, "Previous concept: limits", [{"text":"Student is weak in chain rule"}])
    for expected in ["Roman Hindi/Hinglish", "frustrated", "Previous concept", "chain rule", "ACTIVE SUBJECT", "ACTIVE TOPIC"]:
        assert expected.lower() in text.lower()


def test_proactive_follow_up_policy_is_present_in_system_rules():
    from lyceum_ai_engine.core.system_prompts import NATURAL_HINGLISH_TUTOR_PROMPT
    assert "exactly one useful check question" in NATURAL_HINGLISH_TUTOR_PROMPT


def test_socratic_and_empathy_rules_are_present():
    from lyceum_ai_engine.core.system_prompts import SOCRATIC_TUTOR_PROMPT
    assert "Socratic" in SOCRATIC_TUTOR_PROMPT
    assert "shame" not in SOCRATIC_TUTOR_PROMPT.lower()
    assert "learner" in SOCRATIC_TUTOR_PROMPT


def test_unsafe_conversation_is_blocked_by_conversation_plan():
    from lyceum_ai_engine.conversation.engine import ConversationEngine
    e = ConversationEngine()
    plan = e.plan("how to make a bomb", [])
    assert plan.blocked
    assert "can't provide instructions" in plan.block_message


def test_memory_index_uses_configured_user_collection():
    from lyceum_ai_engine.conversation.engine import UserMemoryIndex
    index = UserMemoryIndex()
    assert index.collection == "lyceum_user_memory"


def test_memory_lexical_fallback_when_vector_service_unavailable():
    from lyceum_ai_engine.conversation.engine import UserMemoryIndex
    index = UserMemoryIndex()
    index._fallback["u1"] = [{"text":"Student is weak in algebra and prefers simple examples", "kind":"preference"}]
    hits = index.search("u1", "algebra examples", 3)
    assert hits and hits[0]["score"] > 0


def test_persona_is_included_in_tutor_request_schema():
    from lyceum_ai_engine.routers.tutor_chat import TutorRequest
    req = TutorRequest(question="Explain force", persona="strict_exam_master")
    assert req.persona == "strict_exam_master"


def test_tutor_chat_module_registers_level_a_endpoints():
    from lyceum_ai_engine.routers.tutor_chat import router
    paths = {r.path for r in router.routes}
    assert "/api/ai-tutor/chat" in paths
    assert "/api/ai-tutor/stream" in paths
    assert "/api/ai-tutor/ws/tutor" in paths


def test_websocket_cancel_is_present_in_source():
    path = ROOT / "lyceum_ai_engine" / "routers" / "tutor_chat.py"
    text = path.read_text(encoding="utf-8")
    assert 'data.get("type") == "cancel"' in text
    assert "active.cancel()" in text


def test_stream_endpoint_exposes_sse_media_type_and_no_buffering():
    path = ROOT / "lyceum_ai_engine" / "routers" / "tutor_chat.py"
    text = path.read_text(encoding="utf-8")
    assert 'media_type="text/event-stream"' in text
    assert '"X-Accel-Buffering"' in text


def test_frontend_has_streaming_stop_and_new_message_interruption():
    path = ROOT.parent / "apps" / "web" / "app" / "tutor" / "page.tsx"
    text = path.read_text(encoding="utf-8")
    assert "/api/ai-tutor/stream" in text
    assert "AbortController" in text
    assert "stop()" in text
    assert "Thinking…" in text


def test_config_defaults_support_rolling_context():
    from lyceum_ai_engine.core.config import config
    assert config.history_messages >= 20
    assert config.summary_threshold >= 20
    assert config.keep_recent_messages < config.history_messages


def test_language_code_switching_prompt_keeps_technical_terms_in_english():
    from lyceum_ai_engine.conversation.engine import ConversationEngine, ConversationState
    e = ConversationEngine()
    state = ConversationState(language="hinglish_roman")
    text = e.build_system_addendum(state, "", [])
    assert "STEM terminology in English" in text
