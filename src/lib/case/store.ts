"use client";
import { useSyncExternalStore } from "react";
import { todayInIndia } from "../dates";
import { evaluate, factsSchema } from "../rules";
import { emptyCase, type Case } from "./types";

/** The case lives in this browser tab only (sessionStorage). Photos stay in memory and are never saved. */
const KEY = "saathiclaim.case";
const EMPTY = emptyCase();
let current: Case | null = null;
const listeners = new Set<() => void>();
export const images = new Map<string, string>();

/** Checks anything loaded from storage, a file or a link before the app uses it. */
export function parseCase(json: unknown): Case | null {
  if (!json || typeof json !== "object") return null;
  const c = json as Case;
  if (c.version !== 1 || !factsSchema.safeParse(c.facts).success || !Array.isArray(c.docs) || typeof c.letters !== "object") return null;
  return { ...emptyCase(), ...c };
}
function load(): Case {
  if (current) return current;
  try { current = parseCase(JSON.parse(sessionStorage.getItem(KEY) ?? "null")) ?? emptyCase(); } catch { current = emptyCase(); }
  return current;
}
export const getCase = load;
export function setCase(next: Case | ((c: Case) => Case)) {
  current = typeof next === "function" ? next(load()) : next;
  try { sessionStorage.setItem(KEY, JSON.stringify(current)); } catch { /* storage full or blocked: keep working from memory */ }
  listeners.forEach((l) => l());
}
export const patchCase = (p: Partial<Case>) => setCase((c) => ({ ...c, ...p }));
export function resetCase() { images.forEach((u) => u.startsWith("blob:") && URL.revokeObjectURL(u)); images.clear(); setCase(emptyCase()); }
export const logged = (c: Case, text: string, detail?: string): Case => ({ ...c, log: [...c.log, { at: new Date().toISOString(), text, detail }].slice(-200) });

const subscribe = (l: () => void) => { listeners.add(l); return () => void listeners.delete(l); };
export const useCase = () => useSyncExternalStore(subscribe, load, () => EMPTY);
const never = () => () => {};
/** False during the server render and first paint, true once the browser's saved case is available. */
export const useReady = () => useSyncExternalStore(never, () => true, () => false);

export const caseToday = (c: Case) => c.asOf ?? todayInIndia();
let memo: { facts: Case["facts"]; today: string; result: ReturnType<typeof evaluate> } | null = null;
export function useEvaluation(c: Case) {
  const today = caseToday(c);
  if (memo?.facts !== c.facts || memo.today !== today) memo = { facts: c.facts, today, result: evaluate(c.facts, today) };
  return memo.result;
}
