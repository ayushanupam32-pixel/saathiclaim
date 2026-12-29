import { describe, expect, it } from "vitest";
import { eraseGrid, findTilt, inkMask, type Grey } from "@/lib/documents/clean";

/** A pretend page: rows of short dashes for words, tilted by `deg`, with or without a table grid. */
function page(deg: number, grid: boolean): Grey {
  const w = 600, h = 800, px = new Uint8ClampedArray(w * h).fill(230), t = Math.tan((deg * Math.PI) / 180);
  const dot = (x: number, y: number) => { const yy = Math.round(y + (x - w / 2) * t), xx = Math.round(x - (y - h / 2) * t); if (xx >= 0 && yy >= 0 && xx < w && yy < h) px[yy * w + xx] = 20; };
  for (let row = 100; row < 700; row += 40) for (let x = 90; x < 500; x += 14) for (let a = 0; a < 8; a++) for (let b = 0; b < 12; b++) if (a < 3 || b < 3) dot(x + a, row + 14 + b);
  if (grid) { for (const x of [80, 300, 520]) for (let y = 100; y <= 700; y += 0.5) { dot(x, y); dot(x + 1, y); } for (let y = 100; y <= 700; y += 40) for (let x = 80; x <= 520; x += 0.5) { dot(x, y); dot(x, y + 1); } }
  return { px, w, h };
}
const inkAt = (g: Grey, x: number, y: number) => g.px[y * g.w + x] < 100;

describe("cleaning a photo before reading", () => {
  it.each([-3, -1, 1.5, 4])("finds a tilt of %s degrees", (deg) => {
    const g = page(deg, true);
    expect(Math.abs(findTilt(inkMask(g), g.w, g.h) - deg)).toBeLessThan(0.3);
  });
  it("leaves a straight page straight", () => { const g = page(0, false); expect(findTilt(inkMask(g), g.w, g.h)).toBe(0); });
  it("rubs out the grid and its crossings but keeps the letters", () => {
    const g = page(0, true);
    expect(inkAt(g, 80, 120)).toBe(true);
    expect(eraseGrid(g, inkMask(g))).toBeGreaterThan(10);
    for (const [x, y] of [[80, 120], [300, 210], [200, 140], [300, 140], [520, 300]]) expect(inkAt(g, x, y)).toBe(false);
    for (let x = 90; x < 290; x += 14) expect(inkAt(g, x + 1, 100 + 20)).toBe(true);
  });
  it("changes nothing on a page without a grid", () => {
    const g = page(0, false), before = g.px.slice();
    expect(eraseGrid(g, inkMask(g))).toBe(0);
    expect(g.px).toEqual(before);
  });
});
