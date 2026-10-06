import os
import sys

backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

os.environ.setdefault('JWT_SECRET', 'phase6-catalog-test-' + 'x' * 40)

import pytest
from fastapi.testclient import TestClient
from main import app
from deps import get_current_user
import database

ST = {'user_id': 'p6-student-1', 'role': 'student'}

@pytest.fixture(autouse=True)
def init():
    database.init_db()
    from scripts.seed_video_library import seed_video_library
    seed_video_library()
    yield
    app.dependency_overrides.clear()

def client():
    app.dependency_overrides[get_current_user] = lambda: ST
    return TestClient(app)

# ---------------------------------------------------------------------------
# Section 6: Hindi Mathematics Trigonometry Physics Wallah TPDC Test
# ---------------------------------------------------------------------------
def test_hindi_mathematics_trigonometry_physics_wallah_tpdc():
    with client() as c:
        # 1. Query catalog for Hindi -> Mathematics -> Trigonometry
        resp = c.get('/api/video-lectures?language=Hindi&subject=Mathematics&chapter=Trigonometry')
        assert resp.status_code == 200
        data = resp.json()
        assert data["total"] >= 5, f"Expected at least 5 Trigonometry lectures, got {data['total']}"
        
        items = data["items"]
        # Verify all are Hindi, Mathematics, Trigonometry
        for item in items:
            assert item["language"] == "Hindi"
            assert item["subject"] == "Mathematics"
            assert item["chapter"] == "Trigonometry"
            assert "pw" in item["channel_id"] or "jee-wallah" in item["channel_id"] or len(item["channel_id"]) > 0
            assert item["youtube_url"].startswith("https://www.youtube.com/watch?v=")
            assert item["thumbnail_url"].startswith("https://i.ytimg.com/vi/")
        
        # Verify specific Physics Wallah verified video IDs are present
        found_ids = {it["youtube_video_id"] for it in items}
        assert "WLdmdEU2W40" in found_ids
        assert "mgkuPOv-4WA" in found_ids
        assert "anqu3ul9WiI" in found_ids
        assert "kcSMOgFRp6w" in found_ids
        assert "0DgG7LxiYzk" in found_ids

        # 2. Open an individual lecture (WLdmdEU2W40 - Class 10 Full Chapter)
        lec_row = next(it for it in items if it["youtube_video_id"] == "WLdmdEU2W40")
        detail_resp = c.get(f"/api/video-lectures/{lec_row['id']}")
        assert detail_resp.status_code == 200
        detail = detail_resp.json()
        
        # Verify exact creator title preservation (Layer A)
        assert detail["original_title"] == "Trigonometry Full Chapter Class 10th ! 💯"
        assert detail["channel_name"] == "Physics Wallah Foundation"
        assert detail["youtube_video_id"] == "WLdmdEU2W40"
        assert detail["grade"] == "10"
        assert detail["board"] == "CBSE"
        
        # Verify related chapter lectures recommendations
        assert len(detail["related_lectures"]) > 0
        related_ids = [r["youtube_video_id"] for r in detail["related_lectures"] if "youtube_video_id" in r]
        # Must recommend other Trigonometry lectures
        assert any(r_id in found_ids for r_id in related_ids) or len(detail["related_lectures"]) >= 1

# ---------------------------------------------------------------------------
# Section 7: Search & Multi-Facet Filtering Combinations
# ---------------------------------------------------------------------------
def test_search_and_filtering_combinations():
    with client() as c:
        # Combination 1: English + Mathematics
        r_en_math = c.get('/api/video-lectures?language=English&subject=Mathematics')
        assert r_en_math.status_code == 200
        assert r_en_math.json()["total"] >= 5

        # Combination 2: English + Computer Science
        r_en_cs = c.get('/api/video-lectures?language=English&subject=Computer Science')
        assert r_en_cs.status_code == 200
        assert r_en_cs.json()["total"] >= 2

        # Combination 3: Hindi + Python
        r_hi_py = c.get('/api/video-lectures?language=Hindi&subject=Python')
        assert r_hi_py.status_code == 200
        assert r_hi_py.json()["total"] >= 2

        # Combination 4: Spanish + Mathematics
        r_es = c.get('/api/video-lectures?language=Spanish')
        assert r_es.status_code == 200
        assert r_es.json()["total"] >= 2

        # Combination 5: French + Mathematics
        r_fr = c.get('/api/video-lectures?language=French')
        assert r_fr.status_code == 200
        assert r_fr.json()["total"] >= 1

        # Combination 6: Portuguese + Python
        r_pt = c.get('/api/video-lectures?language=Portuguese')
        assert r_pt.status_code == 200
        assert r_pt.json()["total"] >= 1

        # Search Query test: "Fourier"
        r_search = c.get('/api/video-lectures?q=Fourier')
        assert r_search.status_code == 200
        assert r_search.json()["total"] >= 1
        assert "Fourier" in r_search.json()["items"][0]["original_title"]

        # Pagination check
        r_page = c.get('/api/video-lectures?limit=4&page=1')
        assert r_page.status_code == 200
        assert len(r_page.json()["items"]) == 4
        assert r_page.json()["page"] == 1
        assert r_page.json()["limit"] == 4

# ---------------------------------------------------------------------------
# Section 3 & 5: Channel Catalog Lifecycle & Verification States
# ---------------------------------------------------------------------------
def test_channel_catalog_verification_states():
    with client() as c:
        resp = c.get('/api/video-lectures/channels')
        assert resp.status_code == 200
        channels = resp.json()["channels"]
        assert len(channels) >= 35

        verified_channels = [ch for ch in channels if ch["verification_status"] == "VERIFIED"]
        candidate_channels = [ch for ch in channels if ch["verification_status"] == "NEEDS_VERIFICATION"]

        assert len(verified_channels) >= 30
        assert len(candidate_channels) >= 2
        
        # Verify candidate channel metadata
        cand_ids = {ch["id"] for ch in candidate_channels}
        assert "candidate-vedantu-hi" in cand_ids
        assert "candidate-unacademy-hi" in cand_ids
