"use client";
import { useSyncExternalStore } from "react";
import type { Lang, Text } from "./types";
export { tx, type Lang, type Text } from "./types";

const KEY = "saathiclaim.lang";
const listeners = new Set<() => void>();
let lang: Lang | null = null;
function read(): Lang {
  if (!lang) { try { lang = localStorage.getItem(KEY) === "hi" ? "hi" : "en"; } catch { lang = "en"; } document.documentElement.lang = lang; }
  return lang;
}
export function setLang(l: Lang) {
  lang = l;
  document.documentElement.lang = l;
  try { localStorage.setItem(KEY, l); } catch { /* private mode */ }
  listeners.forEach((f) => f());
}
export function useLang() {
  const current = useSyncExternalStore((f) => { listeners.add(f); return () => void listeners.delete(f); }, read, () => "en" as Lang);
  /** t("English", "हिन्दी") or t(textObject) */
  const t = (a: string | Text, b?: string) => (typeof a === "string" ? (current === "hi" && b !== undefined ? b : a) : a[current]);
  return { lang: current, t };
}
