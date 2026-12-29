/**
 * Straightens a page and rubs out table lines, because the text reader loses whole
 * rows when a passbook is printed in boxes. Works on plain grey pixels (0 is black).
 */
export type Grey = { px: Uint8ClampedArray; w: number; h: number };

/** 1 where a pixel is clearly darker than the area around it, so shadows and dark tables don't count. */
export function inkMask({ px, w, h }: Grey, radius = 14, gap = 28): Uint8Array {
  const sum = new Uint32Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) for (let x = 0, row = 0; x < w; x++) { row += px[y * w + x]; sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + row; }
  const ink = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - radius), y1 = Math.min(h, y + radius + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - radius), x1 = Math.min(w, x + radius + 1);
      const mean = (sum[y1 * (w + 1) + x1] - sum[y0 * (w + 1) + x1] - sum[y1 * (w + 1) + x0] + sum[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      if (px[y * w + x] < mean - gap) ink[y * w + x] = 1;
    }
  }
  return ink;
}

/** The page's tilt in degrees. Rows of text and ruled lines pile up most sharply at the right angle. */
export function findTilt(ink: Uint8Array, w: number, h: number, max = 5): number {
  const xs: number[] = [], ys: number[] = [];
  // The outer edge is skipped: the side of the paper is not always parallel to the print.
  const mx = Math.round(w * 0.08), my = Math.round(h * 0.05);
  for (let y = my; y < h - my; y += 1) for (let x = mx + (y % 3); x < w - mx; x += 3) if (ink[y * w + x]) { xs.push(x); ys.push(y); }
  if (xs.length < 500) return 0;
  const pad = Math.ceil(w * Math.tan((max * Math.PI) / 180)) + 2;
  const score = (deg: number) => {
    const t = Math.tan((deg * Math.PI) / 180), bins = new Float64Array(h + 2 * pad);
    for (let i = 0; i < xs.length; i++) bins[Math.round(ys[i] - xs[i] * t) + pad]++;
    let s = 0;
    for (let i = 1; i < bins.length; i++) s += (bins[i] - bins[i - 1]) ** 2;
    return s;
  };
  let best = 0, top = score(0) * 1.02;
  const search = (from: number, to: number, step: number) => { for (let d = from; d <= to + 1e-9; d += step) { const s = score(d); if (s > top) { top = s; best = d; } } };
  search(-max, max, 0.25);
  search(best - 0.2, best + 0.2, 0.05);
  return Math.abs(best) < 0.1 ? 0 : best;
}

/**
 * Rubs out long thin straight lines. Only a real grid is touched (at least three upright
 * lines), so an underline or the bar along the top of Hindi words is left alone.
 * Returns how many lines went.
 */
export function eraseGrid(g: Grey, ink: Uint8Array): number {
  const { px, w, h } = g;
  const wipe = new Uint8Array(w * h);
  const scan = (upright: boolean) => {
    const along = upright ? h : w, across = upright ? w : h;
    const at = (a: number, c: number) => (upright ? a * w + c : c * w + a);
    // A row of letters is never this tall, and no printed word is this wide.
    const need = Math.round(upright ? h * 0.045 : w * 0.22), hole = 4, thick = 9;
    const marks: { c: number; from: number; to: number }[] = [];
    for (let c = 1; c < across - 1; c++) {
      let from = -1, last = -1, hits = 0;
      const close = () => { if (from >= 0 && last - from >= need && hits > (last - from) * 0.85) marks.push({ c, from, to: last }); from = -1; hits = 0; };
      for (let a = 0; a < along; a++) {
        // Looking one pixel to each side follows a line that is still very slightly tilted.
        if (ink[at(a, c)] || ink[at(a, c - 1)] || ink[at(a, c + 1)]) { if (from < 0) from = a; last = a; hits++; }
        else if (from >= 0 && a - last > hole) close();
      }
      close();
    }
    let lines = 0, prev = -99;
    for (const m of marks) { if (m.c - prev > thick) lines++; prev = m.c; }
    return { marks, lines, at, across, thick };
  };
  const up = scan(true);
  if (up.lines < 3) return 0;
  const flat = scan(false);
  for (const { marks, at, across, thick } of [up, flat]) for (const { c, from, to } of marks) for (let a = from; a <= to; a++) {
    // Where a letter crosses or touches the line the ink is thicker, and stays.
    let lo = c, hi = c;
    while (lo > 0 && c - lo <= thick && ink[at(a, lo - 1)]) lo--;
    while (hi < across - 1 && hi - c <= thick && ink[at(a, hi + 1)]) hi++;
    if (hi - lo < thick) for (let k = Math.max(0, lo - 1); k <= Math.min(across - 1, hi + 1); k++) wipe[at(a, k)] = 1;
  }
  // Crossings are thicker than one line, so they are found by belonging to both directions.
  const cross = new Uint8Array(w * h);
  for (const { c, from, to } of up.marks) for (let a = from; a <= to; a++) cross[a * w + c] = 1;
  for (const { c, from, to } of flat.marks) for (let a = from; a <= to; a++) if (cross[c * w + a])
    for (let y = Math.max(0, c - 4); y <= Math.min(h - 1, c + 4); y++) for (let x = Math.max(0, a - 4); x <= Math.min(w - 1, a + 4); x++) wipe[y * w + x] = 1;
  // Fill with the paper shade found nearby.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (wipe[y * w + x]) {
    let paper = 0;
    for (const d of [6, 10, 14]) for (const i of [x - d >= 0 ? y * w + x - d : -1, x + d < w ? y * w + x + d : -1, y - d >= 0 ? (y - d) * w + x : -1, y + d < h ? (y + d) * w + x : -1]) if (i >= 0 && !wipe[i] && !ink[i]) paper = Math.max(paper, px[i]);
    px[y * w + x] = paper || 255;
  }
  return up.lines + flat.lines;
}
