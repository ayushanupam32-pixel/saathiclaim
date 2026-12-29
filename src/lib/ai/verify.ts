import { datesIn } from "../documents/parse";
import { isIsoDate } from "../dates";

export type LetterCheck = { id: "amounts" | "dates" | "contacts" | "promises" | "names"; ok: boolean; detail?: string };

const HI_MONTHS = ["जन", "फ़र", "मार्च", "अप्रैल", "मई", "जून", "जुल", "अग", "सित", "अक्", "नव", "दिस"];

/**
 * A second, independent check on every letter before a family can approve it.
 * Any amount or date that isn't in the rules or the case fails the letter.
 */
export function verifyLetter(paragraphs: string[], allowed: { amounts: number[]; dates: string[] }): LetterCheck[] {
  const text = paragraphs.join("\n");
  const amounts = [
    ...[...text.matchAll(/(?:₹|\brs\.?|\binr)\s*([\d,]+(?:\.\d+)?)(\s*(?:lakh|crore|लाख|करोड़))?/gi)].map((m) => Number(m[1].replace(/,/g, "")) * scale(m[2])),
    ...[...text.matchAll(/(?<![₹\d.,]\s?)(\d+(?:\.\d+)?)\s*(lakh|crore|लाख|करोड़)/gi)].map((m) => Number(m[1]) * scale(m[2])),
  ];
  const badAmount = amounts.find((a) => !allowed.amounts.includes(a));
  const hindi = [...text.matchAll(/(\d{1,2})\s+([\u0900-\u097F]+)[॰.]?\s+(\d{4})/g)].map((m) => {
    const month = HI_MONTHS.findIndex((h) => m[2].normalize("NFC").startsWith(h.normalize("NFC"))) + 1;
    return `${m[3]}-${String(month).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  }).filter(isIsoDate);
  const iso = [...text.matchAll(/\d{4}-\d{2}-\d{2}/g)].map((m) => m[0]);
  const badDate = [...datesIn(text), ...hindi, ...iso].find((d) => !allowed.dates.includes(d));
  const contact = text.match(/https?:\/\/\S+|\S+@\S+\.\S+|(?<!\d)[6-9]\d{9}(?!\d)/)?.[0];
  const promise = text.match(/\b(guarantee\w*|certainly receive|will definitely|100% )/i)?.[0];
  return [
    { id: "amounts", ok: badAmount === undefined, detail: badAmount?.toString() },
    { id: "dates", ok: badDate === undefined, detail: badDate },
    { id: "contacts", ok: !contact, detail: contact },
    { id: "promises", ok: !promise, detail: promise },
    { id: "names", ok: text.includes("{{CLAIMANT}}") && text.includes("{{PERSON}}") },
  ];
}
const scale = (u?: string) => (!u ? 1 : /lakh|लाख/i.test(u) ? 100_000 : 10_000_000);
