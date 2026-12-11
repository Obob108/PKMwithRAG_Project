"""Kiem thu API bang TestClient (can fastapi, httpx, argon2: da co trong requirements.txt)."""
import re

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.db import connect
from app.core.security import hash_password
from app.main import create_app
from tests.dbutil import database_url_for
from tests.fakes import FakeEmbedder, FakeLLM, FakeMailer, FakeStores

A = "retrieval augmented generation vector search embeddings"
B = "vector search embeddings faiss index"


@pytest.fixture
def client(tmp_path):
    settings = Settings(_env_file=None, data_dir=tmp_path, database_url=database_url_for(tmp_path),
                        jwt_secret="test-secret", link_threshold=0.3)
    app = create_app(settings, embedder=FakeEmbedder(dim=1024), llm=FakeLLM("Trả lời thử [1]."),
                     stores=FakeStores(), mailer=FakeMailer())
    with TestClient(app) as c:
        conn = connect(settings.database)
        for name in ("alice", "bob"):
            conn.execute("INSERT INTO users(username, email, password_hash) VALUES (?, ?, ?)",
                         (name, f"{name}@gmail.com", hash_password("pw-" + name)))
        conn.commit()
        conn.close()
        yield c


def login(client, name="alice", password=None):
    r = client.post("/api/auth/login", data={"username": name, "password": password or "pw-" + name})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def make_note(client, h, title, content, **extra):
    r = client.post("/api/notes", json={"title": title, "content": content, **extra}, headers=h)
    assert r.status_code == 201, r.text
    return r.json()


def test_health_and_auth(client):
    assert client.get("/health").json() == {"status": "ok"}
    assert client.post("/api/auth/login", data={"username": "alice", "password": "sai"}).status_code == 401
    assert client.post("/api/auth/login", data={"username": "khong-co", "password": "x"}).status_code == 401
    assert client.get("/api/notes").status_code == 401
    assert client.get("/api/notes", headers={"Authorization": "Bearer rac"}).status_code == 401
    assert client.get("/api/me", headers=login(client)).json()["username"] == "alice"


def test_create_indexes_in_background_and_lists(client):
    h = login(client)
    note = make_note(client, h, "KH", A)
    assert note["version"] == 1
    got = client.get(f"/api/notes/{note['id']}", headers=h).json()
    assert got["status"] == "ready"  # tac vu nen da chay xong
    assert [n["title"] for n in client.get("/api/notes", headers=h).json()] == ["KH"]
    assert "content" not in client.get("/api/notes", headers=h).json()[0]


def test_offline_merge_over_http(client):
    h = login(client)
    n = make_note(client, h, "KH", "a\nb\nc\nd\n")
    r1 = client.put(f"/api/notes/{n['id']}", headers={**h, "X-Device-Id": "desktop"},
                    json={"content": "a\nB\nc\nd\n", "base_version": 1})
    assert r1.json()["result"] == "ok"
    r2 = client.put(f"/api/notes/{n['id']}", headers={**h, "X-Device-Id": "phone"},
                    json={"content": "a\nb\nc\nD\n", "base_version": 1})
    body = r2.json()
    assert r2.status_code == 200 and body["result"] == "merged"
    assert body["note"]["content"] == "a\nB\nc\nD\n" and body["note"]["version"] == 3


def test_conflict_over_http(client):
    h = login(client)
    n = make_note(client, h, "KH", "a\nb\nc\n")
    client.put(f"/api/notes/{n['id']}", headers=h, json={"content": "a\nB1\nc\n", "base_version": 1})
    r = client.put(f"/api/notes/{n['id']}", headers=h, json={"content": "a\nB2\nc\n", "base_version": 1})
    assert r.json()["result"] == "conflict" and r.json()["note"]["has_conflict"] is True


def test_validation_and_error_codes(client):
    h = login(client)
    n = make_note(client, h, "KH", "x")
    assert client.put(f"/api/notes/{n['id']}", headers=h, json={"content": "y", "base_version": 9}).status_code == 409
    assert client.put(f"/api/notes/{n['id']}", headers=h, json={"content": "y", "base_version": 0}).status_code == 422
    assert client.put("/api/notes/9999", headers=h, json={"content": "y", "base_version": 1}).status_code == 404
    assert client.post("/api/notes", headers=h, json={"title": "", "content": "x"}).status_code == 422
    other = make_note(client, h, "Khac", "z")
    r = client.put(f"/api/notes/{n['id']}", headers=h,
                   json={"content": "x", "base_version": 1, "title": other["title"]})
    assert r.status_code == 409


def test_users_cannot_touch_each_others_notes(client):
    ha, hb = login(client, "alice"), login(client, "bob")
    n = make_note(client, ha, "Rieng tu", A)
    assert client.get(f"/api/notes/{n['id']}", headers=hb).status_code == 404
    assert client.put(f"/api/notes/{n['id']}", headers=hb, json={"content": "hack", "base_version": 1}).status_code == 404
    assert client.delete(f"/api/notes/{n['id']}", headers=hb).status_code == 404
    assert client.get(f"/api/notes/{n['id']}/related", headers=hb).status_code == 404
    assert client.get("/api/notes", headers=hb).json() == []
    assert client.get(f"/api/notes/{n['id']}", headers=ha).json()["content"] == A


def test_delete_note(client):
    h = login(client)
    n = make_note(client, h, "KH", A)
    assert client.delete(f"/api/notes/{n['id']}", headers=h).status_code == 204
    assert client.get(f"/api/notes/{n['id']}", headers=h).status_code == 404


def test_create_with_client_id_is_idempotent(client):
    h = login(client)
    a = make_note(client, h, "KH", "x", client_id="uuid-1")
    b = make_note(client, h, "KH", "x", client_id="uuid-1")
    assert a["id"] == b["id"] and len(client.get("/api/notes", headers=h).json()) == 1


def test_related_graph_and_search(client):
    h = login(client)
    a = make_note(client, h, "A", A)
    b = make_note(client, h, "B", B)
    rel = client.get(f"/api/notes/{a['id']}/related", headers=h).json()
    assert [r["title"] for r in rel] == ["B"]
    g = client.get("/api/graph", headers=h).json()
    assert len(g["nodes"]) == 2 and len(g["edges"]) == 1
    assert client.get("/api/graph", params={"min_score": 0.99}, headers=h).json()["edges"] == []
    hits = client.get("/api/search", params={"q": "retrieval augmented generation"}, headers=h).json()
    assert hits and hits[0]["title"] == "A"


def test_accept_reject_suggested_links(client):
    h = login(client)
    a = make_note(client, h, "A", A)
    b = make_note(client, h, "B", B)
    url = f"/api/notes/{a['id']}/links/{b['id']}"
    r = client.put(url, json={"status": "rejected"}, headers=h)
    assert r.status_code == 200 and r.json()["status"] == "rejected"
    assert client.get(f"/api/notes/{a['id']}/related", headers=h).json() == []
    hidden = client.get(f"/api/notes/{a['id']}/related", params={"include_rejected": True}, headers=h).json()
    assert [x["status"] for x in hidden] == ["rejected"]
    assert client.get("/api/graph", headers=h).json()["edges"] == []
    assert client.put(url, json={"status": "accepted"}, headers=h).json()["status"] == "accepted"
    g = client.get("/api/graph", params={"min_score": 0.99}, headers=h).json()
    assert len(g["edges"]) == 1 and g["edges"][0]["accepted"] is True
    ex = client.get(f"/api/notes/{a['id']}/links/{b['id']}/explain", headers=h).json()
    assert ex["other_title"] == "B" and ex["pairs"] and ex["pairs"][0]["score"] == ex["score"]
    assert client.get(f"/api/notes/{a['id']}/links/{b['id']}/explain", headers=login(client, "bob")).status_code == 404
    d = client.get("/api/links/decisions", headers=h).json()
    assert len(d["decisions"]) == 1 and d["precision"][0]["accepted"] == 1
    assert client.put(url, json={"status": "maybe"}, headers=h).status_code == 422
    c = make_note(client, h, "C", "nau pho bo voi que va hoa hoi")
    assert client.put(f"/api/notes/{a['id']}/links/{c['id']}", json={"status": "rejected"},
                      headers=h).status_code == 404
    assert client.put(url, json={"status": "rejected"}, headers=login(client, "bob")).status_code == 404


def test_chat_returns_answer_with_sources(client):
    h = login(client)
    make_note(client, h, "A", A)
    r = client.post("/api/chat", headers=h, json={"question": "retrieval augmented generation"})
    assert r.status_code == 200
    body = r.json()
    assert body["answer"] == "Trả lời thử [1]." and body["sources"][0]["title"] == "A"


def test_chat_with_no_notes_says_not_found(client):
    h = login(client)
    r = client.post("/api/chat", headers=h, json={"question": "gi do"})
    assert r.status_code == 200 and "Không tìm thấy" in r.json()["answer"] and r.json()["sources"] == []


def test_chat_when_llm_overloaded_returns_503_with_clear_message(client):
    from app.services.llm import LLMBusy

    class BusyLLM:
        def generate(self, prompt, system=None):
            raise LLMBusy("qua tai")

    client.app.state.llm = BusyLLM()
    h = login(client)
    make_note(client, h, "A", A)
    r = client.post("/api/chat", headers=h, json={"question": "retrieval augmented generation"})
    assert r.status_code == 503 and "quá tải" in r.json()["detail"]


def test_chat_history_saved_per_session(client):
    h = login(client)
    make_note(client, h, "A", A)
    first = client.post("/api/chat", headers=h, json={"question": "retrieval augmented generation"}).json()
    sid = first["session_id"]
    assert sid
    second = client.post("/api/chat", headers=h, json={"question": "hoi tiep", "session_id": sid}).json()
    assert second["session_id"] == sid
    other = client.post("/api/chat", headers=h, json={"question": "cuoc moi"}).json()
    assert other["session_id"] != sid

    sessions = client.get("/api/chat/sessions", headers=h).json()
    assert [x["session_id"] for x in sessions] == [other["session_id"], sid]  # moi nhat truoc
    assert sessions[1]["title"] == "retrieval augmented generation" and sessions[1]["messages"] == 4

    msgs = client.get(f"/api/chat/sessions/{sid}", headers=h).json()
    assert [m["role"] for m in msgs] == ["user", "assistant", "user", "assistant"]
    assert msgs[0]["content"] == "retrieval augmented generation"
    assert msgs[1]["content"] == "Trả lời thử [1]." and msgs[1]["sources"][0]["title"] == "A"


def test_chat_history_is_private_and_deletable(client):
    h, hb = login(client), login(client, "bob")
    make_note(client, h, "A", A)
    sid = client.post("/api/chat", headers=h, json={"question": "retrieval augmented generation"}).json()["session_id"]
    assert client.get("/api/chat/sessions", headers=hb).json() == []
    assert client.get(f"/api/chat/sessions/{sid}", headers=hb).status_code == 404
    assert client.delete(f"/api/chat/sessions/{sid}", headers=hb).status_code == 404
    # bob gui session_id cua alice: phien cua alice khong bi chen them
    client.post("/api/chat", headers=hb, json={"question": "chen vao", "session_id": sid})
    assert len(client.get(f"/api/chat/sessions/{sid}", headers=h).json()) == 2

    assert client.delete(f"/api/chat/sessions/{sid}", headers=h).status_code == 204
    assert client.get(f"/api/chat/sessions/{sid}", headers=h).status_code == 404
    assert client.get("/api/chat/sessions", headers=h).json() == []


def test_failed_chat_is_not_saved(client):
    from app.services.llm import LLMBusy

    class BusyLLM:
        def generate(self, prompt, system=None):
            raise LLMBusy("qua tai")

    client.app.state.llm = BusyLLM()
    h = login(client)
    make_note(client, h, "A", A)
    assert client.post("/api/chat", headers=h, json={"question": "retrieval augmented generation"}).status_code == 503
    assert client.get("/api/chat/sessions", headers=h).json() == []


def test_sync_changes_feed(client):
    h = login(client)
    cursor = client.get("/api/sync/changes", headers=h).json()
    assert cursor == {"cursor": 0, "events": []}
    n = make_note(client, h, "KH", "a")
    client.put(f"/api/notes/{n['id']}", headers={**h, "X-Device-Id": "phone"}, json={"content": "b", "base_version": 1})
    feed = client.get("/api/sync/changes", params={"since": 0}, headers=h).json()
    assert [e["type"] for e in feed["events"]] == ["created", "updated"]
    assert feed["events"][1]["device_id"] == "phone"
    after = client.get("/api/sync/changes", params={"since": feed["cursor"]}, headers=h).json()
    assert after == {"cursor": feed["cursor"], "events": []}
    assert client.get("/api/sync/changes", params={"since": 0}, headers=login(client, "bob")).json()["events"] == []


def test_sse_streams_events(client):
    h = login(client)
    make_note(client, h, "KH", "a")
    with client.stream("GET", "/api/events", params={"since": 0, "max_seconds": 2}, headers=h) as r:
        assert r.status_code == 200
        body = "".join(r.iter_text())
    assert "event: note" in body and '"type": "created"' in body


def test_upload_markdown(client):
    h = login(client)
    r = client.post("/api/notes/upload", headers=h,
                    files={"file": ("Ghi_chu.md", "# Tieu de\nnoi dung".encode("utf-8"), "text/markdown")})
    assert r.status_code == 201 and r.json()["title"] == "Ghi_chu"
    assert client.post("/api/notes/upload", headers=h,
                       files={"file": ("virus.exe", b"x", "application/octet-stream")}).status_code == 415


# ---------------------------------------------------------------- dang ky, cau hinh, file goc
def test_config_and_register_flow(client):
    assert client.get("/api/config").json() == {"allow_registration": True, "invite_required": False,
                                                "hcaptcha_sitekey": None}
    r = client.post("/api/auth/register", json={"username": "carol", "email": "carol@gmail.com", "password": "matkhau-dai"})
    assert r.status_code == 201
    h = {"Authorization": f"Bearer {r.json()['access_token']}"}
    assert client.get("/api/me", headers=h).json()["username"] == "carol"
    assert client.post("/api/auth/login", data={"username": "carol", "password": "matkhau-dai"}).status_code == 200
    # trung ten (khong phan biet hoa thuong), mat khau ngan, ky tu la
    assert client.post("/api/auth/register", json={"username": "CAROL", "email": "carol2@gmail.com", "password": "matkhau-dai"}).status_code == 409
    assert client.post("/api/auth/register", json={"username": "dave", "email": "dave@gmail.com", "password": "ngan"}).status_code == 422
    assert client.post("/api/auth/register", json={"username": "d a v e", "email": "dave@gmail.com", "password": "matkhau-dai"}).status_code == 422


def test_register_requires_unique_gmail(client):
    def reg(username, email):
        return client.post("/api/auth/register", json={"username": username, "email": email, "password": "matkhau-dai"})
    assert reg("dave", "").status_code == 422
    for bad in ("dave@yahoo.com", "dave@gmail.co", "dave gmail.com", ".dave@gmail.com", "da..ve@gmail.com"):
        assert reg("dave", bad).status_code == 422, bad
    assert client.post("/api/auth/register", json={"username": "dave", "password": "matkhau-dai"}).status_code == 422
    assert reg("dave", "  Dave.Nguyen@Gmail.com ").status_code == 201
    r = reg("dave2", "dave.nguyen@gmail.com")
    assert r.status_code == 409 and "Email" in r.json()["detail"]


def _sent_code(client) -> str:
    """Ma OTP trong email gan nhat (FakeMailer)."""
    to, subject, body = client.app.state.mailer.sent[-1]
    code = re.search(r"\b(\d{6})\b", body).group(1)
    assert code in subject
    return code


def test_forgot_password_same_reply_whether_email_exists(client):
    ok = client.post("/api/auth/forgot-password", json={"email": "ALICE@gmail.com"})
    missing = client.post("/api/auth/forgot-password", json={"email": "ai-do@gmail.com"})
    assert ok.status_code == missing.status_code == 200 and ok.json() == missing.json()
    assert "username" not in ok.json()
    mails = client.app.state.mailer.sent
    assert len(mails) == 1 and mails[0][0] == "alice@gmail.com"
    assert client.post("/api/auth/forgot-password", json={"email": "alice@yahoo.com"}).status_code == 422


def test_reset_password_requires_emailed_code(client):
    old_token = login(client)["Authorization"]
    # Khong co ma / ma sai: khong doi duoc (lo hong cu: chi can email)
    assert client.post("/api/auth/reset-password",
                       json={"email": "alice@gmail.com", "new_password": "mat-khau-moi"}).status_code == 422
    client.post("/api/auth/forgot-password", json={"email": "alice@gmail.com"})
    code = _sent_code(client)
    wrong = "000000" if code != "000000" else "111111"
    r = client.post("/api/auth/reset-password",
                    json={"email": "alice@gmail.com", "code": wrong, "new_password": "mat-khau-moi"})
    assert r.status_code == 400
    assert client.post("/api/auth/login", data={"username": "alice", "password": "pw-alice"}).status_code == 200
    # Ma dung
    r = client.post("/api/auth/reset-password",
                    json={"email": "alice@gmail.com", "code": code, "new_password": "mat-khau-moi"})
    assert r.status_code == 200 and r.json() == {"username": "alice"}
    assert client.post("/api/auth/login", data={"username": "alice", "password": "pw-alice"}).status_code == 401
    assert client.post("/api/auth/login", data={"username": "alice", "password": "mat-khau-moi"}).status_code == 200
    # Token cap truoc khi doi mat khau het hieu luc; ma chi dung mot lan
    assert client.get("/api/me", headers={"Authorization": old_token}).status_code == 401
    assert client.get("/api/me", headers=login(client, "alice", "mat-khau-moi")).status_code == 200
    again = client.post("/api/auth/reset-password",
                        json={"email": "alice@gmail.com", "code": code, "new_password": "mat-khau-khac"})
    assert again.status_code == 400
    # Tai khoan khac khong bi anh huong
    assert client.post("/api/auth/login", data={"username": "bob", "password": "pw-bob"}).status_code == 200


def test_reset_password_unknown_email_gives_same_error(client):
    r = client.post("/api/auth/reset-password",
                    json={"email": "ai-do@gmail.com", "code": "123456", "new_password": "mat-khau-moi"})
    assert r.status_code == 400
    client.post("/api/auth/forgot-password", json={"email": "bob@gmail.com"})
    r2 = client.post("/api/auth/reset-password",
                     json={"email": "bob@gmail.com", "code": "abcdef", "new_password": "mat-khau-moi"})
    assert r2.status_code == 400 and r2.json() == r.json()


def test_reset_password_wrong_codes_are_rate_limited(client):
    client.post("/api/auth/forgot-password", json={"email": "alice@gmail.com"})
    code = _sent_code(client)
    wrong = "000000" if code != "000000" else "111111"
    for _ in range(5):
        assert client.post("/api/auth/reset-password",
                           json={"email": "alice@gmail.com", "code": wrong, "new_password": "mat-khau-moi"}).status_code == 400
    r = client.post("/api/auth/reset-password",
                    json={"email": "alice@gmail.com", "code": code, "new_password": "mat-khau-moi"})
    assert r.status_code == 429


def test_forgot_password_limits_mails_per_email(client):
    for _ in range(5):
        assert client.post("/api/auth/forgot-password", json={"email": "alice@gmail.com"}).status_code == 200
    assert len(client.app.state.mailer.sent) == 3  # toi da 3 email/gio cho moi dia chi


def test_register_disabled_and_invite_code(tmp_path):
    def make(**kw):
        s = Settings(_env_file=None, data_dir=tmp_path / str(len(kw)), database_url=database_url_for(tmp_path),
                     jwt_secret="t", **kw)
        return TestClient(create_app(s, embedder=FakeEmbedder(dim=1024), llm=FakeLLM("x"), stores=FakeStores()))

    with make(allow_registration=False) as c:
        assert c.post("/api/auth/register", json={"username": "eve", "email": "eve@gmail.com", "password": "matkhau-dai"}).status_code == 403
    with make(invite_code="bi-mat") as c:
        assert c.get("/api/config").json()["invite_required"] is True
        assert c.post("/api/auth/register", json={"username": "eve", "email": "eve@gmail.com", "password": "matkhau-dai"}).status_code == 403
        ok = c.post("/api/auth/register", json={"username": "eve", "email": "eve@gmail.com", "password": "matkhau-dai", "invite_code": "bi-mat"})
        assert ok.status_code == 201


def test_login_is_rate_limited_after_failures(client):
    for _ in range(10):
        assert client.post("/api/auth/login", data={"username": "alice", "password": "sai"}).status_code == 401
    assert client.post("/api/auth/login", data={"username": "alice", "password": "sai"}).status_code == 429
    assert client.post("/api/auth/login", data={"username": "alice", "password": "pw-alice"}).status_code == 429


def test_list_full_and_pdf_original_is_stored_and_owner_only(client):
    pymupdf = pytest.importorskip("pymupdf")
    doc = pymupdf.open()
    doc.new_page().insert_text((72, 72), "Retrieval augmented generation with vector search")
    pdf = doc.tobytes()
    ha, hb = login(client, "alice"), login(client, "bob")
    r = client.post("/api/notes/upload", headers=ha, files={"file": ("Bai bao.pdf", pdf, "application/pdf")})
    assert r.status_code == 201, r.text
    n = r.json()
    assert n["source"] == "pdf" and n["has_file"] is True and n["file_name"] == "Bai bao.pdf"
    f = client.get(f"/api/notes/{n['id']}/file", headers=ha)
    assert f.status_code == 200 and f.content.startswith(b"%PDF") and f.headers["content-type"] == "application/pdf"
    assert client.get(f"/api/notes/{n['id']}/file", headers=hb).status_code == 404
    assert client.get(f"/api/notes/{n['id']}/file").status_code == 401
    note_md = make_note(client, ha, "Thuong", "abc")
    assert client.get(f"/api/notes/{note_md['id']}/file", headers=ha).status_code == 404
    assert "content" not in client.get("/api/notes", headers=ha).json()[0]
    assert all("content" in x for x in client.get("/api/notes", params={"full": "true"}, headers=ha).json())
    nodes = {x["title"]: x for x in client.get("/api/graph", headers=ha).json()["nodes"]}
    assert nodes["Bai bao"]["has_file"] is True and nodes["Thuong"]["has_file"] is False
    assert client.delete(f"/api/notes/{n['id']}", headers=ha).status_code == 204
    assert client.get(f"/api/notes/{n['id']}/file", headers=ha).status_code == 404



def test_hcaptcha_required_for_login_and_register(tmp_path, monkeypatch):
    from app.core import captcha
    seen = []

    def fake_verify(secret, token, sitekey=None, timeout=5.0):
        seen.append((secret, token, sitekey))
        return token == "ok-token"

    monkeypatch.setattr(captcha, "verify_hcaptcha", fake_verify)
    s = Settings(_env_file=None, data_dir=tmp_path, database_url=database_url_for(tmp_path), jwt_secret="t",
                 hcaptcha_sitekey="site", hcaptcha_secret="sec")
    with TestClient(create_app(s, embedder=FakeEmbedder(dim=1024), llm=FakeLLM("x"), stores=FakeStores())) as c:
        assert c.get("/api/config").json()["hcaptcha_sitekey"] == "site"
        reg = {"username": "eve", "email": "eve@gmail.com", "password": "matkhau-dai"}
        assert c.post("/api/auth/register", json=reg).status_code == 400
        assert c.post("/api/auth/register", json={**reg, "captcha_token": "sai"}).status_code == 400
        assert c.post("/api/auth/register", json={**reg, "captcha_token": "ok-token"}).status_code == 201
        form = {"username": "eve", "email": "eve@gmail.com", "password": "matkhau-dai"}
        assert c.post("/api/auth/login", data=form).status_code == 400
        assert c.post("/api/auth/login", data={**form, "captcha_token": "sai"}).status_code == 400
        assert c.post("/api/auth/login", data={**form, "captcha_token": "ok-token"}).status_code == 200
    assert ("sec", "ok-token", "site") in seen

# ---------------------------------------------------------------- thu muc
def test_folders_over_http(client):
    h, hb = login(client), login(client, "bob")
    r = client.post("/api/folders", json={"name": "Đồ án"}, headers=h)
    assert r.status_code == 201
    fid = r.json()["id"]
    assert client.post("/api/folders", json={"name": "đồ án"}, headers=h).status_code == 409
    assert client.post("/api/folders", json={"name": ""}, headers=h).status_code == 422
    assert [f["name"] for f in client.get("/api/folders", headers=h).json()] == ["Đồ án"]
    assert client.get("/api/folders", headers=hb).json() == []
    assert client.patch(f"/api/folders/{fid}", json={"name": "x"}, headers=hb).status_code == 404

    n = make_note(client, h, "Trong", A, folder_id=fid)
    assert n["folder_id"] == fid
    up = client.post("/api/notes/upload", headers=h, data={"folder_id": str(fid)},
                     files={"file": ("Tep.md", b"# T\nnoi dung", "text/markdown")})
    assert up.status_code == 201 and up.json()["folder_id"] == fid

    # chuyen ra ngoai (folder_id null) va vao lai; khong gui folder_id thi giu nguyen
    r = client.put(f"/api/notes/{n['id']}", headers=h, json={"content": A, "base_version": 1, "folder_id": None})
    assert r.json()["note"]["folder_id"] is None and r.json()["note"]["status"] == "ready"
    r = client.put(f"/api/notes/{n['id']}", headers=h, json={"content": A, "base_version": 2, "folder_id": fid})
    assert r.json()["note"]["folder_id"] == fid
    r = client.put(f"/api/notes/{n['id']}", headers=h, json={"content": A + " them", "base_version": 3})
    assert r.json()["note"]["folder_id"] == fid

    assert client.patch(f"/api/folders/{fid}", json={"name": "Đồ án tốt nghiệp"}, headers=h).json()["name"] == "Đồ án tốt nghiệp"
    d = client.delete(f"/api/folders/{fid}", headers=h)
    assert d.status_code == 200 and d.json() == {"moved": 2}
    assert all(x["folder_id"] is None for x in client.get("/api/notes", headers=h).json())
    assert len(client.get("/api/notes", headers=h).json()) == 2
    feed = client.get("/api/sync/changes", params={"since": 0}, headers=h).json()["events"]
    assert feed[-1]["type"] == "folder"



def test_attachments_api(client):
    h = login(client)
    png = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32
    r = client.post("/api/attachments", headers=h, files={"file": ("image.png", png, "image/png")},
                    data={"name": "Pasted image 20261120172700.png"})
    assert r.status_code == 201, r.text
    name = r.json()["name"]
    g = client.get("/api/attachments/file", params={"name": name}, headers=h)
    assert g.status_code == 200 and g.content == png and g.headers["content-type"] == "image/png"
    assert g.headers["x-content-type-options"] == "nosniff"
    assert client.get("/api/attachments/file", params={"name": name}, headers=login(client, "bob")).status_code == 404
    svg = b'<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
    bad = client.post("/api/attachments", headers=h, files={"file": ("x.png", svg, "image/png")})
    assert bad.status_code == 415


def test_login_ignores_username_case(client):
    # dang ky "Alice" roi go "alice" van dang nhap duoc (dang ky da chan trung theo lower())
    assert client.post("/api/auth/login", data={"username": "ALICE", "password": "pw-alice"}).status_code == 200
    assert client.post("/api/auth/login", data={"username": "Alice", "password": "sai"}).status_code == 401


def test_chat_is_rate_limited_per_user(client):
    h = login(client)
    make_note(client, h, "A", "noi dung")
    for _ in range(20):
        assert client.post("/api/chat", json={"question": "hoi"}, headers=h).status_code == 200
    assert client.post("/api/chat", json={"question": "hoi"}, headers=h).status_code == 429
    # nguoi khac khong bi anh huong
    assert client.post("/api/chat", json={"question": "hoi"}, headers=login(client, "bob")).status_code == 200


def test_resume_unfinished_reindexes_stuck_notes(client):
    """Server tat giua chung (uvicorn --reload) de ghi chu ket o pending/indexing: khoi dong lai phai chay lai."""
    from app.main import resume_unfinished
    h = login(client)
    a = make_note(client, h, "Ket pending", A)
    b = make_note(client, h, "Ket indexing", B)
    c = make_note(client, h, "Loi that", A)
    app = client.app
    with app.state.db.connection() as conn:
        conn.execute("UPDATE notes SET status = 'pending' WHERE id = ?", (a["id"],))
        conn.execute("UPDATE notes SET status = 'indexing' WHERE id = ?", (b["id"],))
        conn.execute("UPDATE notes SET status = 'failed', error = 'x' WHERE id = ?", (c["id"],))
        conn.commit()
    assert resume_unfinished(app) == 2  # test khong co hang doi: chay ngay
    st = {n["title"]: n["status"] for n in client.get("/api/notes", headers=h).json()}
    assert st == {"Ket pending": "ready", "Ket indexing": "ready", "Loi that": "failed"}


def test_upload_longer_than_edit_limit_is_rejected(client):
    # Ghi chu dai hon gioi han cua lan SUA se khong bao gio dong bo duoc ban sua -> tu choi ngay luc tai len.
    from app.api.routes import MAX_NOTE_CHARS

    h = login(client)
    big = ("a" * 99 + "\n") * (MAX_NOTE_CHARS // 100 + 1)
    r = client.post("/api/notes/upload", headers=h, files={"file": ("Dai.md", big.encode(), "text/markdown")})
    assert r.status_code == 413 and "500.000" in r.json()["detail"]
    ok = ("a" * 99 + "\n") * (MAX_NOTE_CHARS // 100)
    r = client.post("/api/notes/upload", headers=h, files={"file": ("Vua.md", ok.encode(), "text/markdown")})
    assert r.status_code == 201
