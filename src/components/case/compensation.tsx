"use client";
import { Copy } from "lucide-react";
import { useState } from "react";
import { useLang } from "@/i18n";
import { todayInIndia } from "@/lib/dates";
import { rupees } from "@/lib/money";
import { compensationSchema, estimate, type Estimate } from "@/lib/rules";
import { Badge, Button, Card, Check, cx, Field, Input, Notice, Select } from "../ui";

type Form = { age: string; income: string; employment: "permanent" | "fixed_or_self"; married: boolean; spouse: boolean; children: string; parents: string; offer: string; oIncome: string; oMult: string; oFuture: "unknown" | "yes" | "no"; oFamily: string };
const num = (s: string) => { const n = Number(s.replace(/[,₹\s]/g, "")); return s.trim() === "" || Number.isNaN(n) ? undefined : n; };

/** Estimates a death claim with the Supreme Court method and compares an offer line by line. */
export function Compensation({ age, income, today }: { age?: number; income?: number; today?: string }) {
  const { t } = useLang();
  const [f, setF] = useState<Form>({ age: age?.toString() ?? "", income: income?.toString() ?? "", employment: "fixed_or_self", married: true, spouse: true, children: "2", parents: "0", offer: "", oIncome: "", oMult: "", oFuture: "unknown", oFamily: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [r, setR] = useState<Estimate | null>(null);
  const [copied, setCopied] = useState(false);
  const set = (p: Partial<Form>) => { setF({ ...f, ...p }); setR(null); setCopied(false); };

  const submit = () => {
    const input = {
      age: num(f.age), monthlyIncome: num(f.income), employment: f.employment, married: f.married, spouse: f.married && f.spouse,
      children: num(f.children) ?? 0, parents: num(f.parents) ?? 0,
      offer: num(f.offer) === undefined ? undefined : { total: num(f.offer), income: num(f.oIncome), multiplier: num(f.oMult), consortiumCount: num(f.oFamily), futureProspects: f.oFuture === "unknown" ? undefined : f.oFuture === "yes" },
    };
    const p = compensationSchema.safeParse(input);
    if (!p.success) {
      const at = new Set(p.error.issues.map((i) => i.path.join(".")));
      const msg = t("Enter a number.", "संख्या भरें।");
      return setErrors({ ...(at.has("age") && { age: t("Enter an age from 15 to 100.", "15 से 100 के बीच उम्र भरें।") }), ...(at.has("monthlyIncome") && { income: t("Enter the monthly income, such as 18000.", "मासिक आय भरें, जैसे 18000।") }), ...(at.has("children") && { children: msg }), ...(at.has("parents") && { parents: t("Enter 0, 1 or 2.", "0, 1 या 2 भरें।") }), ...([...at].some((a) => a.startsWith("offer")) && { offer: t("Check the numbers in the offer.", "प्रस्ताव की संख्याएँ जाँचें।") }) });
    }
    setErrors({}); setR(estimate(p.data, today ?? todayInIndia()));
  };
  const a = r?.audit;
  const reply = r && a ? [
    t("To the claims officer,", "दावा अधिकारी को,"),
    t(`You offered ${rupees(num(f.offer)!)}. Worked out with the method in National Insurance v. Pranay Sethi (Supreme Court, 2017), the amount is ${rupees(r.total)}.`, `आपने ${rupees(num(f.offer)!)} का प्रस्ताव दिया। नेशनल इंश्योरेंस बनाम प्रणय सेठी (सुप्रीम कोर्ट, 2017) के तरीक़े से राशि ${rupees(r.total)} बनती है।`),
    ...a.flags.map((x, i) => `${i + 1}. ${t(x.message)}`),
    t("Please send me your line-by-line working and a corrected offer in writing.", "कृपया अपना पंक्ति-दर-पंक्ति हिसाब और सुधारा हुआ प्रस्ताव लिखित में भेजें।"),
  ].join("\n") : "";

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("Their age", "उनकी उम्र")} error={errors.age}><Input inputMode="numeric" value={f.age} onChange={(e) => set({ age: e.target.value })} /></Field>
          <Field label={t("Monthly income (₹)", "मासिक आय (₹)")} error={errors.income}><Input inputMode="numeric" value={f.income} onChange={(e) => set({ income: e.target.value })} /></Field>
          <div className="sm:col-span-2"><Field label={t("Kind of work", "काम का प्रकार")}><Select value={f.employment} onChange={(e) => set({ employment: e.target.value as Form["employment"] })}><option value="fixed_or_self">{t("Self-employed or fixed pay", "ख़ुद का काम या तय वेतन")}</option><option value="permanent">{t("Permanent job", "स्थायी नौकरी")}</option></Select></Field></div>
          <Field label={t("Children", "बच्चे")} error={errors.children}><Input inputMode="numeric" value={f.children} onChange={(e) => set({ children: e.target.value })} /></Field>
          <Field label={t("Dependent parents", "आश्रित माता-पिता")} error={errors.parents}><Input inputMode="numeric" value={f.parents} onChange={(e) => set({ parents: e.target.value })} /></Field>
        </div>
        <div><Check label={t("They were married", "वे विवाहित थे")} checked={f.married} onChange={(e) => set({ married: e.target.checked })} />{f.married && <Check label={t("Husband or wife is living", "पति या पत्नी जीवित हैं")} checked={f.spouse} onChange={(e) => set({ spouse: e.target.checked })} />}</div>
        <fieldset className="rounded-card border border-line p-4"><legend className="px-1 font-semibold">{t("Offer you received (optional)", "मिला हुआ प्रस्ताव (ज़रूरी नहीं)")}</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("Total offered (₹)", "कुल राशि (₹)")} error={errors.offer}><Input inputMode="numeric" value={f.offer} onChange={(e) => set({ offer: e.target.value })} /></Field>
            <Field label={t("Income they used (₹)", "उन्होंने जो आय मानी (₹)")}><Input inputMode="numeric" value={f.oIncome} onChange={(e) => set({ oIncome: e.target.value })} /></Field>
            <Field label={t("Multiplier they used", "उन्होंने जो गुणक लगाया")}><Input inputMode="numeric" value={f.oMult} onChange={(e) => set({ oMult: e.target.value })} /></Field>
            <Field label={t("Family members counted", "गिने गए परिवारजन")}><Input inputMode="numeric" value={f.oFamily} onChange={(e) => set({ oFamily: e.target.value })} /></Field>
            <div className="sm:col-span-2"><Field label={t("Did they add future income growth?", "क्या भविष्य की आय बढ़त जोड़ी?")}><Select value={f.oFuture} onChange={(e) => set({ oFuture: e.target.value as Form["oFuture"] })}><option value="unknown">{t("Not stated", "लिखा नहीं")}</option><option value="yes">{t("Yes", "हाँ")}</option><option value="no">{t("No", "नहीं")}</option></Select></Field></div>
          </div></fieldset>
        <Button type="submit">{t("Work it out", "हिसाब लगाएँ")}</Button>
      </form>
      <div aria-live="polite">
        {!r ? <Card className="text-muted">{t("Fill in the age and income to see the estimate, with the working for every line.", "अनुमान और हर पंक्ति का हिसाब देखने के लिए उम्र और आय भरें।")}</Card> : (
          <div className="space-y-4">
            <Card>
              <p className="text-muted">{t("Estimate", "अनुमान")}</p><p data-testid="estimate" className="text-3xl font-semibold tabular-nums">{rupees(r.total)}</p>
              <dl className="mt-4 divide-y divide-line border-t border-line">{r.heads.map((h) => <div key={h.id} className="py-3"><div className="flex justify-between gap-4"><dt>{t(h.label)}</dt><dd className="font-semibold tabular-nums">{rupees(h.amount)}</dd></div><p className="text-base text-muted">{t(h.working)}</p></div>)}</dl>
              <p className="text-base text-muted">{t("The Tribunal decides the final amount. Shared fault or missing income proof can lower it.", "अंतिम राशि न्यायाधिकरण तय करता है। साझा ग़लती या आय का सबूत न होने पर कम हो सकती है।")} <a className="text-primary underline" href={r.source.url} target="_blank" rel="noreferrer">{t("Read the judgment", "फ़ैसला पढ़ें")}</a></p>
            </Card>
            {a && <Card>
              <Badge tone={a.verdict === "fair" ? "ok" : a.verdict === "low" ? "warn" : "danger"}>{a.verdict === "fair" ? t("Close to the estimate", "अनुमान के क़रीब") : a.verdict === "low" ? t("Low offer", "कम प्रस्ताव") : t("Very low offer", "बहुत कम प्रस्ताव")}</Badge>
              <p className="mt-2 text-xl font-semibold">{a.gap > 0 ? t(`The offer is ${rupees(a.gap)} below the estimate`, `प्रस्ताव अनुमान से ${rupees(a.gap)} कम है`) : t("The offer meets the estimate", "प्रस्ताव अनुमान के बराबर या ज़्यादा है")}</p>
              {a.flags.length > 0 && <ul className="mt-3 divide-y divide-line">{a.flags.map((x) => <li key={x.message.en} className="py-3"><p>{t(x.message)}</p><p className={cx("font-semibold", x.severity === "high" ? "text-danger" : "text-warn")}>{t(`This alone costs you ${rupees(x.impact)}`, `केवल इससे ${rupees(x.impact)} का नुकसान`)}</p></li>)}</ul>}
              {a.verdict !== "fair" && <><pre className="mt-3 whitespace-pre-wrap rounded-control bg-bg p-4 font-sans">{reply}</pre><Button variant="secondary" className="mt-3" onClick={() => navigator.clipboard.writeText(reply).then(() => setCopied(true), () => {})}><Copy size={18} aria-hidden />{copied ? t("Copied", "कॉपी हो गया") : t("Copy this reply", "यह जवाब कॉपी करें")}</Button></>}
              <Notice tone="warn"><p>{t("Don't sign an offer before a free lawyer has read it. Call 15100.", "मुफ़्त वकील के पढ़ने से पहले प्रस्ताव पर दस्तख़त न करें। 15100 पर फ़ोन करें।")}</p></Notice>
            </Card>}
          </div>)}
      </div>
    </div>
  );
}
