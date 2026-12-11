"""Lay PDF tu mot duong link ho trinh duyet de hien canh ghi chu (tinh nang "PDF doc tu link").

Vi sao can: nhieu trang (vd trang truong dai hoc) gui header X-Frame-Options / CSP frame-ancestors nen trinh duyet
CHAN nhung PDF cua ho vao iframe cua trang khac; mot so trang con bat tai xuong (Content-Disposition: attachment)
hoac khong cho doc cheo nguon (CORS). May chu cua ung dung tai PDF ve, giu trong BO NHO va tra thang cho trinh duyet
(Cache-Control: no-store): KHONG ghi ra dia, KHONG luu CSDL, KHONG lap chi muc.

Chong SSRF (nguoi dung bat may chu goi vao mang noi bo, vd http://127.0.0.1:5433 hay 169.254.169.254 cua VPS):
- chi http/https, chi cong 80/443;
- phan giai ten mien, MOI dia chi IP phai la IP cong cong (ip.is_global);
- tu xu ly chuyen huong (toi da 5 lan) va kiem tra lai dia chi o moi buoc;
- gioi han dung luong (doc dan, vuot thi dung) va thoi gian;
- noi dung phai bat dau bang chu ky %PDF.
Han che da biet: van con khe DNS rebinding (ten mien doi IP giua luc kiem tra va luc ket noi). Du cho do an ~10
nguoi dung; chat hon thi ket noi thang vao IP da kiem tra.
"""
import functools
import ipaddress
import socket
import ssl
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

import httpx

MAX_REDIRECTS = 5
USER_AGENT = "Mozilla/5.0 (compatible; RFW-PDF-Viewer/1.0)"
EXTRA_INTERMEDIATES = Path(__file__).with_name("extra_intermediates.crt")


@functools.lru_cache(maxsize=1)
def tls_context() -> ssl.SSLContext:
    """Goc tin cay cua certifi + vai chung chi TRUNG GIAN (extra_intermediates.crt) de noi chuoi cho cac trang gui
    thieu (trinh duyet tu tai phan thieu qua AIA, Python thi khong). Tat PARTIAL_CHAIN: chuoi van phai ket thuc o mot
    goc tu ky trong certifi, cac chung chi them vao khong the tu minh lam goc tin cay."""
    import certifi

    ctx = ssl.create_default_context(cafile=certifi.where())
    if EXTRA_INTERMEDIATES.exists():
        ctx.load_verify_locations(cafile=str(EXTRA_INTERMEDIATES))
    ctx.verify_flags &= ~ssl.VERIFY_X509_PARTIAL_CHAIN
    return ctx


class ProxyError(Exception):
    def __init__(self, status: int, detail: str):
        super().__init__(detail)
        self.status = status
        self.detail = detail


def check_public_url(url: str) -> None:
    """Nem ProxyError neu link khong phai http(s) cong 80/443 tro toi IP cong cong."""
    parts = urlsplit(url)
    if parts.scheme not in ("http", "https") or not parts.hostname:
        raise ProxyError(400, "Link không hợp lệ: cần bắt đầu bằng http:// hoặc https://")
    try:
        port = parts.port
    except ValueError:
        raise ProxyError(400, "Link không hợp lệ")
    if port not in (None, 80, 443):
        raise ProxyError(400, "Chỉ hỗ trợ link dùng cổng mặc định (80/443)")
    try:
        infos = socket.getaddrinfo(parts.hostname, port or (443 if parts.scheme == "https" else 80),
                                   type=socket.SOCK_STREAM)
    except (socket.gaierror, UnicodeError):
        raise ProxyError(502, "Không tìm thấy máy chủ của link này")
    if not infos:
        raise ProxyError(502, "Không tìm thấy máy chủ của link này")
    for info in infos:
        ip = ipaddress.ip_address(info[4][0].split("%")[0])
        if getattr(ip, "ipv4_mapped", None):
            ip = ip.ipv4_mapped
        if not ip.is_global:
            raise ProxyError(400, "Link trỏ tới địa chỉ nội bộ, không được phép")


def file_name_of(url: str) -> str:
    last = unquote(urlsplit(url).path.rstrip("/").rsplit("/", 1)[-1])
    name = "".join(ch for ch in last if ch.isprintable() and ch not in '"\\/') or "tai-lieu"
    return name if name.lower().endswith(".pdf") else name + ".pdf"


def fetch_pdf(url: str, *, max_bytes: int, timeout: float = 20.0, check=check_public_url,
              transport: httpx.BaseTransport | None = None) -> tuple[bytes, str]:
    """Tai PDF (trong bo nho) -> (noi dung, ten file). Nem ProxyError voi thong bao tieng Viet cho nguoi dung."""
    headers = {"User-Agent": USER_AGENT, "Accept": "application/pdf,*/*;q=0.8"}
    try:
        with httpx.Client(timeout=timeout, follow_redirects=False, headers=headers, transport=transport,
                          verify=tls_context()) as client:
            for _ in range(MAX_REDIRECTS + 1):
                check(url)
                with client.stream("GET", url) as r:
                    if r.is_redirect:
                        loc = r.headers.get("location")
                        if not loc:
                            raise ProxyError(502, "Trang gốc chuyển hướng không hợp lệ")
                        url = urljoin(str(r.url), loc)
                        continue
                    if r.status_code in (401, 403):
                        raise ProxyError(502, "Trang gốc yêu cầu đăng nhập hoặc chặn truy cập (lỗi "
                                              f"{r.status_code}). Hãy dùng nút mở tab mới.")
                    if r.status_code == 404:
                        raise ProxyError(502, "Trang gốc báo không tìm thấy file (404). Kiểm tra lại link.")
                    if r.status_code >= 400:
                        raise ProxyError(502, f"Trang gốc trả lỗi {r.status_code}")
                    cl = r.headers.get("content-length", "")
                    if cl.isdigit() and int(cl) > max_bytes:
                        raise ProxyError(413, f"File PDF lớn hơn {max_bytes // (1024 * 1024)} MB")
                    buf = bytearray()
                    for chunk in r.iter_bytes():
                        buf += chunk
                        if len(buf) > max_bytes:
                            raise ProxyError(413, f"File PDF lớn hơn {max_bytes // (1024 * 1024)} MB")
                    if b"%PDF-" not in bytes(buf[:1024]):
                        raise ProxyError(415, "Link không trả về file PDF (có thể là trang web, hoặc trang "
                                              "cần đăng nhập). Hãy dán link trực tiếp tới file .pdf.")
                    return bytes(buf), file_name_of(url)
            raise ProxyError(502, "Trang gốc chuyển hướng quá nhiều lần")
    except httpx.TimeoutException:
        raise ProxyError(504, "Trang gốc phản hồi quá chậm, thử lại sau")
    except httpx.ConnectError as e:
        if "CERTIFICATE_VERIFY_FAILED" in str(e):
            raise ProxyError(502, "Chứng chỉ bảo mật (HTTPS) của trang gốc không kiểm tra được nên máy chủ không tải hộ. "
                                  "Hãy chọn “Trực tiếp” hoặc mở tab mới.")
        raise ProxyError(502, "Không kết nối được tới trang gốc")
    except httpx.HTTPError:
        raise ProxyError(502, "Không kết nối được tới trang gốc")
