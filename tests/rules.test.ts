import { describe, expect, it } from "vitest";
import { RULES, evaluate, estimate, isOfficial, questionQueue, type Facts } from "@/lib/rules";

const base: Facts = { incidentType: "death", accidentDate: "2026-11-28", victimAge: 36 };
const today = "2026-12-20";
const get = (f: Facts, id: string, t = today) => evaluate(f, t).results.find((r) => r.id === id)!;

describe("sources", () => {
  it("cites only official government or regulator sites", () => {
    for (const r of RULES) for (const s of r.sources) expect(isOfficial(s.url), `${r.id}: ${s.url}`).toBe(true);
  });
  it("rejects look-alike hosts", () => {
    expect(isOfficial("https://pib.gov.in.evil.com/x")).toBe(false);
    expect(isOfficial("http://morth.gov.in/x")).toBe(false);
  });
  it("gives every rule a source and both languages", () => {
    for (const r of RULES) { expect(r.sources.length).toBeGreaterThan(0); expect(r.name.hi).toMatch(/[\u0900-\u097F]/); }
  });
});

describe("engine", () => {
  it("hit-and-run and the Tribunal claim exclude each other", () => {
    expect(get({ ...base, vehicleIdentified: false }, "HIT_RUN").status).toBe("eligible");
    expect(get({ ...base, vehicleIdentified: false }, "MACT").status).toBe("not_eligible");
    expect(get({ ...base, vehicleIdentified: true }, "MACT").amount.value).toBe(500_000);
  });
  it("does not offer PM RAHAT after a death or after 7 days", () => {
    expect(get({ ...base, inHospital: true }, "PM_RAHAT", "2026-11-29").status).toBe("not_eligible");
    const hurt: Facts = { ...base, incidentType: "grievous", inHospital: true };
    expect(get(hurt, "PM_RAHAT", "2026-12-05").status).toBe("eligible");
    expect(get(hurt, "PM_RAHAT", "2026-12-06").status).toBe("not_eligible");
  });
  it("applies the 90-day card rule at its edges", () => {
    const f: Facts = { ...base, hasRupayJanDhan: true, janDhanAfterAug2018: true };
    expect(get({ ...f, lastCardUse: "2026-08-30" }, "RUPAY").status).toBe("eligible");
    expect(get({ ...f, lastCardUse: "2026-08-29" }, "RUPAY").status).toBe("not_eligible");
    expect(get({ ...f, lastCardUse: "2026-11-29" }, "RUPAY").status).toBe("not_eligible");
  });
  it("gives the Tribunal claim 6 months, extendable to 18", () => {
    const f: Facts = { ...base, vehicleIdentified: true };
    expect(get(f, "MACT").deadline).toMatchObject({ date: "2027-05-28", extendedDate: "2028-05-28" });
    expect(get(f, "MACT", "2028-05-28").status).toBe("eligible");
    expect(get(f, "MACT", "2028-05-29").status).toBe("not_eligible");
  });
  it("never counts unverified or informational claims", () => {
    const e = evaluate({ ...base, vehicleIdentified: true, otherVehicleInsured: true, gigOnTrip: true, bankBalance: 9000 }, today);
    expect(e.confirmedTotal).toBe(500_000);
    expect(e.results.find((r) => r.id === "INTERIM")!.status).toBe("possible");
    expect(e.results.find((r) => r.id === "GIG")!.status).toBe("possible");
  });
  it("pays PMSBY by the kind of loss", () => {
    const f: Facts = { ...base, incidentType: "disability", pmsbyDebited: true };
    expect(get({ ...f, lossType: "one" }, "PMSBY").amount.value).toBe(100_000);
    expect(get({ ...f, lossType: "total" }, "PMSBY").amount.value).toBe(200_000);
    expect(get({ ...f, lossType: "other" }, "PMSBY").status).toBe("not_eligible");
  });
  it("asks the basics first and stops asking what is known", () => {
    const q = questionQueue(evaluate({}, today), {}, []);
    expect(q[0].fact).toBe("incidentType");
    const f: Facts = { ...base, vehicleIdentified: false, victimRole: "pedestrian" };
    const facts = questionQueue(evaluate(f, today), f, ["pmsbyDebited"]).map((x) => x.fact);
    expect(facts).not.toContain("hadLicence");
    expect(facts).not.toContain("pmsbyDebited");
    expect(facts).toContain("pmjjbyDebited");
  });
});

describe("compensation", () => {
  const input = { age: 36, monthlyIncome: 18_000, employment: "fixed_or_self" as const, married: true, spouse: true, children: 2, parents: 0 };
  it("matches a hand-worked example", () => {
    // 18,000 x 12 x 1.4 x 2/3 x 15 = 30,24,000; third 10% step passed on 31 Oct 2026
    const e = estimate(input, today);
    expect(e.heads[0].amount).toBe(3_024_000);
    expect(e.heads[1].amount).toBe(53_240 * 3);
    expect(e.heads[2].amount).toBe(19_965);
    expect(e.total).toBe(3_024_000 + 159_720 + 19_965 * 2);
  });
  it("raises the fixed heads only on the three-year date", () => {
    expect(estimate(input, "2026-10-30").heads[2].amount).toBe(18_150);
    expect(estimate(input, "2026-10-31").heads[2].amount).toBe(19_965);
  });
  it("finds what is missing from a low offer", () => {
    const a = estimate({ ...input, offer: { total: 900_000, income: 9_000, multiplier: 14, futureProspects: false, consortiumCount: 1 } }, today).audit!;
    expect(a.verdict).toBe("very_low");
    expect(a.flags).toHaveLength(4);
    expect(a.flags[0].impact).toBe(1_512_000);
  });
});
