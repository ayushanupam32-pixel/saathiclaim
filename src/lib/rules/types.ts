import type { Text } from "@/i18n/types";
import type { FactKey, Facts } from "./facts";

export type RuleId =
  | "HIT_RUN" | "MACT" | "INTERIM" | "OWNER_PA" | "PMSBY" | "PMJJBY"
  | "RUPAY" | "EMPLOYER" | "GIG" | "PM_RAHAT" | "BANK_BALANCE";

export type Status = "eligible" | "possible" | "not_eligible";

export type Source = { id: string; title: string; url: string };

export type Condition = {
  id: string;
  label: Text;
  facts: FactKey[];
  /** true = met, false = not met, null = we don't know yet (never a guess) */
  test: (f: Facts, today: string) => boolean | null;
};

export type Deadline = {
  date: string | null;
  /** Latest date with the Tribunal's permission, when the law allows one. */
  extendedDate?: string;
  label: Text;
};

export type DocKey =
  | "FIR" | "POST_MORTEM" | "DEATH_CERT" | "HOSPITAL" | "DISABILITY_CERT" | "CLAIMANT_ID"
  | "BANK_DETAILS" | "RELATION" | "POLICY" | "LICENCE" | "RC" | "PASSBOOK" | "EMPLOYER" | "APP_PROOF" | "FORM_IV";

export type Rule = {
  id: RuleId;
  name: Text;
  short: Text;
  payer: Text;
  /** "official" = confirmed on a government or regulator site. "unverified" is never counted or called ready. */
  sourceStatus: "official" | "unverified";
  /** Money that isn't compensation (treatment paid to a hospital, the family's own savings). */
  informational: boolean;
  conditions: Condition[];
  amount: (f: Facts) => { value: number | null; label: Text };
  deadline: (f: Facts) => Deadline;
  documents: (f: Facts) => DocKey[];
  office: Text;
  steps: Text[];
  /** Follow-up clock after filing. legal=false means it is only our reminder. */
  clock: { days: number; legal: boolean; label: Text };
  escalation: { office: Text; how: Text }[];
  notes: Text[];
  sources: Source[];
  lastVerified: string;
};

export type RuleResult = {
  id: RuleId;
  name: Text; short: Text; payer: Text;
  status: Status;
  sourceStatus: Rule["sourceStatus"];
  informational: boolean;
  amount: { value: number | null; label: Text };
  deadline: Deadline & { daysLeft: number | null };
  conditions: { id: string; label: Text; facts: FactKey[]; result: boolean | null }[];
  missingFacts: FactKey[];
  documents: DocKey[];
  office: Text; steps: Text[]; notes: Text[]; sources: Source[]; lastVerified: string;
};
