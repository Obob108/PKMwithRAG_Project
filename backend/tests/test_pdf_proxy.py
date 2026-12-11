"""PDF doc tu link: may chu tai ho trong bo nho, chong SSRF, khong luu file."""
import httpx
import pytest

from app.services import pdf_proxy
from app.services.pdf_proxy import ProxyError, check_public_url, fetch_pdf, file_name_of

PDF = b"%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF"
ok_check = lambda url: None  # noqa: E731  (bo qua DNS trong test)


def run(handler, url="https://example.com/a.pdf", **kw):
    return fetch_pdf(url, max_bytes=kw.pop("max_bytes", 1024 * 1024), check=kw.pop("check", ok_check),
                     transport=httpx.MockTransport(handler), **kw)


def test_fetch_ok_and_file_name():
    data, name = run(lambda req: httpx.Response(200, content=PDF))
    assert data == PDF and name == "a.pdf"
    assert file_name_of("https://x.vn/uploads/Cam%20nang") == "Cam nang.pdf"


def test_follows_redirect_and_rechecks_each_hop():
    seen = []

    def handler(req):
        if req.url.path == "/start":
            return httpx.Response(302, headers={"location": "http://127.0.0.1/secret.pdf"})
        return httpx.Response(200, content=PDF)

    def check(url):
        seen.append(url)
        if "127.0.0.1" in url:
            raise ProxyError(400, "noi bo")

    with pytest.raises(ProxyError) as e:
        run(handler, url="https://example.com/start", check=check)
    assert e.value.status == 400 and len(seen) == 2


def test_rejects_non_pdf_and_too_big_and_errors():
    with pytest.raises(ProxyError) as e:
        run(lambda req: httpx.Response(200, content=b"<html>login</html>"))
    assert e.value.status == 415
    with pytest.raises(ProxyError) as e:
        run(lambda req: httpx.Response(200, content=PDF + b"x" * 5000), max_bytes=1000)
    assert e.value.status == 413
    with pytest.raises(ProxyError) as e:
        run(lambda req: httpx.Response(403))
    assert e.value.status == 502


@pytest.mark.parametrize("url", [
    "ftp://example.com/a.pdf", "file:///etc/passwd", "http://127.0.0.1/a.pdf", "http://localhost/a.pdf",
    "http://10.0.0.5/a.pdf", "http://169.254.169.254/latest/meta-data", "http://[::1]/a.pdf",
    "https://example.com:5433/a.pdf",
])
def test_check_public_url_blocks_internal(url):
    with pytest.raises(ProxyError):
        check_public_url(url)


def test_endpoint_requires_login_and_returns_pdf_without_storing(tmp_path, monkeypatch):
    from fastapi.testclient import TestClient

    from app.core.config import Settings
    from app.core.db import connect
    from app.core.security import hash_password
    from app.main import create_app
    from tests.dbutil import database_url_for
    from tests.fakes import FakeEmbedder, FakeLLM, FakeMailer, FakeStores

    s = Settings(_env_file=None, data_dir=tmp_path, database_url=database_url_for(tmp_path), jwt_secret="test-secret")
    app = create_app(s, embedder=FakeEmbedder(dim=1024), llm=FakeLLM("x"), stores=FakeStores(), mailer=FakeMailer())
    calls = []

    def fake_fetch(url, *, max_bytes):
        calls.append(url)
        if "bad" in url:
            raise ProxyError(415, "Link không trả về file PDF")
        return PDF, "tai lieu.pdf"

    with TestClient(app) as c:
        app.state.pdf_fetch = fake_fetch
        conn = connect(s.database)
        conn.execute("INSERT INTO users(username, email, password_hash) VALUES (?, ?, ?)",
                     ("alice", "alice@gmail.com", hash_password("pw-alice")))
        conn.commit()
        conn.close()
        assert c.get("/api/pdf-proxy", params={"url": "https://x.vn/a.pdf"}).status_code == 401
        tok = c.post("/api/auth/login", data={"username": "alice", "password": "pw-alice"}).json()["access_token"]
        h = {"Authorization": f"Bearer {tok}"}
        r = c.get("/api/pdf-proxy", params={"url": "https://x.vn/a.pdf"}, headers=h)
        assert r.status_code == 200 and r.content == PDF
        assert r.headers["content-type"] == "application/pdf"
        assert r.headers["cache-control"] == "no-store"
        assert r.headers["content-disposition"].startswith("inline;")
        r = c.get("/api/pdf-proxy", params={"url": "https://x.vn/bad"}, headers=h)
        assert r.status_code == 415 and "PDF" in r.json()["detail"]
    assert calls == ["https://x.vn/a.pdf", "https://x.vn/bad"]
    assert not list(tmp_path.rglob("*.pdf"))  # khong ghi file nao xuong dia


def test_tls_context_adds_only_intermediates_and_keeps_full_chain_check():
    import ssl

    from app.services import pdf_proxy

    ctx = pdf_proxy.tls_context()
    assert ctx.verify_mode == ssl.CERT_REQUIRED and ctx.check_hostname
    assert not ctx.verify_flags & ssl.VERIFY_X509_PARTIAL_CHAIN  # chung chi them vao khong tu lam goc duoc
    extra = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    extra.load_verify_locations(cafile=str(pdf_proxy.EXTRA_INTERMEDIATES))
    certs = extra.get_ca_certs()
    assert certs and all(c["subject"] != c["issuer"] for c in certs)  # khong cai nao tu ky
    assert any(dict(x[0] for x in c["subject"]).get("commonName") == "Root YE" for c in certs)
