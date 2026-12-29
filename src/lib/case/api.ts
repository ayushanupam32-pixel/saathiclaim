import type { Facts, RuleId, Source } from "../rules";
import type { Lang } from "@/i18n/types";
import type { LetterCheck } from "../ai/verify";
import type { FoundFact } from "../ai/provider";

/** Browser side of /api/agent. Only masked text and facts are ever passed in. */
export class ApiError extends Error { constructor(public status: number, public retryAfter?: number) { super(`API ${status}`); } }
async function post<T>(path: string, body: unknown): Promise<T> {
  const r = await fetch(`/api/agent/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => { throw new ApiError(0); });
  if (!r.ok) throw new ApiError(r.status, Number(r.headers.get("Retry-After")) || undefined);
  return r.json();
}
export const api = {
  extract: (b: { text: string; today: string }) => post<{ provider: string; facts: FoundFact[]; flagged: number }>("extract", b),
  draft: (b: { ruleId: RuleId; kind: "claim" | "escalation"; facts: Facts; today: string; lang: Lang; filedDate?: string; office?: string }) => post<{ provider: string; paragraphs: string[]; checks: LetterCheck[] }>("draft", b),
  ask: (b: { question: string; facts: Facts; today: string; lang: Lang; ruleId?: RuleId }) => post<{ provider: string; answer: string; sources: Source[]; crisis?: boolean }>("ask", b),
};
