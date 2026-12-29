"use client";
import { Mic, Square, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/i18n";
import { useReady } from "@/lib/case/store";
import { Button } from ".";

type Recognizer = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };
const engine = () => (window as unknown as Record<string, (new () => Recognizer) | undefined>).SpeechRecognition ?? (window as unknown as Record<string, (new () => Recognizer) | undefined>).webkitSpeechRecognition;

/** Speech to text. Hidden where the browser doesn't support it. */
export function VoiceButton({ onText, showNotice = true }: { onText: (s: string) => void; showNotice?: boolean }) {
  const { lang, t } = useLang();
  const ready = useReady();
  const [on, setOn] = useState(false);
  const [error, setError] = useState("");
  const rec = useRef<Recognizer | null>(null);
  useEffect(() => () => rec.current?.stop(), []);
  if (!ready || !engine()) return null;
  const toggle = () => {
    if (on) return rec.current?.stop();
    const r = new (engine()!)();
    r.lang = lang === "hi" ? "hi-IN" : "en-IN"; r.interimResults = false; r.continuous = true;
    r.onresult = (e) => onText(e.results[e.results.length - 1][0].transcript.trim());
    r.onend = () => setOn(false);
    r.onerror = (e) => { setOn(false); setError(e.error === "not-allowed" ? t("Allow the microphone in your browser to speak.", "बोलने के लिए ब्राउज़र में माइक की अनुमति दें।") : t("We couldn't hear that. Try again or type.", "सुनाई नहीं दिया। फिर कोशिश करें या लिखें।")); };
    rec.current = r; setError(""); r.start(); setOn(true);
  };
  return (
    <div>
      <Button variant="secondary" small onClick={toggle} aria-pressed={on}>{on ? <Square size={18} aria-hidden /> : <Mic size={18} aria-hidden />}{on ? t("Stop", "रोकें") : t("Speak", "बोलें")}</Button>
      {showNotice && <p className="mt-1 text-base text-muted">{t("Some browsers send your voice to their own servers to turn it into text.", "कुछ ब्राउज़र आवाज़ को लिखने के लिए अपने सर्वर पर भेजते हैं।")}</p>}
      {error && <p role="alert" className="mt-1 text-danger">{error}</p>}
    </div>
  );
}

export function ReadAloud({ text }: { text: string }) {
  const { lang, t } = useLang();
  const ready = useReady();
  const [on, setOn] = useState(false);
  useEffect(() => () => { if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); }, []);
  if (!ready || !("speechSynthesis" in window)) return null;
  const toggle = () => {
    speechSynthesis.cancel();
    if (on) return setOn(false);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "hi" ? "hi-IN" : "en-IN"; u.rate = 0.9; u.onend = u.onerror = () => setOn(false);
    speechSynthesis.speak(u); setOn(true);
  };
  return <Button variant="secondary" small onClick={toggle} aria-pressed={on}>{on ? <Square size={18} aria-hidden /> : <Volume2 size={18} aria-hidden />}{on ? t("Stop", "रोकें") : t("Read aloud", "पढ़कर सुनाएँ")}</Button>;
}
