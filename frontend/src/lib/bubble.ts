// Bong bóng chat hình con cá: tính vị trí con cá và khung chat (thuần TS, có test).
import type { ChatPos } from "./ui.ts";

export const FISH_R = 30;      // bán kính vùng chạm của con cá (px)
const MARGIN = 8;              // khoảng cách tối thiểu tới mép màn hình
const GAP = 10;                // khoảng cách giữa con cá và khung chat
const PANEL_W = 360;
const PANEL_H = 540;
const MIN_PANEL_H = 240;

export interface Pt { x: number; y: number }
export interface Box { left: number; top: number; width: number; height: number }

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));

/** Vị trí mặc định: góc dưới bên phải, chừa chỗ cho thanh trạng thái. */
export function defaultFish(vw: number, vh: number): Pt {
  return { x: vw - FISH_R - 18, y: vh - FISH_R - 48 };
}

const TASKBAR_H = 44;           // thanh tác vụ nằm trên con cá (để menu Bắt đầu không bị cá che)

/** Giữ con cá nằm trọn trong màn hình và phía trên thanh tác vụ. */
export function clampFish(p: Pt, vw: number, vh: number): Pt {
  return { x: clamp(p.x, FISH_R + MARGIN, vw - FISH_R - MARGIN), y: clamp(p.y, FISH_R + MARGIN, vh - TASKBAR_H - FISH_R - MARGIN) };
}

/** Tỉ lệ lưu trong localStorage ↔ toạ độ px của khung nhìn hiện tại. */
export function toPx(pos: ChatPos | null, vw: number, vh: number): Pt {
  return clampFish(pos ? { x: pos.x * vw, y: pos.y * vh } : defaultFish(vw, vh), vw, vh);
}
export function toFrac(p: Pt, vw: number, vh: number): ChatPos {
  return { x: p.x / vw, y: p.y / vh };
}

/** Khung chat mở ngay cạnh con cá, về phía còn nhiều chỗ, không bao giờ tràn khỏi màn hình.
 *  Màn hình rộng: mở sang trái/phải (cá ở nửa phải → khung bên trái). Màn hình hẹp (điện thoại): mở lên trên/xuống dưới. */
export function panelBox(fish: Pt, vw: number, vh: number): Box {
  const width = Math.min(PANEL_W, vw - 2 * MARGIN);
  const sideways = vw >= width + 2 * (FISH_R + GAP + MARGIN);
  if (sideways) {
    const height = Math.min(PANEL_H, vh - 2 * MARGIN);
    const left = fish.x > vw / 2 ? fish.x - FISH_R - GAP - width : fish.x + FISH_R + GAP;
    return { left: clamp(left, MARGIN, vw - width - MARGIN), top: clamp(fish.y - height / 2, MARGIN, vh - height - MARGIN), width, height };
  }
  const above = fish.y - FISH_R - GAP - MARGIN;           // chỗ trống phía trên con cá
  const below = vh - (fish.y + FISH_R + GAP) - MARGIN;     // chỗ trống phía dưới
  const up = above >= below;
  const height = Math.max(Math.min(PANEL_H, up ? above : below), Math.min(MIN_PANEL_H, vh - 2 * MARGIN));
  const top = up ? fish.y - FISH_R - GAP - height : fish.y + FISH_R + GAP;
  return { left: clamp(fish.x - width / 2, MARGIN, vw - width - MARGIN), top: clamp(top, MARGIN, vh - height - MARGIN), width, height };
}

/** Con cá quay mặt về phía giữa màn hình (về phía khung chat). */
export function facesLeft(fish: Pt, vw: number): boolean {
  return fish.x > vw / 2;
}
