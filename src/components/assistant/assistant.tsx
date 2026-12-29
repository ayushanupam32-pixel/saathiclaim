"use client";
import { MessageCircle, Send, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/i18n";
import { ApiError, api } from "@/lib/case/api";
import { caseToday, useCase } from "@/lib/case/store";
import { maskText } from "@/lib/documents/mask";
import type { RuleId, Source } from "@/lib/rules";
import { Button, cx } from "../ui";
import { VoiceButton } from "../ui/speech";

type Msg = { me: boolean; text: string; sources?: Source[]; crisis?: boolean; failed?: boolean };

/** The question box used by the floating helper and on the results page. */
export function AskBox({ ruleId, suggestions, compact }: { ruleId?: RuleId; suggestions: string[]; compact?: boolean }) {
  const { lang, t } = useLang();
  const c = useCase();
  const [text, setText] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (msgs.length) end.current?.scrollIntoView({ block: "nearest" }); }, [msgs]);

  const send = async (q: string) => {
    if (busy || q.trim().length < 2) return;
    setText(""); setBusy(true); setMsgs((m) => [...m, { me: true, text: q }]);
    try {
      const r = await api.ask({ question: maskText(q, [c.personName, c.claimantName]).text.slice(0, 600), facts: c.facts, today: caseToday(c), lang, ruleId });
      setMsgs((m) => [...m, { me: false, text: r.answer, sources: r.sources, crisis: r.crisis }]);
    } catch (e) {
      const wait = e instanceof ApiError && e.status === 429;
      setMsgs((m) => [...m, { me: false, failed: true, text: wait ? t("Too many questions at once. Wait a minute and ask again.", "एक साथ बहुत सवाल। एक मिनट रुककर फिर पूछें।") : t("We couldn't get an answer. Check your connection and ask again.", "जवाब नहीं मिला। इंटरनेट जाँचें और फिर पूछें।") }]);
    } finally { setBusy(false); input.current?.focus({ preventScroll: true }); }
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div aria-live="polite" className={cx("space-y-3 overflow-y-auto", compact && "flex-1")}>
        {msgs.length === 0 && <div className="flex flex-wrap gap-2">{suggestions.map((s) => <Button key={s} variant="secondary" small onClick={() => send(s)}>{s}</Button>)}</div>}
        {msgs.map((m, i) => (
          <div key={i} className={cx("max-w-[90%] rounded-card px-4 py-2.5", m.me ? "ml-auto bg-primary text-on-primary" : m.crisis ? "bg-warn-soft text-warn" : m.failed ? "bg-danger-soft text-danger" : "bg-bg")}>
            <p>{m.text}</p>
            {m.crisis && <a href="tel:14416" className="mt-2 inline-flex min-h-11 items-center font-semibold underline">{t("Call 14416", "14416 पर फ़ोन करें")}</a>}
            {!!m.sources?.length && <ul className="mt-2 border-t border-line pt-2 text-base">{m.sources.map((s) => <li key={s.id}><a href={s.url} target="_blank" rel="noreferrer" className="text-primary underline">{s.title}</a></li>)}</ul>}
          </div>
        ))}
        {busy && <p className="text-muted">{t("Looking at the rules…", "नियम देख रहे हैं…")}</p>}
        <div ref={end} />
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
        <input ref={input} value={text} onChange={(e) => setText(e.target.value)} maxLength={600} aria-label={t("Your question", "आपका सवाल")} placeholder={t("Ask about a claim or paper", "दावे या काग़ज़ के बारे में पूछें")} className="min-h-12 min-w-0 flex-1 rounded-control border border-line bg-surface px-3" />
        <button type="submit" disabled={busy || text.trim().length < 2} aria-label={t("Send", "भेजें")} className="grid size-12 shrink-0 place-items-center rounded-control bg-primary text-on-primary disabled:opacity-50"><Send size={20} aria-hidden /></button>
      </form>
      {compact && <VoiceButton onText={setText} />}
    </div>
  );
}

export function Assistant() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const close = () => { setOpen(false); requestAnimationFrame(() => toggle.current?.focus()); };
  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector("input")?.focus();
    // Listen on the page: focus can leave the panel while an answer is loading.
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <>
      <button ref={toggle} type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-label={t("Ask Mitra", "मित्र से पूछें")} className={cx("fixed bottom-4 right-4 z-40 flex min-h-13 items-center gap-2 rounded-full border-2 border-on-deep bg-deep px-4 font-semibold text-on-deep shadow-lg transition-colors hover:bg-primary sm:px-5", open && "hidden")}><MessageCircle size={20} aria-hidden /><span className="hidden sm:inline">{t("Ask Mitra", "मित्र से पूछें")}</span></button>
      {open && (
        <div ref={panel} role="dialog" aria-label={t("Mitra, your helper", "मित्र, आपका सहायक")} className="fixed inset-x-2 bottom-2 z-50 flex h-[min(34rem,85dvh)] flex-col gap-3 rounded-card border border-line bg-surface p-4 shadow-xl sm:left-auto sm:w-96">
          <div className="flex items-start justify-between gap-2"><div><h2 className="text-xl">{t("Mitra", "मित्र")}</h2><p className="text-base text-muted">{t("Answers come from the official rules in this app.", "जवाब इस ऐप के सरकारी नियमों से आते हैं।")}</p></div><button type="button" onClick={close} aria-label={t("Close", "बंद करें")} className="grid size-11 place-items-center rounded-control hover:bg-bg"><X aria-hidden /></button></div>
          <AskBox compact suggestions={[t("What should I do first?", "पहले क्या करूँ?"), t("How do I get a free lawyer?", "मुफ़्त वकील कैसे मिलेगा?"), t("Is my data safe?", "क्या मेरा डेटा सुरक्षित है?")]} />
        </div>
      )}
    </>
  );
}
