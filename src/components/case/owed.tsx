"use client";
import { Check as Tick, HelpCircle, X } from "lucide-react";
import { useLang } from "@/i18n";
import { incomeFromCredits } from "@/lib/documents/parse";
import { setFact } from "@/lib/case/facts-merge";
import { caseToday, setCase, useCase, useEvaluation } from "@/lib/case/store";
import { formatDate } from "@/lib/dates";
import { rupees } from "@/lib/money";
import { DOCS, planOrder, type RuleResult } from "@/lib/rules";
import { AskBox } from "../assistant/assistant";
import { Badge, Button, ButtonLink, Card, Disclosure, Empty, PageTitle } from "../ui";
import { ReadAloud } from "../ui/speech";
import { Compensation } from "./compensation";

export function DeadlineBadge({ r }: { r: RuleResult }) {
  const { lang, t } = useLang();
  const d = r.deadline;
  if (!d.date || d.daysLeft === null) return null;
  if (d.daysLeft < 0) return <Badge tone="danger">{d.extendedDate ? t(`Ask for more time by ${formatDate(d.extendedDate, lang)}`, `${formatDate(d.extendedDate, lang)} तक और समय माँगें`) : t(`Date passed on ${formatDate(d.date, lang)}`, `${formatDate(d.date, lang)} को तारीख निकल गई`)}</Badge>;
  return <Badge tone="warn">{t(`By ${formatDate(d.date, lang)}, ${d.daysLeft} days left`, `${formatDate(d.date, lang)} तक, ${d.daysLeft} दिन बाक़ी`)}</Badge>;
}

export function ClaimCard({ r }: { r: RuleResult }) {
  const { lang, t } = useLang();
  return (
    <li><Card data-rule={r.id} data-status={r.status}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-1">
        <div className="min-w-0 max-w-lg"><h3 className="text-xl">{t(r.name)}</h3><p className="text-muted">{t("Paid by", "देने वाला")}: {t(r.payer)}</p></div>
        <div className={r.amount.value ? "sm:text-right" : undefined}>{r.amount.value ? <p className="figure text-trust text-3xl">{rupees(r.amount.value)}</p> : null}<p className="max-w-64 text-base text-muted">{t(r.amount.label)}</p></div>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">{r.status !== "not_eligible" && <DeadlineBadge r={r} />}{r.sourceStatus === "unverified" && <Badge tone="warn">{t("Not confirmed on an official site", "सरकारी साइट पर पुष्ट नहीं")}</Badge>}{r.informational && <Badge>{t("Not counted in the total", "कुल में नहीं जोड़ा")}</Badge>}</div>
      <div className="mt-3"><Disclosure title={r.status === "not_eligible" ? t("Why not", "क्यों नहीं") : t("Why, and how to claim", "क्यों, और दावा कैसे करें")}>
        <ul className="space-y-1">{r.conditions.map((c) => <li key={c.id} className="flex gap-2">{c.result === true ? <Tick className="mt-1 shrink-0 text-primary" size={18} aria-label={t("Met", "पूरी")} /> : c.result === false ? <X className="mt-1 shrink-0 text-danger" size={18} aria-label={t("Not met", "पूरी नहीं")} /> : <HelpCircle className="mt-1 shrink-0 text-warn" size={18} aria-label={t("Not known yet", "अभी पता नहीं")} />}{t(c.label)}</li>)}</ul>
        {r.status !== "not_eligible" && <>
          <h4 className="mt-4 font-semibold">{t("Where to go", "कहाँ जाएँ")}</h4><p>{t(r.office)}</p>
          <h4 className="mt-4 font-semibold">{t("What to do", "क्या करें")}</h4><ol className="list-decimal pl-5">{r.steps.map((s) => <li key={s.en}>{t(s)}</li>)}</ol>
          <h4 className="mt-4 font-semibold">{t("Time limit", "समय-सीमा")}</h4><p>{t(r.deadline.label)}</p>
          <h4 className="mt-4 font-semibold">{t("Papers", "काग़ज़")}</h4><p>{r.documents.map((d) => t(DOCS[d].name)).join(", ")}</p>
          {r.notes.map((n) => <p key={n.en} className="mt-4 rounded-control bg-bg p-3">{t(n)}</p>)}</>}
        <h4 className="mt-4 font-semibold">{t("Official sources", "सरकारी स्रोत")}</h4>
        <ul>{r.sources.map((s) => <li key={s.id}><a href={s.url} target="_blank" rel="noreferrer" className="text-primary underline decoration-2 underline-offset-4">{s.title}</a></li>)}</ul>
        <p className="mt-1 text-base text-muted">{t("Last checked", "आख़िरी जाँच")}: {formatDate(r.lastVerified, lang)}</p>
      </Disclosure></div>
    </Card></li>
  );
}

export function OwedStep() {
  const { lang, t } = useLang();
  const c = useCase();
  const e = useEvaluation(c);
  if (Object.keys(c.facts).length === 0) return <Empty title={t("Nothing to show yet", "अभी दिखाने को कुछ नहीं")}><p>{t("Tell us what happened or add a paper, and your claims will appear here.", "बताएँ क्या हुआ या काग़ज़ जोड़ें, आपके दावे यहाँ दिखेंगे।")}</p><div className="mt-5 flex flex-wrap justify-center gap-3"><ButtonLink href="/case/story">{t("Start", "शुरू करें")}</ButtonLink><ButtonLink href="/case?sample=meera" prefetch={false} variant="secondary">{t("See a sample", "नमूना देखें")}</ButtonLink></div></Empty>;
  const by = (s: string) => e.results.filter((r) => r.status === s).sort(planOrder);
  const ready = by("eligible"), possible = by("possible"), no = by("not_eligible");
  const counted = ready.filter((r) => !r.informational);
  const shares = counted.filter((r) => r.amount.value).sort((a, b) => b.amount.value! - a.amount.value!); // the same claims the list below spells out
  const credits = c.docs.flatMap((d) => d.parsed.extras.credits ?? []);
  const income = incomeFromCredits(credits);
  const spoken = `${t("You can claim", "आप माँग सकते हैं")} ${rupees(e.confirmedTotal)}. ${counted.map((r) => `${t(r.short)}: ${r.amount.value ? rupees(r.amount.value) : t(r.amount.label)}.`).join(" ")}`;
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0">
        <PageTitle title={ready.length ? t("What your family can claim", "आपका परिवार क्या माँग सकता है") : t("No claim is ready yet", "अभी कोई दावा तैयार नहीं")} />
        <Card deep className="mb-8">
          <p className="text-lg">{counted.length ? t(`${counted.length} claims look ready`, `${counted.length} दावे तैयार दिखते हैं`) : t("Answer a few more questions to find out.", "जानने के लिए कुछ और सवालों के जवाब दें।")}</p>
          <p data-testid="total" className="figure my-2 text-[clamp(2.75rem,9vw,5.5rem)] text-on-deep">{rupees(e.confirmedTotal)}</p>
          {shares.length > 1 && <div aria-hidden className="mb-4 mt-5"><div data-testid="shares" className="flex gap-1">{shares.map((r) => <span key={r.id} style={{ flexGrow: r.amount.value! }} className="h-5 min-w-0 basis-0 rounded-[4px] bg-on-deep/90" />)}</div><ul className="mt-3 hidden flex-wrap gap-x-6 gap-y-1 text-base sm:flex">{shares.map((r) => <li key={r.id}><strong>{rupees(r.amount.value!)}</strong> {t(r.short)}</li>)}</ul></div>}
          {e.possibleTotal > 0 && <p className="mt-1">{t(`Up to ${rupees(e.possibleTotal)} more to check`, `${rupees(e.possibleTotal)} तक और जाँचना है`)}</p>}
          <p className="mt-2 text-on-deep/80">{t("The office handling each claim makes the final decision.", "हर दावे पर अंतिम फ़ैसला उसका कार्यालय करता है।")}</p>
          <div className="mt-4 flex flex-wrap gap-3">{ready.length > 0 && <ButtonLink variant="paper" href="/case/plan">{t("Make my plan", "मेरी योजना बनाएँ")}</ButtonLink>}<ReadAloud text={spoken} />{possible.length > 0 && <ButtonLink variant="secondary" small href="/case/check">{t("Answer more questions", "और सवालों के जवाब दें")}</ButtonLink>}</div>
        </Card>
        {ready.length > 0 && <section className="mb-10"><h2 className="mb-3 text-2xl">{t("Ready to claim", "दावे के लिए तैयार")}</h2><ul className="space-y-4">{ready.map((r) => <ClaimCard key={r.id} r={r} />)}</ul></section>}
        {possible.length > 0 && <section className="mb-10"><h2 className="mb-3 text-2xl">{t("Check these first", "इन्हें पहले जाँचें")}</h2><ul className="space-y-4">{possible.map((r) => <ClaimCard key={r.id} r={r} />)}</ul></section>}
        {no.length > 0 && <details className="mb-10"><summary className="min-h-11 py-2 text-xl font-semibold">{t(`Not for this case (${no.length})`, `इस मामले में लागू नहीं (${no.length})`)}</summary><ul className="mt-3 space-y-4">{no.map((r) => <ClaimCard key={r.id} r={r} />)}</ul></details>}
        {income.months.length >= 2 && <Card className="mb-8"><h2 className="text-2xl">{t("Income proof from the passbook", "पासबुक से आय का सबूत")}</h2><p className="mt-1 text-muted">{t("Regular money coming in can prove income when there is no salary slip.", "वेतन पर्ची न हो तो नियमित जमा राशि से आय साबित हो सकती है।")}</p>
          <dl className="mt-3 divide-y divide-line">{income.months.map((m) => <div key={m.month} className="flex justify-between py-2"><dt>{new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m.month}-01T00:00:00Z`))}</dt><dd className="tabular-nums">{rupees(m.amount)}</dd></div>)}<div className="flex justify-between py-2 font-semibold"><dt>{t("Monthly average", "मासिक औसत")}</dt><dd className="tabular-nums">{rupees(income.average)}</dd></div></dl>
          {c.facts.monthlyIncome !== income.average && <Button variant="secondary" small className="mt-2" onClick={() => setCase((x) => setFact(x, "monthlyIncome", income.average, { source: "answer", confirmed: true }))}>{t("Use this as the monthly income", "इसे मासिक आय मानें")}</Button>}</Card>}
        {c.facts.incidentType === "death" && c.facts.vehicleIdentified !== false && <Card><h2 className="text-2xl">{t("What could the Tribunal award?", "न्यायाधिकरण कितना दे सकता है?")}</h2><p className="mb-5 mt-1 text-muted">{t("A claim that proves the other driver's fault can be much higher than the fixed amount.", "दूसरे चालक की ग़लती साबित करने वाला दावा तय राशि से काफ़ी ज़्यादा हो सकता है।")}</p><Compensation key={c.facts.monthlyIncome} age={c.facts.victimAge} income={c.facts.monthlyIncome} today={caseToday(c)} /></Card>}
      </div>
      <aside className="lg:sticky lg:top-24 lg:self-start"><Card className="flex max-h-[36rem] flex-col"><h2 className="mb-3 text-xl">{t("Ask about your case", "अपने मामले के बारे में पूछें")}</h2><AskBox suggestions={[t("What should I do first?", "पहले क्या करूँ?"), t("Which papers do I need for PMSBY?", "PMSBY के लिए कौन से काग़ज़ चाहिए?"), t("When is the Tribunal deadline?", "न्यायाधिकरण की आख़िरी तारीख कब है?")]} /></Card></aside>
    </div>
  );
}
