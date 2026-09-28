import os
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from services.voice_level7 import capabilities, _voice_instructions

def test_capabilities_shape():
    c=capabilities()
    assert c['level']==7
    assert c['full_duplex'] is False or isinstance(c['full_duplex'], bool)
    assert c['latency_target_ms']==300

def test_instructions_use_context():
    text=_voice_instructions({'display_name':'Learner','language':'Hindi','level':'basic','recent_topic':'photosynthesis'})
    assert 'Learner' in text and 'Hindi' in text and 'photosynthesis' in text
