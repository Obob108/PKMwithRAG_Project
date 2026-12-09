# SPEC: Ứng dụng quản lý tri thức cá nhân tích hợp liên kết ngữ nghĩa và hỏi đáp RAG

> Dán file này vào đầu mỗi cuộc trò chuyện mới với AI để nó nắm lại phạm vi và quyết định.

## 1. Tổng quan
Ứng dụng web: ghi chú Markdown + tải lên PDF text. Hệ thống tự động:
1. Liên kết ghi chú theo ngữ nghĩa (đóng góp 1).
2. Trả lời câu hỏi bằng RAG, truy hồi lai có đồ thị liên kết (đóng góp 2).

Tiếng Việt + tiếng Anh. Trình duyệt (React PWA) → HTTPS → FastAPI.
Giai đoạn phát triển chạy trên laptop; deploy VPS làm sau. Đây là project demo,
dữ liệu gửi tới API Gemini không phải vấn đề.

## 2. Stack
- Backend: Python 3.11, FastAPI. CSDL: PostgreSQL 16 + pgvector (DATABASE_URL, khuyến nghị khi triển khai) hoặc SQLite (WAL) + FAISS (mặc định khi phát triển); cùng mã nguồn, chọn bằng cấu hình
- Embedding: BAAI/bge-m3 (dense, 1024 chiều, chuẩn hóa L2), chạy CPU
- Vector index: FAISS IndexFlatIP + IndexIDMap, mỗi user một file (id = chunks.id)
- Đồ thị: NetworkX (dựng từ bảng links khi cần vẽ/phân tích)
- PDF: PyMuPDF, chỉ trích text, không OCR
- LLM: Gemini qua lớp LLMClient (đổi nhà cung cấp chỉ sửa cấu hình); model chọn bằng GEMINI_MODEL trong .env (mặc định trong config.py), có GEMINI_FALLBACK_MODELS khi quá tải
- Auth: JWT (có token_version để thu hồi), mật khẩu argon2; đăng ký trên web bằng Gmail (tắt được bằng ALLOW_REGISTRATION, mã mời INVITE_CODE), quên mật khẩu bằng mã OTP gửi email; script create_user cho quản trị
- Frontend: React 18 + Vite + TypeScript, trình soạn thảo Markdown tự viết (textarea + thanh định dạng), graph vẽ trên canvas bằng mô phỏng lực tự viết (graphModel.ts, không dùng thư viện force-graph), KaTeX cho công thức, PWA tối thiểu

## 3. Dữ liệu (xem backend/app/core/db.py)
users, notes (status: pending/indexing/ready/failed), chunks (id = ID vector FAISS),
links (type: wiki | semantic; score; status: suggested | accepted | rejected), link_decisions
(quyết định ✓/✗ của người dùng theo cặp ghi chú, giữ qua các lần lập chỉ mục lại; lưu kèm điểm lúc quyết định), messages.

## 4. Pipeline lập chỉ mục (khi lưu/sửa/xóa ghi chú, chạy nền)
1. Xóa chunk, vector, cạnh cũ của ghi chú.
2. Chunk lại (heading trước, sau đó ~1500 ký tự, chồng lấn 200), embed, thêm vào FAISS.
3. Mỗi chunk mới: top-k láng giềng (k=5) trong chỉ mục cùng user, loại chunk cùng ghi chú;
   tạo cạnh semantic nếu cosine ≥ τ. τ CHƯA CỐ ĐỊNH: thử 0.55–0.75 trên dữ liệu thật.
4. Phân tích [[tiêu đề]] tạo cạnh wiki (dst_note NULL nếu chưa có ghi chú).
Chỉ cập nhật cạnh của phần thay đổi, không tính lại toàn bộ cặp.

## 5. Truy hồi lai có đồ thị
1. Embed câu hỏi, top-8 chunk theo vector → danh sách A.
2. Mở rộng 1-hop từ A qua links: semantic → chunk láng giềng; wiki → 2 chunk của ghi chú đích
   giống câu hỏi nhất. Xếp hạng theo (điểm chunk gốc × điểm cạnh) → danh sách B.
3. Gộp A và B, lấy top-5 làm ngữ cảnh. Ứng dụng dùng chế độ supplement (giữ thứ tự vector, dành ≤ CHAT_GRAPH_SLOTS chỗ
   cuối, mặc định 1, cho ứng viên đồ thị); RRF (k=60) chỉ còn trong bộ đánh giá để so sánh. /chat mặc định vector thuần
     (CHAT_USE_GRAPH=true, theo kết quả đánh giá trên tập test); người dùng có thể tắt ô "Bổ sung ngữ cảnh từ liên kết". trong khung hỏi đáp.
4. Prompt: chỉ trả lời từ ngữ cảnh, đánh dấu nguồn [1] [2], trả lời theo ngôn ngữ câu hỏi,
   nói rõ nếu không đủ thông tin.
5. API trả về câu trả lời + nguồn (ghi chú, chunk, trực tiếp hay qua liên kết).
Baseline so sánh: vector thuần (chỉ danh sách A).

## 6. API (tiền tố /api; Swagger tại /docs)
Auth: GET /config (allow_registration, invite_required) | POST /auth/register {username, email (Gmail, duy nhất), password≥8, invite_code?} | POST /auth/forgot-password {email} (gửi mã OTP 6 số về Gmail; luôn trả cùng một thông báo dù email có tài khoản hay không; tối đa 3 mã/giờ/email, 10 yêu cầu/giờ/IP) | POST /auth/reset-password {email, code, new_password≥8} (mã đúng, còn hạn 10 phút, dùng một lần, sai 5 lần thì hủy mã; đổi mật khẩu thì tăng users.token_version nên mọi JWT cũ hết hiệu lực; sai 5 lần/15 phút/IP thì chặn)
  → JWT | POST /auth/login (form username+password → JWT Bearer) | GET /me
  Đăng ký: tên 3–32 ký tự [A-Za-z0-9_.-], không phân biệt hoa/thường; tắt được bằng ALLOW_REGISTRATION=false,
  yêu cầu mã mời bằng INVITE_CODE. Giới hạn tốc độ trong bộ nhớ: đăng nhập sai 10 lần/5 phút (theo IP+tên) → 429;
  đăng ký 5 lần/giờ/IP. (Chạy nhiều tiến trình/máy thì cần thay bằng Redis.)
Ghi chú: GET /notes[?full=true] | POST /notes | POST /notes/upload (.md/.txt/.pdf) | GET/PUT/DELETE /notes/{id}
  PDF upload: lưu file gốc tại uploads/<user_id>/<uuid>.pdf (đường dẫn tương đối trong DB, chống path traversal),
  GET /notes/{id}/file trả PDF (chỉ chủ sở hữu); xóa ghi chú xóa luôn file. Ghi chú có has_file, file_name.
  PUT nhận {content, base_version, title?} → {result: ok|merged|conflict, note}
Thư mục (một cấp): GET /folders | POST /folders {name} | PATCH /folders/{id} {name} | DELETE /folders/{id} → {moved}
  Tên không trùng trong cùng user (không phân biệt hoa/thường). Xóa thư mục KHÔNG xóa ghi chú: ghi chú bên trong
  chuyển ra ngoài (folder_id = NULL, tăng version, sự kiện 'updated' với device_id NULL để mọi thiết bị tải lại).
  POST /notes và POST /notes/upload (form) nhận folder_id; PUT /notes/{id} nhận folder_id CHỈ khi đổi thư mục
  (null = ra ngoài; thiết bị gửi sau thắng). Chỉ đổi thư mục thì không lập chỉ mục lại, không đổi updated_at.
  Thư mục không tồn tại/của user khác → ghi chú nằm ngoài. Sự kiện loại 'folder' báo danh sách thư mục đổi.
Liên kết: GET /notes/{id}/related?include_rejected= (mỗi mục có status) | PUT /notes/{id}/links/{other_id} {status: accepted|rejected|suggested}
| GET /notes/{id}/links/{other_id}/explain?limit=3 (lý do gợi ý: các cặp chunk giống nhất kèm cosine, lấy từ bảng links, không embed lại)
| GET /links/decisions (danh sách cặp đã gán nhãn + precision theo τ) | GET /graph?min_score= (nút: id, title, source, has_file, degree; cạnh có accepted)
Hỏi đáp: GET /search?q= | POST /chat {question, use_graph?} (mặc định vector thuần)
  Lịch sử hỏi đáp (bảng messages): POST /chat nhận thêm session_id? và trả về session_id (bỏ trống = cuộc mới);
  GET /chat/sessions | GET /chat/sessions/{id} | DELETE /chat/sessions/{id}. Chỉ chủ tài khoản đọc/xóa được; admin không có API đọc.
  Chỉ lưu lượt đã có câu trả lời (lỗi gọi LLM không lưu). Bản demo không lưu.
Đồng bộ: GET /sync/changes[?since=] | GET /events (SSE)
Header X-Device-Id (tùy chọn) để thiết bị nhận ra sự kiện do chính nó gây ra.
Mọi truy vấn lọc theo user_id lấy từ token; file PDF upload lưu theo user, tên do hệ thống đặt.

## 7. Giao diện (frontend/, React + Vite + TypeScript)
- Bản demo cho khách: mở web khi chưa đăng nhập là vào thẳng giao diện bên trong với 11 ghi chú mẫu (3 thư mục), thanh
  "Bản demo" mời Đăng nhập / Đăng ký. DemoApi (src/lib/demo.ts) cùng giao diện với HttpApi nhưng chạy hoàn toàn trên trình
  duyệt, lưu trong bộ nhớ (mất khi tải lại), KHÔNG gọi máy chủ: không tốn hạn mức Gemini, không ghi vào CSDL. Phần AI là
  minh họa: gợi ý liên kết tính sẵn (demoData.ts), tìm kiếm theo từ khóa không dấu, hỏi đáp theo 5 câu mẫu có nguồn;
  không tải file lên được. Đăng xuất thì về màn đăng nhập (có nút quay lại bản demo).
Bố cục kiểu Obsidian desktop, co lại thành ngăn kéo trên điện thoại:
- Đăng nhập / Đăng ký (có mã mời nếu máy chủ bật).
- Hàng công cụ ngang ở đầu thanh bên trái: ghi chú mới, mở nhanh, Graph, tải lên, hỏi đáp | bảng lệnh, đồng bộ, cài đặt.
  Thanh tab: nút ☰ bật/tắt thanh bên trái (khi đóng thì hiện công cụ rút gọn cạnh ☰), ▤ bật/tắt thanh bên phải, và chip người dùng
  (avatar chữ cái đầu, màu cố định theo tên + chấm trạng thái đồng bộ + tên đăng nhập) mở menu: cài đặt, đồng bộ, sáng/tối, đăng xuất.
- Trang chủ (khi chưa mở tab nào) phong cách lo-fi / cottagecore cho ấm áp: minh họa SVG tự vẽ (cửa sổ, rèm, dây đèn, cây, sách,
  tách trà bốc hơi), sáng = buổi sáng nắng ấm, tối = đêm lo-fi có trăng sao; lời chào theo giờ + tên người dùng, ngày tháng,
  số ghi chú/thư mục/thẻ, các thao tác chính, 5 ghi chú gần đây (giấy vở), “mẩu nhỏ hôm nay” đổi theo ngày. Tôn trọng
  prefers-reduced-motion.
- Bảng màu chung theo tông lo-fi ấm (thay xám lạnh + tím): tối = nâu ấm/kem/đất nung, sáng = giấy kem/nâu mực. Hai thanh bên có
  nền giấy chấm, chữ serif cho tab, chậu cây nhỏ cuối thanh trái, ô trống có tách trà. Thanh bên phải luôn đóng khi đăng nhập /
  mở ứng dụng (không lưu trạng thái mở), chỉ mở khi người dùng bấm và giữ mở đến khi họ tự đóng.
- Sidebar trái: Tệp (cây thư mục một cấp: tạo/đổi tên/xóa, kéo thả ghi chú vào/ra thư mục, kéo file từ máy thả vào thư mục để tải lên; sắp xếp, lọc theo thẻ), Tìm kiếm (từ khóa trên máy + tìm ngữ nghĩa qua API), Thẻ.
- Sidebar phải: Liên kết (backlink, liên kết đi, [[chưa tạo]], ghi chú liên quan tự động kèm điểm và nút ✓ chấp nhận / ✗ bỏ qua,
  mục "Đã bỏ qua" có nút hoàn tác; di chuột vào gợi ý hoặc bấm ô % để xem lý do: tối đa 3 cặp đoạn giống nhất kèm % độ
  tương đồng, tô màu từ chung). Mọi chỗ hiện điểm cho người dùng đều là "% độ tương đồng" = round(cosine × 100) (τ = 0.65 ↔ 65%),
  không hiện số cosine thô; mức chữ (Rất liên quan / Liên quan / Hơi liên quan / Có thể trùng) nằm trong chú thích khi rê chuột), Dàn ý. Gợi ý bị bỏ qua không hiện lại trong gợi ý, graph và không được
  dùng để mở rộng 1-hop khi truy hồi; gợi ý đã chấp nhận vẽ đậm trong graph và luôn hiện bất kể thanh trượt ngưỡng.
- Hỏi đáp (9/12): chú cá pixel nổi trên màn hình thay cho tab Hỏi đáp ở thanh phải (components/ChatBubble.tsx, vị trí tính trong
  lib/bubble.ts, có test). Kéo con cá đi đâu cũng được (chuột, ngón tay; phím mũi tên khi đang chọn), vị trí lưu theo tỉ lệ
  màn hình nên đổi cỡ cửa sổ / xoay điện thoại vẫn đúng chỗ. Bấm (không kéo) thì mở khung "Hỏi đáp cùng cá nhỏ" ngay cạnh con
  cá, về phía còn chỗ: màn hình rộng mở sang trái/phải, điện thoại mở lên trên/xuống dưới, không tràn màn hình; kéo thanh tiêu
  đề khung chat di chuyển cả hai. Esc / ✕ đóng. Cá bơi nhanh + sủi bọt khi đang chờ trả lời, chấm đỏ khi có câu trả lời mới.
  Nguồn trong câu trả lời bấm được để mở ghi chú.
- Giao diện "Read. Feel. Write. · Ocean Edition" (9/12, áp cho mọi màn trừ đăng nhập/đăng ký): phong cách hệ điều hành thập niên 90, chủ
  đề đại dương, tông biển nhạt (thân cửa sổ màu cát kem, xanh ngọc nhạt, điểm nhấn san hô; tối = biển đêm dịu). Font pixel
  VT323 (có tiếng Việt, đóng gói qua @fontsource nên chạy ngoại tuyến) chỉ cho tiêu đề lớn, chữ thường vẫn Segoe UI/Roboto.
  · Tên hiển thị trên giao diện là "Read. Feel. Write." (màn khởi động, menu Bắt đầu, thanh Địa chỉ, trang quản trị).
  · Linh vật: chú thỏ biển mặc áo thủy thủ, vẽ pixel tự thiết kế (lib/pixelIcons.ts: MASCOT), luôn nhún nhảy tại chỗ
    (co giãn khi bật/chạm đất, tai rung, bóng dưới chân thu nhỏ khi bật cao); bấm vào thì nhảy lộn một vòng và nói một câu.
    Có ở màn khởi động, trên bãi cát của desktop (ẩn khi cửa sổ phóng to) và đầu trang chủ (thấy được cả trên điện thoại).
  · Màn khởi động: máy tính pixel + cá + thỏ, chữ "Read. Feel. Write.", thanh tiến trình (lần đầu mỗi phiên ~1,2 s, sau đó chỉ khi còn đang tải).
  · Desktop: hình nền đại dương (tia nắng, cá pixel bơi, bong bóng, cát + rong biển); hai cột icon pixel tự vẽ
    (lib/pixelIcons.ts, lưới 16×16, có test): Ghi chú mới, Ghi chú của tôi, Tìm kiếm, Graph view, Hỏi đáp, Tải lên, PDF từ
    link, Hướng dẫn, Cài đặt — mỗi icon gọi đúng lệnh có sẵn.
  · Cửa sổ chính chứa toàn bộ không gian làm việc cũ (thanh bên, tab, editor, graph...): thanh tiêu đề (tên tab đang mở,
    thu nhỏ / phóng to / đóng = thu xuống thanh tác vụ), thanh "Địa chỉ" dạng Read. Feel. Write. › thư mục › ghi chú.
  · Thanh tác vụ: nút Bắt đầu (menu chứa mọi lệnh, chia nhóm Ghi chú / Thêm & hỏi / Hiển thị / Hệ thống, kèm tên người
    dùng và trạng thái đồng bộ; Đăng xuất tô đỏ và hỏi lại nếu còn thay đổi chưa đồng bộ), nút cửa sổ, khay đồng bộ + đồng hồ.
    Menu người dùng ở góc thanh tab đã bỏ (gộp vào Bắt đầu); hàng nút ở đầu thanh bên trái đã bỏ — 4 nút hay dùng (Ghi chú
    mới, Mở nhanh, Graph, Tải lên) nằm cạnh ô Địa chỉ; Hỏi đáp = chú cá, Đồng bộ = khay, Cài đặt/Bảng lệnh = Bắt đầu, Ctrl+,
    / Ctrl+P. Mở lệnh / ghi chú / hộp thoại khi cửa sổ đang thu nhỏ thì cửa sổ tự hiện lại.
  · Trang chủ kiểu "Máy của tôi": lời chào, lối tắt và ghi chú gần đây dạng icon tệp, khung "Mẩu nhỏ hôm nay".
  · Điện thoại: cửa sổ kín màn hình, không có icon desktop (dùng menu Bắt đầu), thanh tác vụ ở dưới.
  · Trang quản trị nằm trong một cửa sổ trên cùng nền đại dương.
- Tab: ghi chú, PDF gốc, Graph view. Editor: soạn / xem / chia đôi, thanh định dạng, tự hoàn thành [[, #thẻ, callout, bảng,
  việc cần làm; đổi tên ghi chú tự cập nhật [[liên kết]] ở ghi chú khác. Thanh trạng thái: đồng bộ trực tiếp/ngoại tuyến, số thay đổi chờ,
  trạng thái lập chỉ mục, phiên bản, xung đột, số từ.
- Graph view (mục đích: công cụ khám phá và điều hướng tri thức, không chỉ để xem):
  · Màu nút = thư mục (bảng màu cố định theo id thư mục), hình tròn = ghi chú, vuông = PDF; bảng “Thư mục” ở góc là chú thích
    đồng thời là bộ lọc (bấm để ẩn/hiện, bấm đôi để chỉ xem một thư mục). /graph trả folder_id + folder_name cho mỗi nút.
  · Tìm trên graph: theo tiêu đề / tiêu đề + nội dung (trên máy, không dấu) / ngữ nghĩa (GET /search, gộp điểm theo ghi chú).
    Nút khớp to hơn, phát sáng, có nhãn; nút khác mờ; camera bay tới vùng chứa kết quả; Enter nhảy lần lượt từng kết quả.
  · Bộ lọc: thẻ (#tag, lấy từ nội dung cục bộ), loại liên kết (nét liền = [[…]] hoặc gợi ý đã ✓; nét đứt = gợi ý AI chưa duyệt;
    gợi ý đã ✗ không bao giờ hiện), ghi chú mồ côi, nhãn.
  · Mật độ liên kết AI: người dùng chọn Ít / Vừa / Nhiều (kèm số liên kết mỗi mức) thay vì nhập ngưỡng cosine. Mốc tính theo
    phân vị điểm của chính kho ghi chú: Ít = 25% cạnh mạnh nhất (phân vị 75), Vừa = 50% (trung vị), Nhiều = mọi cạnh đã lưu
    (≥ LINK_THRESHOLD lúc lập chỉ mục). Lý do: cosine phụ thuộc mô hình embedding và mức đồng chủ đề của kho nên một số cố
    định (vd 0.75) không có nghĩa ổn định. Gợi ý đã ✓ luôn hiện ở mọi mức. Ngưỡng vẫn chỉnh được trong mục “Nâng cao”
    (hiện dưới dạng %, dùng khi thử nghiệm/báo cáo). Kho mẫu: Ít ≥ 0.74 → 26 cạnh, Vừa ≥ 0.70 → 51, Nhiều ≥ 0.65 → 101.
  · Rê chuột → nút và láng giềng sáng; bấm một lần → bảng xem trước (thư mục + đổi thư mục, thẻ, đoạn đầu nội dung, danh sách
    láng giềng kèm loại liên kết, ✓ và % độ tương đồng); bấm đúp hoặc “Mở ghi chú” → mở; ghi chú từ PDF có nút “Mở PDF”.
  · Graph cục bộ: chỉ lân cận của ghi chú đang chọn/đang mở, độ sâu 1–3 bước.
- PDF đọc từ link (2/12): nút "🔗 PDF" trên thanh ghi chú hoặc lệnh "Ghi chú mới đọc PDF từ link" (bảng lệnh, hộp thoại Tải lên).
  CHỈ LƯU LINK trong frontmatter của ghi chú (`pdf: https://...`), file KHÔNG đi qua và KHÔNG lưu trên máy chủ (khác với PDF
  tải lên: lưu file gốc + trích văn bản + lập chỉ mục). Nằm trong frontmatter nên đồng bộ/ngoại tuyến/gộp như nội dung, và
  backend bỏ frontmatter khi embedding nên link không ảnh hưởng liên kết ngữ nghĩa. Máy tính: ghi chú trái, PDF phải; điện
  thoại: PDF trên, ghi chú dưới. Ba cách hiển thị: "Qua máy chủ" (mặc định trên máy tính: GET /api/pdf-proxy?url=, máy chủ tải hộ
  TRONG BỘ NHỚ rồi trả về, Cache-Control: no-store, không ghi đĩa; cần vì nhiều trang gửi X-Frame-Options nên trình duyệt chặn
  nhúng thẳng; chống SSRF: chỉ http/https cổng 80/443, mọi IP phải công cộng, kiểm tra lại ở mỗi lần chuyển hướng, tối đa 30 MB,
  nội dung phải bắt đầu bằng %PDF, 30 lần/5 phút/tài khoản), "Trực tiếp" (iframe link gốc) và Google Docs Viewer (mặc định trên
  điện thoại vì trình duyệt điện thoại không hiện PDF trong khung). Chế độ xem ẩn khối frontmatter (giữ số dòng); link Google Drive đổi sang /preview, arxiv /abs → /pdf, Dropbox dl=0 → raw=1. Hạn chế: nội dung PDF
  từ link KHÔNG được hỏi đáp RAG (không lưu, không lập chỉ mục), chỉ ghi chú của người dùng được lập chỉ mục; khe DNS rebinding của proxy chưa bịt (đủ cho ~10 người dùng).
- Phím tắt: Ctrl+N mới, Ctrl+O mở nhanh, Ctrl+P bảng lệnh, Ctrl+G graph, Ctrl+E soạn/xem, Ctrl+, cài đặt.
- Offline-first: SyncEngine ghi vào IndexedDB ngay, đẩy lên máy chủ có debounce kèm base_version, nhận sự kiện qua SSE (mục 12).
  Service worker chỉ lưu vỏ ứng dụng, không chặn /api.
Cấu trúc: src/lib (merge, engine, api, live, idb, text, markdown, graphModel: thuần TS, có test), src/components, src/App.tsx.
Markdown hiển thị bằng AST tự viết, KHÔNG dùng innerHTML (không XSS từ nội dung ghi chú). Ngoại lệ duy nhất: HTML do KaTeX sinh
cho công thức ($...$ trong dòng theo quy tắc Pandoc để "giá $5 và $10" vẫn là chữ; $$...$$ thành khối), KaTeX tự thoát ký tự và
chạy với trust=false (không \href/\url/\html...). Công thức sai hiện chữ đỏ tại chỗ, không làm hỏng trang.
Ảnh: dán (Ctrl+V) hoặc kéo thả ảnh vào editor → chèn dòng tạm "⏳ Đang tải ảnh lên…" → POST /attachments → thay bằng
![[Pasted image YYYYMMDDHHmmss.png]] (kiểu Obsidian; ![[tên|300]] đặt độ rộng; ![mô tả](https://...) cho ảnh web). Máy chủ xác định
loại ảnh bằng magic bytes (PNG/JPEG/GIF/WebP, không nhận SVG), tên duy nhất theo user, file đặt tên bằng uuid; GET
/attachments/file?name= chỉ chủ sở hữu, kèm nosniff + CSP. ![[ảnh]] không tính là [[liên kết]] và bị bỏ khỏi văn bản embedding.
Schema v6: bảng attachments. Giới hạn: dán ảnh cần mạng; xóa ghi chú không xóa ảnh (ảnh có thể dùng ở nhiều ghi chú).

## 8. Đánh giá (phần được chấm)
- Truy hồi: 40–60 câu hỏi trên ghi chú thật (vi + en), có nhóm câu cần ghép nhiều ghi chú.
  Đo Recall@k, MRR: vector thuần vs truy hồi lai.
- Chất lượng trả lời: đúng/đủ/bám nguồn trên tập con.
- Liên kết ngữ nghĩa: lấy mẫu ~50 cặp cạnh, tự gán nhãn, precision theo từng τ.

## 9. Ngoài phạm vi
Không Electron, OCR/PDF scan, đồng bộ Drive/Dropbox, mã hóa dữ liệu, xác minh email lúc đăng ký,
nhiều người dùng đại trà (đăng ký có sẵn nhưng chỉ ở mức demo: giới hạn tốc độ trong bộ nhớ, mã mời tùy chọn). Hạn chế: ghi chú và đoạn trích gửi tới API LLM (không local-first).

## 10. Lộ trình đến 15/12
- 9–15/11: schema, chunking, embedding, FAISS, import md/PDF, test
- 16–22/11: liên kết ngữ nghĩa + wiki-link, truy hồi lai, /chat
- 23–29/11: auth, API đầy đủ, bộ đánh giá, chỉnh τ
- 30/11–6/12: frontend (editor, graph, chat), responsive
- 7–13/12: deploy VPS, PWA, hoàn thiện báo cáo
Viết báo cáo song song. Nếu trễ: cắt PWA và deploy trước, KHÔNG cắt phần đánh giá.

## 12. Đồng bộ nhiều thiết bị (laptop + điện thoại)
Máy chủ là nguồn sự thật. Mỗi ghi chú có `version` tăng dần; mọi phiên bản lưu trong `note_versions`.
- Đồng bộ trực tiếp: mỗi thay đổi ghi một dòng vào `events`; GET /events (Server-Sent Events) đẩy sự kiện tới
  các thiết bị khác, không cần tải lại. Client dùng fetch + header Authorization (EventSource không gửi
  được header), tự nối lại kèm `since` = id sự kiện cuối. Sau khi mất mạng, GET /sync/changes?since= để bắt kịp.
- Đồng bộ ba chiều: thiết bị gửi bản sửa kèm `base_version` (phiên bản nó đồng bộ lần cuối).
  base == hiện tại → áp dụng. base < hiện tại → gộp ba chiều (base, máy chủ, thiết bị) theo dòng:
  sửa chỗ khác nhau → gộp tự động; cùng chèn thêm ở một vị trí → giữ cả hai; cùng sửa/xóa một đoạn khác
  nhau → xung đột: GIỮ CẢ HAI trong khối `<<<<<<<`/`=======`/`>>>>>>>`, đặt has_conflict, không mất dữ liệu.
- Tạo ngoại tuyến: client sinh `client_id` (uuid); gửi lại nhiều lần không tạo trùng. Trùng tiêu đề → thêm hậu tố " (2)".
- Xóa trên một thiết bị, sửa trên thiết bị khác: bản sửa trả 404, client tạo lại ghi chú từ nội dung của nó.
- Giới hạn đã biết: gộp theo dòng nên hai thiết bị sửa hai câu khác nhau trong CÙNG một dòng dài sẽ xung đột;
  chưa có dọn dẹp lịch sử phiên bản; frontend phải lưu hàng đợi ngoại tuyến (IndexedDB) và base_version.

## 11. Tiến độ
- [x] Gói 1: khung repo, schema SQLite, chunking + wiki-link, Embedder, GeminiClient, /health
- [x] Gói 2 (đã chạy thật trên máy: 28 test pass, smoke BGE-m3 + Gemini OK, import 21 file .md/.pdf OK): FaissStore, pdf.py, indexer.py, scripts create_user / import_folder / smoke_models
- [x] Gói 3 (test bằng embedder/LLM giả, 35 test pass ở phía mình; CHƯA chạy thật): retrieval.py (vector + 1-hop + RRF), rag.py, scripts ask.py / sample_links.py
- [x] Đã chạy thật scripts/ask.py --compare: trên bộ ghi chú hiện có (21 file, cùng một chủ đề), truy hồi lai trả đúng cùng 5 chunk với vector thuần, chỉ đổi thứ tự; đồ thị chưa kéo thêm chunk mới nào
- [x] Gói 4 (test bằng giả lập, 41 test pass ở phía mình; chưa chạy thật): evaluation.py + scripts/run_eval.py (R@3, R@5, MRR, all@5 ở mức ghi chú; vector vs hybrid quét graph_weight), eval/questions.example.jsonl
- [x] Gói 5: eval/questions.jsonl (BẢN NHÁP 39 câu: 20 direct + 19 multi, vi + en, do AI soạn từ nội dung 21 file; gold_notes hỗ trợ nguồn thay thế vì 2 PDF trùng nội dung với ghi chú .md) và eval/out_of_scope.txt (6 câu ngoài phạm vi để chấm tay khả năng từ chối)
- [x] KẾT QUẢ ĐO ĐẦU TIÊN (run_eval, 39 câu, bộ nháp, context_k=10, chạy thật): vector thuần direct R@5=1.00, multi R@5=0.92, multi all@5=0.84, MRR=0.97. Truy hồi lai RRF KÉM HƠN ở mọi chỉ số: MRR 0.73/0.65/0.59 (w=0.25/0.5/1.0), multi all@5 0.79/0.79/0.74. Chưa có bằng chứng đồ thị cải thiện truy hồi; cần báo cáo trung thực.
- [x] Gói 6 (chưa chạy thật): graph_mode="supplement" (giữ thứ tự vector, chỉ dành ≤ context_k-1 chỗ cuối cho ứng viên đồ thị), min_edge_score (lọc cạnh yếu lúc truy vấn), run_eval --part dev|test, --context-k, --diff
- [x] KẾT QUẢ TẬP DEV (19 câu: 10 direct + 9 multi; context_k=5; chạy thật). vector: multi R@5=0.74, all@5=0.44, MRR=1.00; direct tất cả 1.00. rrf (w=0.25/0.5/1): MRR 0.67/0.58/0.59, direct R@5 giảm còn 0.90, multi all@5=0.67. supp s=1: multi all@5=0.56. supp s=2: multi R@5=0.85, all@5=0.67, direct và MRR giữ 1.00 (all all@5 0.84 vs vector 0.74, tức +2/19 câu). supp s=2 e>=0.75 quay về mức vector (all@5 multi 0.44): các cạnh có ích nằm ở khoảng cosine < 0.75. 11/19 câu RRF w=0.25 tệ hơn vector, chủ yếu do chunk của vài ghi chú "hub" (13_System_Architecture, 16_Evaluation_Testing, 06, 04) chen lên đầu danh sách.
- [x] CẤU HÌNH CHỌN TRƯỚC KHI XEM TẬP TEST: supp s=2 (không lọc cạnh). Chạy --part test đúng MỘT lần để báo cáo, không chỉnh lại theo kết quả test. Lưu ý n nhỏ (9 câu multi ở dev): chênh 2 câu chưa đủ để kết luận chắc.
- [x] Gói 7: graph_stats.py + scripts/link_degree.py (bậc cạnh từng ghi chú, kiểm tra giả thuyết hub)
- [x] KẾT QUẢ TẬP TEST (20 câu: 10 direct + 10 multi; chạy thật, một lần): cấu hình đã chốt trước `supp s=2` KHÔNG tốt hơn vector: multi all@5 0.50 vs 0.60, multi R@5 0.70 vs 0.80, all all@5 0.75 vs 0.80; MRR giữ 0.93. RRF vẫn hại MRR (0.77/0.71/0.57 vs 0.93). `supp s=1` nhỉnh hơn vector ở cả dev lẫn test (multi all@5 +1 câu mỗi tập; direct và MRR không đổi) nhưng chỉ là quan sát thăm dò vì không được chốt trước. Gộp hai tập (số câu lấy đủ ghi chú/39): vector 30, supp s=1 32, supp s=2 31 — chênh 1–2 câu, chưa có bằng chứng đồ thị cải thiện truy hồi trên bộ dữ liệu nhỏ, đồng chủ đề này. Kết luận trung thực: (1) gộp RRF cân bằng làm hại thứ tự; (2) supplement an toàn nhưng lợi ích chưa chứng minh được; (3) cần bộ dữ liệu lớn và đa chủ đề hơn + nhiều câu multi hơn.
- [x] Gói 8: run_eval --compare (chênh lệch so với vector + khoảng tin cậy 95% bootstrap ghép cặp, đếm số câu tốt hơn/tệ hơn)
- [ ] Chạy run_eval --part all --compare để có số liệu cuối trên 39 câu; chạy sample_links để chọn τ; chấm tay chất lượng câu trả lời
- [x] Auth + API + đồng bộ + đăng ký + lưu PDF gốc. Schema v3 (file_path, file_name), migration idempotent từ v1/v2. Sandbox: 85 test backend pass, 1 skip (API test cần fastapi, chạy trên máy bạn).
- [x] Frontend (gói 10): thư viện thuần TS có 60 test pass (merge, engine offline/đồng bộ, api, text, markdown, graphModel); toàn bộ component biên dịch bằng esbuild và render thử bằng react-dom/server. CHƯA chạy trong trình duyệt thật: cần `npm install && npm run dev` và xem bằng mắt.
- [x] Thư mục (schema v4: bảng folders, notes.folder_id, events thêm loại 'folder'; migration giữ nguyên id sự kiện). Chọn thư mục khi tải lên, ô chọn thư mục trong editor (dùng trên điện thoại vì không kéo thả được). Đổi thư mục dùng được ngoại tuyến (đồng bộ như sửa nội dung); tạo/đổi tên/xóa thư mục cần mạng.
- [x] Kiểm duyệt gợi ý liên kết (schema v5): links.status + bảng link_decisions, PUT /notes/{id}/links/{other_id}, nút ✓/✗ trong panel
  Liên kết, scripts/link_precision.py (precision theo τ từ nhãn ✓/✗).
  LƯU Ý ĐÁNH GIÁ: cạnh bị bỏ qua không còn được mở rộng khi truy hồi, nên số liệu run_eval sau khi bấm ✗ không còn so được trực tiếp với các lần chạy cũ.
- [x] Graph view nâng cấp (màu thư mục, tìm 3 kiểu, lọc thẻ/loại liên kết, mật độ Ít/Vừa/Nhiều, hover, xem trước, local graph).
  Chạy thật trong Chrome (server thử dùng notes.py thật trên bản sao app.db, có gợi ý ✓/✗), kể cả màn hình điện thoại.
- [ ] Việc còn lại: kiểm thử tay trên trình duyệt + điện thoại, chọn τ (sample_links), chấm tay chất lượng câu trả lời, thêm ghi chú đa chủ đề, deploy VPS (để sau).

Ghi chú thiết kế:
- Cạnh semantic lưu một chiều (chunk mới → láng giềng), đọc hai chiều bằng src OR dst. Chưa tính lại cạnh của ghi chú cũ khi có ghi chú mới.
- Lập chỉ mục chạy với connection riêng cho mỗi tác vụ nền (sẽ làm khi viết API); hiện script dùng một connection.
- Nếu SQLite và FAISS lệch nhau: viết lệnh reindex toàn bộ (POST /reindex).
- RRF k=60 rất phẳng ở đầu danh sách (chênh hạng 1–2 ≈ 0.0003) trong khi phần cộng từ danh sách đồ thị ≈ 0.004 ở w=0.25, nên đồ thị đảo thứ tự vector ở đầu danh sách (giả thuyết giải thích MRR giảm; chế độ supplement dùng để kiểm tra). RRF cân bằng (graph_weight=1.0) cho phép chunk liền kề hạt giống vượt cả hạt giống nhờ cạnh đồ thị. Đây là tham số cần quét khi đánh giá (thử 0, 0.25, 0.5, 1.0); graph_weight=0 trả đúng thứ tự vector thuần.
- Bộ ghi chú hiện có: 19 ghi chú ~1 KB + 2 PDF tóm tắt, cùng một chủ đề, 82 chunk. Nhỏ và đồng nhất, nên kết quả chỉ mang tính thử nghiệm; nên bổ sung ghi chú thật thuộc chủ đề khác trước khi chốt số liệu cho báo cáo.
- Cảnh báo về dữ liệu đánh giá: nếu mọi ghi chú cùng một chủ đề thì hàng xóm đồ thị trùng với hàng xóm vector và đồ thị không có chỗ để chứng minh giá trị. Bộ đánh giá cần câu hỏi "multi" mà ghi chú đích ít trùng từ vựng/ngữ nghĩa trực tiếp với câu hỏi, và nên có thêm ghi chú thuộc chủ đề khác.
- BGE-m3: hai câu không liên quan vẫn có cosine khoảng 0.37 (đo thực tế), nên τ không được đặt thấp.

## 13. PostgreSQL + pgvector
- Một bộ câu SQL cho cả hai CSDL: tham số `?`, `CURRENT_TIMESTAMP`, `INSERT ... RETURNING id`, `ON CONFLICT`,
  `MAX(CASE WHEN ...)` thay cho `MAX(điều kiện)`. Lớp `PgConnection` (core/pg.py) đổi `?` → `%s`, trả dòng đọc được
  theo tên và vị trí như sqlite3.Row, cột thời gian (timestamptz) trả chuỗi UTC 'YYYY-MM-DD HH:MM:SS' như SQLite.
- Connection pool (`PgPool`, tối đa DB_POOL_SIZE): request mượn rồi trả, giao dịch dở dang bị rollback khi trả.
  Luồng SSE chỉ mượn kết nối lúc kiểm tra token và lúc truy vấn, không giữ suốt luồng (tránh cạn pool).
- Đồng bộ trực tiếp: trigger trên `events` gọi `pg_notify('pkm_events', user_id)` (chỉ gửi khi COMMIT);
  `EventHub` giữ MỘT kết nối LISTEN cho cả tiến trình, đánh thức đúng luồng SSE của người dùng đó; vẫn tự kiểm tra
  lại mỗi 15 giây phòng mất thông báo. SQLite vẫn hỏi mỗi giây như cũ.
- Vector (`PgVectorStore`): cột `chunks.embedding vector(1024)`, ghi cùng transaction với chunk; tìm CHÍNH XÁC
  bằng toán tử `<#>` (tích vô hướng âm; vector đã chuẩn hóa L2 nên = cosine), không dùng chỉ mục HNSW → kết quả
  trùng FAISS IndexFlatIP, số liệu đánh giá giữ nguyên. Kho lớn (hàng trăm nghìn chunk) thì thêm chỉ mục HNSW.
- `scripts/migrate_sqlite_to_pg.py`: chép toàn bộ dữ liệu + vector FAISS, giữ nguyên id, một giao dịch.
- Kiểm thử: `TEST_DATABASE_URL` chạy cùng bộ test trên PostgreSQL thật (tests/dbutil.py); test nâng cấp schema SQLite
  cũ chỉ chạy với SQLite; test pgvector cần extension `vector` (docker-compose.yml).

## 14. Gia cố (24/11)
- ENVIRONMENT=production: không khởi động nếu JWT_SECRET yếu hoặc DATABASE_URL còn mật khẩu mặc định (config.check_production).
- Lịch sử phiên bản giữ 50 bản gần nhất mỗi ghi chú (notes.KEEP_VERSIONS); thiết bị ngoại tuyến gửi base_version đã bị
  dọn vẫn không mất dữ liệu (giữ cả hai bản trong khối xung đột).
- Lập chỉ mục lại ghi chú X nối lại các cạnh semantic từ ghi chú khác trỏ vào X (tới chunk mới giống nhất, nếu còn
  vượt ngưỡng, giữ trạng thái ✓/✗), thay vì mất theo chunk cũ.
- Khóa lập chỉ mục theo người dùng: threading.Lock + advisory lock PostgreSQL (đúng cả khi chạy nhiều tiến trình).
- Frontend: mỗi tab một mã thiết bị (hai tab cùng trình duyệt đồng bộ trực tiếp với nhau); người dùng bấm Đăng xuất thì
  xóa kho IndexedDB của tài khoản trên trình duyệt (phiên hết hạn thì giữ, để không mất thay đổi ngoại tuyến).
- scripts/backup.sh (pg_dump + uploads, giữ 14 ngày), scripts/cleanup_attachments.py (ảnh mồ côi).
- Giới hạn còn lại: bộ giới hạn tốc độ đăng nhập/đăng ký nằm trong RAM (một tiến trình); token lưu localStorage
  (giảm rủi ro XSS bằng cách không dùng innerHTML; chặt hơn là cookie HttpOnly).

## 15. Sửa lỗi 26/11
- Embedding bỏ khối frontmatter YAML (giữ `title:`): mọi ghi chú cùng cấu trúc `title/topic/tags` làm đoạn đầu của hai
  ghi chú không liên quan vẫn giống nhau → liên kết giả. Ghi chú cũ cần `python scripts/reindex.py --user <tên>`.
- Graph view: gom cụm theo thư mục (mỗi thư mục một tâm trên vòng tròn), cạnh khác thư mục dài + yếu + mờ, nhãn không
  đè nhãn/nút, tiêu đề và thẻ đọc từ frontmatter, mức liên quan bằng chữ (Rất liên quan ≥ 0.75, Liên quan ≥ 0.70,
  Hơi liên quan, "Có thể trùng" ≥ 0.97). (9/12: ô điểm đổi lại thành "% độ tương đồng" = round(cosine × 100), mức chữ chuyển
  vào chú thích; xem mục 7), chân bảng ghi "Đang hiện x/y ghi chú · n chưa có liên kết".
- Hết connection pool khi tải nhiều file: lập chỉ mục chạy trong hàng đợi riêng (1 luồng) thay vì giữ luồng của server;
  frontend hỏi trạng thái lập chỉ mục bằng MỘT request mỗi 4 giây (trước: mỗi ghi chú một request mỗi 3 giây).
  Thông báo tải lên tổng kết số file lỗi và lý do.
- Đăng nhập không phân biệt hoa/thường; /chat giới hạn 20 câu / 5 phút / tài khoản.

## 16. Sửa lỗi 2/12
- Ghi chú kẹt ở `pending`/`indexing` sau khi tắt / khởi động lại server (uvicorn --reload khởi động lại mỗi lần lưu file
  code; hàng đợi lập chỉ mục bị hủy bằng cancel_futures). Lúc khởi động, `resume_unfinished` đưa các ghi chú này vào lại
  hàng đợi. Ghi chú `failed` không tự chạy lại (có lỗi thật, xem cột error / trang admin).

## 16b. Bỏ mục tài liệu tham khảo khi tính liên kết (2/12, công tắc LINK_SKIP_REFERENCES, mặc định TẮT)
- Quan sát (mẫu 60 cặp CHƯA gán nhãn, kho 100 ghi chú): nhiều cặp được nối chủ yếu nhờ hai DANH SÁCH TRÍCH DẪN (APA),
  vốn trông giống nhau với BGE-m3 dù hai ghi chú khác chủ đề.
- Bật LINK_SKIP_REFERENCES=true: chunk thuộc mục "Tài liệu tham khảo"/"References"... (theo tiêu đề mục, hoặc ≥60% dòng
  là trích dẫn "Tác giả (năm)") không tạo cạnh và không làm đích của cạnh. Chunk đó VẪN được lập chỉ mục cho hỏi đáp RAG.
- Đổi công tắc phải chạy `python scripts/reindex.py --user <tên>` để tính lại liên kết. Đánh giá: gán nhãn mẫu ở trạng
  thái TẮT (mốc), bật + reindex, lấy MẪU MỚI, gán nhãn lần hai; báo cáo cả hai.

## 17. Nguyên tắc đánh giá (bắt buộc)
- KHÔNG bịa hay ước lượng số liệu. Mọi con số trong báo cáo phải đến từ một lần chạy thật (script + file kết quả
  trong eval/) hoặc nhãn/điểm do NGƯỜI THỰC HIỆN tự chấm. AI không gán nhãn, không chấm thay.
- Bộ câu hỏi do AI soạn là BẢN NHÁP: người thực hiện kiểm tra từng câu và gold_notes; báo cáo ghi rõ điều này.
- Chỉnh tham số chỉ trên tập dev; chốt cấu hình rồi chạy tập test ĐÚNG MỘT LẦN, không chạy lại khi kết quả xấu.
- Kết quả âm / không có ý nghĩa thống kê vẫn báo cáo nguyên văn, kèm phân tích nguyên nhân và hạn chế
  (mẫu nhỏ, một người gán nhãn, khoảng tin cậy).
- Thử nghiệm người dùng: số người thật, phiếu thật; không thêm, không sửa câu trả lời.
