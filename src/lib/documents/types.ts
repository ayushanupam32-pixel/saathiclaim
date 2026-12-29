import type { FactKey, Facts } from "../rules";

export type DocKind = "fir" | "policy" | "passbook" | "hospital" | "death_cert" | "salary" | "unknown";
export type Box = { x0: number; y0: number; x1: number; y1: number };
export type Line = { text: string; box?: Box };

/** A fact plus the exact words it came from, so the family can check it. */
export type Found = { [K in FactKey]: { fact: K; value: NonNullable<Facts[K]>; quote: string; line?: number } }[FactKey];

/** Values that only become facts once combined with another paper's accident date. */
export type Extras = {
  policyFrom?: string; policyTo?: string; policyLine?: number;
  pmsby?: { date: string; line: number }[];
  pmjjby?: { date: string; line: number }[];
  cardUses?: { date: string; line: number }[];
  credits?: { date: string; amount: number; line: number }[];
};
export type Parsed = { kind: DocKind; found: Found[]; extras: Extras };
