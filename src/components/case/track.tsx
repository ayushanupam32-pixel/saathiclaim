"use client";
import { Download, FolderOpen, Lock } from "lucide-react";
import { useRef, useState } from "react";
import { useLang } from "@/i18n";
import { caseToday, logged, parseCase, setCase, useCase, useEvaluation, useReady } from "@/lib/case/store";
import type { Track } from "@/lib/case/types";
import { seal, unseal, vault } from "@/lib/case/vault";
import { addDays, daysBetween, formatDate, isIsoDate } from "@/lib/dates";
import { rupees } from "@/lib/money";
import { RULE_BY_ID, type RuleId, type RuleResult } from "@/lib/rules";
import { Badge, Button, ButtonLink, Card, Disclosure, Empty, Field, Input, Notice, PageTitle, Select } from "../ui";
import { letterKey, LetterCard, letterText, useDraft } from "./letters";
import { download } from "./plan";

const STATUS: [Track["status"], string, string][] = [["not_filed", "Not filed yet", "अभी जमा नहीं"], ["filed", "Filed, waiting", "जमा किया, इंतज़ार"], ["paid", "Paid", "पैसा मिला"], ["rejected", "Rejected", "नामंज़ूर"]];
const blank: Track = { status: "not_filed", level: 0 };
const dueOf = (id: RuleId, tr: Track, today: string) => addDays(tr.filedDate ?? today, RULE_BY_ID[id].clock.days);

/** Bars run from the filing date (or today) to the day an answer is due. */
function Timeline({ claims, today }: { claims: RuleResult[]; today: string }) {
  const { lang, t } = useLang();
  const c = useCase();
  const rows = claims.filter((r) => !["paid", "rejected"].includes(c.tracks[r.id]?.status ?? "")).map((r) => { const tr = c.tracks[r.id] ?? blank; return { r, start: tr.filedDate ?? today, end: dueOf(r.id, tr, today), filed: tr.status === "filed" }; });
  if (!rows.length) return null;
  const min = rows.reduce((a, x) => (x.start < a ? x.start : a), today), max = rows.reduce((a, x) => (x.end > a ? x.end : a), addDays(today, 7));
  const pos = (d: string) => (daysBetween(min, d) / Math.max(1, daysBetween(min, max))) * 100;
  return (
    <Card className="mb-8"><h2 className="text-xl">{t("When to expect an answer", "जवाब कब तक")}</h2><p className="mb-4 text-muted">{t("Claims you haven't filed are shown as if you filed today.", "जो दावे जमा नहीं हुए, उन्हें आज जमा मानकर दिखाया है।")}</p>
      <ul className="space-y-4">{rows.map(({ r, start, end, filed }) => <li key={r.id}><div className="mb-1 flex flex-wrap justify-between gap-x-4"><span>{t(r.short)}</span><span className="text-muted tabular-nums">{end < today ? t("Overdue since", "देरी, तारीख थी") : t("Around", "लगभग")} {formatDate(end, lang)}</span></div><div className="relative h-3 rounded-full bg-bg"><div className={`absolute h-3 rounded-full ${end < today ? "bg-danger" : filed ? "bg-primary" : "border-2 border-primary bg-mark"}`} style={{ left: `${pos(start)}%`, width: `${Math.max(2, pos(end) - pos(start))}%` }} /><div aria-hidden className="absolute -top-1 h-5 w-0.5 bg-ink" style={{ left: `${pos(today)}%` }} /></div></li>)}</ul>
      <p className="mt-3 text-base text-muted">{t("The dark line is today.", "गहरी रेखा आज है।")}</p></Card>
  );
}

function ClaimTrack({ r, today }: { r: RuleResult; today: string }) {
  const { lang, t } = useLang();
  const c = useCase();
  const { draft, busy, error } = useDraft();
  const [bad, setBad] = useState("");
  const from = c.facts.accidentDate; // nobody can file before the accident
  const [copied, setCopied] = useState(false);
  const rule = RULE_BY_ID[r.id];
  const tr = c.tracks[r.id] ?? blank;
  const set = (p: Partial<Track>) => setCase((x) => logged({ ...x, tracks: { ...x.tracks, [r.id]: { ...(x.tracks[r.id] ?? blank), ...p } } }, "track", `${r.id} ${p.status ?? ""}`));
  const due = dueOf(r.id, tr, today);
  const late = tr.status === "filed" && due < today;
  const stuck = late || tr.status === "rejected";
  const level = Math.min(tr.level + 1, rule.escalation.length);
  const step = rule.escalation[level - 1];
  const key = letterKey(r.id, level);
  return (
    <li><Card data-track={r.id}>
      <div className="flex flex-wrap items-start justify-between gap-2"><h2 className="text-xl">{t(r.short)}</h2>{late ? <Badge tone="danger">{t(`${daysBetween(due, today)} days late`, `${daysBetween(due, today)} दिन की देरी`)}</Badge> : tr.status === "paid" ? <Badge tone="ok">{t("Paid", "पैसा मिला")}</Badge> : tr.status === "filed" ? <Badge tone="ok">{t(`Answer due ${formatDate(due, lang)}`, `जवाब ${formatDate(due, lang)} तक`)}</Badge> : null}</div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Field label={t("Status", "स्थिति")}><Select value={tr.status} onChange={(e) => { const status = e.target.value as Track["status"]; set({ status, filedDate: status === "not_filed" ? undefined : tr.filedDate ?? today }); }}>{STATUS.map(([v, en, hi]) => <option key={v} value={v}>{t(en, hi)}</option>)}</Select></Field>
        {tr.status !== "not_filed" && <Field label={t("Date you filed", "जमा करने की तारीख")} error={bad}><Input type="date" min={from} max={today} defaultValue={tr.filedDate} onChange={(e) => { const v = e.target.value; if (isIsoDate(v) && v <= today && (!from || v >= from)) { setBad(""); set({ filedDate: v }); } else setBad(isIsoDate(v) && v <= today ? t("This is before the accident. Check the date.", "यह हादसे से पहले की तारीख है। तारीख जाँचें।") : t("Choose a date up to today.", "आज तक की तारीख चुनें।")); }} /></Field>}
        {tr.status === "paid" && <Field label={t("Amount received (₹)", "मिली राशि (₹)")}><Input inputMode="numeric" defaultValue={tr.paidAmount} onChange={(e) => { const n = Number(e.target.value.replace(/[,₹\s]/g, "")); set({ paidAmount: Number.isFinite(n) && n > 0 ? n : undefined }); }} /></Field>}
      </div>
      {tr.status === "filed" && !late && <p className="mt-3 text-muted">{t(rule.clock.label)}</p>}
      {stuck && step && (
        <div className="mt-4 rounded-control bg-warn-soft p-4 text-ink">
          <h3 className="text-lg">{t(`Next step: write to ${step.office.en}`, `अगला कदम: ${step.office.hi} को लिखें`)}</h3><p>{t(step.how)}</p>
          <p className="mt-1 text-base">{t(`Step ${level} of ${rule.escalation.length}`, `चरण ${level}, कुल ${rule.escalation.length}`)}</p>
          {error && <p role="alert" className="mt-2 text-danger">{error}</p>}
          <div className="mt-3 flex flex-wrap gap-2">{!c.letters[key] && <Button small disabled={!!busy} onClick={() => void draft(c, r.id, level)}>{busy ? t("Writing…", "लिख रहे हैं…") : t("Write a follow-up letter", "अनुस्मारक पत्र लिखें")}</Button>}{level < rule.escalation.length && <Button small variant="secondary" onClick={() => set({ level })}>{t("I did this and it didn't help", "यह किया, फ़ायदा नहीं हुआ")}</Button>}</div>
        </div>)}
      {stuck && c.letters[key] && <div className="mt-4"><LetterCard ruleId={r.id} level={level} busy={busy === key} onRedraft={() => void draft(c, r.id, level)} />{c.letters[key].approved && <Button variant="secondary" small className="mt-2" onClick={() => navigator.clipboard.writeText(letterText(c.letters[key], c)).then(() => setCopied(true), () => {})}>{copied ? t("Copied", "कॉपी हो गया") : t("Copy this letter", "यह पत्र कॉपी करें")}</Button>}</div>}
    </Card></li>
  );
}

/** Locks the case with a passphrase, on this device or in a file. */
export function SaveCase() {
  const { t } = useLang();
  const c = useCase();
  const ready = useReady();
  const file = useRef<HTMLInputElement>(null);
  const [pass, setPass] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [has, setHas] = useState<boolean | null>(null);
  const saved = has ?? (ready && !!vault.read());
  const work = async (fn: () => Promise<string>) => {
    if (pass.length < 8) return setMsg({ ok: false, text: t("Use a passphrase of at least 8 characters.", "कम से कम 8 अक्षर का पासफ़्रेज़ रखें।") });
    setBusy(true); setMsg(null);
    try { setMsg({ ok: true, text: await fn() }); setPass(""); }
    catch (e) { setMsg({ ok: false, text: e instanceof Error && e.message === "passphrase" ? t("That passphrase doesn't open this case.", "इस पासफ़्रेज़ से मामला नहीं खुला।") : e instanceof Error && e.message === "format" ? t("This isn't a SaathiClaim case file.", "यह SaathiClaim की फ़ाइल नहीं है।") : t("That didn't work. Your open case hasn't changed.", "यह नहीं हो पाया। खुला मामला वैसा ही है।") }); }
    finally { setBusy(false); }
  };
  const open = async (text: string) => { const next = parseCase(await unseal(text, pass)); if (!next) throw new Error("format"); setCase(logged(next, "opened_saved")); return t("Your case is open.", "आपका मामला खुल गया।"); };
  return (
    <Card><h2 className="flex items-center gap-2 text-xl"><Lock size={20} aria-hidden />{t("Lock and save this case", "मामले पर ताला लगाकर सहेजें")}</h2>
      <p className="mb-4 mt-1 text-muted">{t("The open case is cleared when you close this tab. Save it with a passphrase to come back later. We can't recover a forgotten passphrase.", "टैब बंद करने पर खुला मामला मिट जाता है। बाद में लौटने के लिए पासफ़्रेज़ से सहेजें। भूला हुआ पासफ़्रेज़ हम वापस नहीं ला सकते।")}</p>
      <form onSubmit={(e) => { e.preventDefault(); void work(async () => { vault.write(await seal(c, pass)); setHas(true); return t("Locked and saved on this device.", "ताला लगाकर इस फ़ोन पर सहेज लिया।"); }); }}>
        <Field label={t("Passphrase", "पासफ़्रेज़")}><Input type="password" autoComplete="off" className="max-w-md" value={pass} onChange={(e) => setPass(e.target.value)} /></Field>
        <div className="mt-3 flex flex-wrap gap-2"><Button type="submit" disabled={busy}>{busy ? t("Working…", "हो रहा है…") : t("Save on this device", "इस फ़ोन पर सहेजें")}</Button>
          {saved && <Button variant="secondary" disabled={busy} onClick={() => work(() => open(vault.read() ?? ""))}><FolderOpen size={18} aria-hidden />{t("Open saved case", "सहेजा मामला खोलें")}</Button>}
          <Button variant="secondary" disabled={busy} onClick={() => work(async () => { download("my-case.saathiclaim", await seal(c, pass), "application/json"); return t("Locked file downloaded.", "ताला लगी फ़ाइल डाउनलोड हुई।"); })}><Download size={18} aria-hidden />{t("Download locked file", "ताला लगी फ़ाइल डाउनलोड करें")}</Button>
          <Button variant="secondary" disabled={busy} onClick={() => (pass.length < 8 ? void work(async () => "") : file.current?.click())}>{t("Open a file", "फ़ाइल खोलें")}</Button>
          <input ref={file} type="file" className="sr-only" tabIndex={-1} aria-label={t("Case file", "मामले की फ़ाइल")} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void work(async () => open(await f.text())); }} /></div>
      </form>
      {msg && <div className="mt-3"><Notice tone={msg.ok ? "ok" : "danger"} role={msg.ok ? "status" : "alert"}>{msg.text}</Notice></div>}
      {saved && <Disclosure title={t("Delete the saved copy", "सहेजी प्रति मिटाएँ")}><p>{t("This removes the locked copy from this device for good. The case open now stays open.", "इससे इस फ़ोन की ताला लगी प्रति हमेशा के लिए मिट जाएगी। खुला मामला खुला रहेगा।")}</p><Button variant="danger" small className="mt-2" onClick={() => { vault.remove(); setHas(false); setMsg({ ok: true, text: t("Saved copy deleted.", "सहेजी प्रति मिटा दी।") }); }}>{t("Delete saved copy", "सहेजी प्रति मिटाएँ")}</Button></Disclosure>}
    </Card>
  );
}

const LOG: Record<string, [string, string]> = { paper_read: ["Paper read on this device", "काग़ज़ इसी फ़ोन पर पढ़ा"], story_read: ["Story read", "कहानी पढ़ी"], papers_understood: ["Masked text checked for facts", "छिपाए लेख में तथ्य ढूँढे"], fact_set: ["You answered or fixed a fact", "आपने तथ्य बताया या सुधारा"], facts_confirmed: ["You confirmed the facts", "आपने तथ्य पक्के किए"], letter_written: ["Letter written", "पत्र लिखा"], letter_approved: ["You approved a letter", "आपने पत्र मंज़ूर किया"], letter_unapproved: ["You removed an approval", "आपने मंज़ूरी हटाई"], track: ["Claim status changed", "दावे की स्थिति बदली"], opened_shared: ["Opened from a shared link", "साझा लिंक से खुला"], opened_saved: ["Opened from a saved copy", "सहेजी प्रति से खुला"] };

export function TrackStep() {
  const { t } = useLang();
  const c = useCase();
  const e = useEvaluation(c);
  const today = caseToday(c);
  const claims = e.plan.claims.map((id) => e.results.find((r) => r.id === id)!);
  const paid = claims.reduce((s, r) => s + (c.tracks[r.id]?.status === "paid" ? c.tracks[r.id]?.paidAmount ?? 0 : 0), 0);
  return (
    <div className="max-w-3xl">
      <PageTitle title={t("Track your claims", "दावों पर नज़र रखें")}>{claims.length > 0 && t("Tell us when you file each claim. If an answer is late, we'll show who to write to next.", "हर दावा जमा करने पर बताएँ। जवाब में देरी हो तो बताएँगे कि आगे किसे लिखें।")}</PageTitle>
      {claims.length ? <>
        {paid > 0 && <p className="mb-4 text-xl">{t("Received so far", "अब तक मिला")}: <strong>{rupees(paid)}</strong></p>}
        <Timeline claims={claims} today={today} /><ul className="mb-10 space-y-4">{claims.map((r) => <ClaimTrack key={r.id} r={r} today={today} />)}</ul></>
        : <div className="mb-10"><Empty title={t("No claims to track yet", "अभी नज़र रखने को कोई दावा नहीं")}><p>{t("Open a saved case below, or find your claims first.", "नीचे सहेजा मामला खोलें, या पहले अपने दावे ढूँढें।")}</p><ButtonLink href="/case/story" className="mt-5">{t("Find my claims", "मेरे दावे ढूँढें")}</ButtonLink></Empty></div>}
      <SaveCase />
      {c.log.length > 0 && <div className="mt-8"><Disclosure title={t("Everything done in this case", "इस मामले में जो-जो हुआ")}><ol className="space-y-1 text-base">{[...c.log].reverse().map((l, i) => <li key={i}><time dateTime={l.at} className="text-muted tabular-nums">{new Date(l.at).toLocaleTimeString()}</time> {t(...(LOG[l.text] ?? [l.text, l.text]))}{l.detail && <span className="text-muted"> ({l.detail})</span>}</li>)}</ol></Disclosure></div>}
    </div>
  );
}
