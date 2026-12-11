// Trạng thái giao diện lưu trong localStorage (giao diện sáng/tối, sidebar, chế độ soạn thảo...).
export type Mode = "edit" | "read" | "split";
export type LeftTab = "files" | "search" | "tags";
export type RightTab = "links" | "outline";
/** Vị trí bong bóng chat (tâm con cá), tính theo tỉ lệ khung nhìn 0..1 để đổi cỡ cửa sổ / xoay điện thoại vẫn đúng chỗ. */
export interface ChatPos { x: number; y: number }

export interface UiState {
  theme: "dark" | "light";
  fontSize: number;
  mode: Mode;
  leftOpen: boolean;
  rightOpen: boolean;
  leftTab: LeftTab;
  rightTab: RightTab;
  leftW: number;
  rightW: number;
  chatUseGraph: boolean;
  chatSessionId: string | null; // cuộc trò chuyện đang mở (để tải lại trang vẫn tiếp tục được)
  chatOpen: boolean;            // khung chat của bong bóng cá đang mở (không lưu: mở app luôn đóng)
  chatPos: ChatPos | null;      // null = góc dưới bên phải
  winMax: boolean;              // cửa sổ chính phóng to kín màn hình (máy tính); điện thoại luôn kín màn hình
  skin: number;                 // phiên bản giao diện đã áp (đổi giao diện lớn thì đặt lại mặc định một lần)
  collapsedFolders: number[]; // thư mục đang thu gọn ở thanh Tệp
  splitRatio: number;           // chia 2 màn hình: tỉ lệ độ rộng khung trái (0.2..0.8)
  fileSort: "recent" | "name";  // thứ tự ghi chú ở thanh Tệp (đổi bằng chuột phải vào chỗ trống)
}

const KEY = "pkm.ui";
/** 2 = giao diện "RFW 96" biển nhạt (12/2026). Lần đầu mở bản này chuyển về giao diện sáng. */
const SKIN = 2;
const narrow = (): boolean => typeof window !== "undefined" && window.innerWidth < 800;

export function defaultUi(): UiState {
  return {
    theme: "light", fontSize: 16, mode: "edit", leftOpen: !narrow(), rightOpen: false,
    leftTab: "files", rightTab: "links", leftW: 270, rightW: 300, chatUseGraph: true, chatSessionId: null,
    chatOpen: false, chatPos: null, winMax: true, skin: SKIN, collapsedFolders: [], splitRatio: 0.5, fileSort: "recent",
  };
}

export function loadUi(): UiState {
  try {
    const raw = localStorage.getItem(KEY);
    const ui = { ...defaultUi(), ...(raw ? (JSON.parse(raw) as Partial<UiState>) : {}) };
    // Bản cũ có tab "Hỏi đáp" ở thanh phải; nay hỏi đáp nằm trong bong bóng cá.
    if (ui.rightTab !== "links" && ui.rightTab !== "outline") ui.rightTab = "links";
    ui.chatOpen = false;
    if (ui.skin !== SKIN) { ui.theme = "light"; ui.skin = SKIN; }
    if (!(ui.splitRatio >= 0.2 && ui.splitRatio <= 0.8)) ui.splitRatio = 0.5;
    return ui;
  } catch {
    return defaultUi();
  }
}

export function saveUi(ui: UiState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(ui));
  } catch {
    // bộ nhớ đầy hoặc bị chặn: bỏ qua
  }
}

export function applyTheme(theme: "dark" | "light"): void {
  document.documentElement.dataset.theme = theme;
  // màu thanh trạng thái điện thoại / thanh tiêu đề PWA theo đúng màu thanh tiêu đề cửa sổ (--os-title1)
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#5aa9a1" : "#8fd4cb");
}
