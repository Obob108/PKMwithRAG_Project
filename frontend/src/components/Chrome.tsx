import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Icon } from "./Icons.tsx";
import type { LiveState } from "../lib/live.ts";
import type { LocalNote } from "../lib/types.ts";

// ------------------------------------------------------------------ Avatar (menu Bắt đầu)
const AVATAR_COLORS = ["#1b7fa6", "#3aa6c2", "#ff8a5c", "#f4978e", "#2f9e6e", "#2f9e8f", "#e0a33a", "#4f86c6"];

/** Màu avatar cố định theo tên đăng nhập (cùng tên → cùng màu trên mọi thiết bị). */
export function avatarColor(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

export function initialOf(name: string): string {
  const ch = [...name.trim()][0] ?? "?";
  return ch.toLocaleUpperCase("vi");
}

// ------------------------------------------------------------------ Thanh tab
export interface TabView {
  id: string;
  kind: "note" | "pdf" | "graph";
  title: string;
  dirty: boolean;
  conflict: boolean;
}

interface TabBarProps {
  tabs: TabView[];
  /** Tab của khung đang chọn. */
  activeId: string | null;
  /** Chia 2 màn hình: tab đang hiện ở khung còn lại (tô nhẹ để biết nó cũng đang mở). */
  otherId?: string | null;
  /** Nút bật/tắt chia đôi; không truyền (điện thoại) thì ẩn nút. */
  split?: { on: boolean; toggle: () => void };
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
  /** Điện thoại (không có ô Địa chỉ): thanh công cụ nằm ở cuối thanh tab. */
  tools?: ReactNode;
  onToggleRight: () => void;
  rightOpen: boolean;
  leftOpen: boolean;
  onToggleLeft: () => void;
}

export function TabBar({ tabs, activeId, otherId, split, tools, onSelect, onClose, onToggleRight, rightOpen, leftOpen, onToggleLeft }: TabBarProps) {
  const icon = (k: TabView["kind"]) => <Icon name={k === "graph" ? "graph" : k === "pdf" ? "pdf" : "note"} size={15} />;
  // Chuyển tab (bấm, phím tắt) thì cuộn tab đó vào tầm nhìn khi thanh tab bị tràn.
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.querySelector<HTMLElement>(".tab.active")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [activeId]);
  return (
    <div className="tabbar" role="tablist">
      <button className={"tool-btn" + (leftOpen ? " active" : "")} title="Bật/tắt thanh bên trái" aria-label="Bật/tắt thanh bên trái"
              onClick={onToggleLeft}><Icon name="menu" /></button>
      <div className="tabs-scroll" ref={scrollRef}>
        {tabs.map((t) => (
          <div key={t.id} role="tab" aria-selected={t.id === activeId}
               className={"tab" + (t.id === activeId ? " active" : "") + (otherId && t.id === otherId ? " other-pane" : "")}
               title={otherId && t.id === otherId ? "Đang mở ở khung bên kia" : undefined}
               onClick={() => onSelect(t.id)}
               onAuxClick={(e) => { if (e.button === 1) onClose(t.id); }}>
            <span className="tab-icon">{icon(t.kind)}</span>
            <span className="tab-title">{t.title || "Chưa đặt tên"}</span>
            {t.conflict && <span title="Có xung đột cần xử lý">⚠</span>}
            {t.dirty && <span className="dot" title="Chưa đồng bộ" />}
            <button className="tab-close" aria-label="Đóng tab" onClick={(e) => { e.stopPropagation(); onClose(t.id); }}>×</button>
          </div>
        ))}
      </div>
      {tools && <div className="tab-tools" role="toolbar" aria-label="Công cụ">{tools}</div>}
      {split && (
        <button className={"tool-btn" + (split.on ? " active" : "")} aria-pressed={split.on}
                title={split.on ? "Tắt chia đôi màn hình (Ctrl+\\)" : "Chia đôi màn hình: mở 2 ghi chú cạnh nhau (Ctrl+\\)"}
                aria-label="Bật/tắt chia đôi màn hình" onClick={split.toggle}><Icon name="split" /></button>
      )}
      <button className={"tool-btn" + (rightOpen ? " active" : "")} title="Bật/tắt thanh bên phải" aria-label="Bật/tắt thanh bên phải" onClick={onToggleRight}><Icon name="panel" /></button>
    </div>
  );
}

// ------------------------------------------------------------------ Thanh trạng thái
interface StatusProps {
  live: LiveState;
  pending: number;
  note: LocalNote | null;
  words: number;
  chars: number;
  onSyncNow: () => void;
}

export function StatusBar({ live, pending, note, words, chars, onSyncNow }: StatusProps) {
  const syncText =
    live === "live" ? (pending ? `● Đang đồng bộ ${pending} thay đổi…` : "● Đã đồng bộ (trực tiếp)")
    : live === "connecting" ? "◌ Đang kết nối…"
    : `○ Ngoại tuyến${pending ? ` — ${pending} thay đổi chờ gửi` : ""}`;
  const idx = !note ? "" : note.id === null ? "Chưa lên máy chủ"
    : note.dirty ? "Có thay đổi chưa gửi"
    : note.status === "ready" ? "Đã lập chỉ mục"
    : note.status === "failed" ? "Lập chỉ mục lỗi"
    : "Đang lập chỉ mục…";
  return (
    <footer className="statusbar">
      <button className={"status-item sync " + live} onClick={onSyncNow} title="Bấm để đồng bộ ngay">{syncText}</button>
      {note && <span className="status-item">{idx}</span>}
      {note && <span className="status-item">v{note.base_version || "–"}</span>}
      {note?.has_conflict && <span className="status-item warn">⚠ Xung đột</span>}
      <span className="spacer" />
      {note && <span className="status-item">{words} từ · {chars} ký tự</span>}
    </footer>
  );
}
