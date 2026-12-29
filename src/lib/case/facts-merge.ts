import { combine } from "../documents/parse";
import type { Found } from "../documents/types";
import { factsSchema, type FactKey, type Facts } from "../rules";
import type { Case, FactMeta } from "./types";

/** What the family said or fixed always wins, then papers, then the story. */
const RANK: Record<FactMeta["source"], number> = { story: 1, shared: 1, paper: 2, answer: 3, edited: 4 };

export function setFact(c: Case, fact: FactKey, value: unknown, meta: FactMeta): Case {
  if (!factsSchema.safeParse({ [fact]: value }).success) return c;
  const cur = c.meta[fact];
  if (cur && c.facts[fact] !== undefined) {
    const same = c.facts[fact] === value;
    if (RANK[cur.source] > RANK[meta.source] || (RANK[cur.source] === RANK[meta.source] && meta.source === "paper")) {
      return same || meta.source !== "paper" ? c : { ...c, meta: { ...c.meta, [fact]: { ...cur, conflict: { value, quote: meta.quote ?? "" } } } };
    }
  }
  return { ...c, facts: { ...c.facts, [fact]: value } as Facts, meta: { ...c.meta, [fact]: meta }, skipped: c.skipped.filter((s) => s !== fact) };
}

export function clearFact(c: Case, fact: FactKey): Case {
  const facts = { ...c.facts }, meta = { ...c.meta };
  delete facts[fact]; delete meta[fact];
  return { ...c, facts, meta };
}

export const addFound = (c: Case, found: (Found & { docId?: string })[], source: "paper" | "story", docId?: string) =>
  found.reduce((acc, f) => setFact(acc, f.fact, f.value, { source, docId: f.docId ?? docId, line: f.line, quote: f.quote, confirmed: false }), c);

/** Re-reads policy periods and passbook entries whenever the accident date or the papers change. */
export function refreshCombined(c: Case): Case {
  const keys: FactKey[] = ["ownPolicyActive", "pmsbyDebited", "pmjjbyDebited", "lastCardUse"];
  const base = keys.reduce((acc, k) => (acc.meta[k]?.source === "paper" ? clearFact(acc, k) : acc), c);
  return addFound(base, combine(c.docs, c.facts.accidentDate), "paper");
}

export function removeDoc(c: Case, id: string): Case {
  let next: Case = { ...c, docs: c.docs.filter((d) => d.id !== id) };
  for (const k of Object.keys(c.meta) as FactKey[]) if (c.meta[k]?.docId === id) next = clearFact(next, k);
  // Another paper may still state the same fact.
  for (const d of next.docs) next = addFound(next, d.parsed.found, "paper", d.id);
  return refreshCombined(next);
}
