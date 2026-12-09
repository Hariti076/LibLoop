import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(ROOT))

from app.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.seed import seed_database  # noqa: E402


@pytest.fixture(scope="module")
def client(tmp_path_factory):
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed_database(db)
    db.close()
    with TestClient(app) as c:
        yield c


def auth(client: TestClient, email: str, password: str) -> dict:
    r = client.post("/api/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_login_roles(client):
    lib = auth(client, "admin@libloop.demo", "LibLoop@123")
    me = client.get("/api/auth/me", headers=lib)
    assert me.json()["role"] == "librarian"
    stu = auth(client, "student@libloop.demo", "Student@123")
    me2 = client.get("/api/auth/me", headers=stu)
    assert me2.json()["role"] == "student"


def test_student_cannot_access_overview(client):
    stu = auth(client, "student@libloop.demo", "Student@123")
    r = client.get("/api/overview", headers=stu)
    assert r.status_code == 403


def test_register_book_and_unique_qr(client):
    lib = auth(client, "admin@libloop.demo", "LibLoop@123")
    book = client.post(
        "/api/books",
        headers=lib,
        json={
            "title": "Hackathon Textbook",
            "author": "Demo Author",
            "category": "Programming",
            "department": "CSE",
            "isbn": "9781111111111",
        },
    )
    assert book.status_code == 200
    book_id = book.json()["id"]
    c1 = client.post(
        "/api/copies",
        headers=lib,
        json={"book_id": book_id, "accession_number": "ACC-TEST-9001", "floor": "1", "rack": "Z", "shelf": "1"},
    )
    c2 = client.post(
        "/api/copies",
        headers=lib,
        json={"book_id": book_id, "accession_number": "ACC-TEST-9002", "floor": "1", "rack": "Z", "shelf": "2"},
    )
    assert c1.status_code == 200 and c2.status_code == 200
    assert c1.json()["copy_uid"] != c2.json()["copy_uid"]
    dup = client.post(
        "/api/copies",
        headers=lib,
        json={"book_id": book_id, "accession_number": "ACC-TEST-9001", "floor": "1", "rack": "Z", "shelf": "3"},
    )
    assert dup.status_code == 400


def test_qr_png_decodable(client):
    from io import BytesIO

    from PIL import Image

    lib = auth(client, "admin@libloop.demo", "LibLoop@123")
    copies = client.get("/api/copies", headers=lib).json()
    assert copies
    png = client.get(f"/api/copies/{copies[0]['id']}/qr.png")
    assert png.status_code == 200
    assert png.headers["content-type"].startswith("image/png")
    assert len(png.content) > 100
    img = Image.open(BytesIO(png.content))
    assert img.size[0] > 0 and img.size[1] > 0
    assert copies[0]["qr_payload"]
    assert copies[0]["copy_uid"] in copies[0]["qr_payload"] or copies[0]["qr_payload"].startswith("http")


def test_issue_return_and_duplicate_prevention(client):
    lib = auth(client, "admin@libloop.demo", "LibLoop@123")
    stu = auth(client, "priya@libloop.demo", "Student@123")
    copies = client.get("/api/copies", headers=lib, params={"status": "available"}).json()
    assert copies
    copy_uid = copies[0]["copy_uid"]

    req = client.post(
        "/api/circulation/requests",
        headers=stu,
        json={"copy_uid": copy_uid, "request_type": "issue"},
    )
    assert req.status_code == 200, req.text
    request_id = req.json()["id"]

    dup_req = client.post(
        "/api/circulation/requests",
        headers=stu,
        json={"copy_uid": copy_uid, "request_type": "issue"},
    )
    assert dup_req.status_code == 400

    approved = client.post(
        f"/api/circulation/requests/{request_id}/review",
        headers=lib,
        json={"approve": True},
    )
    assert approved.status_code == 200, approved.text

    # Duplicate issue of same physical copy must fail
    other = auth(client, "karthik@libloop.demo", "Student@123")
    again = client.post(
        "/api/circulation/requests",
        headers=other,
        json={"copy_uid": copy_uid, "request_type": "issue"},
    )
    assert again.status_code == 400

    lookup = client.get("/api/copies/lookup", headers=lib, params={"copy_uid": copy_uid})
    assert lookup.json()["status"] == "issued"

    ret = client.post(
        "/api/circulation/requests",
        headers=stu,
        json={"copy_uid": copy_uid, "request_type": "return"},
    )
    assert ret.status_code == 200
    # Still issued until librarian approves
    lookup2 = client.get("/api/copies/lookup", headers=lib, params={"copy_uid": copy_uid})
    assert lookup2.json()["status"] == "issued"

    done = client.post(
        f"/api/circulation/requests/{ret.json()['id']}/review",
        headers=lib,
        json={"approve": True},
    )
    assert done.status_code == 200
    lookup3 = client.get("/api/copies/lookup", headers=lib, params={"copy_uid": copy_uid})
    assert lookup3.json()["status"] == "available"


def test_overview_metrics(client):
    lib = auth(client, "admin@libloop.demo", "LibLoop@123")
    r = client.get("/api/overview", headers=lib)
    assert r.status_code == 200
    body = r.json()
    assert body["total_copies"] > 0
    assert "weekly_circulation" in body


def test_bulk_import_duplicate_detection(client):
    lib = auth(client, "admin@libloop.demo", "LibLoop@123")
    csv_data = (
        "title,author,isbn,category,department,publisher,description,accession_number,floor,rack,shelf,condition\n"
        "Import Book,Import Author,9782222222222,General,CSE,Pub,Desc,ACC-IMP-1,1,A,1,Good\n"
        "Import Book,Import Author,9782222222222,General,CSE,Pub,Desc,ACC-IMP-1,1,A,1,Good\n"
    )
    r = client.post(
        "/api/copies/import",
        headers=lib,
        files={"file": ("import.csv", csv_data, "text/csv")},
    )
    assert r.status_code == 200
    body = r.json()
    assert body["created_copies"] == 1
    assert body["skipped"] >= 1
