import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))

from services.multilingual_level8 import (
    SUPPORTED_LANGUAGES, build_prompt, capability_matrix, cross_lingual_query,
    detect_languages, detect_script, normalize_language, prepare_input,
    teaching_intent, verify_response,
)


def test_30_language_launch_set_and_aliases():
    assert len(SUPPORTED_LANGUAGES) >= 30
    for code in ['hi','ur','bn','ta','te','mr','gu','kn','ml','pa','or','as','ne','mai','bho','kok','sd','sa','ks','en']:
        assert code in SUPPORTED_LANGUAGES
    assert normalize_language('Hindi') == 'hi'
    assert normalize_language('en-IN') == 'en'


def test_native_and_roman_detection():
    assert detect_script('वेक्टर क्या होता है?') == 'devanagari'
    assert 'hi' in detect_languages('वेक्टर क्या होता है?')
    assert 'hi' in detect_languages('vector kya hota hai')
    assert 'en' in detect_languages('what is velocity?')
    assert 'ta' in detect_languages('enna velocity epdi work aagum')


def test_intent_routing():
    assert teaching_intent('translate photosynthesis into Hindi') == 'translation'
    assert teaching_intent('bhai velocity samjha') == 'teaching'
    assert teaching_intent('give me a quiz on vectors') == 'assessment'


def test_prompt_has_learning_and_guardrails():
    p = build_prompt('velocity kya hota hai?', 'hi', 'hi', {'medium':'english-medium'}, {'weak_topics':['kinematics']}, 'teaching')
    assert 'KEEP' in p or 'keep' in p
    assert 'velocity' in p
    assert 'PERSONAL LEARNING GRAPH CONTEXT' in p
    assert 'code, variable names' in p


def test_retrieval_fallback_is_ranked():
    out = cross_lingual_query('velocity', 'hi', [
        {'id':1,'text':'Velocity is displacement per unit time.'},
        {'id':2,'text':'Photosynthesis uses light.'},
    ])
    assert out['matches'][0]['id']==1
    assert out['retrieval_mode'] in {'deterministic-cross-lingual-rerank'} or out['retrieval_mode'].startswith('multilingual-embeddings:')


def test_response_verification_catches_changed_units():
    result = verify_response('A car moves at 20 m/s.', 'A car moves fast.', 'hi', 'teaching', use_ai=False)
    assert result['passed'] is False
    assert any('units' in issue for issue in result['issues'])


def test_capabilities_are_feature_complete():
    c=capability_matrix()
    assert c['level']==8
    assert c['supported_language_count'] >= 30
    assert c['natural_code_switching'] is True
    assert c['romanized_input'] is True
    assert c['translation_intent_routing'] is True
    assert c['cross_lingual_semantic_retrieval'] is True
    assert c['technical_term_guardrail'] is True
    assert c['response_verification'] is True
    assert c['learning_graph_context'] is True


def test_prepare_input_contract():
    x = prepare_input('vector kya hota hai', 'hi')
    assert x['target_language']=='hi'
    assert x['intent']=='teaching'
    assert x['script']=='latin'
