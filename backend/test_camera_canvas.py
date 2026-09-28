import json
from unittest.mock import patch
from services.camera_canvas import _normalize_scene, _recompute

def test_scene_normalization_and_recompute():
    scene=_normalize_scene({'title':'Triangle','kind':'geometry','confidence':0.91,'nodes':[{'id':'A','x':100,'y':100},{'id':'B','x':400,'y':100},{'id':'C','x':100,'y':400}], 'edges':[{'id':'AB','a':'A','b':'B'},{'id':'AC','a':'A','b':'C'}], 'constraints':[{'type':'horizontal','a':'A','b':'B'}], 'equations':[{'id':'e1','latex':'AB = 300'}]})
    _recompute(scene)
    assert len(scene['nodes'])==3
    assert scene['nodes'][1]['y']==100
    assert scene['derived'][0]['length_canvas']==300

def test_scene_rejects_unknown_nodes_and_constraints():
    scene=_normalize_scene({'nodes':[{'id':'A','x':0,'y':0},{'id':'A','x':50,'y':50},{'id':'B','x':100,'y':100}], 'edges':[{'a':'A','b':'Z'}], 'constraints':[{'type':'horizontal','a':'A','b':'Z'}]})
    assert [n['id'] for n in scene['nodes']]==['A','B']
    assert scene['edges']==[]
    assert scene['constraints']==[]
