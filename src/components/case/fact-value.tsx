"use client";
import { useState } from "react";
import { useLang, type Lang } from "@/i18n";
import { formatDate, isIsoDate } from "@/lib/dates";
import { rupees } from "@/lib/money";
import { FACT_META, factsSchema, type FactKey } from "@/lib/rules";
import { Button, Input } from "../ui";

export function showFact(k: FactKey, v: unknown, lang: Lang) {
  const m = FACT_META[k];
  if (m.kind === "bool") return v ? (lang === "hi" ? "हाँ" : "Yes") : lang === "hi" ? "नहीं" : "No";
  if (m.kind === "date") return isIsoDate(String(v)) ? formatDate(String(v), lang) : String(v);
  if (m.kind === "money") return rupees(Number(v));
  if (m.kind === "choice") return m.options!.find((o) => o.value === v)?.label[lang] ?? String(v);
  return String(v);
}

/** Answer control for any fact: buttons for yes/no and choices, a checked box for dates and numbers. */
export function FactInput({ fact, value, onSave, max }: { fact: FactKey; value?: unknown; onSave: (v: unknown) => void; max?: string }) {
  const { t } = useLang();
  const m = FACT_META[fact];
  const [text, setText] = useState(value === undefined ? "" : String(value));
  const [error, setError] = useState("");
  if (m.kind === "bool" || m.kind === "choice") {
    const options = m.options ?? [{ value: "true", label: { en: "Yes", hi: "हाँ" } }, { value: "false", label: { en: "No", hi: "नहीं" } }];
    return <div className="flex flex-wrap gap-2">{options.map((o) => <Button key={o.value} variant={String(value) === o.value ? "primary" : "secondary"} onClick={() => onSave(m.kind === "bool" ? o.value === "true" : o.value)}>{t(o.label)}</Button>)}</div>;
  }
  const save = () => {
    const v = m.kind === "date" ? text : Number(text.replace(/[,₹\s]/g, ""));
    if (!text.trim() || !factsSchema.safeParse({ [fact]: v }).success) return setError(m.kind === "date" ? t("Enter a full date.", "पूरी तारीख भरें।") : t("Enter a number, such as 38.", "संख्या भरें, जैसे 38।"));
    if (m.kind === "date" && max && String(v) > max) return setError(t("This date is in the future.", "यह तारीख अभी आई नहीं है।"));
    onSave(v);
  };
  return (
    <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <Input className="max-w-56" aria-label={t(m.question)} aria-invalid={!!error} type={m.kind === "date" ? "date" : "text"} inputMode={m.kind === "date" ? undefined : "numeric"} max={m.kind === "date" ? max : undefined} value={text} onChange={(e) => { setText(e.target.value); setError(""); }} />
      <Button type="submit">{t("Save", "सहेजें")}</Button>
      {error && <p role="alert" className="w-full text-danger">{error}</p>}
    </form>
  );
}
