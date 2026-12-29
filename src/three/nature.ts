import * as THREE from "three";

/** Natural textures, painted in code when the scene starts: noise, trees, grass and the family. No pictures are downloaded. */
const seeded = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Lets the page breathe between strokes, so painting never holds up a scroll. */
const rest = () => new Promise<void>((r) => setTimeout(r));
const paint = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return { c, g: c.getContext("2d", { willReadFrequently: true })! }; };

/** One repeating noise picture. Red and blue: soft, two patterns. Green: fine grain. Its smaller copies keep far ground calm. */
async function noiseMap(size = 512) {
  const out = new Uint8Array(size * size * 4), sum = [new Float32Array(size * size), new Float32Array(size * size), new Float32Array(size * size)];
  const layer = (to: Float32Array, cells: number, amp: number, seed: number) => {
    const r = seeded(seed), v = Float32Array.from({ length: cells * cells }, r), k = cells / size;
    for (let y = 0; y < size; y++) { const fy = y * k, y0 = fy | 0, y1 = (y0 + 1) % cells; let b = fy - y0; b = b * b * (3 - 2 * b);
      for (let x = 0; x < size; x++) { const fx = x * k, x0 = fx | 0, x1 = (x0 + 1) % cells; let a = fx - x0; a = a * a * (3 - 2 * a);
        const t = v[y0 * cells + x0] * (1 - a) + v[y0 * cells + x1] * a, d = v[y1 * cells + x0] * (1 - a) + v[y1 * cells + x1] * a; to[y * size + x] += (t * (1 - b) + d * b) * amp; } }
  };
  for (const [i, c] of [4, 8, 16, 32, 64, 128].entries()) { layer(sum[0], c, 0.5 ** i, i + 1); layer(sum[2], c * 2, 0.55 ** i, i + 20); await rest(); }
  layer(sum[1], 64, 0.3, 40); layer(sum[1], 128, 0.45, 41); layer(sum[1], 256, 0.6, 42); await rest();
  sum.forEach((s, ch) => { let lo = 9, hi = -9; for (const v of s) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < s.length; i++) out[i * 4 + ch] = ((s[i] - lo) / (hi - lo)) * 255; });
  for (let i = 3; i < out.length; i += 4) out[i] = 255;
  const t = new THREE.DataTexture(out, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

/** Turns a painting into data. Red: light and shade. Green: how thick the leaves are, so thin edges can glow against the sun. */
function toData(c: HTMLCanvasElement, soft: number) {
  const { width: w, height: h } = c, a = c.getContext("2d")!.getImageData(0, 0, w, h).data;
  const s = paint(Math.round(w / soft), Math.round(h / soft)); s.g.drawImage(c, 0, 0, s.c.width, s.c.height); const b = paint(w, h); b.g.imageSmoothingQuality = "high"; b.g.drawImage(s.c, 0, 0, w, h);
  const d = b.g.getImageData(0, 0, w, h).data, out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, o = ((h - 1 - y) * w + x) * 4; out[o] = a[i + 3] ? a[i] : 90; out[o + 1] = d[i + 3]; out[o + 2] = a[i + 3] ? a[i + 2] : 0; out[o + 3] = a[i + 3]; }
  const t = new THREE.DataTexture(out, w, h); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export const TREES = 4;
/** Four leafy trees side by side: a trunk that forks, and thousands of leaves in clumps lit from above. Blue marks bark. */
async function treeMap(size: number) {
  const { c, g } = paint(size * TREES, size), k = size / 512;
  for (let n = 0; n < TREES; n++) {
    const r = seeded(n * 77 + 5), tips: [number, number, number][] = []; g.save(); g.beginPath(); g.rect(n * size, 0, size, size); g.clip(); g.translate(n * size, 0); g.scale(k, k);
    const limb = (x: number, y: number, a: number, len: number, w: number, deep: number) => {
      const bend = (r() - 0.5) * 0.5, mx = x + Math.cos(a) * len * 0.5, my = y + Math.sin(a) * len * 0.5, tx = mx + Math.cos(a + bend) * len * 0.5, ty = my + Math.sin(a + bend) * len * 0.5;
      const ex = 256 + Math.tanh((tx - 256) / 215) * 205, ey = deep > 1 ? Math.min(350, ty < 60 ? 60 + (ty - 60) * 0.3 : ty) : ty; // twigs stay inside the leaves
      g.lineCap = "round"; for (const [o, l] of [[0, 46], [-0.22, 92]] as const) { g.strokeStyle = `rgb(${l},0,255)`; g.lineWidth = w * (o ? 0.35 : 1); g.beginPath(); g.moveTo(x + o * w, y); g.quadraticCurveTo(mx + o * w, my, ex + o * w * 0.7, ey); g.stroke(); }
      if (deep > 1) tips.push([ex, ey, deep]);
      if (deep < 5) { const forks = deep < 1 ? 3 : 2 + (r() > 0.6 ? 1 : 0); for (let i = 0; i < forks; i++) limb(ex, ey, a + (i - (forks - 1) / 2) * (0.62 + r() * 0.35) + (r() - 0.5) * 0.3, len * (0.68 + r() * 0.16), w * 0.62, deep + 1); }
    };
    limb(256, 516, -Math.PI / 2 + (r() - 0.5) * 0.1, 92 + r() * 16, 15 + r() * 6, 0);
    const order = tips.map(([x, y, d]) => ({ x: 256 + Math.tanh((x - 256) / 215) * 205, y: Math.min(360, 60 + Math.max(0, y - 60) + Math.min(0, y - 60) * 0.3), d, z: r() })).sort((p, q) => p.z - q.z);
    for (const [n, { x, y, z }] of order.entries()) {
      if (n % 40 === 39) await rest();
      const R = 19 + r() * 19;
      for (let i = 0; i < 88; i++) {
        const a = r() * 6.283, m = Math.sqrt(r()) * R * (r() > 0.93 ? 1.35 : 1), lx = x + Math.cos(a) * m * 1.25, ly = y + Math.sin(a) * m * 0.8;
        const up = 0.5 - (ly - y) / (R * 2), l = 34 + up * 92 + z * 62 + (380 - ly) * 0.1 + (r() - 0.5) * 50; g.fillStyle = `rgb(${Math.max(12, Math.min(250, l)) | 0},0,0)`;
        g.beginPath(); g.ellipse(lx, ly, 2.1 + r() * 2.5, 1.1 + r() * 1.2, r() * 3.14, 0, 6.283); g.fill();
      }
    }
    g.restore();
  }
  await rest(); return toData(c, size / 14);
}

/** A clump of grass with a few seed heads. */
function grassMap() {
  const { c, g } = paint(256, 192), r = seeded(9);
  for (let i = 0; i < 90; i++) {
    const x = 34 + r() * 188, h = 60 + r() * 118, lean = (r() - 0.5) * 74 + (x - 128) * 0.22, w = 1.6 + r() * 2.4, f = g.createLinearGradient(0, 192, 0, 192 - h), b = 60 + r() * 90; f.addColorStop(0, `rgb(${b * 0.35 | 0},0,0)`); f.addColorStop(1, `rgb(${b + 90 | 0},0,0)`); g.fillStyle = f;
    g.beginPath(); g.moveTo(x - w, 194); g.quadraticCurveTo(x - w + lean * 0.2, 192 - h * 0.6, x + lean, 192 - h); g.quadraticCurveTo(x + w + lean * 0.3, 192 - h * 0.55, x + w, 194); g.fill();
    if (r() > 0.8) for (let j = 0; j < 9; j++) { g.fillStyle = `rgb(${190 + r() * 60 | 0},0,120)`; g.beginPath(); g.ellipse(x + lean + (r() - 0.5) * 5, 192 - h + j * 2.6, 2.1, 2.8, 0.4, 0, 7); g.fill(); }
  }
  return toData(c, 10);
}

/** The family from behind, painted with cloth folds and the low sun catching their edges. */
function familyMap() {
  const { c, g } = paint(1024, 768), r = seeded(3); g.scale(2, 2); g.lineCap = "round"; g.lineJoin = "round";
  type P = number[];
  const path = (s: P, ...cs: P[]) => { const p = new Path2D(); p.moveTo(s[0], s[1]); cs.forEach((q) => (q.length === 6 ? p.bezierCurveTo(q[0], q[1], q[2], q[3], q[4], q[5]) : q.length === 4 ? p.quadraticCurveTo(q[0], q[1], q[2], q[3]) : p.lineTo(q[0], q[1]))); p.closePath(); return p; };
  const oval = (x: number, y: number, a: number, b: number, t = 0) => { const p = new Path2D(); p.ellipse(x, y, a, b, t, 0, 6.3); return p; };
  /** Fill, soft folds, then a warm rim just inside the edge */
  const cloth = (p: Path2D, base: string, folds: P[] = [], rim = 0.62) => {
    g.fillStyle = base; g.fill(p); g.save(); g.clip(p);
    folds.forEach((f, i) => { const w = 2 + r() * 4; for (const [o, col] of [[0, "rgba(8,12,18,.2)"], [w * 0.8, "rgba(255,226,186,.06)"]] as const) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(f[0] + o, f[1]); g.quadraticCurveTo(f[2] + o + (i % 2), f[3], f[4] + o, f[5]); g.stroke(); } });
    for (const [w, a] of [[9, 0.12], [5, 0.2], [2, rim]]) { g.strokeStyle = `rgba(255,205,140,${a})`; g.lineWidth = w; g.stroke(p); }
    g.restore();
  };
  const skin = "#5d4031", hair = "#17130f";
  const arm = (col: string, w: number, a: P, b: P, e: P, sleeve = 1) => { const seg = (p: P, q: P, w0: number, w1: number, colr: string) => { const n = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2, x = Math.cos(n), y = Math.sin(n); cloth(path([p[0] + x * w0, p[1] + y * w0], [q[0] + x * w1, q[1] + y * w1], [q[0] - x * w1, q[1] - y * w1], [p[0] - x * w0, p[1] - y * w0]), colr, [], 0.4); };
    seg(b, e, w * 0.42, w * 0.3, sleeve > 1 ? col : skin); seg(a, b, w * 0.56, w * 0.43, col); g.fillStyle = sleeve > 1 ? col : skin; g.fill(oval(b[0], b[1], w * 0.42, w * 0.42)); cloth(oval(e[0], e[1] + 4, w * 0.3, w * 0.48), skin, [], 0.4); };
  const foot = (x: number, y: number, w: number) => cloth(oval(x, y, w, 4.6), "#2a211b", [], 0.3);

  // the companion: long kurta, loose trousers, mid-stride
  cloth(path([356, 226], [388, 226], [386, 300, 379, 347], [365, 347], [358, 290, 354, 226]), "#6b665f", [[372, 232, 376, 290, 371, 344], [364, 240, 366, 290, 368, 340]]); foot(372, 350, 8);
  cloth(path([326, 226], [359, 226], [356, 300, 350, 364], [333, 364], [328, 300, 326, 226]), "#7b756c", [[338, 236, 344, 300, 340, 360], [350, 236, 348, 300, 346, 360]]); foot(341, 367, 9);
  arm("#3f5f63", 23, [391, 91], [402, 148], [398, 203]);
  cloth(path([347, 68], [334, 74, 319, 79], [312, 88, 317, 130], [322, 180, 316, 238], [336, 247, 357, 243], [380, 248, 397, 237], [390, 180, 395, 130], [400, 88, 393, 79], [378, 74, 365, 68]), "#4c7074", [[356, 84, 354, 160, 357, 242], [334, 96, 342, 160, 333, 240], [379, 98, 370, 164, 380, 240], [324, 200, 328, 220, 326, 242], [366, 170, 369, 210, 368, 244], [345, 180, 346, 210, 345, 244], [330, 84, 352, 104, 372, 92]]);
  arm("#4c7074", 23, [321, 91], [308, 146], [297, 201]);
  cloth(path([348, 54], [364, 54], [365, 72], [356, 76, 347, 72]), skin, [], 0.3); cloth(oval(341, 45, 3, 5), skin); cloth(oval(371, 45, 3, 5), skin); cloth(path([341, 44], [338, 20, 356, 18], [374, 20, 371, 44], [370, 62, 356, 63], [342, 62, 341, 44]), hair, [], 0.75);

  // the mother: sari with its end falling over the shoulder
  foot(134, 366, 9); foot(168, 362, 8);
  arm("#8f4a2c", 19, [125, 107], [113, 156], [119, 201]);
  cloth(path([137, 92], [126, 97, 121, 104], [120, 130, 129, 158], [116, 190, 115, 220], [106, 300, 102, 358], [120, 370, 146, 366], [176, 371, 197, 356], [190, 290, 184, 220], [183, 188, 171, 158], [180, 130, 179, 104], [172, 96, 163, 92]), "#a4562f",
    Array.from({ length: 15 }, (_, i) => [128 + i * 3.4, 170, 118 + i * 5 + (i % 3) * 3, 260, 106 + i * 6.4, 366]));
  arm("#8f4a2c", 19, [176, 107], [197, 156], [220, 203]);
  cloth(path([124, 98], [140, 94, 150, 98], [170, 130, 180, 176], [186, 240, 177, 316], [160, 322, 146, 314], [150, 240, 140, 190], [126, 150, 120, 116]), "#c2743d", [[128, 104, 156, 170, 152, 314], [136, 102, 166, 170, 160, 316], [144, 102, 174, 180, 168, 316], [124, 116, 148, 180, 149, 300]]);
  g.strokeStyle = "rgba(240,190,96,.8)"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(147, 311); g.quadraticCurveTo(162, 319, 177, 313); g.stroke();
  cloth(path([143, 80], [157, 80], [159, 97], [150, 101, 141, 97]), skin, [], 0.3); cloth(oval(150, 65, 14.5, 18.5), hair, [], 0.75); cloth(oval(150, 77, 10.5, 9), "#1d1712", [[142, 74, 150, 82, 158, 75]], 0.55);

  // the child: school shirt, shorts and bag
  for (const [x, b, f] of [[247, 360, 365], [270, 351, 355]]) { cloth(path([x - 7, 300], [x + 7, 300], [x + 5, b], [x - 5, b]), skin, [], 0.45); cloth(path([x - 5.4, b - 20], [x + 5.4, b - 20], [x + 5, b], [x - 5, b]), "#d9d4c8", [], 0.4); foot(x, f, 7); }
  cloth(path([236, 270], [282, 270], [286, 312], [261, 314], [258, 296], [255, 315], [231, 312]), "#2d3f52", [[246, 276, 244, 296, 242, 312], [272, 276, 274, 296, 275, 312]]);
  arm("#d8d3c7", 14, [239, 212], [230, 214], [222, 207]); arm("#d8d3c7", 14, [279, 212], [288, 212], [296, 205]);
  cloth(path([249, 198], [236, 204, 234, 214], [237, 250, 235, 280], [258, 286, 283, 280], [281, 250, 284, 214], [282, 204, 269, 198]), "#dcd7cb", [[242, 214, 244, 250, 241, 280], [277, 214, 275, 250, 278, 280]]);
  { const p = new Path2D(); p.roundRect(240, 208, 38, 54, 10); cloth(p, "#1f6e58", [[246, 240, 259, 246, 272, 240]], 0.5); const q = new Path2D(); q.roundRect(245, 236, 28, 20, 5); cloth(q, "#27795f", [], 0.25); }
  cloth(path([253, 188], [265, 188], [266, 200], [252, 200]), skin, [], 0.3); cloth(oval(259, 175, 13.5, 17), hair, [], 0.75);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}

/** The back of an ordinary small car on a wet night: dark paint, sky on the glass and edges, lamps lit, plate left blank. */
function carMap() {
  const { c, g } = paint(1024, 896), r = seeded(12); g.translate(512, 880); g.scale(4.76, -4.76); // centimetres, up from the road
  const shape = (pts: number[][]) => { const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach((q) => (q.length > 2 ? p.quadraticCurveTo(q[0], q[1], q[2], q[3]) : p.lineTo(q[0], q[1]))); p.closePath(); return p; };
  const both = (pts: number[][]) => shape([...pts, ...pts.slice().reverse().map((q, i, a) => { const to = a[i + 1]; return q.length > 2 && to ? [-q[0], q[1], -to[to.length - 2], to[to.length - 1]] : [-(q[q.length - 2]), q[q.length - 1]]; })]);
  const fall = (y0: number, y1: number, ...cs: string[]) => { const f = g.createLinearGradient(0, y0, 0, y1); cs.forEach((x, i) => f.addColorStop(i / (cs.length - 1), x)); return f; };
  for (const s of [-1, 1]) { g.fillStyle = "#07090c"; g.beginPath(); g.roundRect(s * 70 - 11, 0, 22, 44, 4); g.fill(); g.strokeStyle = "rgba(120,150,160,.16)"; g.lineWidth = 0.7; for (let i = -3; i < 4; i++) { g.beginPath(); g.moveTo(s * 70 + i * 3, 2); g.lineTo(s * 70 + i * 3, 30); g.stroke(); } }
  g.fillStyle = "#05070a"; g.fillRect(-72, 20, 144, 16);
  const body = both([[-84, 26], [-90, 40], [-93, 80], [-92, 98, -84, 106], [-66, 150], [-60, 163, -44, 165], [0, 167]]);
  g.fillStyle = fall(26, 167, "#0c1115", "#141d23", "#1c2a31", "#22333b", "#3b525a"); g.fill(body);
  g.save(); g.clip(body); g.strokeStyle = "rgba(150,190,198,.5)"; g.lineWidth = 2.2; g.stroke(body);
  g.fillStyle = "rgba(130,170,180,.16)"; g.fillRect(-90, 103, 180, 2.4); g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(-90, 100, 180, 1.4); g.restore();
  const glass = both([[-70, 110], [-56, 147], [-52, 154, -44, 155], [0, 156]]); g.fillStyle = fall(110, 156, "#0a1318", "#15262d", "#41616a"); g.fill(glass);
  g.save(); g.clip(glass); g.fillStyle = "rgba(4,8,11,.85)"; for (const x of [-34, 34]) { g.beginPath(); g.roundRect(x - 12, 104, 24, 27, 7); g.fill(); g.beginPath(); g.roundRect(x - 6.5, 128, 13, 12, 5); g.fill(); }
  g.fillStyle = "rgba(170,205,212,.10)"; g.beginPath(); g.moveTo(-20, 160); g.lineTo(8, 160); g.lineTo(-22, 104); g.lineTo(-52, 104); g.fill();
  g.strokeStyle = "rgba(190,220,226,.20)"; g.lineWidth = 0.35; for (let y = 114; y < 152; y += 5) { g.beginPath(); g.moveTo(-70, y); g.lineTo(70, y); g.stroke(); } g.restore();
  g.strokeStyle = "#04070a"; g.lineWidth = 1.6; g.stroke(glass); g.lineWidth = 1.5; g.beginPath(); g.moveTo(10, 112); g.lineTo(-34, 119); g.stroke();
  g.strokeStyle = "rgba(0,0,0,.6)"; g.lineWidth = 0.9; g.stroke(both([[-60, 60], [-64, 102], [0, 104]])); // boot lid
  g.fillStyle = fall(26, 58, "#080b0e", "#141c21", "#27353c"); g.beginPath(); g.roundRect(-92, 27, 184, 30, 8); g.fill(); g.fillStyle = "rgba(160,195,202,.28)"; g.fillRect(-86, 55, 172, 1.1);
  g.fillStyle = "#cfcabb"; g.beginPath(); g.roundRect(-25, 64, 50, 13, 1.5); g.fill(); g.fillStyle = "rgba(20,28,32,.35)"; g.fillRect(-21, 68, 42, 5); g.fillStyle = "rgba(150,185,192,.45)"; g.fillRect(-28, 79.5, 56, 1.8);
  for (const s of [-1, 1]) {
    const lamp = shape([[s * 91, 99], [s * 54, 95], [s * 57, 78], [s * 92, 76]]), f = g.createRadialGradient(s * 76, 88, 1, s * 76, 88, 22); f.addColorStop(0, "#ffd9c4"); f.addColorStop(0.28, "#ff5a40"); f.addColorStop(1, "#a01c12"); g.fillStyle = f; g.fill(lamp);
    g.save(); g.clip(lamp); g.strokeStyle = "rgba(90,8,4,.5)"; g.lineWidth = 0.6; for (let y = 78; y < 99; y += 3.4) { g.beginPath(); g.moveTo(s * 50, y); g.lineTo(s * 95, y); g.stroke(); } g.restore(); g.fillStyle = "rgba(255,70,45,.75)"; g.fillRect(s * 72 - 8, 38, 16, 4);
    g.fillStyle = "#10181d"; g.beginPath(); g.ellipse(s * 97, 112, 7, 5, 0, 0, 7); g.fill();
  }
  for (let i = 0; i < 520; i++) { const x = (r() - 0.5) * 168, y = 58 + r() * 106; if (Math.abs(x) > 92 - Math.max(0, y - 104) * 0.5) continue; g.fillStyle = `rgba(190,215,220,${0.1 + r() * 0.3})`; g.beginPath(); g.arc(x, y, 0.2 + r() * 0.42, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}

/** Everything the scene needs, painted in short turns. */
export async function paintNature(phone: boolean) {
  const auto = carMap(); await rest(); const family = familyMap(); await rest(); const grass = grassMap(); await rest();
  return { auto, family, grass, noise: await noiseMap(), trees: await treeMap(phone ? 512 : 768) };
}
export type Nature = Awaited<ReturnType<typeof paintNature>>;
