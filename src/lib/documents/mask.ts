/**
 * Hides personal details before any text leaves the phone.
 * Works line by line and never changes the number of lines, so a masked quote can
 * still be matched to its place on the photo.
 */
export type MaskType = "NAME" | "PHONE" | "AADHAAR" | "PAN" | "ACCOUNT" | "VEHICLE" | "EMAIL" | "ID";

/* Verhoeff checksum: the last digit of every real Aadhaar number satisfies it. */
const D = [[0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],[3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],[5,9,8,7,6,0,4,3,2,1],[6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],[9,8,7,6,5,4,3,2,1,0]];
const P = [[0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],[9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]];
export const isAadhaar = (digits: string) =>
  /^[2-9]\d{11}$/.test(digits) && [...digits].reverse().reduce((c, d, i) => D[c][P[i % 8][Number(d)]], 0) === 0;

const NAME_LABEL = /((?:name(?: of [a-z ]{3,30})?|complainant|informant|insured|deceased|injured|victim|patient|employee|account holder|nominee|s\/o|d\/o|w\/o|नाम|मृतक|शिकायतकर्ता)\s*[:\-–]\s*)((?:(?:shri|smt|mr|mrs|ms|kumari)\.?\s+)?[A-Z\u0900-\u097F][\w.\u0900-\u097F]*(?:\s+[A-Z\u0900-\u097F][\w.\u0900-\u097F]*){0,3})/gi;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function maskText(input: string, knownNames: string[] = []) {
  const counts: Partial<Record<MaskType, number>> = {};
  const hide = (t: MaskType) => { counts[t] = (counts[t] ?? 0) + 1; return `[${t}]`; };

  // Names the family typed: the full name, then each part of three letters or more.
  const parts = knownNames.flatMap((n) => [n.trim(), ...n.trim().split(/\s+/)]).filter((n) => n.length >= 3).sort((a, b) => b.length - a.length);
  const known = parts.length ? new RegExp(`(?<![\\p{L}\\p{M}])(?:${parts.map(escape).join("|")})(?![\\p{L}\\p{M}])`, "giu") : null;

  const text = input.split("\n").map((line) => {
    let s = line
      .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, () => hide("EMAIL"))
      .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, () => hide("PAN"))
      .replace(/\b[A-Z]{2}[ -]?\d{1,2}[ -]?[A-Z]{1,3}[ -]?\d{4}\b/g, () => hide("VEHICLE"))
      .replace(/(?<!\d)(?:\d{4}[ -]\d{4}[ -]\d{4}|\d{12})(?!\d)/g, (m) => hide(isAadhaar(m.replace(/\D/g, "")) || /[ -]/.test(m) ? "AADHAAR" : "ACCOUNT"))
      .replace(/(?<!\d)(?:\+?91[ -]?|0)?[6-9]\d{4}[ -]?\d{5}(?!\d)/g, () => hide("PHONE"))
      .replace(/(?<!\d)\d{9,18}(?!\d)/g, () => hide("ACCOUNT"))
      .replace(/((?:policy|fir|account|a\/c|certificate|ip|uhid|esic?|licence|dl)\s*(?:no|number|id)\.?\s*[:\-]?\s*)([A-Z0-9][A-Z0-9/-]{3,})/gi, (_, l: string) => l + hide("ID"))
      .replace(NAME_LABEL, (_, l: string) => l + hide("NAME"));
    if (known) s = s.replace(known, () => hide("NAME"));
    return s;
  }).join("\n");
  return { text, counts };
}
