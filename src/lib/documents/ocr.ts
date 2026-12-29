import type { Line } from "./types";

/**
 * Reads a photo inside the browser. The engine and its language files are served from
 * our own /ocr folder, so the photo never leaves the device.
 */
async function prepare(src: Blob | string) {
  const blob = typeof src === "string" ? await (await fetch(src)).blob() : src;
  const bmp = await createImageBitmap(blob);
  const long = Math.max(bmp.width, bmp.height);
  const scale = Math.min(2.2, Math.max(0.3, 2000 / long)) * (long < 700 ? 1 : 1);
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(bmp, 0, 0, c.width, c.height);
  const img = g.getImageData(0, 0, c.width, c.height);
  const px = img.data;
  // Grey, then stretch so the darkest 2% is black and the lightest 20% is white.
  const hist = new Uint32Array(256);
  for (let i = 0; i < px.length; i += 4) { const v = (px[i] * 77 + px[i + 1] * 151 + px[i + 2] * 28) >> 8; px[i] = v; hist[v]++; }
  const total = c.width * c.height;
  const at = (share: number) => { let sum = 0; for (let v = 0; v < 256; v++) { sum += hist[v]; if (sum >= total * share) return v; } return 255; };
  const lo = at(0.02), hi = Math.max(lo + 30, at(0.8));
  for (let i = 0; i < px.length; i += 4) { const v = Math.max(0, Math.min(255, ((px[i] - lo) * 255) / (hi - lo))); px[i] = px[i + 1] = px[i + 2] = v; }
  g.putImageData(img, 0, 0);
  const size = { width: bmp.width, height: bmp.height };
  bmp.close();
  return { canvas: c, scale, size };
}

type Worker = import("tesseract.js").Worker;
let worker: Promise<Worker> | null = null;
let onProgress: (p: number) => void = () => {};
const getWorker = () => (worker ??= import("tesseract.js").then(({ createWorker }) =>
  createWorker(["eng", "hin"], 1, {
    workerPath: "/ocr/worker.min.js", corePath: "/ocr/core", langPath: "/ocr/lang", workerBlobURL: false,
    logger: (m) => { if (m.status === "recognizing text") onProgress(m.progress); },
  })).catch((e) => { worker = null; throw e; }));

export async function readImage(src: Blob | string, progress: (p: number) => void = () => {}) {
  const { canvas, scale, size } = await prepare(src);
  const w = await getWorker();
  onProgress = progress;
  const { data } = await w.recognize(canvas, {}, { blocks: true, text: true });
  const lines: Line[] = (data.blocks ?? []).flatMap((b) => b.paragraphs).flatMap((p) => p.lines).map((l) => ({
    text: l.text.trim(),
    // Boxes are stored as fractions of the photo, so they fit at any display size.
    box: { x0: l.bbox.x0 / scale / size.width, y0: l.bbox.y0 / scale / size.height, x1: l.bbox.x1 / scale / size.width, y1: l.bbox.y1 / scale / size.height },
  })).filter((l) => l.text).sort((a, b) => a.box!.y0 - b.box!.y0);
  return { lines, confidence: data.confidence };
}
