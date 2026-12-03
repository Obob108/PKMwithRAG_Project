# Personal Knowledge App

Xem SPEC.md de biet pham vi va thiet ke.

## Chay backend (Windows PowerShell)
```
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env      # roi dien GEMINI_API_KEY va JWT_SECRET
uvicorn app.main:app --reload
```
Mo http://127.0.0.1:8000/health va http://127.0.0.1:8000/docs

## Chay test
```
cd backend
pytest
```

## Thử model thật (cần mạng, lần đầu tải BGE-m3 khoảng 2 GB)
```
python scripts/smoke_models.py
```

## Tạo user và nhập thư mục ghi chú
```
python scripts/create_user.py alice --email alice@gmail.com
python scripts/import_folder.py --user alice --dir "C:\duong\dan\thu_muc_ghi_chu"
```
Tiêu đề ghi chú = tên file (không có đuôi), khớp với [[wiki-link]] kiểu Obsidian.

## Tài khoản quản trị (admin)

Admin đăng nhập ở **cùng màn hình đăng nhập**; nếu tài khoản có `role = admin` thì vào thẳng trang quản trị
(danh sách tài khoản, khóa / mở khóa, ghi chú lập chỉ mục lỗi: chỉ tiêu đề + lỗi, không xem được nội dung).
Không có API tự cấp quyền admin, chỉ cấp được từ máy chủ:

```powershell
python scripts/create_user.py root --email root@gmail.com --admin   # tạo admin mới
python scripts/make_admin.py alice                                   # nâng tài khoản có sẵn
python scripts/make_admin.py alice --revoke                          # thu quyền
```

API: `GET /api/admin/users`, `POST /api/admin/users/{id}/lock` | `/unlock`, `GET /api/admin/failed-notes`.
Người dùng thường gọi `/api/admin/*` nhận **403**, chưa đăng nhập nhận **401**. Tài khoản bị khóa: token
đang dùng hết hiệu lực ngay, đăng nhập lại nhận 403 "Tài khoản đã bị khóa".

## Hỏi đáp và chọn ngưỡng τ
```
python scripts/ask.py --user alice "RAG khác gì với semantic linking?"
python scripts/ask.py --user alice "..." --compare        # so vector thuần và truy hồi lai, không gọi LLM
python scripts/ask.py --user alice "..." --graph-weight 0.5
python scripts/sample_links.py --user alice --n 60 --out ../eval/link_sample.csv
```
`sample_links.py` in phân bố cosine giữa các chunk khác ghi chú và ghi file CSV để bạn tự gán nhãn (cột `label`: 1 = thật sự liên quan, 0 = không).

Nhãn ✓ / ✗ bấm trong panel "Liên kết" của ứng dụng cũng là dữ liệu đánh giá: `python scripts/link_precision.py --user alice --out ../eval/link_decisions.csv`
in precision của gợi ý theo từng ngưỡng τ (chỉ đo được τ ≥ `link_threshold` lúc lập chỉ mục, và theo cặp ghi chú chứ không theo cặp chunk).

## Đánh giá gợi ý liên kết (đóng góp 1)
Lấy mẫu ngẫu nhiên, chia tầng theo điểm, từ chính các gợi ý hệ thống đã đưa ra (theo cặp ghi chú), rồi gán nhãn tay:
```
python scripts/sample_suggestions.py sample --user <tên> --n 60 --out ../eval/suggestion_sample.csv
# mở CSV, điền cột label: 1 = thật sự liên quan, 0 = không
python scripts/sample_suggestions.py score --file ../eval/suggestion_sample.csv
```
In precision chung (khoảng tin cậy Wilson 95%), precision theo từng tầng điểm và theo ngưỡng τ, và tỉ lệ cùng thư mục.

## Chấm chất lượng câu trả lời RAG
```
python scripts/answer_eval.py run --user <tên> --questions ../eval/questions.jsonl --part test --n 20 --oos ../eval/out_of_scope.txt
# mở eval/answers.csv, chấm: dung 0-2, du 0-2, bam_nguon 0/1, tu_choi 0/1 (câu ngoài phạm vi)
python scripts/answer_eval.py score --file ../eval/answers.csv
```
Xuất ghi chú của một tài khoản ra .md (để soạn bộ câu hỏi): `python scripts/export_notes.py --user <tên> --out ../eval/export`.
Bộ câu hỏi có thể ghi rõ `"part": "dev"` / `"test"` cho từng câu (vd 20 dev + 40 test); không ghi thì chia xen kẽ.

## Đánh giá truy hồi
Tạo `eval/questions.jsonl` (xem `eval/questions.example.jsonl`), rồi:
```
python scripts/run_eval.py --user alice --questions ../eval/questions.jsonl --weights 0.25,0.5,1.0
```
In bảng R@3, R@5, MRR, all@5 cho vector thuần và truy hồi lai, tách theo loại câu hỏi (direct/multi), và ghi chi tiết từng câu vào `eval/results.csv`.

## Chạy API và đăng nhập thử
```
python -c "import secrets; print(secrets.token_urlsafe(48))"    # dán kết quả vào JWT_SECRET trong .env
uvicorn app.main:app --reload
```
Mở http://127.0.0.1:8000/docs, bấm **Authorize**, nhập username/password (tạo bằng `scripts/create_user.py`),
rồi thử `POST /api/notes`, `PUT /api/notes/{id}` (với base_version), `POST /api/chat`.
Lần chạy đầu, cơ sở dữ liệu cũ tự được nâng lên schema v2 (giữ nguyên ghi chú, chunk, liên kết).

## Chạy giao diện web (cần Node 20+)
```
cd frontend
npm install
npm run dev            # mở http://localhost:5173 (tự chuyển /api sang backend ở cổng 8000)
npm test               # test thư viện đồng bộ/gộp/markdown/graph
```
Chạy backend ở một cửa sổ khác (`uvicorn app.main:app --reload` trong thư mục `backend`). Trên trang đăng nhập bạn có thể
**Đăng ký** tài khoản mới hoặc dùng tài khoản tạo bằng `create_user.py`. Muốn thử trên điện thoại cùng Wi-Fi:
`npm run dev -- --host`, rồi mở `http://<IP máy tính>:5173` (thêm IP đó vào `CORS_ORIGINS` chỉ cần khi KHÔNG đi qua proxy của Vite).

Biến môi trường mới trong `backend/.env`: `ALLOW_REGISTRATION=true|false`, `INVITE_CODE=<mã mời, để trống = không yêu cầu>`.
Sau khi nạp ghi chú bằng `import_folder.py`, các PDF được giữ lại bản gốc để mở trong ứng dụng (cơ sở dữ liệu tự nâng lên schema v3).

## PostgreSQL + pgvector (thay SQLite + FAISS)
Mặc định backend dùng SQLite + FAISS (không cần cài gì thêm). Để dùng PostgreSQL 16 + pgvector (cần Docker Desktop):
```
docker compose up -d db                     # ở thư mục gốc; lần đầu tải image pgvector/pgvector:pg16
cd backend
pip install -r requirements.txt             # thêm psycopg
```
Thêm vào `backend/.env`: `DATABASE_URL=postgresql://pkm:pkm@127.0.0.1:5433/pkm` rồi khởi động lại uvicorn
(schema, extension `vector` và cột `chunks.embedding` tự tạo khi khởi động).

Chép dữ liệu đang có trong SQLite + FAISS sang (giữ nguyên id; chạy một lần, CSDL đích phải rỗng):
```
python scripts/migrate_sqlite_to_pg.py --pg postgresql://pkm:pkm@127.0.0.1:5433/pkm
```
Chạy bộ test trên PostgreSQL (CSDL `pkm_test` riêng, bị xóa sạch mỗi test):
```
$env:TEST_DATABASE_URL = "postgresql://pkm:pkm@127.0.0.1:5433/pkm_test"
python -m pytest
Remove-Item Env:TEST_DATABASE_URL           # quay về chạy test trên SQLite
```
Khác biệt khi chạy PostgreSQL: connection pool (`DB_POOL_SIZE`), đồng bộ trực tiếp bằng LISTEN/NOTIFY (không còn
hỏi CSDL mỗi giây), vector nằm chung bảng `chunks` và ghi cùng transaction với nội dung.

## Self-host trên laptop (Windows) + Tailscale Funnel
Chạy toàn bộ trên laptop, công khai ra Internet bằng HTTPS mà không cần VPS, thẻ quốc tế hay mở cổng router
(mạng nhà hay bị CGNAT). Backend phục vụ luôn giao diện đã build ở cổng 8000, nên chỉ có **một origin**:
không cần Vite, Nginx hay chỉnh CORS. PWA và service worker chạy được vì Funnel cấp HTTPS thật.

```
Trình duyệt / điện thoại ──HTTPS──> https://<tên-máy>.<tailnet>.ts.net (Tailscale Funnel)
                                        │ (đường hầm do laptop chủ động mở ra ngoài)
                                        ▼
                         laptop: uvicorn 127.0.0.1:8000 ── API /api/* + giao diện (frontend/dist)
                                        └── PostgreSQL + pgvector (Docker, 127.0.0.1:5433)
```

### Cấu hình một lần
1. **Mật khẩu PostgreSQL** (backend từ chối chạy production với mật khẩu mặc định `pkm`). Volume đã có dữ liệu thì đổi
   bằng lệnh (dữ liệu giữ nguyên):
   ```
   docker compose exec db psql -U pkm -d pkm -c "ALTER USER pkm PASSWORD 'mat-khau-moi'"
   ```
   rồi tạo file `.env` ở **thư mục gốc** (cạnh `docker-compose.yml`, đã bị git bỏ qua): `POSTGRES_PASSWORD=mat-khau-moi`.
2. **`backend/.env`**:
   ```
   ENVIRONMENT=production
   JWT_SECRET=<python -c "import secrets; print(secrets.token_urlsafe(48))">
   DATABASE_URL=postgresql://pkm:mat-khau-moi@127.0.0.1:5433/pkm
   FRONTEND_DIST=../frontend/dist
   ALLOW_REGISTRATION=false          # đã có đủ tài khoản thì tắt đăng ký (web công khai)
   SMTP_USER=...  SMTP_PASSWORD=...  # Gmail App Password, để gửi OTP quên mật khẩu
   ```
   Đổi `JWT_SECRET` thì các phiên đăng nhập cũ hết hạn, phải đăng nhập lại.
3. **Tailscale**: cài từ https://tailscale.com/download, đăng nhập (Google/GitHub, gói miễn phí, không cần thẻ).
   Trong trang quản trị Tailscale → **DNS**: bật **HTTPS Certificates**. Sau đó mở PowerShell **Run as Administrator**:
   ```
   tailscale funnel --bg 8000
   ```
   Lần đầu lệnh mở trang web để bạn duyệt bật Funnel. Lệnh in ra địa chỉ công khai
   `https://<tên-máy>.<tailnet>.ts.net`. Nhờ `--bg`, Funnel tự chạy lại sau khi khởi động máy;
   tắt bằng `tailscale funnel --bg 8000 off`, xem trạng thái bằng `tailscale funnel status`.
4. **Windows**: Settings → Power → khi cắm sạc *không* sleep; Control Panel → Power Options → "Choose what closing
   the lid does" → *Do nothing* (gập máy vẫn chạy). Docker Desktop → Settings → *Start when you sign in*.

### Mỗi lần chạy
```
powershell -ExecutionPolicy Bypass -File selfhost\start.ps1          # bật PostgreSQL, build giao diện nếu chưa có, chạy backend
powershell -ExecutionPolicy Bypass -File selfhost\start.ps1 -Build   # sau khi sửa code frontend
```
Kiểm tra: `http://127.0.0.1:8000` trên laptop, rồi địa chỉ `.ts.net` trên điện thoại dùng **4G** (không dùng Wi-Fi nhà, để
chắc chắn truy cập từ ngoài). Trên điện thoại: menu trình duyệt → *Thêm vào màn hình chính* để cài PWA.

Ghi chú:
- Không dùng `--reload` và chỉ chạy **một** tiến trình uvicorn: BGE-m3 nạp một lần (~2–3 GB RAM).
- Funnel chuyển request vào 127.0.0.1 kèm `X-Forwarded-For`; script chạy uvicorn với `--forwarded-allow-ips 127.0.0.1`
  nên giới hạn đăng nhập sai vẫn tính theo IP thật của người dùng.
- Web chỉ truy cập được khi laptop bật, có mạng và đang chạy `start.ps1`. Ngày bảo vệ: mang laptop, dùng Wi-Fi trường hoặc
  4G phát từ điện thoại là được, địa chỉ `.ts.net` không đổi.
- Sao lưu: `bash backend/scripts/backup.sh` (chạy trong Git Bash), nên làm trước ngày bảo vệ.

## Triển khai lên VPS (ghi chú)
- `backend/.env`: `ENVIRONMENT=production`, `JWT_SECRET` dài ngẫu nhiên, đổi mật khẩu PostgreSQL trong
  `docker-compose.yml` và `DATABASE_URL` (backend từ chối khởi động nếu còn cấu hình mặc định).
- Đặt Nginx/Caddy (HTTPS) trước uvicorn và gửi header `X-Forwarded-For`. uvicorn mặc định tin header này từ
  127.0.0.1 (`--forwarded-allow-ips`), nhờ đó giới hạn đăng nhập/đăng ký tính đúng theo IP người dùng chứ không
  phải IP của Nginx.
- Sao lưu hằng ngày: `bash backend/scripts/backup.sh` (pg_dump + thư mục uploads, giữ 14 ngày; cách đặt cron và
  khôi phục ghi ở đầu file).
- Dọn ảnh không còn ghi chú nào dùng: `python scripts/cleanup_attachments.py` (liệt kê), thêm `--apply` để xóa.
