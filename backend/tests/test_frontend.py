"""Self-host: backend phuc vu ban build giao dien (FRONTEND_DIST) cung origin voi API."""
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app
from tests.dbutil import database_url_for
from tests.fakes import FakeEmbedder, FakeLLM, FakeStores


def _client(tmp_path, dist):
    s = Settings(_env_file=None, data_dir=tmp_path, database_url=database_url_for(tmp_path), jwt_secret="t",
                 frontend_dist=str(dist))
    return TestClient(create_app(s, embedder=FakeEmbedder(dim=1024), llm=FakeLLM("x"), stores=FakeStores()))


def _make_dist(tmp_path):
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text("<html>RFW</html>", encoding="utf-8")
    (dist / "sw.js").write_text("// sw", encoding="utf-8")
    (dist / "assets" / "app-abc123.js").write_text("console.log(1)", encoding="utf-8")
    (tmp_path / "secret.txt").write_text("bi mat", encoding="utf-8")
    return dist


def test_serves_index_files_and_spa_fallback(tmp_path):
    with _client(tmp_path, _make_dist(tmp_path)) as c:
        assert c.get("/").text == "<html>RFW</html>"
        assert c.get("/ghi-chu/123").text == "<html>RFW</html>"  # duong dan cua SPA -> index.html
        r = c.get("/assets/app-abc123.js")
        assert r.text == "console.log(1)" and "immutable" in r.headers["cache-control"]
        assert c.get("/sw.js").headers["cache-control"] == "no-cache"
        assert r.headers["content-type"].startswith("text/javascript")  # Windows: registry hay khai text/plain


def test_pwa_icons_and_manifest_have_right_type_and_missing_assets_are_404(tmp_path):
    dist = _make_dist(tmp_path)
    (dist / "icons").mkdir()
    png = b"\x89PNG\r\n\x1a\n" + b"\x00" * 16
    (dist / "icons" / "icon-192.png").write_bytes(png)
    (dist / "manifest.webmanifest").write_text('{"name": "RFW"}', encoding="utf-8")
    with _client(tmp_path, dist) as c:
        r = c.get("/icons/icon-192.png")
        assert r.status_code == 200 and r.content == png
        assert r.headers["content-type"] == "image/png"  # khong bi fallback ve index.html
        m = c.get("/manifest.webmanifest")
        assert m.headers["content-type"].startswith("application/manifest+json")
        assert m.headers["cache-control"] == "no-cache"
        # icon / asset khong ton tai: 404 that, khong tra trang HTML
        assert c.get("/icons/khong-co.png").status_code == 404
        assert c.get("/assets/cu-da-xoa-123.js").status_code == 404
        assert c.get("/ghi-chu/abc").text == "<html>RFW</html>"  # duong dan SPA van ve index.html


def test_api_still_works_and_unknown_api_is_404_json(tmp_path):
    with _client(tmp_path, _make_dist(tmp_path)) as c:
        assert c.get("/health").json() == {"status": "ok"}
        assert c.get("/api/config").status_code == 200
        r = c.get("/api/khong-co")
        assert r.status_code == 404 and r.json()["detail"] == "Not Found"


def test_no_path_traversal(tmp_path):
    with _client(tmp_path, _make_dist(tmp_path)) as c:
        assert "bi mat" not in c.get("/../secret.txt").text
        assert "bi mat" not in c.get("/%2e%2e/secret.txt").text


def test_missing_build_only_serves_api(tmp_path):
    with _client(tmp_path, tmp_path / "chua-build") as c:
        assert c.get("/health").status_code == 200
        assert c.get("/").status_code == 404
