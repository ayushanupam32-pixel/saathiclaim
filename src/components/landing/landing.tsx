"use client";
import { Logo } from "@/components/logo";
import { Check, Eye, EyeOff } from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { tx, useLang, type Text } from "@/i18n";
import { SAMPLES } from "@/lib/case/samples";
import { formatDate } from "@/lib/dates";
import { maskText } from "@/lib/documents/mask";
import { rupees } from "@/lib/money";
import { SOURCES } from "@/lib/rules/sources";
import type { RuleId } from "@/lib/rules/types";
import { SampleCards } from "../case/sample-cards";
import { Helplines } from "../site";
import { Button, ButtonLink, cx } from "../ui";
import { Chapter } from "./chapter";
import { Brighten, CountUp, GoldLine, lineEdge, useReveal, useSmoothScroll } from "./motion";
import { sampleResult } from "./sample-total";

const WRAP = "mx-auto max-w-page px-4";
/** Each paper, its picture, and where the line that proves the claim sits on it (percent of the picture's height). */
const FOUND_IN: { paper: Text; ids: RuleId[]; file: string; line: number; up: number; turn: number }[] = [
  { paper: tx("Bank passbook", "बैंक पासबुक"), ids: ["PMSBY", "PMJJBY", "RUPAY"], file: "passbook", line: 47.6, up: 4, turn: -2.2 },
  { paper: tx("Insurance policy", "बीमा पॉलिसी"), ids: ["OWNER_PA"], file: "policy", line: 63.6, up: 17, turn: 1.6 },
  { paper: tx("Police report (FIR)", "पुलिस रिपोर्ट (FIR)"), ids: ["HIT_RUN"], file: "fir", line: 71.3, up: 25, turn: -1.2 },
];

/** Three papers with the proving line marked, and the claims each one leads to. */
function Claims() {
  const { t } = useLang();
  const { claims, total } = useMemo(() => sampleResult(), []);
  return (
    <section className="relative pb-24 pt-24 sm:pb-32 sm:pt-32"><div className={WRAP}>
      <h2 data-rise className="display-2 max-w-4xl"><span className="inline-block">{t("One sample family.", "एक नमूना परिवार।")}</span> <span className="inline-block">{t("Three papers. Five claims.", "तीन काग़ज़। पाँच दावे।")}</span></h2>
      <div className="mt-14 grid items-start gap-x-8 gap-y-14 lg:grid-cols-3 lg:grid-rows-[auto_1fr]">
        {FOUND_IN.map(({ paper, ids, file, line, up, turn }, n) => (
          <div key={paper.en} data-slip className={cx("paper", n === 0 && "lg:row-span-2")}>
            <div aria-hidden className="sheet mx-2 aspect-[14/10.2] overflow-hidden rounded-[10px] border border-line bg-surface" style={{ "--turn": `${turn}deg` } as CSSProperties}>
              <div className="relative" style={{ transform: `translateY(-${up}%)` }}><Image src={`/samples/meera-${file}.png`} alt="" width={1400} height={1140} sizes="(min-width: 1024px) 390px, 92vw" className="w-full" /><span className="proof absolute left-[4%] h-[5.4%] w-[88%] bg-mark/45 mix-blend-multiply" style={{ top: `${line}%` }} /></div>
            </div>
            <div className="on-deep relative -mt-10 rounded-card bg-trust px-6 pb-2 pt-5 text-on-deep shadow-[0_24px_44px_rgb(12_60_44/.28)]">
              <h3 className="text-xl">{t(paper)}</h3>
              <ul>{claims.filter((c) => ids.includes(c.id)).map((c) => <li key={c.id} className="border-t border-current/25 py-4 first:border-0"><p className="figure text-[2.9rem]">{rupees(c.amount.value!)}</p><p className="mt-1 text-lg font-medium">{t(c.short)}</p><p className="text-base">{t(c.payer)}</p></li>)}</ul>
            </div>
          </div>
        ))}
        <p className="lg:col-span-2 lg:col-start-2 lg:self-end"><strong className="figure block text-[clamp(3.5rem,10.6vw,9.5rem)] tracking-[-.045em] text-trust"><CountUp to={total} prefix="₹" /></strong><span className="mt-3 block max-w-md text-xl">{t("in claims they may not have known about. The family is invented; the rules are real.", "के दावे, जिनका शायद उन्हें पता न हो। परिवार काल्पनिक है, नियम असली हैं।")}</span></p>
      </div>
    </div></section>
  );
}

const STEPS: { title: Text; body: Text }[] = [
  { title: tx("Add your papers", "काग़ज़ जोड़ें"), body: tx("An FIR, a passbook or a policy is enough to begin. Your phone reads the photo itself.", "FIR, पासबुक या पॉलिसी से शुरू कर सकते हैं। फ़ोटो आपका फ़ोन ख़ुद पढ़ता है।") },
  { title: tx("Check the facts", "तथ्य जाँचें"), body: tx("See each fact beside the words it came from. Fix anything that's wrong.", "हर तथ्य उसी लेख के साथ दिखता है जहाँ से वह आया। जो ग़लत हो, ठीक करें।") },
  { title: tx("Claim, in order", "क्रम से दावा करें"), body: tx("Get the letters, the papers to copy and the date for each claim, nearest first.", "हर दावे का पत्र, काग़ज़ों की सूची और तारीख पाएँ, सबसे नज़दीकी पहले।") },
];
/** What the app shows at each step, using the sample family's papers and results. */
function Screen({ step, on }: { step: number; on: boolean }) {
  const { lang, t } = useLang();
  const { claims } = useMemo(() => sampleResult(), []);
  const body: ReactNode[] = [
    <div key="a" className="relative overflow-hidden rounded-control border border-line"><Image src="/samples/meera-passbook.png" alt={t("Sample bank passbook", "नमूना बैंक पासबुक")} width={1400} height={1140} sizes="(min-width: 1024px) 560px, 92vw" /><span aria-hidden data-on={on || undefined} className="scan absolute left-[5%] top-[47.6%] h-[5.6%] w-[84%] bg-mark/45 mix-blend-multiply" /></div>,
    <dl key="b" className="divide-y divide-line">{[[tx("Date of the accident", "दुर्घटना की तारीख"), formatDate("2026-11-28", lang), "Date of accident: 28/11/2026"], [tx("Age", "उम्र"), "38", "Deceased: Rajan Joshi, Age: 38 years"], [tx("₹20 accident cover paid", "₹20 दुर्घटना बीमा कटा"), t("Yes", "हाँ"), "01/06/2026 PMSBY PREMIUM 20.00"]].map(([k, v, q]) => <div key={q as string} className="grid grid-cols-[1fr_auto] gap-x-4 py-4"><dt className="text-lg">{t(k as Text)}</dt><dd className="flex items-center gap-2 text-lg font-semibold">{v as string}<Check size={20} className="text-trust" aria-hidden /></dd><dd className="col-span-2 mt-1.5 font-print text-[0.9375rem]" lang="en"><span className="bg-mark/30 box-decoration-clone px-1.5 py-0.5">{q as string}</span></dd></div>)}</dl>,
    <ol key="c" className="divide-y divide-line">{[...claims].sort((a, b) => (a.deadline.date ?? "9").localeCompare(b.deadline.date ?? "9")).map((c) => <li key={c.id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-3.5"><span className="text-lg font-medium">{t(c.short)}</span><span className="figure text-xl">{rupees(c.amount.value!)}</span><span className="w-full text-base text-muted">{c.deadline.date ? t(`By ${formatDate(c.deadline.date, lang)}`, `${formatDate(c.deadline.date, lang)} तक`) : t(c.office)}</span></li>)}</ol>,
  ];
  return (
    <div className="relative grid h-[27rem] justify-items-center overflow-hidden rounded-panel bg-deep pt-9 lg:h-[72svh] lg:pt-14">
      <Image src={`/road/${[2, 3, 4][step]}-wide.webp`} alt="" fill sizes="(min-width: 1024px) 620px, 92vw" className="object-cover" style={{ objectPosition: ["85% 50%", "80% 50%", "50% 60%"][step] }} />
      <div className="phone relative lg:origin-top lg:scale-[1.12]"><div><p aria-hidden className="mb-2"><Logo className="text-lg" mark="h-6" /></p><div className="[zoom:.8]">{body[step]}</div></div></div>
    </div>
  );
}
/** Wide screens: the app stays in place while the steps scroll past. Phones: each step carries its own picture. */
function HowItWorks() {
  const { t } = useLang();
  const [at, setAt] = useState(-1); // -1 until the first step is reached
  const now = Math.max(at, 0);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const io = new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) setAt(Number((e.target as HTMLElement).dataset.step)); }), { rootMargin: "-45% 0px -45% 0px" });
    list.current!.querySelectorAll("[data-step]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <section data-turn className="rounded-panel bg-surface py-20 sm:py-28"><div className={cx(WRAP, "relative")}>
      <h2 data-rise className="display-2">{t("How it works", "यह कैसे काम करता है")}</h2>
      <div className="mt-10 lg:grid lg:grid-cols-[5fr_6fr] lg:gap-16">
        <ol ref={list}>{STEPS.map((s, i) => <li key={s.title.en} data-step={i} className="mb-14 last:mb-0 lg:mb-0 lg:flex lg:min-h-[72svh] lg:flex-col lg:justify-center"><h3 className="text-3xl sm:text-4xl"><span className={cx("box-decoration-clone bg-no-repeat transition-[background-size] duration-500 ease-settle [background-image:linear-gradient(color-mix(in_srgb,var(--mark)_50%,transparent)_0_0)] [background-position:0_88%]", at === i ? "[background-size:100%_0.42em]" : "[background-size:0_0.42em]")}>{i + 1}. {t(s.title)}</span></h3><p className="mt-3 max-w-md text-xl text-muted">{t(s.body)}</p><div className="mt-6 lg:hidden"><Screen step={i} on={at === i} /></div></li>)}</ol>
        <div className="hidden lg:block"><div className="sticky top-24 grid min-h-[72svh] content-center">{STEPS.map((s, i) => <div key={s.title.en} aria-hidden={now !== i} className={cx("col-start-1 row-start-1 self-center transition-[opacity,transform] duration-500 ease-settle", now === i ? "opacity-100" : cx("pointer-events-none opacity-0", i < now ? "-translate-y-8" : "translate-y-8"))}><Screen step={i} on={at === i} /></div>)}</div></div>
      </div>
    </div></section>
  );
}

/** Splits a line where the app's real privacy filter would hide something. */
function hiddenParts(line: string, names: string[]) {
  const bits = maskText(line, names).text.split(/(\[[A-Z]+\])/);
  const out: { text: string; hide: boolean }[] = [];
  let rest = line;
  bits.forEach((b, i) => {
    if (/^\[[A-Z]+\]$/.test(b)) { const next = bits[i + 1] ?? "", end = next ? rest.indexOf(next) : rest.length; out.push({ text: rest.slice(0, end), hide: true }); rest = rest.slice(end); }
    else { out.push({ text: b, hide: false }); rest = rest.slice(b.length); }
  });
  return out;
}
const HOSTS = [...new Set(Object.values(SOURCES).map((s) => new URL(s.url).hostname.replace(/^(www|static|api|roassam)\./, "")))];

function Privacy() {
  const { t } = useLang();
  const [split, setSplit] = useState(46); // how much of the card shows the phone's side, in percent
  const [glide, setGlide] = useState(false); // on for the button and the first move, off while dragging
  const move = (to: number, smooth: boolean) => { setGlide(smooth); setSplit(to); };
  const hidden = split < 50;
  const s = SAMPLES[0];
  const lines = [s.papers[0].lines[5], s.papers[0].lines[6], s.papers[0].lines[7], s.papers[2].lines[1]].map((l) => hiddenParts(l, [s.personName, s.claimantName]));
  return (
    <section className="relative px-2 sm:px-4"><div className="on-deep rounded-panel bg-deep py-20 text-on-deep sm:py-28"><div className={cx(WRAP, "grid items-center gap-x-16 gap-y-10 lg:grid-cols-2")}>
      <div><h2 data-rise className="display-2">{t("Your photos stay on your phone.", "आपकी फ़ोटो आपके फ़ोन में ही रहती हैं।")}</h2><p className="mt-5 max-w-xl text-xl text-on-deep/80">{t("Before any text is checked online, names and numbers are taken out. Our server keeps nothing.", "कोई लेख ऑनलाइन जाँचने से पहले नाम और संख्याएँ हटा दी जाती हैं। हमारा सर्वर कुछ नहीं रखता।")}</p></div>
      <div>
        <div data-split data-glide={glide || undefined} className="split relative overflow-hidden rounded-card bg-surface text-ink shadow-[0_40px_70px_rgb(0_0_0/.35)]" style={{ "--s": `${split}%` } as CSSProperties}>
          {[false, true].map((sent) => <div key={String(sent)} className={cx("p-6 pb-20 sm:p-10 sm:pb-24", sent && "sent covered")}>
            <p className={cx("mb-6 text-lg font-semibold", sent ? "name ml-auto max-w-[8.5em] text-right leading-snug sm:max-w-none" : "text-trust")}>{sent ? t("What is checked online", "ऑनलाइन जो जाँचा जाता है") : t("On your phone", "आपके फ़ोन पर")}</p>
            <ul className="space-y-6 font-print text-[clamp(0.9rem,3.6vw,1.25rem)]" lang="en">{lines.map((parts, i) => <li key={i}>{parts.map((p, n) => sent && p.hide ? <span key={n} className="cover"><span aria-hidden>{p.text}</span><span className="sr-only">{t("hidden", "छिपा हुआ")}</span></span> : p.text)}</li>)}</ul>
          </div>)}
          <input type="range" min={4} max={96} value={split} aria-label={t("Compare your phone with what is checked online", "अपने फ़ोन और ऑनलाइन जाँच की तुलना करें")} onChange={(e) => move(Number(e.target.value), false)} /><span aria-hidden className="bar" />
        </div>
        <Button variant="secondary" className="relative mt-5" aria-pressed={hidden} onClick={() => move(hidden ? 96 : 4, true)}>{hidden ? <Eye size={19} aria-hidden /> : <EyeOff size={19} aria-hidden />}{hidden ? t("Show the original", "असली लेख दिखाएँ") : t("Hide personal details", "निजी जानकारी छिपाएँ")}</Button>
      </div>
      <div className="lg:col-span-2 lg:mt-8"><h3 className="text-2xl">{t("Every amount and date comes from an official site", "हर रकम और तारीख सरकारी साइट से है")}</h3><ul className="mt-4 flex flex-wrap gap-x-7 gap-y-2 font-print text-base text-on-deep/80" lang="en">{HOSTS.map((h) => <li key={h}>{h}</li>)}</ul>
        <div className="mt-6 flex flex-wrap gap-3"><ButtonLink href="/rules" variant="dark">{t("See the official sources", "सरकारी स्रोत देखें")}</ButtonLink><ButtonLink href="/offer" variant="dark">{t("Check an offer", "प्रस्ताव जाँचें")}</ButtonLink><ButtonLink href="/developers" variant="dark">{t("Use the rules API", "नियम API इस्तेमाल करें")}</ButtonLink></div>
      </div>
    </div></div></section>
  );
}

/** The gold line arrives: it runs in from the edge and closes around the button. */
function EndLine() {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = ref.current!, box = svg.parentElement!, button = box.querySelector("[data-end]")!;
    const plan = () => {
      const b = button.getBoundingClientRect(), o = box.getBoundingClientRect(), gap = 9, x0 = b.left - o.left - gap, x1 = b.right - o.left + gap, y0 = b.top - o.top - gap, y1 = b.bottom - o.top + gap, r = (y1 - y0) / 2;
      const edge = o.right - (box.closest("[data-below]")!.getBoundingClientRect().right - lineEdge(innerWidth)), x = o.width - edge, turn = Math.min(80, x - x1 + r);
      svg.querySelector("path")!.setAttribute("d", `M ${x} -20 L ${x} ${y1 - turn} Q ${x} ${y1}, ${x - turn} ${y1} L ${x0 + r} ${y1} A ${r} ${r} 0 0 1 ${x0 + r} ${y0} L ${x1 - r} ${y0} A ${r} ${r} 0 0 1 ${x1 - r} ${y1}`);
    };
    const ro = new ResizeObserver(plan); ro.observe(box); ro.observe(button);
    return () => ro.disconnect();
  }, []);
  return <svg ref={ref} data-line aria-hidden className="end-line pointer-events-none absolute inset-0 size-full"><path pathLength={1} fill="none" stroke="var(--gold)" strokeLinecap="round" className="[stroke-width:6] lg:[stroke-width:12]" /></svg>;
}

/** The sample papers, how they lie in the pile, and where each one flies in from. */
const FILE = [["meera-policy", 5, "-34%", "-46%", "-19deg"], ["farida-hospital", -4, "58%", "-34%", "21deg"], ["meera-fir", 3, "-52%", "26%", "13deg"], ["meera-passbook", -1.5, "44%", "34%", "-15deg"]] as const;
function Close() {
  const { t } = useLang();
  return (
    <section className="relative px-2 py-2 sm:px-4 sm:py-4"><div className="on-deep relative overflow-hidden rounded-panel bg-primary py-20 text-on-deep sm:py-28"><EndLine /><div className={cx(WRAP, "relative grid items-center gap-14 lg:grid-cols-[3fr_2fr]")}>
      <div><h2 className="display">{t("Start with the one paper you can find", "जो एक काग़ज़ मिले, उसी से शुरू करें")}</h2><ButtonLink variant="paper" href="/case/story" data-end className="mt-10 min-h-16 px-9 text-2xl">{t("Start your case", "अपना मामला शुरू करें")}</ButtonLink><div className="mt-8 border-t border-on-deep/30 pt-4"><p className="font-semibold">{t("Need someone now?", "अभी किसी से बात करनी है?")}</p><Helplines /></div></div>
      <div aria-hidden data-stack className="relative mx-auto mt-24 aspect-[7/6] w-[min(25rem,72vw)] lg:mt-10">{FILE.map(([file, turn, x, y, r], i) => <div key={file} data-sheet className="absolute inset-0 overflow-hidden rounded-card border border-line bg-surface shadow-[0_.6rem_1.6rem_rgb(10_54_66/.22)]" style={{ "--i": i, "--x": x, "--y": y, "--r": r, translate: `${(3 - i) * 16}px ${(i - 3) * 34}px`, rotate: `${turn}deg` } as CSSProperties}><Image src={`/samples/${file}.png`} alt="" width={1400} height={1140} sizes="400px" className="size-full object-cover object-left-top" /></div>)}</div>
    </div></div></section>
  );
}

export function Landing() {
  const { t } = useLang();
  const root = useRef<HTMLDivElement>(null);
  useReveal(root);
  useSmoothScroll();
  return (
    <div ref={root}>
      <Chapter />
      <div data-below className="relative">
      <GoldLine />
      <Claims />
      <HowItWorks />
      <section data-turn className={cx(WRAP, "relative py-24 sm:py-32")}><h2 data-rise className="mb-6 text-3xl sm:text-4xl">{t("Try it with an invented family", "काल्पनिक परिवार के साथ आज़माएँ")}</h2><SampleCards /></section>
      <Privacy />
      <section data-line-stop className="relative mt-4 h-[calc(100svh-4rem)] min-h-[40rem] overflow-hidden">
        <Image src="/road/near-wide.webp" alt="" fill sizes="100vw" className="hidden object-cover object-bottom wide:block" /><Image src="/road/near-tall.webp" alt="" fill sizes="100vw" className="object-cover object-bottom wide:hidden" />
        <div aria-hidden className="absolute inset-0 bg-linear-to-b from-bg from-4% via-bg/70 via-28% to-transparent to-60%" />
        <div className={cx(WRAP, "relative pt-[8svh]")}><p className="display max-w-[12.5em] text-[clamp(2.7rem,min(6vw,11svh),6.4rem)]!"><Brighten text={t("A family should not lose money because nobody told them.", "किसी परिवार का पैसा सिर्फ़ इसलिए न डूबे कि उन्हें किसी ने बताया नहीं।")} /></p></div>
      </section>
      <Close />
      </div>
    </div>
  );
}
