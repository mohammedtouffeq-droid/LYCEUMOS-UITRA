"""V7 regression checks kept as a real pytest test instead of import-time assertions."""
import importlib
from sqlalchemy import create_engine


def test_v7_regression(tmp_path, monkeypatch):
    monkeypatch.setenv('DATABASE_URL', f'sqlite:///{tmp_path}/v7.db')
    monkeypatch.setenv('JWT_SECRET', 'a'*40)
    import database, database.core as core
    eng=create_engine(f'sqlite:///{tmp_path}/v7.db',pool_pre_ping=True)
    core.engine=eng; core.DATABASE_URL=f'sqlite:///{tmp_path}/v7.db'; database.engine=eng
    import sys
    for name,mod in list(sys.modules.items()):
        if name.startswith('database.') and hasattr(mod,'engine'):
            mod.engine=eng
    database.init_db()
    from services import learning_intelligence as v7_intelligence
    assert database.get_or_create_preferences('demo')['daily_minutes'] == 30
    assert database.update_preferences('demo','advanced',60,'en')['preferred_level'] == 'advanced'
    cid=database.create_course('teacher','Physics','Science'); nid=database.add_note(cid,'Motion','Velocity\n- Acceleration\nKinematics:')
    concept=database.upsert_concept(nid,'Motion','motion'); assert concept > 0
    assert database.get_knowledge_graph(nid)['nodes']
    database.log_learning_event('demo','lesson_opened','note',nid)
    assert database.get_learning_events('demo')[0]['event_type']=='lesson_opened'
    assert database.search_learning_content('Motion')[0]['title']=='Motion'
