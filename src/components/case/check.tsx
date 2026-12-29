"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLang } from "@/i18n";
import { clearFact, refreshCombined, setFact } from "@/lib/case/facts-merge";
import { SAMPLES } from "@/lib/case/samples";
import { caseToday, logged, setCase, useCase, useEvaluation } from "@/lib/case/store";
import type { CaseDoc } from "@/lib/case/types";
import { rupees } from "@/lib/money";
import { FACT_META, questionQueue, RULE_BY_ID, type FactKey } from "@/lib/rules";
import { Badge, Button, ButtonLink, Card, Disclosure, PageTitle } from "../ui";
import { FactInput, showFact } from "./fact-value";
import { PaperViewer } from "./paper-viewer";

const answer = (k: FactKey, v: unknown, source: "answer" | "edited") =>
  setCase((c) => logged(refreshCombined(setFact(c, k, v, { source, confirmed: true })), "fact_set", k));

export function CheckStep() {
  const { lang, t } = useLang();
  const c = useCase();
  const e = useEvaluation(c);
  const router = useRouter();
  const [editing, setEditing] = useState<FactKey | null>(null);
  const [all, setAll] = useState(false);
  const [view, setView] = useState<{ doc: CaseDoc; line?: number } | null>(null);
  const keys = (Object.keys(FACT_META) as FactKey[]).filter((k) => c.facts[k] !== undefined);
  const queue = questionQueue(e, c.facts, c.skipped);
  const q = queue[0];
  const shown = all ? keys : keys.slice(0, 6);
  const sample = SAMPLES.find((s) => s.id === c.sampleId);
  const unanswered = sample ? (Object.entries(sample.answers) as [FactKey, unknown][]).filter(([k]) => c.facts[k] === undefined) : [];
  const finish = () => {
    setCase((x) => logged({ ...x, confirmed: true, meta: Object.fromEntries(Object.entries(x.meta).map(([k, m]) => [k, { ...m, confirmed: true }])) }, "facts_confirmed"));
    router.push("/case/owed");
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
      <div className="min-w-0">
        <PageTitle title={t("Check what we found", "जो मिला उसे जाँचें")}>{t("Fix anything that's wrong. These facts decide what you can claim.", "जो ग़लत हो उसे ठीक करें। इन्हीं से तय होता है कि आप क्या माँग सकते हैं।")}</PageTitle>
        {q && (
          <Card key={q.fact} className="mb-6 border-primary" aria-live="polite">
            <p className="text-base text-muted">{t(queue.length === 1 ? "Last question" : `${queue.length} questions left`, `${queue.length} सवाल बाक़ी`)}</p>
            <h2 className="mb-1 mt-1 text-2xl">{t(FACT_META[q.fact].question)}</h2>
            <p className="mb-4 text-muted">{t("Helps with", "इसमें काम आएगा")}: {q.unlocks.slice(0, 3).map((id) => t(RULE_BY_ID[id].short)).join(", ")}{q.unlocks.length > 3 && t(` and ${q.unlocks.length - 3} more`, ` और ${q.unlocks.length - 3}`)}</p>
            <FactInput fact={q.fact} max={caseToday(c)} onSave={(v) => answer(q.fact, v, "answer")} />
            <div className="mt-2 flex flex-wrap gap-2"><Button variant="quiet" small onClick={() => setCase((x) => ({ ...x, skipped: [...x.skipped, q.fact] }))}>{t("I don't know, skip", "पता नहीं, छोड़ें")}</Button>
              {unanswered.length > 0 && <Button variant="quiet" small onClick={() => setCase((x) => refreshCombined(unanswered.reduce((acc, [k, v]) => setFact(acc, k, v, { source: "answer", confirmed: true }), x)))}>{t("Use the sample's answers", "नमूने के जवाब भरें")}</Button>}</div>
          </Card>
        )}
        {keys.length === 0 ? <Card><p>{t("We don't have any facts yet. Answer the question above, or add a photo of a paper.", "अभी कोई तथ्य नहीं है। ऊपर का सवाल भरें, या काग़ज़ की फ़ोटो जोड़ें।")}</p></Card> : (
          <ul className="grid gap-3 sm:grid-cols-2">{shown.map((k) => {
            const m = c.meta[k];
            const doc = c.docs.find((d) => d.id === m?.docId);
            return (
              <li key={k}><Card className="h-full p-4 sm:p-4" data-fact={k}>
                <p className="text-base text-muted">{t(FACT_META[k].label)}</p>
                {editing === k ? <div className="mt-2 space-y-2"><FactInput fact={k} value={c.facts[k]} max={caseToday(c)} onSave={(v) => { answer(k, v, "edited"); setEditing(null); }} /><div className="flex gap-1"><Button variant="quiet" small onClick={() => setEditing(null)}>{t("Cancel", "रद्द करें")}</Button><Button variant="quiet" small onClick={() => { setCase((x) => refreshCombined(clearFact(x, k))); setEditing(null); }}>{t("Remove this fact", "यह तथ्य हटाएँ")}</Button></div></div> : <>
                  <p className="text-xl font-semibold">{showFact(k, c.facts[k], lang)}</p>
                  {m?.quote && <blockquote className="mt-1.5 font-print text-[0.9375rem] leading-relaxed text-ink"><span className="bg-mark/30 box-decoration-clone px-1.5 py-0.5">{m.quote}</span></blockquote>}
                  {m?.conflict && <p className="mt-2 rounded-control bg-warn-soft px-3 py-2 text-base text-warn">{t("Another paper says", "दूसरे काग़ज़ में है")}: {showFact(k, m.conflict.value, lang)}</p>}
                  {(m?.source === "answer" || m?.source === "edited") && <Badge tone="ok">{t("You told us", "आपने बताया")}</Badge>}
                  {m?.source === "shared" && <Badge>{t("From the shared link", "साझा लिंक से")}</Badge>}
                  <div className="mt-1 flex flex-wrap"><Button variant="quiet" small className="-ml-3" onClick={() => setEditing(k)}>{t("Fix", "ठीक करें")}<span className="sr-only"> {t(FACT_META[k].label)}</span></Button>{doc && <Button variant="quiet" small onClick={() => setView({ doc, line: m?.line })}>{t("See it on the paper", "काग़ज़ पर देखें")}</Button>}</div></>}
              </Card></li>);
          })}</ul>)}
        {keys.length > 6 && <Button variant="quiet" className="mt-2" onClick={() => setAll(!all)}>{all ? t("Show fewer", "कम दिखाएँ") : t(`Show all ${keys.length} facts`, `सभी ${keys.length} तथ्य दिखाएँ`)}</Button>}
        {c.aiSaw && <div className="mt-6"><Disclosure title={t("See exactly what left this device", "देखें कि इस फ़ोन से क्या बाहर गया")}><p className="mb-2 text-muted">{t("Only this text was sent to our server. Names and numbers were hidden first, and it isn't stored.", "केवल यही लेख हमारे सर्वर पर गया। नाम और संख्याएँ पहले छिपाई गईं, और इसे रखा नहीं जाता।")}</p><pre data-testid="ai-saw" className="max-h-80 overflow-auto whitespace-pre-wrap rounded-control bg-surface p-4 font-sans text-base">{c.aiSaw}</pre></Disclosure></div>}
      </div>
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <Card>
          <p className="text-muted">{t("Ready to claim", "दावे के लिए तैयार")}</p>
          <p data-testid="total" className="text-3xl font-semibold tabular-nums text-trust">{rupees(e.confirmedTotal)}</p>
          {e.possibleTotal > 0 && <p className="mt-1 text-muted">{t(`Up to ${rupees(e.possibleTotal)} more if your answers fit`, `जवाब मेल खाएँ तो ${rupees(e.possibleTotal)} तक और`)}</p>}
          {keys.length ? <Button className="mt-4 w-full" onClick={finish}>{t("These are right", "ये सही हैं")}</Button> : <ButtonLink href="/case/papers" variant="secondary" className="mt-4 w-full">{t("Add papers", "काग़ज़ जोड़ें")}</ButtonLink>}
        </Card>
      </aside>
      {view && <PaperViewer {...view} onClose={() => setView(null)} />}
    </div>
  );
}
