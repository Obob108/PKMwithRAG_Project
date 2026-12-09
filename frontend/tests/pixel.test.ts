import test from "node:test";
import assert from "node:assert/strict";
import { MASCOT, MASCOT_EAR_ROWS, PIXEL_ICONS } from "../src/lib/pixelIcons.ts";

test("every pixel icon is a 16×16 grid using only known colours", () => {
  for (const [name, grid] of Object.entries(PIXEL_ICONS)) {
    assert.equal(grid.length, 16, `${name}: 16 rows`);
    for (const row of grid) {
      assert.equal(row.length, 16, `${name}: row "${row}" must be 16 wide`);
      assert.match(row, /^[.kwcsgGtoOpybBrd]+$/, `${name}: unknown colour in "${row}"`);
    }
  }
});

test("mascot grid is rectangular, uses known colours and the ears are above the head", () => {
  const w = MASCOT[0].length;
  for (const row of MASCOT) {
    assert.equal(row.length, w, `row "${row}" must be ${w} wide`);
    assert.match(row, /^[.kwcsgGtoOpybBrd]+$/);
  }
  assert.ok(MASCOT_EAR_ROWS > 0 && MASCOT_EAR_ROWS < MASCOT.length);
});
