"""Local-only school workflow. All records are synthetic."""
import os
import secrets

os.environ.setdefault("ENVIRONMENT", "test")
os.environ.setdefault("JWT_SECRET", secrets.token_hex(32))
os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import update
import auth
import database as db
from main import app
from database.school import work


def fixtures(password):
    url = db.engine.url
    isolated = (db.engine.dialect.name == "postgresql" and url.host == "127.0.0.1"
                and url.port == 55441 and url.database == "school_test" and url.username == "lyceum_test"
                and os.getenv("LYCEUM_STRICT_POSTGRES") == "1")
    if (db.engine.dialect.name != "sqlite" and not isolated) or os.environ["ENVIRONMENT"] != "test":
        raise RuntimeError("Fictional accounts require an isolated test database.")
    if not isolated:
        db.init_db()
    hashed, salt = auth.hash_password(password)
    people = {"teacher": "teacher", "tutor": "teacher", "sam": "student", "lee": "student",
              "kim": "student", "admin": "institution_admin"}
    for key, role in people.items():
        assert db.create_user("sc_" + key, key.title(), role, hashed, salt)
    iid = db.create_institution("sc_admin", {"name":"Example College"})
    for key, role in people.items():
        if key != "kim":
            db.add_institution_member(iid, "sc_" + key, role)
    return iid


@pytest.fixture(scope="module")
def cohort():
    password = secrets.token_urlsafe(24)
    iid = fixtures(password)
    with TestClient(app) as client:
        yield client, iid, password


def test_school_session(cohort):
    client, _, password = cohort
    assert client.get("/api/school/me").status_code == 401
    response = client.post("/api/auth/login", json={"user_id":"sc_sam", "password":password})
    assert response.status_code == 200
    assert client.get("/api/school/me").json()["user"] == "sc_sam"
    assert client.post("/api/auth/logout").status_code == 200
    assert client.get("/api/school/me").status_code == 401


def test_school_round_trip(cohort):
    client, iid, _ = cohort

    def send(who, path, payload=None, status=200):
        token = auth.create_token("sc_" + who, db.get_user("sc_" + who)["role"])
        res = client.request("GET" if payload is None else "POST", "/api/school" + path,
                             headers={"Authorization":"Bearer " + token}, json=payload)
        assert res.status_code == status, (path, res.text)
        return res.json()

    create = f"/institutions/{iid}/sections"
    group = {"name":"MPC 1", "subject":"Maths"}
    send("sam", create, group, 403)
    send("teacher", create, dict(group, teacher="sc_tutor"), 403)
    sid = send("admin", create, dict(group, teacher="sc_teacher"), 201)["id"]
    other = send("teacher", create, dict(group, name="MPC 2"), 201)["id"]
    url = f"/sections/{sid}"
    send("sam",url, status=403)
    send("tutor",url, status=403)
    send("kim",url, status=403)
    send("teacher",url+"/enroll",{"student":"sc_kim"},422)
    for student in ["sc_sam","sc_lee"]:
        send("teacher",url+"/enroll",{"student":student})
    send("teacher",url+"/enroll",{"student":"sc_sam"},409)
    assert send("sam","/me")["sections"][0]["id"] == sid
    item = {"title":"Matrices","prompt":"Find the determinant."}
    send("sam",url+"/tasks",item,403)
    send("teacher",url+"/tasks",dict(item,title="  "),422)
    tid = send("teacher",url+"/tasks",item,201)["id"]
    path = url + f"/tasks/{tid}"
    send("sam",path+"/submit",{"student":"sc_lee","answer":"44"},422)
    first = send("sam",path+"/draft",{"answer":"private rough work"})
    assert first == {"submitted": False, "version": 1}
    assert send("teacher",url)["drafts"] == send("teacher",url)["work"] == []
    assert send("teacher",url)["report"]["submitted"] == 0
    assert send("lee",url)["drafts"] == []
    assert send("sam",url)["drafts"][0]["answer"] == "private rough work"
    send("teacher",path+"/grade",{"student":"sc_sam","feedback":"no","score":90},409)
    send("sam",path+"/submit",{"answer":"stale"},409)
    send("sam",path+"/draft",{"answer":"correction","version":1})
    send("sam",path+"/draft",{"answer":"old","version":1},409)
    send("sam",path+"/submit",{"answer":"44","version":2},201)
    send("sam",path+"/draft",{"answer":"cannot replace","version":3},409)
    send("sam",path+"/submit",{"answer":"9"},409)
    mark = {"student":"sc_sam","score":0,"feedback":"Check signs"}
    send("sam",path+"/grade",mark,403)
    send("teacher",path+"/grade",dict(mark,score=101),422)
    send("teacher",path+"/grade",dict(mark,score=True),422)
    send("teacher",f"/sections/{other}/enroll",{"student":"sc_sam"})
    send("teacher",f"/sections/{other}/tasks/{tid}/grade",mark,409)
    send("teacher",path+"/grade",mark)
    send("teacher",path+"/grade",mark,409)
    qid = send("sam",url+"/questions",{"text":"Why subtract?"},201)["id"]
    reply = url + f"/questions/{qid}/reply"
    send("lee",reply,{"text":"answer"},403)
    send("teacher",reply,{"text":"Use ad minus bc."})
    assert send("teacher",url)["report"] == {"assigned":2,"submitted":1,"graded":1,"mean":0}
    report = send("sam",url)
    assert report["templates"] == report["diagnostics"] == []
    assert report["roster"] == [] and report["questions"][0]["reply"] == "Use ad minus bc."
    assert report["work"][0]["answer"] == "44" and report["work"][0]["score"] == 0
    peer = send("lee",url)
    assert peer["questions"] == peer["work"] == peer["roster"] == []
    send("teacher",url+"/remove",{"student":"sc_sam"})
    send("sam",url,status=403)
    assert send("teacher",url)["report"]["submitted"] == 0
    with db.engine.begin() as conn:
        conn.execute(update(db.institution_memberships).where(
            db.institution_memberships.c.user_id=="sc_lee").values(status="inactive"))
    send("lee",url,status=403)
    assert send("lee","/me")["sections"] == []
    with db.engine.connect() as conn:
        assert conn.execute(work.select().where(work.c.task_id==tid)).scalar() == tid


@pytest.mark.parametrize("answer, expected", [
    ("−8, 15, 7, 1 × 1", "correct"), ("23", "review"), ("8,15,23,1x1","sign"),
    ("-7,15,8,1x1","products"), ("-8,15,8,1x1","sum"), ("-8,15,7,2x2","shape"),
    ("-8,15,7,wrong","review"), ("-8,15,7,1x1,0","review")
])
def test_matrix_review(answer, expected):
    from routers.school_matrix import classify
    assert classify(answer,-8,15) == expected


def test_all_matrix_forms():
    from routers.school_matrix import templates, summaries
    assert len(templates()) == 6
    for task in templates():
        task["id"] = 7
        key = "-8, 15, 7, 1×1" if task["form"] == "A" else "10, -18, -8, 1×1"
        result = summaries([task], [{"task_id": 7, "answer": key}], 2)[0]
        assert result["key"] == key and result["counts"] == {"correct":1} and result["missing"] == 1
        assert not summaries([dict(task,prompt="changed")], [], 2)
