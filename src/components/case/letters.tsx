"use client";
import { CheckCircle2, XCircle } from "lucide-react";
import { useState } from "react";
import { useLang, type Lang } from "@/i18n";
import { ApiError, api } from "@/lib/case/api";
import { caseToday, logged, setCase, useCase } from "@/lib/case/store";
import type { Case, Letter } from "@/lib/case/types";
import { formatDate } from "@/lib/dates";
import { RULE_BY_ID, type RuleId } from "@/lib/rules";
import { Badge, Button, Card, Check } from "../ui";

export const letterKey = (id: RuleId, level = 0) => (level ? `${id}:${level}` : id);
const CHECKS: Record<string, [string, string]> = { amounts: ["Amounts match the official rules", "राशि सरकारी नियमों से मेल खाती है"], dates: ["Dates match your case", "तारीखें आपके मामले से मेल खाती हैं"], contacts: ["No invented phone or web address", "कोई मनगढ़ंत फ़ोन या वेब पता नहीं"], promises: ["No false promises", "कोई झूठा वादा नहीं"], names: ["Names are in place", "नाम सही जगह हैं"] };

/** Names are added here, on the device, after the letter comes back. */
const fill = (s: string, c: Case, lang: Lang) => s.replaceAll("{{CLAIMANT}}", c.claimantName.trim() || (lang === "hi" ? "(अपना नाम लिखें)" : "(write your name)")).replaceAll("{{PERSON}}", c.personName.trim() || (lang === "hi" ? "(उनका नाम लिखें)" : "(write their name)"));
export function letterText(l: Letter, c: Case) {
  const hi = l.lang === "hi";
  return [`${hi ? "सेवा में" : "To"},\n${l.office}`, `${hi ? "तारीख" : "Date"}: ${formatDate(l.date, l.lang)}`, `${hi ? "विषय" : "Subject"}: ${l.subject}`, hi ? "महोदय/महोदया," : "Dear Sir or Madam,", ...l.paragraphs.map((p) => fill(p, c, l.lang)), `${hi ? "भवदीय" : "Yours sincerely"},\n\n\n${fill("{{CLAIMANT}}", c, l.lang)}\n${hi ? "फ़ोन" : "Phone"}: ____________________\n${hi ? "पता" : "Address"}: ____________________`].join("\n\n");
}

export function useDraft() {
  const { lang, t } = useLang();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const draft = async (c: Case, ruleId: RuleId, level = 0) => {
    const key = letterKey(ruleId, level);
    const rule = RULE_BY_ID[ruleId];
    const office = (level ? rule.escalation[Math.min(level, rule.escalation.length) - 1].office : rule.office)[lang];
    const today = caseToday(c);
    setBusy(key); setError("");
    try {
      const r = await api.draft({ ruleId, kind: level ? "escalation" : "claim", facts: c.facts, today, lang, filedDate: level ? c.tracks[ruleId]?.filedDate : undefined, office });
      const letter: Letter = { kind: level ? "escalation" : "claim", paragraphs: r.paragraphs, checks: r.checks, provider: r.provider, lang, approved: false, office, date: today, subject: level ? (lang === "hi" ? `दावे में देरी: ${rule.name.hi}` : `Delay in claim: ${rule.name.en}`) : lang === "hi" ? `दावा: ${rule.name.hi}` : `Claim: ${rule.name.en}` };
      setCase((x) => logged({ ...x, letters: { ...x.letters, [key]: letter } }, "letter_written", `${key} ${r.provider}`));
      return true;
    } catch (e) {
      setError(e instanceof ApiError && e.status === 429 ? t("Too many letters at once. Wait a minute and try again.", "एक साथ बहुत पत्र। एक मिनट रुककर फिर कोशिश करें।") : t("We couldn't write the letter. Check your connection and try again.", "पत्र नहीं लिख पाए। इंटरनेट जाँचें और फिर कोशिश करें।"));
      return false;
    } finally { setBusy(null); }
  };
  return { draft, busy, error };
}

export function LetterCard({ ruleId, level = 0, onRedraft, busy }: { ruleId: RuleId; level?: number; onRedraft: () => void; busy: boolean }) {
  const { t } = useLang();
  const c = useCase();
  const key = letterKey(ruleId, level);
  const l = c.letters[key];
  if (!l) return null;
  const ok = l.checks.every((k) => k.ok);
  const change = (approved: boolean) => setCase((x) => logged({ ...x, letters: { ...x.letters, [key]: { ...x.letters[key], approved } } }, approved ? "letter_approved" : "letter_unapproved", key));
  return (
    <Card data-letter={key}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-xl">{t(RULE_BY_ID[ruleId].short)}</h3>{l.provider !== "claude" && <Badge>{t("Standard template", "मानक नमूना")}</Badge>}</div>
      <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap rounded-control border border-line bg-bg p-4 font-sans">{letterText(l, c)}</pre>
      <ul className="mt-3 grid gap-1 text-base sm:grid-cols-2">{l.checks.map((k) => <li key={k.id} className="flex items-center gap-2">{k.ok ? <CheckCircle2 size={18} className="text-primary" aria-label={t("Passed", "ठीक")} /> : <XCircle size={18} className="text-danger" aria-label={t("Failed", "ग़लत")} />}{t(...CHECKS[k.id])}</li>)}</ul>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><Check label={t("I've read this letter and it's right", "मैंने पत्र पढ़ा है और यह सही है")} checked={l.approved} disabled={!ok} onChange={(e) => change(e.target.checked)} /><Button variant="quiet" small disabled={busy} onClick={onRedraft}>{busy ? t("Writing…", "लिख रहे हैं…") : t("Write it again", "फिर से लिखें")}</Button></div>
    </Card>
  );
}
