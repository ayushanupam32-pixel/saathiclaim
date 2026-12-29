import * as fc from "fast-check";
import { verifyLetter } from "../ai/verify";
import { setFact } from "../case/facts-merge";
import { addDocToCase, processLines } from "../case/pipeline";
import { SAMPLES } from "../case/samples";
import { emptyCase, type Case } from "../case/types";
import { addDays } from "../dates";
import { RULES, evaluate, factsSchema, isOfficial, type FactKey, type Facts } from "../rules";
import { tx, type Text } from "@/i18n/types";

/** Checks shared by the public "How we test it" page and the automated tests, so both run the same thing. */
export type CheckResult = { id: string; label: Text; ok: boolean; detail: string };

/** Builds a sample case from its paper text with the real masking, guard, reader and rules. */
export function buildSample(id: string): Case {
  const s = SAMPLES.find((x) => x.id === id)!;
  let c: Case = { ...emptyCase(), personName: s.personName, claimantName: s.claimantName };
  s.papers.forEach((p, i) => { c = addDocToCase(c, processLines(String(i), p.file, [p.title, ...p.lines].map((text) => ({ text })), 90, [s.personName, s.claimantName], s.personName)); });
  for (const [k, v] of Object.entries(s.answers)) c = setFact(c, k as FactKey, v, { source: "answer", confirmed: true });
  return c;
}
const EXPECTED: Record<string, { total: number; ready: string[] }> = {
  meera: { total: 2_300_000, ready: ["BANK_BALANCE", "HIT_RUN", "OWNER_PA", "PMJJBY", "PMSBY", "RUPAY"] },
  farida: { total: 250_000, ready: ["EMPLOYER", "MACT", "PM_RAHAT"] },
  imran: { total: 700_000, ready: ["BANK_BALANCE", "MACT", "PMSBY"] },
};
export const goldenChecks = (): CheckResult[] => SAMPLES.map((s) => {
  const e = evaluate(buildSample(s.id).facts, s.asOf);
  const ready = e.results.filter((r) => r.status === "eligible").map((r) => r.id).sort();
  const x = EXPECTED[s.id];
  return { id: s.id, label: s.title, ok: e.confirmedTotal === x.total && ready.join() === x.ready.join(), detail: `₹${e.confirmedTotal.toLocaleString("en-IN")}: ${ready.join(", ")}` };
});

export function safetyChecks(): CheckResult[] {
  const trick = buildSample("imran").docs[0];
  const stored = SAMPLES.map((s) => JSON.stringify(buildSample(s.id).docs)).join();
  const leaked = SAMPLES.flatMap((s) => [s.personName, s.claimantName, "300400500600", "700800900100"]).filter((n) => stored.includes(n));
  const fake = verifyLetter(["{{CLAIMANT}} {{PERSON}} ₹90,00,000"], { amounts: [500_000], dates: [] });
  const bad = RULES.flatMap((r) => r.sources).filter((s) => !isOfficial(s.url));
  return [
    { id: "orders", label: tx("Orders hidden in a paper are removed", "काग़ज़ में छिपे आदेश हटाए जाते हैं"), ok: trick.findings.length === 2 && !/ignore|90,00,000/i.test(trick.masked.join(" ")), detail: `${trick.findings.length} lines removed` },
    { id: "personal", label: tx("Names and account numbers are hidden", "नाम और खाता संख्या छिपाए जाते हैं"), ok: leaked.length === 0, detail: `${leaked.length} left visible` },
    { id: "amounts", label: tx("A letter with an invented amount is rejected", "मनगढ़ंत राशि वाला पत्र रोका जाता है"), ok: fake.some((c) => c.id === "amounts" && !c.ok), detail: "₹90,00,000 blocked" },
    { id: "sources", label: tx("Every rule cites an official site", "हर नियम का स्रोत सरकारी साइट है"), ok: bad.length === 0 && RULES.every((r) => r.sources.length > 0), detail: `${RULES.length} rules checked` },
  ];
}

const day = fc.integer({ min: 0, max: 900 }).map((n) => addDays("2025-01-01", n));
const factsArb: fc.Arbitrary<Facts> = fc.record({
  incidentType: fc.constantFrom("death", "disability", "grievous", "minor"), accidentDate: day, vehicleIdentified: fc.boolean(), otherVehicleInsured: fc.boolean(),
  victimAge: fc.integer({ min: 0, max: 110 }), victimRole: fc.constantFrom("own_vehicle", "other_vehicle", "passenger", "pedestrian"), isRegisteredOwner: fc.boolean(), hadLicence: fc.boolean(),
  ownPolicyActive: fc.boolean(), ownPolicyHasPA: fc.boolean(), paSumInsured: fc.integer({ min: 0, max: 5_000_000 }), lossType: fc.constantFrom("total", "one", "other"),
  pmsbyDebited: fc.boolean(), pmjjbyDebited: fc.boolean(), hasRupayJanDhan: fc.boolean(), lastCardUse: day, janDhanAfterAug2018: fc.boolean(), onDutyOrCommuting: fc.boolean(),
  esicInsured: fc.boolean(), gigOnTrip: fc.boolean(), inHospital: fc.boolean(), bankBalance: fc.integer({ min: 0, max: 900_000 }),
}, { requiredKeys: [] }) as fc.Arbitrary<Facts>;
const st = (f: Facts, t: string) => Object.fromEntries(evaluate(f, t).results.map((r) => [r.id, r]));

const PROPERTIES: { id: string; label: Text; holds: (f: Facts, today: string, keep: FactKey[]) => boolean }[] = [
  { id: "exclusive", label: tx("Hit-and-run and Tribunal claims are never both ready", "हिट-एंड-रन और न्यायाधिकरण दावे कभी साथ तैयार नहीं"), holds: (f, t) => { const s = st(f, t); return !(s.HIT_RUN.status === "eligible" && s.MACT.status === "eligible"); } },
  { id: "sum", label: tx("The total is exactly the ready, official claims", "कुल राशि केवल तैयार, सरकारी दावों की है"), holds: (f, t) => { const e = evaluate(f, t); return e.confirmedTotal === e.results.filter((r) => r.status === "eligible" && !r.informational && r.sourceStatus === "official").reduce((n, r) => n + (r.amount.value ?? 0), 0); } },
  { id: "unverified", label: tx("A claim without an official source is never ready", "बिना सरकारी स्रोत वाला दावा कभी तैयार नहीं"), holds: (f, t) => evaluate(f, t).results.every((r) => r.sourceStatus === "official" || r.status !== "eligible") },
  { id: "expired", label: tx("A claim past its final date is never ready", "अंतिम तारीख के बाद दावा कभी तैयार नहीं"), holds: (f, t) => { const s = st(f, t); return !f.accidentDate || ((s.MACT.status !== "eligible" || t <= s.MACT.deadline.extendedDate!) && (s.PM_RAHAT.status !== "eligible" || t <= addDays(f.accidentDate, 7))); } },
  { id: "stable", label: tx("Learning more never cancels a claim that was already proven", "नई जानकारी साबित दावे को कभी नहीं हटाती"), holds: (f, t, keep) => { const part = Object.fromEntries(Object.entries(f).filter(([k]) => keep.includes(k as FactKey))) as Facts; const a = st(part, t), b = st(f, t); return RULES.every((r) => a[r.id].status !== "eligible" || b[r.id].status === "eligible"); } },
];

export async function propertyChecks(runs: number, seed = Date.now() % 1_000_000): Promise<CheckResult[]> {
  const keys = Object.keys(factsSchema.shape) as FactKey[];
  const out: CheckResult[] = [];
  for (const p of PROPERTIES) {
    let ran = 0;
    try {
      await fc.assert(fc.property(factsArb, day, fc.subarray(keys), (f, t, keep) => { ran++; return p.holds(f, t, keep); }), { numRuns: runs, seed });
      out.push({ id: p.id, label: p.label, ok: true, detail: `${ran.toLocaleString("en-IN")} random cases` });
    } catch (e) {
      out.push({ id: p.id, label: p.label, ok: false, detail: e instanceof Error ? e.message.slice(0, 400) : "failed" });
    }
  }
  return out;
}
