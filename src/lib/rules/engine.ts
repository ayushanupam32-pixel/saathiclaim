import { daysBetween } from "../dates";
import type { FactKey, Facts } from "./facts";
import { RULES, RULES_VERSION } from "./registry";
import type { DocKey, Rule, RuleId, RuleResult, Status } from "./types";

function evaluateRule(rule: Rule, f: Facts, today: string): RuleResult {
  const conditions = rule.conditions.map((c) => ({ id: c.id, label: c.label, facts: c.facts, result: c.test(f, today) }));
  const deadline = rule.deadline(f);

  let status: Status = conditions.some((c) => c.result === false)
    ? "not_eligible"
    : conditions.every((c) => c.result === true) ? "eligible" : "possible";
  // Without an official source we never tell a family that a claim is ready.
  if (status === "eligible" && rule.sourceStatus === "unverified") status = "possible";

  const missingFacts = [...new Set(conditions.filter((c) => c.result === null).flatMap((c) => c.facts))].filter((k) => f[k] === undefined);

  return {
    id: rule.id, name: rule.name, short: rule.short, payer: rule.payer,
    status, sourceStatus: rule.sourceStatus, informational: rule.informational,
    amount: rule.amount(f),
    deadline: { ...deadline, daysLeft: deadline.date ? daysBetween(today, deadline.date) : null },
    conditions, missingFacts, documents: rule.documents(f),
    office: rule.office, steps: rule.steps, notes: rule.notes, sources: rule.sources, lastVerified: rule.lastVerified,
  };
}

/** Claims with a last date come first (nearest first), then undated claims, largest first. */
export function planOrder(a: RuleResult, b: RuleResult) {
  const group = (r: RuleResult) => (r.deadline.daysLeft === null ? 1 : 0);
  return group(a) - group(b)
    || (a.deadline.daysLeft ?? 0) - (b.deadline.daysLeft ?? 0)
    || (b.amount.value ?? 0) - (a.amount.value ?? 0);
}

export type Evaluation = {
  rulesVersion: string;
  today: string;
  results: RuleResult[];
  confirmedTotal: number;
  possibleTotal: number;
  counts: Record<Status, number>;
  plan: { claims: RuleId[]; documents: { doc: DocKey; copies: number; neededBy: RuleId[] }[] };
};

const countable = (r: RuleResult) => !r.informational && r.sourceStatus === "official";

export function evaluate(facts: Facts, today: string): Evaluation {
  const results = RULES.map((r) => evaluateRule(r, facts, today));
  const ready = results.filter((r) => r.status === "eligible").sort(planOrder);
  const sum = (s: Status) => results.filter((r) => r.status === s && countable(r)).reduce((t, r) => t + (r.amount.value ?? 0), 0);

  const docs = new Map<DocKey, RuleId[]>();
  for (const r of ready) for (const d of r.documents) docs.set(d, [...(docs.get(d) ?? []), r.id]);

  return {
    rulesVersion: RULES_VERSION, today, results,
    confirmedTotal: sum("eligible"),
    possibleTotal: sum("possible"),
    counts: {
      eligible: ready.length,
      possible: results.filter((r) => r.status === "possible").length,
      not_eligible: results.filter((r) => r.status === "not_eligible").length,
    },
    plan: {
      claims: ready.map((r) => r.id),
      documents: [...docs].map(([doc, neededBy]) => ({ doc, copies: neededBy.length + 1, neededBy })).sort((a, b) => b.copies - a.copies),
    },
  };
}

/**
 * The next question to ask: the missing fact that unlocks the most money.
 * Basic facts come first because every rule depends on them.
 */
const BASICS: FactKey[] = ["incidentType", "accidentDate", "vehicleIdentified", "victimAge", "victimRole"];

export function questionQueue(e: Evaluation, facts: Facts, skipped: FactKey[]): { fact: FactKey; unlocks: RuleId[] }[] {
  const weight = new Map<FactKey, { value: number; unlocks: RuleId[] }>();
  const add = (k: FactKey, value: number, id: RuleId) => {
    if (facts[k] !== undefined || skipped.includes(k)) return;
    const cur = weight.get(k) ?? { value: 0, unlocks: [] };
    weight.set(k, { value: cur.value + value, unlocks: [...cur.unlocks, id] });
  };
  for (const r of e.results) {
    if (r.status !== "possible") continue;
    for (const k of r.missingFacts) add(k, r.amount.value ?? 20_000, r.id);
  }
  const rupay = e.results.find((r) => r.id === "RUPAY");
  if (rupay && rupay.status !== "not_eligible" && facts.hasRupayJanDhan) add("janDhanAfterAug2018", 100_000, "RUPAY");
  const work = e.results.find((r) => r.id === "EMPLOYER");
  if (work?.status === "eligible") add("esicInsured", 15_000, "EMPLOYER");

  const score = (k: FactKey, v: number) => (BASICS.includes(k) ? 1e9 - BASICS.indexOf(k) * 1e6 : v);
  let queue = [...weight].map(([fact, w]) => ({ fact, unlocks: w.unlocks, s: score(fact, w.value) })).sort((a, b) => b.s - a.s);
  // Don't ask when the card was used before we know there is a card.
  if (facts.hasRupayJanDhan === undefined) queue = queue.filter((q) => q.fact !== "lastCardUse");
  return queue.map(({ fact, unlocks }) => ({ fact, unlocks }));
}
