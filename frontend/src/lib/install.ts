// Cài app (PWA): giữ lại sự kiện `beforeinstallprompt` để nút "Cài app" gọi prompt() khi người dùng bấm.
// Đăng ký listener NGAY khi tải module (import ở main.tsx, trước khi React vẽ) vì Chrome có thể bắn sự kiện rất sớm.
// iPhone/iPad không có sự kiện này: nút mở hướng dẫn "Chia sẻ → Thêm vào MH chính".
import { useSyncExternalStore } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export interface InstallState {
  /** Chrome / Edge / Android: có thể hiện hộp thoại cài đặt của trình duyệt. */
  canPrompt: boolean;
  /** iPhone / iPad: chỉ cài được bằng tay qua nút Chia sẻ. */
  ios: boolean;
  /** Đang chạy như app đã cài (standalone) hoặc vừa cài xong: không hiện nút nữa. */
  installed: boolean;
}

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia?.("(display-mode: standalone)").matches || window.matchMedia?.("(display-mode: window-controls-overlay)").matches || nav.standalone === true;
}

function isIos(): boolean {
  if (typeof navigator === "undefined") return false;
  // iPadOS 13+ tự nhận là "Macintosh": phân biệt bằng màn hình cảm ứng
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
}

let deferred: BeforeInstallPromptEvent | null = null;
let state: InstallState = { canPrompt: false, ios: isIos(), installed: isStandalone() };
const listeners = new Set<() => void>();
const set = (patch: Partial<InstallState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // không để trình duyệt tự hiện thanh gợi ý: dùng nút của app
    deferred = e as BeforeInstallPromptEvent;
    set({ canPrompt: true });
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    set({ canPrompt: false, installed: true });
  });
  window.matchMedia?.("(display-mode: standalone)").addEventListener?.("change", (e) => {
    if (e.matches) set({ installed: true });
  });
}

/** Mở hộp thoại cài đặt của trình duyệt. Trả về "accepted" / "dismissed" / "unavailable". */
export async function promptInstall(): Promise<"accepted" | "dismissed" | "unavailable"> {
  const ev = deferred;
  if (!ev) return "unavailable";
  deferred = null; // mỗi sự kiện chỉ prompt() được một lần; từ chối thì Chrome sẽ bắn sự kiện mới sau
  set({ canPrompt: false });
  await ev.prompt();
  const { outcome } = await ev.userChoice;
  if (outcome === "accepted") set({ installed: true });
  return outcome;
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};
const getSnapshot = () => state;

export function useInstall(): InstallState & { show: boolean } {
  const s = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return { ...s, show: !s.installed && (s.canPrompt || s.ios) };
}
