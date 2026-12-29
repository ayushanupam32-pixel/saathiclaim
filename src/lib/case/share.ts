import { factsSchema, type Facts } from "../rules";

/** Puts facts (never names, story, papers or letters) after the # of a link, which browsers don't send to servers. */
export function encodeFacts(facts: Facts) {
  return btoa(JSON.stringify(facts)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function decodeFacts(s: string): Facts | null {
  try { const r = factsSchema.safeParse(JSON.parse(atob(s.replace(/-/g, "+").replace(/_/g, "/")))); return r.success ? r.data : null; } catch { return null; }
}
export const shareUrl = (origin: string, facts: Facts) => `${origin}/case#c=${encodeFacts(facts)}`;
export const sha256 = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
