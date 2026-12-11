// Nút "📲 Cài app": Chrome/Edge/Android gọi hộp thoại cài của trình duyệt; iPhone/iPad mở hướng dẫn "Chia sẻ → Thêm vào MH chính".
// Tự ẩn khi app đã cài / đang chạy dạng app (standalone). Dùng ở màn đăng nhập và thanh tác vụ bên trong.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { promptInstall, useInstall } from "../lib/install.ts";

export function InstallButton({ variant, compact = false }: { variant: "auth" | "taskbar"; compact?: boolean }) {
  const { show, canPrompt, ios } = useInstall();
  const [guide, setGuide] = useState(false);
  if (!show && !guide) return null;
  const click = () => {
    if (canPrompt) void promptInstall();
    else if (ios) setGuide(true);
  };
  const label = "Cài app";
  return (
    <>
      {show && (
        <button type="button" className={"install-btn install-" + variant} onClick={click}
                title={ios && !canPrompt ? "Cài app lên Màn hình chính (xem hướng dẫn)" : "Cài app lên máy: mở như ứng dụng riêng, dùng được khi ngoại tuyến"}
                aria-label={label}>
          <span aria-hidden="true">📲</span>{!compact && <span>{label}</span>}
        </button>
      )}
      {guide && <IosGuide onClose={() => setGuide(false)} />}
    </>
  );
}

function ShareGlyph() {
  return (
    <svg className="ios-share" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8"
         strokeLinecap="round" strokeLinejoin="round" aria-label="biểu tượng Chia sẻ" role="img">
      <path d="M8.5 9.5H6.8A1.8 1.8 0 0 0 5 11.3v7.4a1.8 1.8 0 0 0 1.8 1.8h10.4a1.8 1.8 0 0 0 1.8-1.8v-7.4a1.8 1.8 0 0 0-1.8-1.8h-1.7" />
      <path d="M12 14.5V3.5M8.5 7 12 3.5 15.5 7" />
    </svg>
  );
}

function IosGuide({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose]);
  // portal ra <body>: thoát khỏi thẻ <form> đăng nhập và thanh tác vụ; màu cố định (màn đăng nhập chưa áp giao diện)
  return createPortal(
    <div className="install-guide-backdrop" onMouseDown={onClose}>
      <div className="install-guide" role="dialog" aria-modal="true" aria-labelledby="install-guide-title" onMouseDown={(e) => e.stopPropagation()}>
        <header className="install-guide-title">
          <span id="install-guide-title">📲 Cài app lên iPhone / iPad</span>
          <button type="button" className="install-guide-x" aria-label="Đóng" onClick={onClose}>✕</button>
        </header>
        <ol>
          <li>Bấm nút <b>Chia sẻ</b> <ShareGlyph /> trên thanh Safari.</li>
          <li>Chọn <b>“Thêm vào MH chính”</b> (kéo xuống nếu chưa thấy).</li>
          <li>Bấm <b>Thêm</b>: icon con cá hiện trên màn hình chính.</li>
        </ol>
        <p className="install-guide-note">Nên mở trang bằng Safari. Từ iOS 16.4, Chrome và Edge cũng có Chia sẻ → Thêm vào MH chính.</p>
        <button type="button" className="install-guide-ok" onClick={onClose} autoFocus>Đã hiểu</button>
      </div>
    </div>,
    document.body,
  );
}
