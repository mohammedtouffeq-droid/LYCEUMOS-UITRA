import os
import sys

# Ensure backend root is in python path
backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

os.environ.setdefault('JWT_SECRET', 'video-library-test-' + 'x' * 40)

import pytest
from fastapi.testclient import TestClient
from main import app
from deps import get_current_user
from domains.video_library.youtube_provider import YouTubeProvider
import database

ST = {'user_id': 'vl-student-1', 'role': 'student'}
TE = {'user_id': 'vl-teacher-1', 'role': 'teacher'}
AD = {'user_id': 'vl-admin-1', 'role': 'admin'}
IA = {'user_id': 'vl-institution-admin', 'role': 'institution_admin'}

@pytest.fixture(autouse=True)
def overrides():
    database.init_db()
    from scripts.seed_video_library import seed_video_library
    seed_video_library()
    yield
    app.dependency_overrides.clear()

def client(user=None):
    if user:
        app.dependency_overrides[get_current_user] = lambda: user
    else:
        app.dependency_overrides.clear()
    return TestClient(app)

# -------------------------------------------------------------
# Test 1: YouTube URL Extraction (All Known Formats)
# -------------------------------------------------------------
def test_youtube_url_extraction():
    provider = YouTubeProvider()
    
    cases = [
        ("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"),
        ("https://youtu.be/dQw4w9WgXcQ", "dQw4w9WgXcQ"),
        ("https://youtu.be/dQw4w9WgXcQ?t=120", "dQw4w9WgXcQ"),
        ("https://www.youtube.com/embed/dQw4w9WgXcQ", "dQw4w9WgXcQ"),
        ("https://www.youtube.com/v/dQw4w9WgXcQ", "dQw4w9WgXcQ"),
        ("https://www.youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ"),
        ("https://www.youtube.com/live/dQw4w9WgXcQ?feature=share", "dQw4w9WgXcQ"),
        ("https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PLr6-LZUE-g7", "dQw4w9WgXcQ"),
        ("dQw4w9WgXcQ", "dQw4w9WgXcQ"),  # Raw 11-char ID
    ]
    
    for url, expected_id in cases:
        extracted = provider.extract_video_id(url)
        assert extracted == expected_id, f"Failed for {url}: got {extracted}, expected {expected_id}"
    
    # Invalid URLs should return None
    assert provider.extract_video_id("https://vimeo.com/123456") is None
    assert provider.extract_video_id("not-a-valid-youtube-id") is None
    assert provider.extract_video_id("") is None

# -------------------------------------------------------------
# Test 2: Ingestion & Exact Title Preservation (Layer A / Layer B)
# -------------------------------------------------------------
def test_exact_title_preservation_and_deduplication():
    with client(AD) as c:
        exact_original_title = "Real Numbers Class 10 Maths Chapter 1 | Full Concept in One Shot (Hindi)"
        payload = {
            "youtube_url_or_id": "https://www.youtube.com/watch?v=TESTNUM0001",
            "channel_id": "dear-sir",
            "language": "Hindi",
            "subject": "Mathematics",
            "grade": "10",
            "board": "CBSE",
            "chapter": "Real Numbers",
            "topic": "Euclid Division Lemma & Fundamental Theorem of Arithmetic",
            "verified_title": exact_original_title
        }
        
        # 1. Ingest
        resp = c.post('/api/video-lectures/ingest', json=payload)
        assert resp.status_code == 200, resp.text
        data = resp.json()
        assert data["original_title"] == exact_original_title
        assert data["youtube_video_id"] == "TESTNUM0001"
        assert data["language"] == "Hindi"
        assert data["subject"] == "Mathematics"
        assert data["chapter"] == "Real Numbers"
        assert data["topic"] == "Euclid Division Lemma & Fundamental Theorem of Arithmetic"
        lecture_id = data["id"]
        
        # 2. Ingest again with same video ID (deduplication check)
        dup_payload = dict(payload)
        dup_payload["topic"] = "Updated Topic Scope"
        resp2 = c.post('/api/video-lectures/ingest', json=dup_payload)
        assert resp2.status_code == 200
        data2 = resp2.json()
        assert data2["id"] == lecture_id  # Same ID, not a new row!
        assert data2["topic"] == "Updated Topic Scope"
        assert data2["original_title"] == exact_original_title

# -------------------------------------------------------------
# Test 3: Catalog Hierarchical Navigation (Languages, Subjects, Chapters)
# -------------------------------------------------------------
def test_catalog_hierarchical_queries():
    with client(ST) as c:
        # Languages
        lang_resp = c.get('/api/video-lectures/languages')
        assert lang_resp.status_code == 200
        langs = lang_resp.json()["languages"]
        assert len(langs) > 0
        lang_names = [l["language"] for l in langs]
        assert "Hindi" in lang_names or "English" in lang_names
        
        # Subjects for Hindi
        sub_resp = c.get('/api/video-lectures/subjects?language=Hindi')
        assert sub_resp.status_code == 200
        subs = sub_resp.json()["subjects"]
        assert len(subs) > 0
        
        # Chapters
        first_sub = subs[0]["subject"]
        chap_resp = c.get(f'/api/video-lectures/chapters?language=Hindi&subject={first_sub}')
        assert chap_resp.status_code == 200
        assert "chapters" in chap_resp.json()

# -------------------------------------------------------------
# Test 4: Search & Filtering Queries
# -------------------------------------------------------------
def test_search_and_filtering():
    with client(ST) as c:
        # 1. Filter by language
        r1 = c.get('/api/video-lectures?language=Hindi&limit=10')
        assert r1.status_code == 200
        items1 = r1.json()["items"]
        assert all(item["language"] == "Hindi" for item in items1)
        
        # 2. Search by keyword
        r2 = c.get('/api/video-lectures?q=Numbers&limit=10')
        assert r2.status_code == 200
        items2 = r2.json()["items"]
        assert len(items2) > 0
        # Check that query matches either title, chapter or topic
        for item in items2:
            text = (item["original_title"] + " " + item["chapter"] + " " + (item["topic"] or "")).lower()
            assert "number" in text or "num" in text

# -------------------------------------------------------------
# Test 5: Learner Action Telemetry (Bookmark, Watch, Report)
# -------------------------------------------------------------
def test_learner_actions():
    with client(ST) as c:
        # Fetch an existing lecture ID
        list_resp = c.get('/api/video-lectures?limit=1')
        assert list_resp.status_code == 200
        items = list_resp.json()["items"]
        assert len(items) > 0
        lecture_id = items[0]["id"]
        
        # 1. Watch Start
        ws = c.post(f'/api/video-lectures/{lecture_id}/watch-start')
        assert ws.status_code == 200
        assert ws.json()["status"] == "recorded"
        
        # 2. Watch Complete
        wc = c.post(f'/api/video-lectures/{lecture_id}/watch-complete', json={
            "watched_seconds": 450,
            "total_seconds": 600,
            "completed": True
        })
        assert wc.status_code == 200
        assert wc.json()["status"] == "recorded"
        
        # 3. Bookmark
        bm = c.post(f'/api/video-lectures/{lecture_id}/bookmark')
        assert bm.status_code == 200
        assert bm.json()["status"] == "saved"
        
        # 4. Report Broken
        rb = c.post(f'/api/video-lectures/{lecture_id}/report-broken', json={
            "reason": "Video unavailable or region-locked"
        })
        assert rb.status_code == 200
        assert rb.json()["status"] == "reported"

# -------------------------------------------------------------
# Test 6: Role Authorization on Admin Endpoints
# -------------------------------------------------------------
def test_admin_authorization():
    # Student should get 403 Forbidden
    with client(ST) as c:
        r = c.post('/api/video-lectures/ingest', json={
            "youtube_url_or_id": "https://www.youtube.com/watch?v=TEST_UNAUTH",
            "channel_id": "test-channel",
            "language": "Hindi",
            "subject": "Math",
            "chapter": "Algebra"
        })
        assert r.status_code == 403
    
    # Institution Admin should be allowed
    with client(IA) as c:
        r = c.post('/api/video-lectures/ingest', json={
            "youtube_url_or_id": "https://www.youtube.com/watch?v=TEST_AUTH_IA",
            "channel_id": "physics-wallah",
            "language": "English",
            "subject": "Physics",
            "chapter": "Motion",
            "verified_title": "Class 11 Physics Motion in a Straight Line"
        })
        assert r.status_code == 200

# -------------------------------------------------------------
# Test 7: Channels Registry
# -------------------------------------------------------------
def test_channels_registry():
    with client(ST) as c:
        resp = c.get('/api/video-lectures/channels')
        assert resp.status_code == 200
        channels = resp.json()["channels"]
        assert len(channels) >= 20  # We seeded 29 curated channels
        
        # Check channel structure
        sample = channels[0]
        assert "channel_name" in sample
        assert "youtube_channel_url" in sample
        assert "primary_language" in sample
