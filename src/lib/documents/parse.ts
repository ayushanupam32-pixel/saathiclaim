import { addDays, isIsoDate } from "../dates";
import type { Facts } from "../rules";
import type { DocKind, Extras, Found, Parsed } from "./types";

const KINDS: [Exclude<DocKind, "unknown">, RegExp[]][] = [
  ["fir", [/first information report/i, /\bfir\s*no/i, /police station/i, /\bu\/s\b|bns|sections?/i, /प्रथम सूचना/]],
  ["policy", [/certificate of insurance|insurance policy/i, /policy\s*no/i, /period of insurance/i, /own damage|third party|owner[ -]?driver/i]],
  ["passbook", [/passbook|statement of account/i, /\bbalance\b/i, /withdrawal|debit/i, /deposit|credit/i, /\bifsc\b/i]],
  ["hospital", [/discharge summary|admission|hospital/i, /diagnosis/i, /patient/i, /treatment|surgery/i]],
  ["death_cert", [/death certificate|मृत्यु प्रमाण/i, /registrar/i, /date of death/i]],
  ["salary", [/salary slip|pay ?slip|wage slip/i, /net pay|net salary/i, /earnings|basic/i, /employee/i]],
];

export function classify(text: string): DocKind {
  const best = KINDS.map(([k, res]) => ({ k, n: res.filter((r) => r.test(text)).length })).sort((a, b) => b.n - a.n)[0];
  return best.n >= 2 ? best.k : "unknown";
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** Every date on a line, day first as printed in India. */
export function datesIn(s: string): string[] {
  const out: string[] = [];
  for (const m of s.matchAll(/(\d{1,2})\s*[\/.\- ]\s*(\d{1,2}|[A-Za-z]{3,9})\.?,?\s*[\/.\- ]\s*(\d{4})/g)) {
    const month = /^\d+$/.test(m[2]) ? Number(m[2]) : MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1;
    const iso = `${m[3]}-${String(month).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    if (month && isIsoDate(iso)) out.push(iso);
  }
  return out;
}
/** Amounts written like 1,234.00 or Rs 15,00,000. Dates are removed first. */
export const amountsIn = (s: string) =>
  [...s.replace(/\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{4}/g, " ").matchAll(/(?<![\d/])\d{1,3}(?:,\d{2,3})+(?:\.\d{2})?|\d+\.\d{2}(?!\d)/g)].map((m) => Number(m[0].replace(/,/g, "")));

const norm = (s: string) => s.toLowerCase().replace(/\b(shri|smt|mr|mrs|ms)\b\.?/g, "").replace(/[^\p{L}\p{M} ]/gu, "").replace(/\s+/g, " ").trim();

/**
 * Reads a paper with fixed patterns, on the device. `raw` is used for matching,
 * `masked` only for the quote we show and store.
 */
export function parseDocument(raw: string[], masked: string[], victimName = ""): Parsed {
  const all = raw.join("\n");
  const kind = classify(all);
  const found: Found[] = [];
  const extras: Extras = {};
  const add = <K extends keyof Facts>(fact: K, value: NonNullable<Facts[K]>, line: number) => {
    if (!found.some((f) => f.fact === fact)) found.push({ fact, value, quote: masked[line]?.trim() ?? "", line } as Found);
  };
  const each = (re: RegExp, fn: (line: string, i: number, m: RegExpMatchArray) => void) =>
    raw.forEach((l, i) => { const m = l.match(re); if (m) fn(l, i, m); });

  if (kind === "fir" || kind === "hospital" || kind === "death_cert") {
    each(/\b(died|succumbed|deceased|dead|death)\b|मृत्यु/i, (l, i) => { if (!/certificate/i.test(l)) add("incidentType", "death", i); });
    each(/amputat|permanent disab/i, (_, i) => add("incidentType", "disability", i));
    each(/grievous|fractur|surgery|गंभीर/i, (_, i) => add("incidentType", "grievous", i));
    each(/simple injur|minor injur/i, (_, i) => add("incidentType", "minor", i));
    each(/\bage[d]?\b\s*[:\-]?\s*(?:about\s*)?(\d{1,3})\b|(\d{1,3})\s*(?:years|yrs)\b/i, (l, i, m) => {
      const n = Number(m[1] ?? m[2]);
      if (n > 0 && n <= 110 && !/complainant|informant|driver of/i.test(l)) add("victimAge", n, i);
    });
  }

  if (kind === "fir") {
    each(/fir\s*no|first information report/i, (_, i) => add("firRegistered", true, i));
    each(/occurrence|accident|incident|घटना/i, (l, i) => { const d = datesIn(l)[0]; if (d) add("accidentDate", d, i); });
    each(/(unknown|unidentified|untraced|अज्ञात).{0,30}(vehicle|car|truck|lorry|bus|वाहन)|vehicle.{0,40}(unknown|unidentified|not identified|not traced)/i, (_, i) => add("vehicleIdentified", false, i));
    each(/(offending|accused|other)\s+(vehicle|car|truck).{0,40}\b[A-Z]{2}[ -]?\d{1,2}[ -]?[A-Z]{1,3}[ -]?\d{4}\b/i, (_, i) => add("vehicleIdentified", true, i));
    each(/insur/i, (l, i) => { if (/offending|accused|other/i.test(l)) add("otherVehicleInsured", !/not insured|uninsured|no insurance/i.test(l), i); });
    each(/pillion|passenger/i, (_, i) => add("victimRole", "passenger", i));
    each(/pedestrian|on foot|walking|bicycle|cycling/i, (_, i) => add("victimRole", "pedestrian", i));
    each(/(riding|driving)\s+(his|her|their)?\s*own/i, (_, i) => add("victimRole", "own_vehicle", i));
    each(/delivery (partner|rider|executive)|delivering (an|the) order|ride app/i, (_, i) => add("gigOnTrip", true, i));
    each(/on duty|returning (home )?from (work|office|duty|the factory)|on (the|his|her) way to (work|office|duty)/i, (_, i) => add("onDutyOrCommuting", true, i));
  }

  if (kind === "hospital") {
    each(/admi(ssion|tted)/i, (_, i) => add("inHospital", true, i));
    each(/road (traffic )?accident|\brta\b/i, (l, i) => { const d = datesIn(l)[0]; if (d) add("accidentDate", d, i); });
  }

  if (kind === "policy") {
    each(/period of insurance|valid|from/i, (l, i) => { const d = datesIn(l); if (d.length >= 2 && !extras.policyFrom) Object.assign(extras, { policyFrom: d[0], policyTo: d[1], policyLine: i }); });
    each(/owner[ -]?driver/i, (l, i) => {
      const sum = Math.max(0, ...amountsIn(l));
      if (/not opted|nil|not covered/i.test(l)) add("ownPolicyHasPA", false, i);
      else { add("ownPolicyHasPA", true, i); if (sum >= 100_000) add("paSumInsured", sum, i); }
    });
    each(/insured|registered owner/i, (l, i) => { if (victimName && norm(l).includes(norm(victimName))) add("isRegisteredOwner", true, i); });
  }

  if (kind === "passbook") {
    const table = raw.map((text, line) => ({ text, line, date: datesIn(text)[0], amounts: amountsIn(text) })).filter((r) => r.date && r.amounts.length);
    extras.pmsby = table.filter((r) => /pmsby|suraksha bima/i.test(r.text)).map((r) => ({ date: r.date, line: r.line }));
    extras.pmjjby = table.filter((r) => /pmjjby|jeevan jyoti/i.test(r.text)).map((r) => ({ date: r.date, line: r.line }));
    extras.cardUses = table.filter((r) => /\b(rupay|pos|atm)\b/i.test(r.text)).map((r) => ({ date: r.date, line: r.line }));
    extras.credits = table.filter((r) => /salary|wages|payout|\bcr\b|credit/i.test(r.text)).map((r) => ({ date: r.date, amount: r.amounts[0], line: r.line }));
    each(/jan dhan|pmjdy/i, (_, i) => { if (/rupay/i.test(all)) add("hasRupayJanDhan", true, i); });
    each(/open(ed|ing)/i, (l, i) => { const d = datesIn(l)[0]; if (d) add("janDhanAfterAug2018", d > "2018-08-28", i); });
    // The newest date wins, not the lowest row, so a statement printed newest first is read correctly too.
    const last = table.reduce<(typeof table)[number] | undefined>((best, r) => (!best || r.date >= best.date ? r : best), undefined);
    if (last && last.amounts.length > 1) add("bankBalance", last.amounts.at(-1)!, last.line);
  }

  if (kind === "salary") {
    each(/net (pay|salary)/i, (l, i) => { const a = amountsIn(l).at(-1); if (a) add("monthlyIncome", a, i); });
    each(/\besic?\b/i, (l, i) => { if (/\d{8,}|\d+\.\d{2}/.test(l)) add("esicInsured", true, i); });
  }
  return { kind, found, extras };
}

/** Turns policy periods and passbook entries into facts once the accident date is known. */
export function combine(docs: { parsed: Parsed; masked: string[]; id: string }[], accidentDate?: string) {
  const out: (Found & { docId: string })[] = [];
  const push = (docId: string, masked: string[], fact: Found["fact"], value: unknown, line: number) =>
    out.push({ docId, fact, value, line, quote: masked[line]?.trim() ?? "" } as Found & { docId: string });
  if (!accidentDate) return out;
  // PMSBY and PMJJBY cover runs from 1 June to 31 May.
  const y = Number(accidentDate.slice(0, 4)) - (accidentDate.slice(5) < "06-01" ? 1 : 0);
  const coversAccident = (d: string) => d >= addDays(`${y}-06-01`, -31) && d <= accidentDate;
  for (const { parsed: { extras: e }, masked, id } of docs) {
    if (e.policyFrom && e.policyTo) push(id, masked, "ownPolicyActive", e.policyFrom <= accidentDate && accidentDate <= e.policyTo, e.policyLine!);
    const s = e.pmsby?.find((x) => coversAccident(x.date)); if (s) push(id, masked, "pmsbyDebited", true, s.line);
    const j = e.pmjjby?.find((x) => coversAccident(x.date)); if (j) push(id, masked, "pmjjbyDebited", true, j.line);
    const use = e.cardUses?.filter((x) => x.date <= accidentDate).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    if (use) push(id, masked, "lastCardUse", use.date, use.line);
  }
  return out;
}

/** Average of regular monthly credits: helps prove income when there is no salary slip. */
export function incomeFromCredits(credits: { date: string; amount: number }[]) {
  const months = new Map<string, number>();
  for (const c of credits) months.set(c.date.slice(0, 7), (months.get(c.date.slice(0, 7)) ?? 0) + c.amount);
  const list = [...months].map(([month, amount]) => ({ month, amount })).sort((a, b) => (a.month < b.month ? -1 : 1));
  return { months: list, average: list.length ? Math.round(list.reduce((t, m) => t + m.amount, 0) / list.length) : 0 };
}
