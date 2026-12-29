"use client";
import { Logo } from "./logo";
import { Menu, Phone, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { setLang, useLang } from "@/i18n";
import { emptyCase } from "@/lib/case/types";
import { resetCase, useCase } from "@/lib/case/store";
import { Button, cx, Dialog } from "./ui";

export const HELPLINES = [
  { n: "15100", en: "Free lawyer (NALSA)", hi: "मुफ़्त वकील (NALSA)" },
  { n: "14416", en: "Someone to talk to (Tele-MANAS)", hi: "मन की बात (Tele-MANAS)" },
  { n: "112", en: "Emergency", hi: "आपातकाल" },
];
const LINKS = [
  { href: "/case/story", en: "Start your case", hi: "अपना मामला शुरू करें" },
  { href: "/offer", en: "Check an offer", hi: "प्रस्ताव जाँचें" },
  { href: "/rules", en: "Rules and sources", hi: "नियम और स्रोत" },
];

/** The logo: a sheet of paper with one line highlighted. */

export function Header() {
  const { lang, t } = useLang();
  const path = usePathname();
  const router = useRouter();
  const c = useCase();
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const home = path === "/";
  const used = JSON.stringify(c) !== JSON.stringify(emptyCase());
  const links = LINKS.map((l) => <Link key={l.href} href={l.href} onClick={() => setOpen(false)} aria-current={path === l.href ? "page" : undefined} className={cx("flex min-h-11 items-center px-3", path === l.href && "font-semibold")}><span className="pen" aria-current={path === l.href ? "true" : undefined}>{t(l.en, l.hi)}</span></Link>);
  return (
    <>
    <header className={cx("sticky top-0 z-40", home ? "sky-head on-deep bg-night text-on-deep" : "border-b border-line bg-bg")}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:bg-surface focus:p-3 focus:text-primary">{t("Skip to content", "सामग्री पर जाएँ")}</a>
      <div className="mx-auto flex h-16 max-w-page items-center gap-2 px-4">
        <Link href="/" className="mr-auto flex min-h-11 items-center"><Logo className="text-2xl" mark="h-8 sm:h-9" /></Link>
        <nav aria-label={t("Main", "मुख्य")} className="hidden items-center md:flex">{links}</nav>
        {used && <span className="hidden sm:block"><Button variant={home ? "dark" : "quiet"} small className="mr-2" onClick={() => setAsking(true)}>{t("New case", "नया मामला")}</Button></span>}
        <Button variant={home ? "dark" : "secondary"} small onClick={() => setLang(lang === "en" ? "hi" : "en")} lang={lang === "en" ? "hi" : "en"}>{lang === "en" ? "हिन्दी" : "English"}</Button>
        <button type="button" className="grid size-11 place-items-center rounded-control md:hidden" aria-expanded={open} aria-label={t("Menu", "मेन्यू")} onClick={() => setOpen(!open)}>{open ? <X aria-hidden /> : <Menu aria-hidden />}</button>
      </div>
      {open && <nav aria-label={t("Menu", "मेन्यू")} className={cx("border-t px-3 py-2 md:hidden", home ? "border-deep-line" : "border-line")}>{links}{used && <button type="button" className="flex min-h-11 w-full items-center px-3 font-semibold sm:hidden" onClick={() => { setOpen(false); setAsking(true); }}>{t("New case", "नया मामला")}</button>}</nav>}
    </header>
      {asking && (
        <Dialog title={t("Start a new case?", "नया मामला शुरू करें?")} onClose={() => setAsking(false)}>
          <p>{t("This clears the case open in this tab. A copy you locked and saved on this device stays.", "इससे इस टैब का खुला मामला मिट जाएगा। इस फ़ोन पर ताला लगाकर रखी प्रति बनी रहेगी।")}</p>
          <div className="mt-4 flex flex-wrap gap-3"><Button onClick={() => { resetCase(); setAsking(false); router.push("/case/story"); }}>{t("Clear and start new", "मिटाकर नया शुरू करें")}</Button><Button variant="secondary" onClick={() => setAsking(false)}>{t("Keep this case", "यही मामला रखें")}</Button></div>
        </Dialog>
      )}
    </>
  );
}

export function Helplines({ className }: { className?: string }) {
  const { t } = useLang();
  return <ul className={cx("flex flex-wrap gap-x-6 gap-y-1", className)}>{HELPLINES.map((h) => <li key={h.n}><a href={`tel:${h.n}`} className="flex min-h-11 items-center gap-2 hover:underline"><Phone size={18} aria-hidden /><strong>{h.n}</strong> {t(h.en, h.hi)}</a></li>)}</ul>;
}

export function Footer() {
  const { t } = useLang();
  const home = usePathname() === "/"; // the landing page ends with the helplines already
  return (
    <footer className={cx("on-deep bg-deep text-on-deep", !home && "mt-20")}>
      <div className="mx-auto max-w-page px-4 pb-24 pt-10 text-base">
        <Logo full className="mb-5 text-3xl leading-tight" mark="h-14" />
        {!home && <Helplines className="mb-4" />}
        <p className="max-w-2xl text-on-deep/80">{t("SaathiClaim gives information from official sources. It is not a law firm, a government service or an insurer, and only the office you apply to can decide a claim.", "SaathiClaim सरकारी स्रोतों से जानकारी देता है। यह वकील, सरकारी सेवा या बीमा कंपनी नहीं है। दावे का फ़ैसला वही कार्यालय करता है जहाँ आप आवेदन करते हैं।")}</p>
        <nav aria-label={t("More pages", "और पन्ने")} className="mt-3 flex flex-wrap gap-x-5">{[["/rules", t("Rules and sources", "नियम और स्रोत")], ["/offer", t("Check an offer", "प्रस्ताव जाँचें")], ["/evals", t("How we test it", "हम कैसे जाँचते हैं")], ["/developers", t("Developers", "डेवलपर")]].map(([h, l]) => <Link key={h} href={h} className="flex min-h-11 items-center underline decoration-mark decoration-2 underline-offset-4 hover:text-mark">{l}</Link>)}</nav>
      </div>
    </footer>
  );
}

const STEPS = [
  { path: "story", en: "Story", hi: "क्या हुआ" }, { path: "papers", en: "Papers", hi: "काग़ज़" }, { path: "check", en: "Check", hi: "जाँच" },
  { path: "owed", en: "Owed", hi: "आपका हक़" }, { path: "plan", en: "Plan", hi: "योजना" }, { path: "track", en: "Track", hi: "नज़र" },
];
export function CaseProgress() {
  const { t } = useLang();
  const path = usePathname();
  const c = useCase();
  const router = useRouter();
  const at = STEPS.findIndex((s) => path.endsWith(s.path));
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => { const el = list.current?.querySelector<HTMLElement>("[aria-current]"); if (el && list.current) list.current.scrollLeft = el.offsetLeft - 60; }, [at]);
  if (at < 0) return null;
  return (
    <div className="mb-8">
      <nav aria-label={t("Case steps", "मामले के चरण")}>
        <ol ref={list} className="flex overflow-x-auto pb-1">
          {STEPS.map((s, i) => <li key={s.path} className="min-w-20 flex-1"><Link href={`/case/${s.path}`} aria-current={i === at ? "step" : undefined} className={cx("relative block min-h-11 pt-12 text-base", i === at ? "font-semibold" : "text-muted")}>
            <span aria-hidden className={cx("absolute left-0 top-6 h-3.5 w-full bg-ink", i === 0 && "rounded-l-full", i === STEPS.length - 1 && "rounded-r-full")} /><span aria-hidden data-done={i < at || undefined} className="lane absolute left-3 right-0 top-[1.86rem] h-[3px]" />
            <span aria-hidden className={cx("absolute left-0 grid place-items-center overflow-hidden rounded-t-full border border-line font-display font-bold shadow-sm", i === at ? "top-0 h-10 w-9 text-lg" : "top-2 h-[1.875rem] w-7 text-sm", i <= at ? "milestone pt-3 text-ink" : "bg-surface pt-1.5 text-muted")}>{i + 1}</span>
            <span className="sr-only">{i + 1}. </span>{t(s.en, s.hi)}</Link></li>)}
        </ol>
      </nav>
      {c.sampleId && <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 rounded-control bg-soft px-4 py-2 text-primary-strong"><p>{t("Sample case with invented papers. It treats 20 December 2026 as today.", "नमूना मामला, काग़ज़ काल्पनिक हैं। इसमें आज की तारीख 20 दिसंबर 2026 मानी गई है।")}</p><button type="button" className="min-h-11 font-medium underline" onClick={() => { resetCase(); router.push("/case/story"); }}>{t("Leave sample", "नमूना छोड़ें")}</button></div>}
    </div>
  );
}
