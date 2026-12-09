import test from "node:test";
import assert from "node:assert/strict";
import { clampFish, facesLeft, FISH_R, panelBox, toFrac, toPx } from "../src/lib/bubble.ts";

const inside = (b: { left: number; top: number; width: number; height: number }, vw: number, vh: number) =>
  b.left >= 0 && b.top >= 0 && b.left + b.width <= vw && b.top + b.height <= vh;

test("fish starts bottom-right and never leaves the screen", () => {
  const p = toPx(null, 1280, 800);
  assert.ok(p.x > 1180 && p.y > 700);
  const c = clampFish({ x: -50, y: 5000 }, 1280, 800);
  assert.ok(c.x >= FISH_R && c.y <= 800 - 44 - FISH_R, "never under the taskbar");
});

test("saved position is a fraction, so it survives a window resize", () => {
  const f = toFrac({ x: 640, y: 200 }, 1280, 800);
  assert.deepEqual(toPx(f, 1920, 1000), { x: 960, y: 250 });
});

test("desktop: panel opens beside the fish, on the side with room", () => {
  const right = panelBox({ x: 1200, y: 400 }, 1280, 800);
  assert.ok(right.left + right.width <= 1200 - FISH_R, "fish on the right → panel on its left");
  const left = panelBox({ x: 60, y: 400 }, 1280, 800);
  assert.ok(left.left >= 60 + FISH_R, "fish on the left → panel on its right");
  assert.ok(inside(right, 1280, 800) && inside(left, 1280, 800));
});

test("phone: panel opens above or below the fish and stays on screen", () => {
  const low = panelBox({ x: 340, y: 760 }, 390, 844);
  assert.ok(low.top + low.height <= 760 - FISH_R, "fish near the bottom → panel above");
  const high = panelBox({ x: 40, y: 80 }, 390, 844);
  assert.ok(high.top >= 80 + FISH_R, "fish near the top → panel below");
  for (const b of [low, high]) assert.ok(inside(b, 390, 844));
});

test("fish faces the middle of the screen", () => {
  assert.equal(facesLeft({ x: 1200, y: 0 }, 1280), true);
  assert.equal(facesLeft({ x: 100, y: 0 }, 1280), false);
});
