import logging
import mimetypes
import threading
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from .api.admin import router as admin_router
from .api.routes import router
from .core.config import Settings, check_production, config_problems, get_settings
from .core.db import Database
from .core.ratelimit import RateLimiter
from .services.embedding import Embedder
from .services.mailer import ConsoleMailer, SmtpMailer
from .services.event_hub import EventHub
from .services.vector_store import make_vector_stores

log = logging.getLogger(__name__)


def _make_mailer(settings: Settings):
    if settings.smtp_enabled:
        return SmtpMailer(settings.smtp_host, settings.smtp_port, settings.smtp_user, settings.smtp_password,
                          settings.smtp_from or None)
    log.warning("Chua cau hinh SMTP_USER/SMTP_PASSWORD: ma quen mat khau se duoc in ra log thay vi gui email")
    return ConsoleMailer()


def resume_unfinished(app: FastAPI) -> int:
    """Dua lai vao hang doi cac ghi chu ket o 'pending' / 'indexing'.

    Tat / khoi dong lai server (uvicorn --reload khoi dong lai moi lan luu file code) huy hang doi lap chi muc
    (shutdown cancel_futures) va cat ngang ghi chu dang lam: neu khong dua lai, chung ket mai, khong co vector,
    khong co lien ket, khong hoi dap duoc. Ghi chu 'failed' KHONG tu chay lai (co loi that, xem cot error).
    """
    from .api.routes import run_index

    with app.state.db.connection() as conn:
        rows = conn.execute("SELECT id, user_id FROM notes WHERE status IN ('pending', 'indexing') ORDER BY id").fetchall()
    executor = app.state.index_executor
    for r in rows:
        if executor is not None:
            executor.submit(run_index, app, r["user_id"], r["id"])
        else:
            run_index(app, r["user_id"], r["id"])
    if rows:
        log.warning("Lap chi muc lai %d ghi chu bi dang do tu lan chay truoc", len(rows))
    return len(rows)


def create_app(settings: Settings | None = None, *, embedder=None, llm=None, stores=None,
               mailer=None) -> FastAPI:
    """Nhan embedder/llm/stores/mailer tu ngoai de test (ban gia)."""
    settings = settings or get_settings()
    check_production(settings)  # ENVIRONMENT=production ma cau hinh khong an toan -> khong khoi dong
    real_embedder = embedder is None

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        db = app.state.db
        db.init()  # tao / nang cap schema
        ensure = getattr(app.state.stores, "ensure_schema", None)
        if ensure:  # pgvector: bat extension + cot embedding
            ensure()
        if db.is_postgres:  # dong bo truc tiep bang LISTEN/NOTIFY thay vi hoi CSDL moi giay
            app.state.event_hub = EventHub(db.target)
            app.state.event_hub.start()
        settings.upload_dir.mkdir(parents=True, exist_ok=True)
        for problem in config_problems(settings):  # moi truong phat trien: chi canh bao
            log.warning(problem)
        if real_embedder:  # nap BGE-m3 san o luong nen de lan lap chi muc dau khong phai cho
            threading.Thread(target=app.state.embedder.encode, args=(["khoi dong"],), daemon=True).start()
        if app.state.index_executor is not None:
            resume_unfinished(app)
        yield
        if app.state.index_executor is not None:
            app.state.index_executor.shutdown(wait=False, cancel_futures=True)
        if app.state.event_hub is not None:
            app.state.event_hub.stop()
        db.close()

    app = FastAPI(title="Personal Knowledge App", lifespan=lifespan)
    app.state.settings = settings
    app.state.embedder = embedder or Embedder(settings.embedding_model)
    app.state.db = Database(settings.database, pool_size=settings.db_pool_size)
    app.state.stores = stores or make_vector_stores(settings, app.state.db)
    app.state.event_hub = None
    app.state.llm = llm
    app.state.locks = {}
    # Hang doi lap chi muc: MOT luong rieng, cac ghi chu xep hang trong hang doi chu khong ngoi cho khoa tren luong
    # cua server (truoc day tai len 9 file = 9 luong bi giu, cong voi hoi trang thai lien tuc -> het ket noi pool).
    # Test (embedder gia) van chay bang BackgroundTasks de xong ngay truoc khi request tra ve.
    app.state.index_executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix="index") if real_embedder else None
    app.state.login_limiter = RateLimiter(limit=10, window=300)   # chi dem lan dang nhap SAI
    app.state.register_limiter = RateLimiter(limit=5, window=3600)
    app.state.reset_limiter = RateLimiter(limit=5, window=900)       # nhap SAI ma OTP: 5 lan/15 phut/IP
    app.state.forgot_ip_limiter = RateLimiter(limit=10, window=3600)  # xin ma: 10 lan/gio/IP
    app.state.forgot_email_limiter = RateLimiter(limit=3, window=3600)  # xin ma: 3 lan/gio/email
    app.state.pdf_limiter = RateLimiter(limit=30, window=300)  # PDF tu link: 30 lan / 5 phut / tai khoan
    app.state.pdf_fetch = None  # test thay bang ham gia
    app.state.chat_limiter = RateLimiter(limit=20, window=300)  # hoi dap: 20 cau / 5 phut / tai khoan (han muc Gemini)
    app.state.mailer = mailer or _make_mailer(settings)
    app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins,
                       allow_methods=["*"], allow_headers=["*"])
    app.include_router(router)
    app.include_router(admin_router)

    @app.get("/health")
    def health() -> dict:
        return {"status": "ok"}

    if settings.frontend_dist:
        _mount_frontend(app, Path(settings.frontend_dist))  # PHAI dang ky sau cac router /api (route bat moi duong dan)

    return app


# Duoi file tinh cua ban build: thieu thi 404 (khong fallback ve index.html nhu duong dan cua SPA).
_STATIC_EXTS = {".js", ".mjs", ".css", ".map", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".ico",
                ".webmanifest", ".json", ".woff", ".woff2", ".ttf", ".wasm", ".txt"}


def _mount_frontend(app: FastAPI, dist: Path) -> None:
    """Phuc vu ban build React (SPA) cung origin voi API: file co that -> tra file; con lai -> index.html."""
    dist = dist.resolve()
    index = dist / "index.html"
    if not index.is_file():
        log.warning("FRONTEND_DIST=%s khong co index.html: chay `npm run build` trong thu muc frontend. "
                    "Tam thoi chi phuc vu API.", dist)
        return
    log.info("Phuc vu giao dien tu %s", dist)
    # Windows: Python doc kieu MIME tu registry, nhieu may khai .js = text/plain -> trinh duyet tu choi chay module JS
    # (trang trang/den, khong loi). Ghi de bang kieu chuan truoc khi FileResponse doan kieu.
    for mime, ext in (("text/javascript", ".js"), ("text/javascript", ".mjs"), ("text/css", ".css"),
                      ("application/manifest+json", ".webmanifest"), ("image/svg+xml", ".svg"),
                      ("image/png", ".png"), ("image/x-icon", ".ico"), ("application/json", ".json"),
                      ("application/wasm", ".wasm")):
        mimetypes.add_type(mime, ext)

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str) -> FileResponse:
        if path == "api" or path.startswith("api/"):  # API sai duong dan: tra 404 JSON, khong tra trang web
            raise HTTPException(status_code=404, detail="Not Found")
        if path:
            target = (dist / path).resolve()
            if target.is_file() and target.is_relative_to(dist):  # chan ../ ra ngoai thu muc dist
                if path in ("sw.js", "manifest.webmanifest"):
                    cache = "no-cache"  # service worker moi phai toi tay trinh duyet ngay khi build lai
                elif path.startswith("assets/"):
                    cache = "public, max-age=31536000, immutable"  # ten file co hash cua Vite
                else:
                    cache = "public, max-age=3600"
                return FileResponse(target, headers={"Cache-Control": cache})
            # File tinh (icon PWA, JS, CSS...) khong co: tra 404 that thay vi index.html. Neu tra HTML voi kieu text/html,
            # trinh duyet bao "icon khong hop le" / manifest loi ma khong ro vi sao, va service worker con luu nham.
            if Path(path).suffix.lower() in _STATIC_EXTS:
                raise HTTPException(status_code=404, detail="Not Found")
        return FileResponse(index, headers={"Cache-Control": "no-cache"})


app = create_app()
