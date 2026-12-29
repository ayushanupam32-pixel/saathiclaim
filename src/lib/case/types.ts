import type { LetterCheck } from "../ai/verify";
import type { Finding } from "../documents/guard";
import type { Line, Parsed } from "../documents/types";
import type { DocKey, FactKey, Facts, RuleId } from "../rules";
import type { Lang } from "@/i18n/types";

export type Relation = "wife" | "husband" | "mother" | "father" | "son" | "daughter" | "self" | "helper";
export type FactMeta = {
  source: "paper" | "story" | "answer" | "edited" | "shared";
  docId?: string; line?: number; quote?: string; confirmed: boolean;
  /** Set when a second paper says something different. */
  conflict?: { value: unknown; quote: string };
};
export type CaseDoc = { id: string; name: string; lines: Line[]; masked: string[]; hidden: Record<string, number>; findings: Finding[]; parsed: Parsed; confidence: number; imageUrl?: string };
export type Letter = { kind: "claim" | "escalation"; paragraphs: string[]; lang: Lang; provider: string; checks: LetterCheck[]; approved: boolean; office: string; subject: string; date: string };
export type Track = { status: "not_filed" | "filed" | "paid" | "rejected"; filedDate?: string; paidAmount?: number; level: number };
export type LogEntry = { at: string; text: string; detail?: string };

export type Case = {
  version: 1;
  relation: Relation | null; personName: string; claimantName: string; story: string;
  sampleId: string | null; asOf: string | null;
  facts: Facts; meta: Partial<Record<FactKey, FactMeta>>; skipped: FactKey[]; confirmed: boolean;
  docs: CaseDoc[]; urgent: string[]; haveDocs: DocKey[]; doneSteps: string[];
  letters: Record<string, Letter>; tracks: Partial<Record<RuleId, Track>>;
  aiSaw: string; log: LogEntry[];
};
export const emptyCase = (): Case => ({
  version: 1, relation: null, personName: "", claimantName: "", story: "", sampleId: null, asOf: null,
  facts: {}, meta: {}, skipped: [], confirmed: false, docs: [], urgent: [], haveDocs: [], doneSteps: [], letters: {}, tracks: {}, aiSaw: "", log: [],
});
