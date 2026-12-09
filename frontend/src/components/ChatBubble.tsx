// Hỏi đáp: chú cá pixel bơi nổi trên màn hình: kéo đi đâu cũng được (chuột / ngón tay / phím mũi tên),
// bấm vào thì khung chat mở ngay cạnh chỗ con cá đang nằm. Kéo thanh tiêu đề của khung chat cũng di chuyển cả hai.
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { ChatPanel } from "./Sidebars.tsx";
import { PixelIcon } from "./PixelArt.tsx";
import type { ChatProps } from "./Sidebars.tsx";
import type { ChatPos } from "../lib/ui.ts";
import { clampFish, facesLeft, FISH_R, panelBox, toFrac, toPx } from "../lib/bubble.ts";
import type { Pt } from "../lib/bubble.ts";

const DRAG_START = 5; // px: di chuyển ít hơn thế thì tính là bấm, không phải kéo

function useViewport(): { vw: number; vh: number } {
  const get = () => ({ vw: window.innerWidth, vh: window.innerHeight });
  const [v, setV] = useState(get);
  useEffect(() => {
    const on = () => setV(get());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return v;
}

export default function ChatBubble({ chat, online, onOpenId, open, setOpen, pos, setPos }: {
  chat: ChatProps; online: boolean; onOpenId: (id: number) => void;
  open: boolean; setOpen: (b: boolean) => void;
  pos: ChatPos | null; setPos: (p: ChatPos) => void;
}) {
  const { vw, vh } = useViewport();
  const saved = toPx(pos, vw, vh);
  const [live, setLive] = useState<Pt | null>(null); // vị trí tạm trong lúc kéo (chưa lưu)
  const fish = live ?? saved;
  const drag = useRef<{ id: number; dx: number; dy: number; sx: number; sy: number; moved: boolean } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Có câu trả lời mới trong lúc khung chat đóng → chấm báo trên con cá.
  const [unread, setUnread] = useState(false);
  const seen = useRef(chat.messages.length);
  useEffect(() => {
    if (open) { setUnread(false); seen.current = chat.messages.length; return; }
    const last = chat.messages[chat.messages.length - 1];
    if (chat.messages.length > seen.current && last && last.role !== "user") setUnread(true);
    seen.current = chat.messages.length;
  }, [chat.messages, open]);

  // Mở khung chat thì đưa con trỏ vào ô nhập câu hỏi.
  useEffect(() => {
    if (open) panelRef.current?.querySelector("textarea")?.focus();
  }, [open]);

  const start = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, dx: e.clientX - fish.x, dy: e.clientY - fish.y, sx: e.clientX, sy: e.clientY, moved: false };
  };
  const move = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < DRAG_START) return;
    d.moved = true;
    setLive(clampFish({ x: e.clientX - d.dx, y: e.clientY - d.dy }, vw, vh));
  };
  const end = (e: ReactPointerEvent<HTMLElement>, toggleOnTap: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (d.moved && live) setPos(toFrac(live, vw, vh));
    else if (toggleOnTap) setOpen(!open);
    setLive(null);
  };
  const cancel = () => { drag.current = null; setLive(null); };

  // Bàn phím: Enter/Space mở-đóng (mặc định của button), mũi tên di chuyển con cá.
  const onFishKey = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    const step = e.shiftKey ? 60 : 20;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d) return;
    e.preventDefault();
    setPos(toFrac(clampFish({ x: fish.x + d[0], y: fish.y + d[1] }, vw, vh), vw, vh));
  };

  const box = panelBox(fish, vw, vh);
  const dragging = live !== null;

  return (
    <>
      {open && (
        <div ref={panelRef} className={"os-window chat-float" + (dragging ? " dragging" : "")} role="dialog" aria-label="Hỏi đáp"
             style={{ left: box.left, top: box.top, width: box.width, height: box.height }}
             onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } }}>
          <div className="os-title chat-float-head" title="Kéo để di chuyển"
               onPointerDown={(e) => { if ((e.target as HTMLElement).closest("button")) return; start(e); }}
               onPointerMove={move} onPointerUp={(e) => end(e, false)} onPointerCancel={cancel}>
            <PixelIcon name="fish" size={20} />
            <span className="os-title-text">Hỏi đáp cùng cá nhỏ</span>
            <span className="os-title-btns">
              <button className="os-btn" aria-label="Thu nhỏ hỏi đáp" title="Thu nhỏ" onClick={() => setOpen(false)}><span className="glyph-min" /></button>
              <button className="os-btn close" aria-label="Đóng hỏi đáp" title="Đóng (Esc)" onClick={() => setOpen(false)}><span className="glyph-x">✕</span></button>
            </span>
          </div>
          <ChatPanel {...chat} online={online} onOpenId={onOpenId} />
        </div>
      )}
      <button
        className={"chat-fish" + (open ? " open" : "") + (dragging ? " dragging" : "") + (chat.busy ? " busy" : "")
          + (facesLeft(fish, vw) ? " to-left" : "")}
        style={{ left: fish.x - FISH_R, top: fish.y - FISH_R, width: FISH_R * 2, height: FISH_R * 2 }}
        aria-label={open ? "Đóng hỏi đáp" : "Mở hỏi đáp"} aria-expanded={open}
        title={open ? "Đóng hỏi đáp · kéo để di chuyển" : "Hỏi đáp trên ghi chú · kéo để di chuyển"}
        onPointerDown={start} onPointerMove={move} onPointerUp={(e) => end(e, true)} onPointerCancel={cancel}
        onClick={(e) => { if (e.detail === 0) setOpen(!open); }} // detail 0 = bấm bằng bàn phím (chuột đã xử lý ở pointerup)
        onKeyDown={onFishKey}>
        <span className="chat-fish-body"><PixelIcon name="fish" size={FISH_R * 2} tailCols={4} /></span>
        {!open && <span className="chat-fish-hint" aria-hidden="true">?</span>}
        {unread && <span className="chat-fish-dot" aria-label="Có câu trả lời mới" />}
        {chat.busy && <span className="chat-fish-bubbles" aria-hidden="true"><i /><i /><i /></span>}
      </button>
    </>
  );
}
