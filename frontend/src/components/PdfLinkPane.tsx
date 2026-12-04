import { useEffect, useState } from "react";
import { ApiError, NetworkError } from "../lib/types.ts";
import { driveDownloadUrl } from "../lib/text.ts";

/**
 * Xem PDF từ một đường link, đặt cạnh ghi chú để vừa đọc vừa ghi. File KHÔNG được lưu ở đâu cả.
 *
 * Ba cách hiển thị:
 *  - "server" (mặc định trên máy tính): máy chủ của ứng dụng tải hộ, giữ trong bộ nhớ rồi trả về (GET /api/pdf-proxy,
 *    Cache-Control: no-store), trình duyệt hiện bằng blob URL. Cần vì nhiều trang (vd trang trường đại học) gửi
 *    X-Frame-Options / CSP frame-ancestors nên trình duyệt CHẶN nhúng thẳng (hiện biểu tượng 🚫), hoặc bắt tải xuống.
 *  - "direct": nhúng thẳng link. Nhanh, không qua máy chủ, nhưng chỉ chạy với trang cho phép nhúng (vd arxiv.org).
 *  - "google": qua Google Docs Viewer. Mặc định trên điện thoại, vì trình duyệt điện thoại không hiện PDF trong khung.
 * Link Google Drive: "Trực tiếp" = trang /preview của Drive; "Qua máy chủ" = máy chủ tải file qua link uc?export=download
 * (file phải chia sẻ "Bất kỳ ai có đường liên kết"; file rất lớn Drive trả trang cảnh báo virus thay vì PDF).
 */
type Viewer = "server" | "direct" | "google";

interface Props {
  url: string;
  loadViaServer?: (url: string) => Promise<Blob>;
  onChangeLink: () => void;
  onRemoveLink: () => void;
  onHide: () => void;
}

const isMobile = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth < 800);

export function viewerSrc(url: string, viewer: Viewer): string {
  if (viewer === "google" && !/^https:\/\/drive\.google\.com\//.test(url)) {
    return `https://docs.google.com/viewer?embedded=true&url=${encodeURIComponent(url)}`;
  }
  return url;
}

function defaultViewer(url: string, hasServer: boolean): Viewer {
  const drive = /^https:\/\/drive\.google\.com\//.test(url);
  if (isMobile()) return drive ? "direct" : "google"; // trang /preview của Drive chạy được trên điện thoại
  return hasServer ? "server" : "direct";
}

export default function PdfLinkPane({ url, loadViaServer, onChangeLink, onRemoveLink, onHide }: Props) {
  const isDrive = /^https:\/\/drive\.google\.com\//.test(url);
  const [viewer, setViewer] = useState<Viewer>(() => defaultViewer(url, !!loadViaServer));
  const [nonce, setNonce] = useState(0); // "Tải lại"
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setViewer(defaultViewer(url, !!loadViaServer));
  }, [url, loadViaServer]);

  // Chế độ "server": tải qua máy chủ thành blob, thu hồi blob URL khi đổi link / đóng
  useEffect(() => {
    setBlobUrl(null);
    setError(null);
    if (viewer !== "server" || !loadViaServer) return;
    let cancelled = false;
    let made: string | null = null;
    loadViaServer(driveDownloadUrl(url) ?? url)
      .then((b) => {
        if (cancelled) return;
        made = URL.createObjectURL(new Blob([b], { type: "application/pdf" }));
        setBlobUrl(made);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        if (e instanceof ApiError) setError(e.detail);
        else if (e instanceof NetworkError) setError("Đang ngoại tuyến hoặc không kết nối được máy chủ.");
        else setError("Không tải được PDF qua máy chủ.");
        if (isDrive && e instanceof ApiError && e.status === 415) {
          setError("Google Drive không trả file PDF: file chưa chia sẻ “Bất kỳ ai có đường liên kết”, hoặc file quá lớn. "
            + "Kiểm tra quyền chia sẻ, hoặc chọn “Trực tiếp”.");
        }
      });
    return () => {
      cancelled = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [url, viewer, loadViaServer, nonce]);

  const host = (() => {
    try {
      return new URL(url).hostname;
    } catch {
      return url;
    }
  })();

  const frameSrc = viewer === "server" ? blobUrl : viewerSrc(url, viewer);

  return (
    <div className="pdf-link-pane">
      <div className="pane-toolbar">
        <span className="pane-title" title={url}>🔗 PDF · {host}</span>
        <span className="spacer" />
        <select className="select" value={viewer} aria-label="Cách hiển thị PDF"
                title="Khung trắng, hiện 🚫 hoặc bị bắt tải xuống? Đổi cách hiển thị"
                onChange={(e) => setViewer(e.target.value as Viewer)}>
          {loadViaServer && <option value="server">Qua máy chủ</option>}
          <option value="direct">Trực tiếp</option>
          {!isDrive && <option value="google">Google Viewer</option>}
        </select>
        <button title="Tải lại khung PDF" onClick={() => setNonce((n) => n + 1)}>⟳</button>
        <button title="Mở PDF ở tab mới" onClick={() => window.open(url, "_blank", "noopener,noreferrer")}>↗</button>
        <button title="Đổi link PDF" onClick={onChangeLink}>✎</button>
        <button title="Gỡ link PDF khỏi ghi chú" onClick={onRemoveLink}>✕ Gỡ</button>
        <button title="Ẩn khung PDF (link vẫn giữ trong ghi chú)" onClick={onHide}>⇥</button>
      </div>
      {error && (
        <div className="empty-state">
          <p>{error}</p>
          <div className="banner-actions" style={{ justifyContent: "center" }}>
            <button onClick={() => setViewer(isDrive ? "direct" : "google")}>{isDrive ? "Thử “Trực tiếp”" : "Thử Google Viewer"}</button>
            <button onClick={() => window.open(url, "_blank", "noopener,noreferrer")}>↗ Mở tab mới</button>
          </div>
        </div>
      )}
      {!error && !frameSrc && <div className="empty-state">Đang tải PDF…</div>}
      {!error && frameSrc && (
        <iframe key={`${viewer}:${nonce}:${frameSrc}`} className="pdf-frame" src={frameSrc} title="PDF từ link"
                referrerPolicy={isDrive ? undefined : "no-referrer"} />
      )}
      <p className="hint">
        PDF đọc từ link, <b>không lưu</b> trên máy chủ.{" "}
        {viewer === "direct"
          ? "Thấy 🚫 hoặc khung trắng: trang gốc chặn nhúng, chọn “Qua máy chủ” hoặc “Google Viewer”."
          : viewer === "google"
            ? "Google Viewer thỉnh thoảng trả trang trắng: bấm ⟳."
            : "Máy chủ tải hộ rồi chuyển thẳng cho bạn, không ghi lại."}
      </p>
    </div>
  );
}
