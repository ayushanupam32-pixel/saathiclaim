/** The motion system for code. Keep in step with src/styles/tokens.css. */
export const STAGGER = 80;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** Where `p` sits between two points of a scroll story, from 0 to 1. */
export const between = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
/** The "carry" curve: slow start, slow stop. */
export const carry = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const settle = (x: number) => 1 - Math.pow(1 - x, 4);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/**
 * The road's scroll story, from 0 (night) to 1 (sunrise). The 3D scene and the text both read this,
 * so they can't drift apart.
 */
export const BEATS = {
  /** For each of the five texts: starts to appear, has appeared, starts to leave, has left. */
  text: [[0, 0, 0.055, 0.105], [0.15, 0.185, 0.335, 0.37], [0.415, 0.45, 0.595, 0.63], [0.665, 0.7, 0.825, 0.85], [0.9, 0.935, 2, 3]],
  /** A point where each text is fully readable. */
  rest: [0, 0.26, 0.55, 0.81, 1],
  car: [0.012, 0.16],
  dry: [0.36, 0.56], lamps: [0.4, 0.74], sum: [0.49, 0.535],
  gold: [0.64, 0.76], steps: [0.695, 0.735, 0.775],
  dawn: [0.835, 0.96], day: 0.885,
} as const;
/** Where the road meets the horizon, as a share of the stage, and when each milestone goes by. styles: .road-still */
export const ROAD = { wide: { x: 0.7, y: 0.52 }, tall: { x: 0.56, y: 0.68 }, stones: BEATS.steps } as const;

const quiet = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const wantsMotion = () => !quiet();
/** The desktop layout. Same test as the "wide" variant in globals.css. */
export const isWide = () => matchMedia("(min-aspect-ratio: 11/10) and (min-width: 900px)").matches;
export const isPhone = () => matchMedia("(pointer: coarse), (max-width: 767px)").matches;
/** True when this device should get the 3D chapter. Everyone else gets the same story as still frames. */
export function canRun3d() {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return !(quiet() || (nav.hardwareConcurrency ?? 8) < 4 || (nav.deviceMemory ?? 8) < 4 || nav.connection?.saveData);
}
/** Starting the graphics card can freeze a slow phone, so this is asked only when the scene is about to load. */
export function hasWebgl() {
  try { const gl = document.createElement("canvas").getContext("webgl2"); gl?.getExtension("WEBGL_lose_context")?.loseContext(); return !!gl; } catch { return false; }
}
