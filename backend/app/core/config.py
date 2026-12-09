from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    data_dir: Path = Path("../data")
    # Trong = SQLite (data_dir/app.db) + FAISS. Dat postgresql://user:matkhau@host:5432/ten_csdl de dung PostgreSQL;
    # khi do VECTOR_BACKEND mac dinh la pgvector (vector nam chung bang chunks).
    database_url: str = ""
    db_pool_size: int = 20
    vector_backend: str = ""  # "" = tu chon (pgvector neu PostgreSQL, faiss neu SQLite) | "faiss" | "pgvector"

    # Models
    embedding_model: str = "BAAI/bge-m3"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash"  # doi trong .env neu model nay khong con
    # Model du phong (cach nhau dau phay), dung khi model chinh qua tai (503) / het han muc (429). De trong = khong co.
    gemini_fallback_models: str = ""

    @property
    def gemini_fallbacks(self) -> list[str]:
        return [m.strip() for m in self.gemini_fallback_models.split(",") if m.strip()]

    # "production" (tren VPS): tu choi khoi dong neu cau hinh khong an toan (xem check_production)
    environment: str = "development"

    # Auth
    jwt_secret: str = "change-me"
    jwt_expire_minutes: int = 60 * 24 * 7

    # Dang ky: tat hoac yeu cau ma moi khi trien khai that
    allow_registration: bool = True
    invite_code: str = ""

    # hCaptcha: dat CA HAI de bat (bat buoc giai captcha khi dang nhap/dang ky); de trong = tat
    hcaptcha_sitekey: str = ""
    hcaptcha_secret: str = ""

    # Email (gui ma OTP quen mat khau). Gmail: SMTP_USER = dia chi Gmail, SMTP_PASSWORD = App Password 16 ky tu
    # (bat xac minh 2 buoc roi tao tai https://myaccount.google.com/apppasswords). De trong = in email ra log.
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = ""
    reset_code_minutes: int = 10
    reset_max_attempts: int = 5

    @property
    def smtp_enabled(self) -> bool:
        return bool(self.smtp_user and self.smtp_password)

    @property
    def captcha_enabled(self) -> bool:
        return bool(self.hcaptcha_sitekey and self.hcaptcha_secret)

    # Semantic linking (tau phai chinh bang thuc nghiem, xem SPEC.md muc 4)
    link_top_k: int = 5
    link_threshold: float = 0.65
    link_skip_references: bool = False  # True: bo muc tai lieu tham khao khi tinh lien ket (xem chunking.py)

    # Web
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]
    # Self-host: duong dan toi ban build giao dien (frontend/dist, tao bang `npm run build`). Dat thi backend phuc vu
    # luon giao dien o cung cong 8000 (mot origin, khong can Vite/Nginx). De trong = chi chay API (moi truong dev).
    frontend_dist: str = ""
    max_upload_mb: int = 10
    max_link_pdf_mb: int = 30  # PDF doc tu link (tai ho, khong luu)
    sse_max_seconds: int = 300

# Chat: truy hoi lai supplement s=1 (danh gia test 9/12: cau da nguon all@5 0.72 -> 0.83, khong cau nao te hon)
    chat_use_graph: bool = True
    chat_graph_slots: int = 1

    # Hybrid retrieval
    retrieve_top_k: int = 8
    context_top_k: int = 5
    rrf_k: int = 60

    @property
    def db_path(self) -> Path:
        return self.data_dir / "app.db"

    @property
    def database(self) -> str:
        """Dich ket noi thuc te: DATABASE_URL neu co, nguoc lai file SQLite."""
        return self.database_url or str(self.db_path)

    @property
    def uses_postgres(self) -> bool:
        return self.database.startswith(("postgresql://", "postgres://"))

    @property
    def vectors(self) -> str:
        return self.vector_backend or ("pgvector" if self.uses_postgres else "faiss")

    @property
    def faiss_dir(self) -> Path:
        return self.data_dir / "faiss"

    @property
    def upload_dir(self) -> Path:
        return self.data_dir / "uploads"


WEAK_SECRETS = {"", "change-me", "change-me-to-a-long-random-string", "secret", "test-secret"}


def config_problems(s: Settings) -> list[str]:
    """Nhung cau hinh nguy hiem khi chay that. Rong = on."""
    problems = []
    if s.jwt_secret in WEAK_SECRETS or len(s.jwt_secret) < 32:
        problems.append("JWT_SECRET qua ngan hoac la gia tri mac dinh: ai cung tu ky duoc token. Tao bang "
                        "python -c \"import secrets; print(secrets.token_urlsafe(48))\"")
    if s.uses_postgres and ":pkm@" in s.database_url:
        problems.append("DATABASE_URL dang dung mat khau mac dinh 'pkm' cua docker-compose.yml")
    return problems


def check_production(s: Settings) -> None:
    """ENVIRONMENT=production: co van de thi dung han (khong chay voi cau hinh khong an toan)."""
    problems = config_problems(s)
    if s.environment == "production" and problems:
        raise RuntimeError("Cau hinh khong an toan cho moi truong production:\n- " + "\n- ".join(problems))


@lru_cache
def get_settings() -> Settings:
    return Settings()
