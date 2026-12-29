"use client";
import { CalendarPlus, Download, MessageCircle, Printer, QrCode } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLang } from "@/i18n";
import { googleUrl, toIcs, type CalEvent } from "@/lib/case/calendar";
import { shareUrl, sha256 } from "@/lib/case/share";
import { caseToday, patchCase, useCase, useEvaluation } from "@/lib/case/store";
import { addDays, formatDate } from "@/lib/dates";
import { rupees } from "@/lib/money";
import type { Case } from "@/lib/case/types";
import { DOCS, type RuleId, type RuleResult } from "@/lib/rules";
import { Button, ButtonLink, Card, Check, Dialog, Disclosure, Empty, Notice, PageTitle } from "../ui";
import { LetterCard, letterText, useDraft } from "./letters";
import { DeadlineBadge } from "./owed";

export function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Share({ onClose }: { onClose: () => void }) {
  const { t } = useLang();
  const c = useCase();
  const [img, setImg] = useState("");
  const [copied, setCopied] = useState(false);
  const url = shareUrl(location.origin, c.facts);
  useEffect(() => { let on = true; import("qrcode").then((q) => q.toDataURL(url, { width: 560, margin: 2, errorCorrectionLevel: "L" })).then((d) => on && setImg(d)); return () => { on = false; }; }, [url]);
  return (
    <Dialog title={t("Open this case on another phone", "यह मामला दूसरे फ़ोन पर खोलें")} onClose={onClose}>
      <p>{t("Scan this code. It carries the facts only: no names, photos, story or letters. Anyone with the code can see those facts, so share it only with someone you trust.", "यह कोड स्कैन करें। इसमें केवल तथ्य हैं: नाम, फ़ोटो, कहानी या पत्र नहीं। जिसके पास कोड होगा वह तथ्य देख सकेगा, इसलिए केवल भरोसेमंद को दें।")}</p>
      {img && <img src={img} alt={t("QR code for this case", "इस मामले का QR कोड")} className="mx-auto my-4 w-64" />}
      <Button variant="secondary" onClick={() => navigator.clipboard.writeText(url).then(() => setCopied(true), () => {})}>{copied ? t("Link copied", "लिंक कॉपी हो गया") : t("Copy the link", "लिंक कॉपी करें")}</Button>
    </Dialog>
  );
}

export function PlanStep() {
  const { lang, t } = useLang();
  const c = useCase();
  const e = useEvaluation(c);
  const { draft, busy, error } = useDraft();
  const [all, setAll] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [prints, setPrints] = useState<{ id: string; hash: string }[]>([]);
  const today = caseToday(c);
  const claims = e.plan.claims.map((id) => e.results.find((r) => r.id === id) as RuleResult);
  if (!claims.length) return <Empty title={t("Your plan starts with a claim", "योजना दावे से शुरू होती है")}><p>{t("Once a claim is ready, the steps, letters and paper list appear here.", "कोई दावा तैयार होते ही चरण, पत्र और काग़ज़ों की सूची यहाँ दिखेगी।")}</p><ButtonLink href="/case/check" className="mt-5">{t("Answer questions", "सवालों के जवाब दें")}</ButtonLink></Empty>;

  const event = (r: RuleResult): CalEvent => ({ id: r.id, date: r.deadline.date && r.deadline.daysLeft! >= 0 ? r.deadline.date : addDays(today, 3), title: `${r.deadline.date ? t("Last date", "आख़िरी तारीख") : t("Submit", "जमा करें")}: ${t(r.short)}`, details: `${t(r.office)}. ${t(r.deadline.label)}` });
  const approved = Object.entries(c.letters).filter(([k, l]) => l.approved && !k.includes(":"));
  const drafted = claims.filter((r) => c.letters[r.id]);
  const writeAll = async () => { setAll(true); for (const r of claims) if (!c.letters[r.id] && !(await draft(c, r.id))) break; setAll(false); };
  const print = () => {
    document.body.classList.add("printing-letters");
    addEventListener("afterprint", () => document.body.classList.remove("printing-letters"), { once: true });
    window.print();
  };
  const summary = [t("Our claim plan", "हमारी दावा योजना"), ...claims.map((r, i) => `${i + 1}. ${t(r.short)}${r.amount.value ? `, ${rupees(r.amount.value)}` : ""}${r.deadline.date ? `, ${t("by", "तक")} ${formatDate(r.deadline.date, lang)}` : ""}\n${t(r.office)}`)].join("\n\n");
  const toggle = <K extends "doneSteps" | "haveDocs">(k: K, v: Case[K][number], on: boolean) => patchCase({ [k]: on ? [...c[k], v] : (c[k] as string[]).filter((x) => x !== v) });
  return (
    <>
      <div className="max-w-3xl">
        <PageTitle title={t("Your plan", "आपकी योजना")}>{t("Claims with a last date come first, then the largest.", "जिन दावों की आख़िरी तारीख है वे पहले, फिर सबसे बड़ी राशि।")}</PageTitle>
        <ol className="plan-road space-y-3">{claims.map((r, i) => <li key={r.id}><Card className="p-4 sm:p-5"><div className="flex gap-4"><span className="figure milestone relative z-10 grid h-12 w-10 shrink-0 place-items-center rounded-t-full border border-line pt-3 text-2xl text-ink">{i + 1}</span><div className="min-w-0 flex-1"><h2 className="text-xl">{t(r.short)}</h2><div className="mt-1"><DeadlineBadge r={r} /></div><p className="mt-1">{t("Go to", "यहाँ जाएँ")}: {t(r.office)}</p><p className="text-muted">{t(r.steps[0])}</p><div className="flex flex-wrap items-center gap-x-4"><Check label={t("Done", "हो गया")} checked={c.doneSteps.includes(r.id)} onChange={(ev) => toggle("doneSteps", r.id, ev.target.checked)} /><a href={googleUrl(event(r))} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-2 text-primary underline"><CalendarPlus size={18} aria-hidden />{t("Add to Google Calendar", "Google कैलेंडर में जोड़ें")}</a></div></div></div></Card></li>)}</ol>
        <Button variant="secondary" className="mt-4" onClick={() => download("saathiclaim-dates.ics", toIcs(claims.map(event), today), "text/calendar")}><Download size={18} aria-hidden />{t("Download all dates", "सभी तारीखें डाउनलोड करें")}</Button>

        <section className="mt-12"><h2 className="text-2xl">{t("Letters", "पत्र")}</h2><p className="mb-4 mt-1 text-muted">{t("One for each claim. Read each letter and tick it before you print.", "हर दावे के लिए एक। छापने से पहले हर पत्र पढ़ें और निशान लगाएँ।")}</p>
          {error && <div className="mb-4"><Notice tone="danger" role="alert">{error}</Notice></div>}
          {drafted.length < claims.length && <Button className="mb-4" disabled={all || !!busy} onClick={writeAll}>{all ? t(`Writing ${drafted.length + 1} of ${claims.length}…`, `${claims.length} में से ${drafted.length + 1} लिख रहे हैं…`) : drafted.length ? t("Write the rest", "बाक़ी लिखें") : t(`Write ${claims.length} letters`, `${claims.length} पत्र लिखें`)}</Button>}
          <div className="space-y-4">{drafted.map((r) => <LetterCard key={r.id} ruleId={r.id} busy={busy === r.id} onRedraft={() => void draft(c, r.id)} />)}</div>
          {drafted.length > 0 && <div className="mt-4 space-y-3"><Button disabled={!approved.length} onClick={print}><Printer size={18} aria-hidden />{approved.length ? t(`Print ${approved.length} approved letters`, `${approved.length} मंज़ूर पत्र छापें`) : t("Tick a letter to print it", "छापने के लिए पत्र पर निशान लगाएँ")}</Button>
            {approved.length > 0 && <Disclosure title={t("Prove a letter hasn't been changed", "साबित करें कि पत्र बदला नहीं गया")}><p className="text-muted">{t("A fingerprint is a code made from the exact text. If one letter changes, the code changes.", "फ़िंगरप्रिंट पत्र के लेख से बना कोड है। एक अक्षर भी बदले तो कोड बदल जाता है।")}</p><Button variant="secondary" small className="my-2" onClick={async () => setPrints(await Promise.all(approved.map(async ([id, l]) => ({ id, hash: await sha256(letterText(l, c)) }))))}>{t("Show fingerprints", "फ़िंगरप्रिंट दिखाएँ")}</Button>{prints.map((p) => <p key={p.id} className="break-all text-base"><strong>{t(e.results.find((r) => r.id === p.id)!.short)}</strong> <code>{p.hash}</code></p>)}</Disclosure>}</div>}
        </section>

        <section className="mt-12"><h2 className="text-2xl">{t("Papers to collect", "जुटाने वाले काग़ज़")}</h2><p className="mb-3 mt-1 text-muted">{t("The number of copies includes one for you to keep.", "प्रतियों में एक आपके पास रखने की भी शामिल है।")}</p>
          <Card className="divide-y divide-line py-2">{e.plan.documents.map((d) => <Check key={d.doc} checked={c.haveDocs.includes(d.doc)} onChange={(ev) => toggle("haveDocs", d.doc, ev.target.checked)} label={<><strong className="font-semibold">{t(DOCS[d.doc].name)}</strong>, {t(`${d.copies} copies`, `${d.copies} प्रतियाँ`)}</>} sub={`${t(DOCS[d.doc].where)}. ${t("For", "इसके लिए")}: ${d.neededBy.map((id: RuleId) => t(e.results.find((r) => r.id === id)!.short)).join(", ")}`} />)}</Card></section>

        <section className="mt-12"><h2 className="mb-3 text-2xl">{t("Share with family", "परिवार के साथ साझा करें")}</h2><div className="flex flex-wrap gap-3"><a href={`https://wa.me/?text=${encodeURIComponent(summary)}`} target="_blank" rel="noreferrer" className="inline-flex min-h-13 items-center gap-2 rounded-full border-2 border-field bg-surface px-5 font-semibold transition-colors hover:border-ink hover:bg-soft"><MessageCircle size={18} aria-hidden />{t("Send plan on WhatsApp", "योजना WhatsApp पर भेजें")}</a><Button variant="secondary" onClick={() => setSharing(true)}><QrCode size={18} aria-hidden />{t("Open on another phone", "दूसरे फ़ोन पर खोलें")}</Button></div></section>
        <ButtonLink href="/case/track" className="mt-10">{t("Next: track your claims", "आगे: दावों पर नज़र रखें")}</ButtonLink>
      </div>
      {sharing && <Share onClose={() => setSharing(false)} />}
      <PrintArea keys={approved.map(([k]) => k)} />
    </>
  );
}

/** Rendered at the end of <main> so the print styles can hide everything else. */
function PrintArea({ keys }: { keys: string[] }) {
  const c = useCase();
  const main = typeof document === "undefined" ? null : document.getElementById("main");
  if (!main || !keys.length) return null;
  return createPortal(<div className="print-area">{keys.map((k) => <pre key={k} className="letter-page whitespace-pre-wrap font-sans">{letterText(c.letters[k], c)}</pre>)}</div>, main);
}
