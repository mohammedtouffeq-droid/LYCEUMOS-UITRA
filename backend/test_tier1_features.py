import os, json, sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from services.tier1_learning import adaptive_diagnostic, low_bandwidth_events, explain_moment, make_micro_pause, wait_what, make_cheat_sheet

def test_adaptive_diagnostic_ends_early_after_mastery():
    qs=adaptive_diagnostic('Algebra'); assert len(qs)==7

def test_30_second_moment_context_and_three_line_shape():
    out=explain_moment('test-user','m1',31.5,'Velocity is displacement per unit time.','hi')
    assert out['window_seconds']==30 and len(out['explanation'].splitlines())==3

def test_micro_pause_is_five_seconds():
    out=make_micro_pause('test-user','m1',60,'Momentum'); assert out['pause_seconds']==5 and len(out['options'])==4

def test_wait_what_pauses_and_replays():
    out=wait_what('test-user','m1','Velocity depends on displacement and time.','en'); assert out['pause_playback'] and out['replay_last_sentence']

def test_cheat_sheet_sections():
    out=make_cheat_sheet('test-user','Physics','F = ma\nNewton 1687\nVelocity: displacement/time\nCommon trap: confuse speed and velocity')
    assert set(out['sections'])=={'formulas','dates','definitions','traps'} and all(k in out['sections'] for k in out['sections'])

def test_low_bandwidth_is_compact_sse():
    out=list(low_bandwidth_events([{'type':'text','value':'hello'},{'type':'delta','value':'world'}])); assert all(x.startswith('data:') and x.endswith('\n\n') for x in out)
