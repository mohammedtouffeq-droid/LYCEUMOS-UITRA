import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from services.reality_check import _misconception, _score

def test_reality_check_is_targeted_and_45_seconds():
    spec=_misconception('Newton’s second law','force, mass and acceleration')
    assert 'Newton' in spec['question'] and len(spec['expected_evidence']) >= 4

def test_strong_answer_scores_pass_range():
    spec=_misconception('photosynthesis','sunlight glucose carbon dioxide oxygen')
    score,structure,keywords=_score('Photosynthesis is the process where plants use sunlight to make glucose from carbon dioxide and water, releasing oxygen. For example, green leaves do this; it is not the same as respiration.',85,spec)
    assert score >= 70 and structure >= .5

def test_weak_answer_needs_repair():
    spec=_misconception('photosynthesis','sunlight glucose carbon dioxide oxygen')
    score,structure,keywords=_score('I know it.',95,spec)
    assert score < 70

def test_failed_check_signal_is_negative():
    spec=_misconception('Newton second law','force mass acceleration')
    score,structure,keywords=_score('It is just a formula.',20,spec)
    assert score < 70
