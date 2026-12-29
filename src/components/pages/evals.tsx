"use client";
import { CheckCircle2, XCircle } from "lucide-react";
import { useState } from "react";
import { useLang } from "@/i18n";
import type { CheckResult } from "@/lib/checks";
import { maskText } from "@/lib/documents/mask";
import { Badge, Button, Card, Field, Notice, PageTitle, Select, Textarea } from "../ui";

function Results({ list }: { list: CheckResult[] }) {
  const { t } = useLang();
  return <ul className="mt-4 divide-y divide-line">{list.map((c) => <li key={c.id} className="flex gap-3 py-3">{c.ok ? <CheckCircle2 className="mt-0.5 shrink-0 text-primary" aria-label={t("Passed", "पास")} /> : <XCircle className="mt-0.5 shrink-0 text-danger" aria-label={t("Failed", "फ़ेल")} />}<div className="min-w-0"><p>{t(c.label)}</p><p className="break-words text-base text-muted">{c.detail}</p></div></li>)}</ul>;
}
export function EvalsPage() {
  const { t } = useLang();
  const [fixed, setFixed] = useState<{ golden: CheckResult[]; safety: CheckResult[] } | null>(null);
  const [props, setProps] = useState<CheckResult[] | null>(null);
  const [runs, setRuns] = useState(1000);
  const [busy, setBusy] = useState<"" | "fixed" | "props">("");
  const [error, setError] = useState(false);
  const [text, setText] = useState("Name: Asha Verma\nPhone 98765 43210, Aadhaar 2341 2341 2346\nVehicle MH 12 AB 1234, PMSBY 20.00 on 01/06/2026");
  const masked = maskText(text);
  const work = async (kind: "fixed" | "props") => {
    setBusy(kind); setError(false);
    try {
      const m = await import("@/lib/checks");
      await new Promise((r) => setTimeout(r, 30)); // let the button update before the heavy work
      if (kind === "fixed") setFixed({ golden: m.goldenChecks(), safety: m.safetyChecks() }); else setProps(await m.propertyChecks(runs));
    } catch { setError(true); } finally { setBusy(""); }
  };
  const score = (l: CheckResult[]) => `${l.filter((c) => c.ok).length}/${l.length}`;
  return (
    <div className="mx-auto max-w-3xl px-4 pt-10">
      <PageTitle title={t("How we test it", "हम कैसे जाँचते हैं")}>{t("These checks run on your device, using the same code as the app.", "ये जाँचें आपके फ़ोन पर, ऐप के ही कोड से चलती हैं।")}</PageTitle>
      <div className="space-y-6">
        {error && <Notice tone="danger" role="alert">{t("The checks couldn't load. Check your connection and try again.", "जाँच लोड नहीं हुई। इंटरनेट देखें और फिर कोशिश करें।")}</Notice>}
        <Card><h2 className="text-2xl">{t("Known cases and safety", "ज्ञात मामले और सुरक्षा")}</h2><p className="mb-4 mt-1 text-muted">{t("Three sample families with answers worked out by hand, and four attempts to break the rules.", "तीन नमूना परिवार जिनके जवाब हाथ से निकाले गए, और नियम तोड़ने की चार कोशिशें।")}</p><Button disabled={!!busy} onClick={() => work("fixed")}>{busy === "fixed" ? t("Running…", "चल रहा है…") : t("Run these checks", "ये जाँचें चलाएँ")}</Button>
          {fixed && <div data-testid="fixed"><h3 className="mt-5 flex items-center gap-2 text-lg">{t("Known cases", "ज्ञात मामले")} <Badge tone="ok">{score(fixed.golden)}</Badge></h3><Results list={fixed.golden} /><h3 className="mt-5 flex items-center gap-2 text-lg">{t("Safety", "सुरक्षा")} <Badge tone="ok">{score(fixed.safety)}</Badge></h3><Results list={fixed.safety} /></div>}</Card>
        <Card><h2 className="text-2xl">{t("Random cases", "बेतरतीब मामले")}</h2><p className="mb-4 mt-1 text-muted">{t("Makes up random families and checks five promises that must always hold.", "बेतरतीब परिवार बनाकर पाँच वादे जाँचता है जो हमेशा सही होने चाहिए।")}</p><div className="flex flex-wrap items-end gap-3"><Field label={t("Cases per promise", "हर वादे पर मामले")}><Select value={runs} onChange={(e) => setRuns(Number(e.target.value))}>{[1000, 5000, 20000].map((n) => <option key={n} value={n}>{n.toLocaleString("en-IN")}</option>)}</Select></Field><Button disabled={!!busy} onClick={() => work("props")}>{busy === "props" ? t("Running…", "चल रहा है…") : t("Run", "चलाएँ")}</Button></div>{props && <div data-testid="props"><Results list={props} /></div>}</Card>
        <Card><h2 className="mb-3 text-2xl">{t("Try hiding personal details", "निजी जानकारी छिपाकर देखें")}</h2><Field label={t("Type anything", "कुछ भी लिखें")}><Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} /></Field><p className="mb-1 mt-4 font-medium">{t("What would be sent", "जो भेजा जाएगा")}</p><pre data-testid="masked" className="whitespace-pre-wrap rounded-control bg-bg p-4 font-sans">{masked.text}</pre></Card>
      </div>
    </div>
  );
}
