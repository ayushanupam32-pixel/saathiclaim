import { z } from "zod";
import { tx, type Text } from "@/i18n/types";
import { rupees } from "../money";
import { isIsoDate } from "../dates";
import { SOURCES } from "./sources";

/**
 * Estimate for a death claim, following the method in National Insurance v. Pranay Sethi (2017),
 * which adopts the Sarla Verma multiplier and deductions.
 */
const offerSchema = z.object({
  total: z.number().min(0).max(1e10),
  income: z.number().min(0).max(1e8).optional(),
  multiplier: z.number().min(0).max(30).optional(),
  futureProspects: z.boolean().optional(),
  consortiumCount: z.number().int().min(0).max(30).optional(),
}).strict();

export const compensationSchema = z.object({
  age: z.number().int().min(15).max(100),
  monthlyIncome: z.number().min(0).max(1e8),
  employment: z.enum(["permanent", "fixed_or_self"]),
  married: z.boolean(),
  spouse: z.boolean().default(false),
  children: z.number().int().min(0).max(20).default(0),
  parents: z.number().int().min(0).max(2).default(0),
  asOf: z.string().refine(isIsoDate).optional(),
  offer: offerSchema.optional(),
}).strict();
export type CompensationInput = z.input<typeof compensationSchema>;

export function multiplierFor(age: number) {
  const table: [number, number][] = [[25, 18], [30, 17], [35, 16], [40, 15], [45, 14], [50, 13], [55, 11], [60, 9], [65, 7]];
  return table.find(([max]) => age <= max)?.[1] ?? 5;
}

export function futureProspectsFor(age: number, employment: "permanent" | "fixed_or_self") {
  const [under40, to50, to60] = employment === "permanent" ? [0.5, 0.3, 0.15] : [0.4, 0.25, 0.1];
  return age < 40 ? under40 : age <= 50 ? to50 : age <= 60 ? to60 : 0;
}

/** Share of income the person would have spent on themselves. */
export function personalShare(married: boolean, dependants: number) {
  if (!married) return 1 / 2;
  return dependants <= 3 ? 1 / 3 : dependants <= 6 ? 1 / 4 : 1 / 5;
}

/** The fixed heads rise 10% every three years from the judgment date, 31 October 2017. */
export function conventionalFactor(asOf: string) {
  let steps = 0;
  while (`${2020 + steps * 3}-10-31` <= asOf) steps++;
  return Math.pow(1.1, steps);
}

export type Flag = { severity: "high" | "medium"; message: Text; impact: number };

export function estimate(raw: CompensationInput, today: string) {
  const i = compensationSchema.parse(raw);
  const asOf = i.asOf ?? today;
  const claimants = (i.spouse ? 1 : 0) + i.children + i.parents;
  const annual = i.monthlyIncome * 12;
  const fp = futureProspectsFor(i.age, i.employment);
  const share = personalShare(i.married, claimants);
  const m = multiplierFor(i.age);
  const factor = conventionalFactor(asOf);
  const dependencyFor = (income: number, prospects: number, mult: number) => Math.round(income * 12 * (1 + prospects) * (1 - share) * mult);
  const perHead = Math.round(40_000 * factor);
  const fixed = Math.round(15_000 * factor);
  const shareText = share === 1 / 2 ? "1/2" : share === 1 / 3 ? "1/3" : share === 1 / 4 ? "1/4" : "1/5";

  const heads = [
    { id: "dependency", label: tx("Loss of income to the family", "परिवार की आय का नुकसान"), amount: dependencyFor(i.monthlyIncome, fp, m),
      working: tx(`${rupees(annual)} a year, plus ${Math.round(fp * 100)}% future growth, less ${shareText} own spending, times ${m}`, `${rupees(annual)} सालाना, ${Math.round(fp * 100)}% भविष्य की बढ़त, ${shareText} अपना ख़र्च घटाकर, गुणा ${m}`) },
    { id: "consortium", label: tx("Loss of companionship", "साथ खोने का मुआवज़ा"), amount: perHead * claimants, working: tx(`${rupees(perHead)} for each of ${claimants} family members`, `${claimants} परिवारजनों में हर एक को ${rupees(perHead)}`) },
    { id: "estate", label: tx("Loss of estate", "संपत्ति का नुकसान"), amount: fixed, working: tx(`₹15,000, raised 10% every three years`, `₹15,000, हर तीन साल 10% बढ़त`) },
    { id: "funeral", label: tx("Funeral costs", "अंतिम संस्कार का ख़र्च"), amount: fixed, working: tx(`₹15,000, raised 10% every three years`, `₹15,000, हर तीन साल 10% बढ़त`) },
  ];
  const total = heads.reduce((t, h) => t + h.amount, 0);

  let audit: null | { gap: number; ratio: number; verdict: "very_low" | "low" | "fair"; flags: Flag[] } = null;
  if (i.offer) {
    const o = i.offer;
    const flags: Flag[] = [];
    if (o.income !== undefined && o.income < i.monthlyIncome)
      flags.push({ severity: "high", impact: dependencyFor(i.monthlyIncome - o.income, fp, m), message: tx(`They used an income of ${rupees(o.income)} a month, not ${rupees(i.monthlyIncome)}.`, `उन्होंने मासिक आय ${rupees(o.income)} मानी, ${rupees(i.monthlyIncome)} नहीं।`) });
    if (o.multiplier !== undefined && o.multiplier < m)
      flags.push({ severity: "high", impact: dependencyFor(i.monthlyIncome, fp, m - o.multiplier), message: tx(`They multiplied by ${o.multiplier}. The Supreme Court table gives ${m} at age ${i.age}.`, `उन्होंने ${o.multiplier} से गुणा किया। ${i.age} की उम्र पर सुप्रीम कोर्ट की तालिका ${m} देती है।`) });
    if (o.futureProspects === false && fp > 0)
      flags.push({ severity: "high", impact: dependencyFor(i.monthlyIncome, fp, m) - dependencyFor(i.monthlyIncome, 0, m), message: tx(`They left out the ${Math.round(fp * 100)}% for future income growth.`, `उन्होंने भविष्य की आय के ${Math.round(fp * 100)}% छोड़ दिए।`) });
    if (o.consortiumCount !== undefined && o.consortiumCount < claimants)
      flags.push({ severity: "medium", impact: (claimants - o.consortiumCount) * perHead, message: tx(`They counted ${o.consortiumCount} family members, not ${claimants}.`, `उन्होंने ${o.consortiumCount} परिवारजन गिने, ${claimants} नहीं।`) });
    const ratio = total > 0 ? o.total / total : 1;
    audit = { gap: total - o.total, ratio, verdict: ratio < 0.6 ? "very_low" : ratio < 0.9 ? "low" : "fair", flags };
  }
  return { asOf, heads, total, multiplier: m, futureProspects: fp, personalShare: share, claimants, perThousandMonthly: dependencyFor(1000, fp, m), audit, source: SOURCES.pranay };
}
export type Estimate = ReturnType<typeof estimate>;
