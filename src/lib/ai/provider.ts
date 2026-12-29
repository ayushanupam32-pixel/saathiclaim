import { z } from "zod";
import { factsSchema, type Facts, type RuleId } from "../rules";
import type { Lang } from "@/i18n/types";

/**
 * The only place the app talks to a language model. Two implementations exist:
 * mock.ts (default, fixed rules, no key) and claude.ts (when ANTHROPIC_API_KEY is set).
 * Neither may set an amount, a deadline or eligibility: those come from src/lib/rules.
 */
export type FoundFact = { fact: keyof Facts; value: unknown; quote: string };
export type ExtractInput = { text: string; today: string };
export type DraftInput = { ruleId: RuleId; kind: "claim" | "escalation"; facts: Facts; today: string; lang: Lang; filedDate?: string; office?: string };
export type AskInput = { question: string; facts: Facts; today: string; lang: Lang; ruleId?: RuleId };

export interface AiProvider {
  name: "mock" | "claude";
  extract(i: ExtractInput): Promise<FoundFact[]>;
  /** Body paragraphs only. Names stay as {{CLAIMANT}} and {{PERSON}} and are filled on the device. */
  draft(i: DraftInput): Promise<string[]>;
  ask(i: AskInput): Promise<{ answer: string; ruleIds: RuleId[] }>;
}

export const guardInput = z.object({ text: z.string().max(40_000) }).strict();
export const extractInput = z.object({ text: z.string().min(1).max(40_000), today: z.string().regex(/^\d{4}-\d\d-\d\d$/) }).strict();
const RULE_IDS = ["HIT_RUN", "MACT", "INTERIM", "OWNER_PA", "PMSBY", "PMJJBY", "RUPAY", "EMPLOYER", "GIG", "PM_RAHAT", "BANK_BALANCE"] as const;
const common = { facts: factsSchema, today: z.iso.date(), lang: z.enum(["en", "hi"]) };
export const draftInput = z.object({ ...common, ruleId: z.enum(RULE_IDS), kind: z.enum(["claim", "escalation"]), filedDate: z.iso.date().optional(), office: z.string().max(200).optional() }).strict();
export const askInput = z.object({ ...common, question: z.string().trim().min(2).max(600), ruleId: z.enum(RULE_IDS).optional() }).strict();

/** Keeps only facts with a valid value whose quote really appears in the text. */
export function verifyFound(found: FoundFact[], text: string) {
  const flat = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
  const hay = flat(text);
  return found.filter((f) => f.quote.trim().length > 1 && hay.includes(flat(f.quote)) && factsSchema.safeParse({ [f.fact]: f.value }).success);
}
