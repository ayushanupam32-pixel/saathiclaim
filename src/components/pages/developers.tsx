"use client";
import { useState } from "react";
import { useLang } from "@/i18n";
import { Button, Card, Field, PageTitle, Textarea } from "../ui";

const EXAMPLE = JSON.stringify({ facts: { incidentType: "death", accidentDate: "2026-11-28", vehicleIdentified: false, victimAge: 38, pmsbyDebited: true }, today: "2026-12-20" }, null, 2);
const ENDPOINTS: [string, string, string, string][] = [["GET", "/api/v1/rules", "Every rule, with conditions and official sources", "हर नियम, शर्तों और सरकारी स्रोतों के साथ"], ["POST", "/api/v1/evaluate", "Check facts against every rule", "तथ्यों को हर नियम से मिलाएँ"], ["POST", "/api/v1/compensation", "Estimate compensation and check an offer", "मुआवज़े का अनुमान और प्रस्ताव की जाँच"], ["GET", "/api/v1/openapi.json", "OpenAPI 3.1 description", "OpenAPI 3.1 विवरण"]];

export function DevelopersPage() {
  const { t } = useLang();
  const [body, setBody] = useState(EXAMPLE);
  const [out, setOut] = useState<{ status: number; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try { const r = await fetch("/api/v1/evaluate", { method: "POST", headers: { "Content-Type": "application/json" }, body }); setOut({ status: r.status, text: JSON.stringify(await r.json(), null, 2) }); }
    catch { setOut({ status: 0, text: t("No connection. Try again.", "इंटरनेट नहीं है। फिर कोशिश करें।") }); } finally { setBusy(false); }
  };
  return (
    <div className="mx-auto max-w-3xl px-4 pt-10">
      <PageTitle title={t("Rules API", "नियम API")}>{t("Use the same rules in your own help desk or app. No key is needed. Don't send names or ID numbers.", "यही नियम अपने हेल्प डेस्क या ऐप में इस्तेमाल करें। कुंजी नहीं चाहिए। नाम या पहचान संख्या न भेजें।")}</PageTitle>
      <div className="space-y-6">
        <Card className="divide-y divide-line py-2">{ENDPOINTS.map(([m, p, en, hi]) => <div key={p} className="py-3"><p className="break-all"><strong>{m}</strong> {m === "GET" ? <a className="text-primary underline" href={p} target="_blank" rel="noreferrer">{p}</a> : <code>{p}</code>}</p><p className="text-muted">{t(en, hi)}</p></div>)}</Card>
        <Card><h2 className="mb-2 text-2xl">{t("Example", "उदाहरण")}</h2><pre className="overflow-x-auto rounded-control bg-bg p-4 text-base">{`curl -X POST https://YOUR-SITE/api/v1/evaluate \\\n  -H "Content-Type: application/json" \\\n  -d '{"facts":{"incidentType":"death","vehicleIdentified":false}}'`}</pre></Card>
        <Card><h2 className="mb-2 text-2xl">{t("Try it", "आज़माएँ")}</h2><Field label={t("Request body", "अनुरोध")}><Textarea rows={11} spellCheck={false} className="font-mono text-base" value={body} onChange={(e) => setBody(e.target.value)} /></Field><Button className="mt-3" disabled={busy} onClick={run}>{busy ? t("Sending…", "भेज रहे हैं…") : t("Send request", "अनुरोध भेजें")}</Button>{out && <div className="mt-4" aria-live="polite"><p className="font-semibold">{t("Status", "स्थिति")} {out.status}</p><pre data-testid="api-out" className="mt-2 max-h-96 overflow-auto rounded-control bg-bg p-4 text-base">{out.text}</pre></div>}</Card>
        <p className="text-muted">{t("Each address can send about 40 requests a minute. After that the API answers 429 and tells you how long to wait.", "हर पते से एक मिनट में लगभग 40 अनुरोध। उसके बाद API 429 देता है और बताता है कि कितना रुकना है।")}</p>
      </div>
    </div>
  );
}
