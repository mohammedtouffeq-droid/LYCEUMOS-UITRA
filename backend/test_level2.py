from pathlib import Path
import sys, tempfile
ROOT=Path(__file__).resolve().parent
if str(ROOT) not in sys.path: sys.path.insert(0,str(ROOT))

def test_hierarchical_chunking_keeps_structure():
    from lyceum_ai_engine.ingestion.document_processor import Block
    from lyceum_ai_engine.ingestion.hierarchical_chunker import chunk_blocks
    blocks=[Block('heading','Mechanics',heading_level=1),Block('heading',"Newton's Laws",heading_level=2),
            Block('paragraph','Force equals mass times acceleration.'),Block('heading','Example',heading_level=3),
            Block('paragraph','A 2 kg body accelerates at 3 m/s^2.')]
    chunks=chunk_blocks(blocks,syllabus_id='11-PHY-03',subject='physics',chapter='3')
    assert len(chunks)>=2
    assert any('Newton' in c.title for c in chunks)
    assert any(c.syllabus_id=='11-PHY-03' for c in chunks)

def test_bm25_exact_term_prefers_exact_match():
    from lyceum_ai_engine.retrieval.hybrid_search import bm25_scores
    docs=[{'id':'a','text':'Newton laws of motion'}, {'id':'b','text':'general mechanics'}]
    ranked=bm25_scores('Newton',docs)
    assert ranked and ranked[0][0]['id']=='a'

def test_scope_guard_blocks_unanchored_query():
    from lyceum_ai_engine.core.scope import classify
    d=classify('tell me random internet facts',None,[])
    assert not d.in_scope and d.intent=='out_of_scope'

def test_scope_guard_accepts_grounded_result():
    from lyceum_ai_engine.core.scope import classify
    d=classify('Explain Newton second law','physics',[{'syllabus_id':'11-PHY-03','text':'F=ma'}])
    assert d.in_scope and d.syllabus_id=='11-PHY-03'

def test_graph_fallback_prerequisites():
    from lyceum_ai_engine.graph.knowledge_graph import SyllabusGraph
    with tempfile.TemporaryDirectory() as td:
        g=SyllabusGraph(); g.path=Path(td)/'g.json'; g.data={'nodes':{},'edges':[]}
        g.upsert_node('diff','topic','Differentiation'); g.upsert_node('int','topic','Integration'); g.add_edge('int','PREREQUISITE','diff')
        assert g.prerequisites('int')[0]['id']=='diff'

def test_level2_routes_present():
    import main
    paths=[r.path for r in main.app.routes]
    assert '/api/ai-tutor/knowledge/hybrid-search' in paths
    assert '/api/ai-tutor/knowledge/health' in paths
    assert '/api/ai-tutor/knowledge/syllabus/{node_id}/prerequisites' in paths
