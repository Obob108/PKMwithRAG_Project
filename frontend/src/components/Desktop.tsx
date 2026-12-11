// Vỏ "Read. Feel. Write. · Ocean Edition": hình nền đại dương, icon trên desktop, cửa sổ chính có thanh tiêu đề, thanh tác vụ
// (nút Bắt đầu, cửa sổ đang mở, trạng thái đồng bộ, đồng hồ) và màn hình khởi động. Chỉ là phần trình bày:
// mọi chức năng vẫn nằm trong cửa sổ chính (Workspace), các icon / menu chỉ gọi lại đúng các lệnh có sẵn.
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Mascot, PixelIcon } from "./PixelArt.tsx";
import type { PixelName } from "./PixelArt.tsx";
import { avatarColor, initialOf } from "./Chrome.tsx";
import { InstallButton } from "./InstallApp.tsx";
import type { LiveState } from "../lib/live.ts";

// ------------------------------------------------------------------ hình nền đại dương
const SWIMMERS = [
  { top: 14, size: 34, dur: 46, delay: -8, left: false },
  { top: 31, size: 24, dur: 38, delay: -30, left: true },
  { top: 52, size: 40, dur: 58, delay: -18, left: false },
  { top: 68, size: 22, dur: 34, delay: -4, left: true },
];

export function OceanWallpaper() {
  const bubbles = useMemo(() => Array.from({ length: 12 }, (_, i) => ({
    left: 4 + ((i * 37) % 92), size: 5 + ((i * 7) % 9), dur: 9 + ((i * 5) % 9), delay: -((i * 3.1) % 14),
  })), []);
  return (
    <div className="ocean" aria-hidden="true">
      <div className="ocean-rays" />
      {SWIMMERS.map((f, i) => (
        <div key={i} className={"ocean-fish" + (f.left ? " to-left" : "")}
             style={{ top: `${f.top}%`, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s` }}>
          <PixelIcon name="fish" size={f.size} tailCols={4} />
        </div>
      ))}
      {bubbles.map((b, i) => (
        <span key={i} className="ocean-bubble"
              style={{ left: `${b.left}%`, width: b.size, height: b.size, animationDuration: `${b.dur}s`, animationDelay: `${b.delay}s` }} />
      ))}
      <svg className="ocean-floor" viewBox="0 0 1200 140" preserveAspectRatio="none">
        <path className="sand" d="M0 90 Q150 60 320 84 T660 80 T980 76 T1200 70 V140 H0 Z" />
        <path className="sand2" d="M0 112 Q200 92 420 108 T820 104 T1200 98 V140 H0 Z" />
        {[90, 140, 1010, 1060, 1110].map((x, i) => (
          <path key={x} className={"weed" + (i % 2 ? " slow" : "")} style={{ transformOrigin: `${x}px 110px` }}
                d={`M${x} 112 q-14 -26 0 -46 q14 -22 -2 -48 M${x + 12} 112 q12 -20 -2 -36 q-12 -18 4 -36`} />
        ))}
        <g className="shell"><path d="M560 104 q14 -22 28 0 z" /><path d="M566 104 l8 -16 M574 104 v-17 M582 104 l-8 -16" /></g>
        <g className="star"><path d="M760 100 l5 -12 l5 12 l12 1 l-9 7 l4 11 l-12 -6 l-12 6 l4 -11 l-9 -7 z" /></g>
      </svg>
    </div>
  );
}

// ------------------------------------------------------------------ icon trên desktop
export interface DesktopItem { id: string; label: string; icon: PixelName; run: () => void }

export function DesktopIcons({ items }: { items: DesktopItem[] }) {
  return (
    <nav className="desk-icons" aria-label="Biểu tượng trên màn hình">
      {items.map((it) => (
        <button key={it.id} className="desk-icon" onClick={it.run} title={it.label}>
          <PixelIcon name={it.icon} size={44} />
          <span className="desk-label">{it.label}</span>
        </button>
      ))}
    </nav>
  );
}

// ------------------------------------------------------------------ cửa sổ
export function OsWindow({ title, icon, address, tools, max, minimized, compact, onMinimize, onToggleMax, children }: {
  title: string; icon: PixelName; address?: ReactNode; tools?: ReactNode; max: boolean; minimized: boolean; compact: boolean;
  onMinimize: () => void; onToggleMax: () => void; children: ReactNode;
}) {
  return (
    <section className={"os-window main-window" + (max || compact ? " max" : "") + (minimized ? " minimized" : "")}
             aria-label={title} aria-hidden={minimized || undefined}>
      <header className="os-title" onDoubleClick={compact ? undefined : onToggleMax}>
        <PixelIcon name={icon} size={20} />
        <span className="os-title-text">{title}</span>
        <span className="os-title-btns">
          <button className="os-btn" title="Thu nhỏ xuống thanh tác vụ" aria-label="Thu nhỏ" onClick={onMinimize}>
            <span className="glyph-min" />
          </button>
          {!compact && (
            <button className="os-btn" title={max ? "Thu về" : "Phóng to"} aria-label={max ? "Thu về" : "Phóng to"} onClick={onToggleMax}>
              <span className={max ? "glyph-restore" : "glyph-max"} />
            </button>
          )}
          <button className="os-btn close" title="Đóng cửa sổ (mở lại từ thanh tác vụ)" aria-label="Đóng cửa sổ" onClick={onMinimize}>
            <span className="glyph-x">✕</span>
          </button>
        </span>
      </header>
      {address && !compact && (
        <div className="os-address">
          <span className="os-address-label">Địa chỉ</span>
          <div className="os-address-box">{address}</div>
          {tools && <div className="os-tools" role="toolbar" aria-label="Công cụ">{tools}</div>}
        </div>
      )}
      <div className="os-body">{children}</div>
    </section>
  );
}

// ------------------------------------------------------------------ thanh tác vụ + menu Bắt đầu
/** Lệnh trong menu Bắt đầu. `group`: tiêu đề nhóm hiện trước lệnh này; `danger`: tô đỏ (Đăng xuất). */
export interface StartCommand { name: string; hint: string; group?: string; danger?: boolean; run: () => void }

function useClock(): string {
  const fmt = () => new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  const [t, setT] = useState(fmt);
  useEffect(() => {
    const id = window.setInterval(() => setT(fmt()), 15_000);
    return () => window.clearInterval(id);
  }, []);
  return t;
}

export function Taskbar({ username, live, pending, windowTitle, windowOpen, onWindowButton, onSync, commands, compact }: {
  username: string; live: LiveState; pending: number; windowTitle: string; windowOpen: boolean;
  onWindowButton: () => void; onSync: () => void; commands: StartCommand[]; compact: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const clock = useClock();
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const status = live === "live" ? (pending ? `Đang đồng bộ ${pending} thay đổi…` : "Đã đồng bộ")
    : live === "connecting" ? "Đang kết nối…" : `Ngoại tuyến${pending ? ` · ${pending} thay đổi chờ gửi` : ""}`;
  return (
    <footer className="taskbar" ref={ref}>
      <button className={"start-btn" + (open ? " open" : "")} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <PixelIcon name="fish" size={26} tailCols={4} />
        <span>Bắt đầu</span>
      </button>
      {open && (
        <div className="start-menu" role="menu">
          <div className="start-side" aria-hidden="true"><span>Read. Feel. Write.</span></div>
          <div className="start-main">
            <div className="start-head">
              <span className="avatar big" style={{ background: avatarColor(username) }}>{initialOf(username)}</span>
              <div>
                <div className="menu-name">{username}</div>
                <div className={"muted small sync-text " + live}>● {status}</div>
              </div>
            </div>
            <div className="start-list">
              {commands.map((c) => (
                <Fragment key={c.name}>
                  {c.group && <div className="start-group" role="presentation">{c.group}</div>}
                  <button role="menuitem" className={"start-item" + (c.danger ? " danger" : "")} onClick={() => { setOpen(false); c.run(); }}>
                    <span>{c.name}</span>{c.hint && <kbd>{c.hint}</kbd>}
                  </button>
                </Fragment>
              ))}
            </div>
          </div>
        </div>
      )}
      <span className="task-sep" aria-hidden="true" />
      <button className={"task-window" + (windowOpen ? " active" : "")} onClick={onWindowButton}
              title={windowOpen ? "Thu nhỏ cửa sổ" : "Mở lại cửa sổ"}>
        <PixelIcon name="computer" size={20} />
        <span className="task-window-title">{windowTitle}</span>
      </button>
      <span className="task-spacer" />
      <InstallButton variant="taskbar" compact={compact} />
      <button className={"tray sync " + live} onClick={onSync} title={`${status} · bấm để đồng bộ ngay`}>
        <span className="tray-dot" />{!compact && pending > 0 && <span className="tray-count">{pending}</span>}
        <span className="tray-clock">{clock}</span>
      </button>
    </footer>
  );
}

// ------------------------------------------------------------------ màn hình khởi động
const SPLASH_KEY = "pkm.splash";

/** Màn khởi động: lần đầu trong phiên trình duyệt chạy đủ thanh tiến trình (~1,2 s), các lần sau chỉ hiện khi còn đang tải. */
export function useSplash(ready: boolean): boolean {
  const first = useMemo(() => {
    try { return !sessionStorage.getItem(SPLASH_KEY); } catch { return false; }
  }, []);
  const reduce = useMemo(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false, []);
  const [waited, setWaited] = useState(!first || reduce);
  useEffect(() => {
    if (waited) return;
    const id = window.setTimeout(() => setWaited(true), 1300);
    return () => window.clearTimeout(id);
  }, [waited]);
  useEffect(() => {
    if (ready && waited) try { sessionStorage.setItem(SPLASH_KEY, "1"); } catch { /* bỏ qua */ }
  }, [ready, waited]);
  return !(ready && waited);
}

export function Splash({ text }: { text: string }) {
  return (
    <div className="splash" role="status" aria-live="polite">
      <div className="splash-art" aria-hidden="true">
        <span className="splash-bubbles"><i /><i /><i /><i /></span>
        <PixelIcon name="computer" size={150} />
        <span className="splash-fish"><PixelIcon name="fish" size={70} tailCols={4} /></span>
        <Mascot className="splash-mascot" size={78} talk={false} />
      </div>
      <div className="splash-logo">Read. Feel. <b>Write.</b></div>
      <div className="splash-sub">Ocean Edition · ghi chú biết tự kết nối</div>
      <div className="splash-text">{text}</div>
      <div className="splash-bar"><span /></div>
    </div>
  );
}
