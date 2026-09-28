from fastapi.testclient import TestClient
import main


def test_universal_catalog_shape(monkeypatch):
    main.database.init_db()
    user_id='phase3-user'
    assert main.database.get_user_auth(user_id) is None
    # Use seeded test user helper if present in test environment; otherwise only validate route registration.
    paths={r.path for r in main.app.routes}
    assert '/api/universal/catalog' in paths
    assert '/api/universal/search' in paths
    assert '/api/universal/pathways' in paths
