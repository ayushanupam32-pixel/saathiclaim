import { eraseGrid, findTilt, inkMask } from "./clean";
import type { Box, Line } from "./types";

/**
 * Reads a photo inside the browser. The engine and its language files are served from
 * our own /ocr folder, so the photo never leaves the device.
 */
async function prepare(src: Blob | string) {
  const blob = typeof src === "string" ? await (await fetch(src)).blob() : src;
  const bmp = await createImageBitmap(blob);
  const long = Math.max(bmp.width, bmp.height);
  const scale = Math.min(2.2, Math.max(0.3, 2000 / long)) * (long < 700 ? 1 : 1);
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  const grey = () => {
    const { data } = g.getImageData(0, 0, w, h);
    const px = new Uint8ClampedArray(w * h);
    for (let i = 0; i < px.length; i++) px[i] = (data[i * 4] * 77 + data[i * 4 + 1] * 151 + data[i * 4 + 2] * 28) >> 8;
    return { px, w, h };
  };
  g.drawImage(bmp, 0, 0, w, h);
  let page = grey();
  let ink = inkMask(page);
  const tilt = findTilt(ink, w, h);
  if (tilt) {
    g.save(); g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
    g.translate(w / 2, h / 2); g.rotate((-tilt * Math.PI) / 180); g.translate(-w / 2, -h / 2);
    g.drawImage(bmp, 0, 0, w, h); g.restore();
    page = grey(); ink = inkMask(page);
  }
  eraseGrid(page, ink);
  // Stretch so the darkest 2% is black and the lightest 20% is white.
  const { px } = page;
  const hist = new Uint32Array(256);
  for (const v of px) hist[v]++;
  const at = (share: number) => { let sum = 0; for (let v = 0; v < 256; v++) { sum += hist[v]; if (sum >= px.length * share) return v; } return 255; };
  const lo = at(0.02), hi = Math.max(lo + 30, at(0.8));
  const img = g.createImageData(w, h);
  for (let i = 0; i < px.length; i++) { const v = ((px[i] - lo) * 255) / (hi - lo); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
  bmp.close();
  /** Turns a box on the straightened page back into fractions of the photo the family took. */
  const toPhoto = (b: Box): Box => {
    const r = (tilt * Math.PI) / 180, mx = (b.x0 + b.x1) / 2 - w / 2, my = (b.y0 + b.y1) / 2 - h / 2;
    const x = mx * Math.cos(r) - my * Math.sin(r) + w / 2, y = mx * Math.sin(r) + my * Math.cos(r) + h / 2;
    const bw = (b.x1 - b.x0) / 2, bh = (b.y1 - b.y0) / 2 + Math.abs(Math.sin(r)) * bw;
    const part = (v: number, of: number) => Math.min(1, Math.max(0, v / of));
    return { x0: part(x - bw, w), y0: part(y - bh, h), x1: part(x + bw, w), y1: part(y + bh, h) };
  };
  return { canvas: c, toPhoto };
}

type Worker = import("tesseract.js").Worker;
let worker: Promise<Worker> | null = null;
let onProgress: (p: number) => void = () => {};
let alive: () => void = () => {};

/** Rejects when nothing has happened for `quiet` ms. Every sign of life restarts the clock. */
function orStall<T>(job: Promise<T>, quiet: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout>;
    alive = () => { clearTimeout(timer); timer = setTimeout(() => reject(new Error("The photo reader stopped responding")), quiet); };
    alive();
    job.then(resolve, reject).finally(() => { clearTimeout(timer); alive = () => {}; });
  });
}

// The library never settles its promise when a language file fails to load, so errorHandler has to reject for it.
const startWorker = () => new Promise<Worker>((resolve, reject) => {
  import("tesseract.js").then(({ createWorker }) => createWorker(["eng", "hin"], 1, {
    workerPath: "/ocr/worker.min.js", corePath: "/ocr/core", langPath: "/ocr/lang", workerBlobURL: false,
    logger: (m) => { alive(); if (m.status === "recognizing text") onProgress(m.progress); },
    errorHandler: (e: unknown) => reject(e instanceof Error ? e : new Error(String(e))),
  })).then(resolve, reject);
});

async function recognise(canvas: HTMLCanvasElement) {
  const job = (worker ??= startWorker());
  try {
    // The first load can be slow on a weak connection, so it gets longer than the reading itself.
    const w = await orStall(job, 120_000);
    return await orStall(w.recognize(canvas, {}, { blocks: true, text: true }), 45_000);
  } catch (e) {
    worker = null;
    void job.then((w) => w.terminate()).catch(() => {});
    throw e;
  }
}

export async function readImage(src: Blob | string, progress: (p: number) => void = () => {}) {
  const { canvas, toPhoto } = await prepare(src);
  onProgress = progress;
  // One fresh start fixes a dropped download or a stuck reader.
  const { data } = await recognise(canvas).catch(() => recognise(canvas));
  const lines: Line[] = (data.blocks ?? []).flatMap((b) => b.paragraphs).flatMap((p) => p.lines)
    // By the line the letters stand on: a speck beside a row makes its box taller and would put it out of order.
    .sort((a, b) => a.baseline.y0 + a.baseline.y1 - b.baseline.y0 - b.baseline.y1)
    // Boxes are stored as fractions of the photo, so they fit at any display size.
    .map((l) => ({ text: l.text.trim(), box: toPhoto(l.bbox) })).filter((l) => l.text);
  return { lines, confidence: data.confidence };
}
