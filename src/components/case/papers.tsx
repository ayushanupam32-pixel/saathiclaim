"use client";
import { Camera, CheckCircle2, Circle, LoaderCircle, ShieldAlert, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { useLang } from "@/i18n";
import { removeDoc } from "@/lib/case/facts-merge";
import { addPapers, type Stage } from "@/lib/case/pipeline";
import { SAMPLES } from "@/lib/case/samples";
import { setCase, useCase } from "@/lib/case/store";
import type { CaseDoc } from "@/lib/case/types";
import { Badge, Button, ButtonLink, Card, Notice, PageTitle } from "../ui";
import { imageOf, KIND, PaperViewer } from "./paper-viewer";

const STAGES: [Stage, string, string][] = [["read", "Read the photo on this device", "इसी फ़ोन पर फ़ोटो पढ़ना"], ["mask", "Hide names and ID numbers", "नाम और पहचान संख्या छिपाना"], ["guard", "Check for hidden instructions", "छिपे आदेश जाँचना"], ["understand", "Find the facts", "तथ्य ढूँढना"], ["match", "Match them to the rules", "नियमों से मिलाना"]];

export function PapersStep() {
  const { t } = useLang();
  const c = useCase();
  const input = useRef<HTMLInputElement>(null);
  const [at, setAt] = useState<{ stage: Stage; paper: number; share: number; total: number } | null>(null);
  const [failed, setFailed] = useState<string[]>([]);
  const [view, setView] = useState<CaseDoc | null>(null);
  const sample = SAMPLES.find((s) => s.id === c.sampleId);
  const waiting = sample?.papers.filter((p) => !c.docs.some((d) => d.name === p.file)) ?? [];

  const run = async (files: { name: string; src: Blob | string }[]) => {
    setFailed([]); setAt({ stage: "read", paper: 0, share: 0, total: files.length });
    const r = await addPapers(files, (stage, paper, share) => setAt({ stage, paper, share, total: files.length }));
    setFailed(r.failed); setAt(null);
  };
  const choose = (list: FileList | null) => {
    const files = [...(list ?? [])];
    const good = files.filter((f) => f.type.startsWith("image/") && f.size <= 20_000_000).slice(0, 10);
    if (good.length) void run(good.map((f) => ({ name: f.name, src: f }))).then(() => { if (good.length < files.length) setFailed((x) => [...x, ...files.filter((f) => !good.includes(f)).map((f) => f.name)]); });
    else if (files.length) setFailed(files.map((f) => f.name));
    if (input.current) input.current.value = "";
  };
  const stageIndex = at ? STAGES.findIndex(([s]) => s === at.stage) : -1;
  return (
    <div className="max-w-3xl">
      <PageTitle title={t("Add the papers you have", "आपके पास जो काग़ज़ हैं, जोड़ें")}>{t("Take a photo of any FIR, insurance policy, bank passbook, hospital paper or salary slip. You don't need all of them.", "FIR, बीमा पॉलिसी, बैंक पासबुक, अस्पताल का काग़ज़ या वेतन पर्ची की फ़ोटो लें। सब होना ज़रूरी नहीं।")}</PageTitle>
      <div className="space-y-6">
        {at ? (
          <Card aria-live="polite">
            <h2 className="text-xl">{t(`Paper ${at.paper + 1} of ${at.total}`, `काग़ज़ ${at.paper + 1}, कुल ${at.total}`)}</h2>
            <ol className="mt-3 space-y-2">{STAGES.map(([id, en, hi], i) => <li key={id} className={i > stageIndex ? "flex gap-3 text-muted" : "flex gap-3"}>{i < stageIndex ? <CheckCircle2 className="text-primary" aria-hidden /> : i === stageIndex ? <LoaderCircle className="animate-spin text-primary" aria-hidden /> : <Circle aria-hidden />}{t(en, hi)}{id === "read" && i === stageIndex && <span className="tabular-nums text-muted">{Math.round(at.share * 100)}%</span>}</li>)}</ol>
          </Card>
        ) : waiting.length > 0 ? (
          <Card>
            <h2 className="text-xl">{t("The papers in this sample", "इस नमूने के काग़ज़")}</h2>
            <ul className="my-4 grid grid-cols-3 gap-3">{waiting.map((p) => <li key={p.file}><img src={`/samples/${p.file}`} alt={p.title} className="aspect-[4/5] w-full rounded-control border border-line object-cover object-top" /></li>)}</ul>
            <Button onClick={() => run(waiting.map((p) => ({ name: p.file, src: `/samples/${p.file}` })))}>{t("Read these papers", "ये काग़ज़ पढ़ें")}</Button>
          </Card>
        ) : (
          <Card className="border-dashed text-center" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); choose(e.dataTransfer.files); }}>
            <Camera size={36} className="mx-auto text-primary" aria-hidden />
            <input ref={input} id="photos" type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-label={t("Choose photos", "फ़ोटो चुनें")} onChange={(e) => choose(e.target.files)} />
            <Button className="mt-3" onClick={() => input.current?.click()}>{c.docs.length ? t("Add more photos", "और फ़ोटो जोड़ें") : t("Take or choose photos", "फ़ोटो लें या चुनें")}</Button>
            <p className="mt-3 text-muted">{t("Photos are read on this device and are never uploaded.", "फ़ोटो इसी फ़ोन पर पढ़ी जाती हैं, कभी अपलोड नहीं होतीं।")}</p>
          </Card>
        )}
        {failed.length > 0 && <Notice tone="danger" role="alert" title={t("We couldn't read these", "इन्हें पढ़ नहीं पाए")}><p>{failed.join(", ")}</p><p>{t("Use a clear photo (JPG or PNG, under 20 MB), in good light, with the whole page flat. For a PDF, take a screenshot of the page.", "साफ़ फ़ोटो लें (JPG या PNG, 20 MB से कम), अच्छी रोशनी में, पूरा पन्ना सीधा रखकर। PDF हो तो पन्ने का स्क्रीनशॉट लें।")}</p></Notice>}
        {c.docs.length > 0 && <ul className="space-y-3">{c.docs.map((d) => {
          const hidden = Object.values(d.hidden).reduce((a, b) => a + b, 0);
          const src = imageOf(d);
          return (
            <li key={d.id}><Card className="flex gap-4 p-4 sm:p-4">
              {src && <img src={src} alt="" className="h-24 w-20 shrink-0 rounded-control border border-line object-cover object-top" />}
              <div className="min-w-0 flex-1">
                <h3 className="text-lg">{t(...KIND[d.parsed.kind])}</h3>
                <div className="mt-1 flex flex-wrap gap-2"><Badge tone="ok">{t(`${d.parsed.found.length} facts found`, `${d.parsed.found.length} तथ्य मिले`)}</Badge>{hidden > 0 && <Badge>{t(`${hidden} personal details hidden`, `${hidden} निजी जानकारी छिपाई`)}</Badge>}{d.confidence < 65 && <Badge tone="warn">{t("Blurry, check carefully", "धुंधला, ध्यान से जाँचें")}</Badge>}</div>
                {d.findings.length > 0 && <div className="mt-2 rounded-control bg-warn-soft p-3 text-warn"><p className="flex items-center gap-2 font-semibold"><ShieldAlert size={20} aria-hidden />{t("This paper tried to give the computer orders. We ignored them.", "इस काग़ज़ ने कंप्यूटर को आदेश देने की कोशिश की। हमने नहीं माने।")}</p>{d.findings.map((f) => <p key={f.line} className="mt-1 line-through">{f.text}</p>)}</div>}
                <div className="mt-1 flex gap-1"><Button variant="quiet" small onClick={() => setView(d)}>{t("View", "देखें")}</Button><Button variant="quiet" small onClick={() => setCase((x) => removeDoc(x, d.id))}><Trash2 size={18} aria-hidden />{t("Remove", "हटाएँ")}</Button></div>
              </div></Card></li>);
        })}</ul>}
        {!at && <ButtonLink href="/case/check" variant={c.docs.length ? "primary" : "secondary"}>{c.docs.length ? t("Next: check the facts", "आगे: तथ्य जाँचें") : t("Continue without papers", "बिना काग़ज़ आगे बढ़ें")}</ButtonLink>}
      </div>
      {view && <PaperViewer doc={view} onClose={() => setView(null)} />}
    </div>
  );
}
