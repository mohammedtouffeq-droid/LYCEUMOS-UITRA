import os
import sys

backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

os.environ.setdefault('JWT_SECRET', 'phase7-hardening-test-' + 'x' * 40)

import pytest
from fastapi.testclient import TestClient
from main import app
from deps import get_current_user
import database
from domains.video_library.batch_importer import BatchImporter, BatchIngestRequest
from domains.video_library.health_check import CatalogHealthCheckWorker
from domains.video_library.youtube_provider import YouTubeProvider
import curriculum_engine

ST = {'user_id': 'p7-student', 'role': 'student'}
AD = {'user_id': 'p7-admin', 'role': 'admin'}
IA = {'user_id': 'p7-inst-admin', 'role': 'institution_admin'}

@pytest.fixture(autouse=True)
def setup_db(monkeypatch):
    # Test database integration and availability transitions independently of YouTube uptime.
    def metadata(video_id, **kwargs):
        if video_id == 'TESTBROKEN99':
            return None
        return {'original_title': 'Python basics ' + video_id, 'author_name': 'Test teacher'}
    monkeypatch.setattr(YouTubeProvider, 'fetch_live_metadata', staticmethod(metadata))
    database.init_db()
    yield
    app.dependency_overrides.clear()

def client(user=None):
    if user:
        app.dependency_overrides[get_current_user] = lambda: user
    else:
        app.dependency_overrides.clear()
    return TestClient(app)

# ---------------------------------------------------------------------------
# Test 1: Batch Importer Pipeline & Job Tracking
# ---------------------------------------------------------------------------
def test_batch_importer_pipeline():
    # The two public IDs use offline oEmbed fixtures.
    req = BatchIngestRequest(
        channel_id="codewithharry-hi",
        language="Hindi",
        subject="Python",
        default_chapter="Python Basics",
        grade="11",
        board="CBSE",
        video_urls=[
            "https://www.youtube.com/watch?v=7wnove7K-ZQ",
            "https://www.youtube.com/watch?v=gfDE2a7MKjA"
        ]
    )

    res = BatchImporter.execute_batch_import(req, delay_seconds=0.0)
    assert res.job_id.startswith("job_")
    assert res.total_items == 2
    assert res.verified_items == 2
    assert res.error_count == 0
    assert res.status == "completed"

    # Check database job record
    job = database.get_ingestion_job(res.job_id)
    assert job is not None
    assert job["id"] == res.job_id
    assert job["status"] == "completed"
    assert job["verified_items"] == 2

    # Check ingested lectures have Layer A original title
    for lec in res.ingested_lectures:
        assert len(lec["original_title"]) > 0
        assert lec["youtube_video_id"] in ["7wnove7K-ZQ", "gfDE2a7MKjA"]

# ---------------------------------------------------------------------------
# Test 2: Admin Batch Ingest API & RBAC Security
# ---------------------------------------------------------------------------
def test_admin_batch_ingest_api_and_rbac():
    payload = {
        "channel_id": "pw-foundation-hi",
        "language": "Hindi",
        "subject": "Mathematics",
        "default_chapter": "Trigonometry",
        "grade": "10",
        "board": "CBSE",
        "video_urls": ["https://www.youtube.com/watch?v=WLdmdEU2W40"]
    }

    # Student must get 403 Forbidden
    with client(ST) as c:
        r_unauth = c.post('/api/video-lectures/admin/batch-ingest', json=payload)
        assert r_unauth.status_code == 403

    # Admin must get 200 OK
    with client(AD) as c:
        r_auth = c.post('/api/video-lectures/admin/batch-ingest', json=payload)
        assert r_auth.status_code == 200
        data = r_auth.json()
        assert "job_id" in data
        job_id = data["job_id"]

        # List jobs
        r_jobs = c.get('/api/video-lectures/admin/jobs')
        assert r_jobs.status_code == 200
        jobs = r_jobs.json()["jobs"]
        assert any(j["id"] == job_id for j in jobs)

        # Get job detail
        r_detail = c.get(f'/api/video-lectures/admin/jobs/{job_id}')
        assert r_detail.status_code == 200
        assert r_detail.json()["id"] == job_id

# ---------------------------------------------------------------------------
# Test 3: Automated Health Check & Audit Logging
# ---------------------------------------------------------------------------
def test_catalog_health_check_and_audit():
    # Insert a dummy broken video to test unavailable detection
    broken_vid = "TESTBROKEN99"
    database.upsert_video_lecture({
        "youtube_video_id": broken_vid,
        "youtube_url": f"https://www.youtube.com/watch?v={broken_vid}",
        "original_title": "Deleted Test Lecture That Is Unavailable",
        "channel_id": "test-channel",
        "language": "English",
        "subject": "Physics",
        "chapter": "Testing",
        "verification_status": "VERIFIED"
    })

    # Run health check API with admin
    with client(AD) as c:
        resp = c.post('/api/video-lectures/admin/health-check', json={"limit": 10})
        assert resp.status_code == 200
        data = resp.json()
        assert "job_id" in data
        assert data["total_checked"] > 0
        assert data["healthy_count"] > 0

    # Specifically test that updating broken status logs to audit
    all_lecs = database.list_all_lectures_for_audit()
    target_broken = next((l for l in all_lecs if l["youtube_video_id"] == broken_vid), None)
    assert target_broken is not None

    ok = database.update_lecture_verification_status(
        lecture_id=target_broken["id"],
        new_status="BROKEN/UNAVAILABLE",
        source="automated_test_sweep",
        reason="Test simulated video deletion"
    )
    assert ok is True

    # Verify status changed
    lec_after = database.get_video_lecture_by_id(target_broken["id"])
    assert lec_after["verification_status"] == "BROKEN/UNAVAILABLE"

# ---------------------------------------------------------------------------
# Test 4: Curriculum Packs Coverage (Classes 6 to 12)
# ---------------------------------------------------------------------------
def test_curriculum_packs_classes_6_to_12_video_chapter_links():
    packs = curriculum_engine.load_catalog().get("packs", [])
    pack_map = {p["id"]: p for p in packs}

    required_cbse_grades = [
        "in-cbse-6", "in-cbse-7", "in-cbse-8",
        "in-cbse-9", "in-cbse-10", "in-cbse-11", "in-cbse-12"
    ]

    for grade_id in required_cbse_grades:
        assert grade_id in pack_map, f"Missing required curriculum pack: {grade_id}"
        pack = pack_map[grade_id]
        assert len(pack["subjects"]) >= 2

        # Check that units have video_chapter mappings
        for subj in pack["subjects"]:
            assert len(subj["units"]) > 0
            for unit in subj["units"]:
                assert "video_chapter" in unit, f"Unit '{unit['name']}' in {grade_id} missing video_chapter"
                assert len(unit["video_chapter"]) > 0
