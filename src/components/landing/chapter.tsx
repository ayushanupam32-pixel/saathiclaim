"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode, Fragment, type CSSProperties } from "react";
import { ArrowRight, Camera, ExternalLink, ListChecks, PenLine } from "lucide-react";
import { tx, useLang } from "@/i18n";
import { SOURCES } from "@/lib/rules/sources";
import { BEATS, between, canRun3d, hasWebgl, isPhone, settle } from "@/lib/motion";
import { ButtonLink, cx } from "../ui";

const Scene = dynamic(() => import("@/three/road-scene"), { ssr: false });
let able: boolean | null = null;
const none = () => () => {};
const can3d = () => (able ??= canRun3d());

function SourceLink({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 text-base underline decoration-mark decoration-2 underline-offset-4 hover:decoration-4">{children}<ExternalLink size={16} aria-hidden /></a>;
}

function Hero() {
  const { t } = useLang();
  return (
    <>
      <h1 className="display max-w-[8.5em] wide:max-w-[6.4em]">{t("Find what your family can claim", "जानें, आपका परिवार क्या दावा कर सकता है")}</h1>
      <p className="mt-5 max-w-md text-lg sm:text-xl">{t("After a road accident, take photos of the papers you have. We match them to official rules and write the letters.", "सड़क दुर्घटना के बाद, जो काग़ज़ हों उनकी फ़ोटो लें। हम उन्हें सरकारी नियमों से मिलाते हैं और पत्र लिखते हैं।")}</p>
      <div className="mt-6 flex flex-wrap gap-3"><ButtonLink variant="paper" href="/case/story">{t("Start your case", "अपना मामला शुरू करें")}</ButtonLink><ButtonLink href="/case?sample=meera" prefetch={false} variant="dark">{t("See a sample", "नमूना देखें")}</ButtonLink></div>
    </>
  );
}
function Unclaimed() {
  const { t } = useLang();
  return (
    <>
      <h2 className="display-2 max-w-[10em]">{t("Money exists, but doesn't reach families", "पैसा है, पर परिवारों तक पहुँचता नहीं")}</h2>
      <dl className="mt-7 flex flex-wrap gap-x-12 gap-y-5">
        <div className="flex flex-col-reverse justify-end"><dt className="mt-1 max-w-[17em] text-lg">{t("hit-and-run accidents in India in 2022", "हिट-एंड-रन दुर्घटनाएँ, भारत, 2022")}</dt><dd className="figure text-[clamp(2.75rem,6vw,5.25rem)]">67,387</dd></div>
        <div className="flex flex-col-reverse justify-end"><dt className="mt-1 max-w-[17em] text-lg">{t("claims received by the hit-and-run scheme in 2022-23", "दावे मिले हिट-एंड-रन योजना को, 2022-23 में")}</dt><dd className="figure text-[clamp(2.75rem,6vw,5.25rem)] text-mark">205</dd></div>
      </dl>
      <p className="mt-3"><SourceLink href={SOURCES.hitRunCourt.url}>{t("Supreme Court of India, January 2024", "भारत का सर्वोच्च न्यायालय, जनवरी 2024")}</SourceLink></p>
    </>
  );
}
function Twenty() {
  const { t } = useLang();
  return (
    <>
      <h2 className="display-2 max-w-[10em]">{t("A ₹20 debit can be ₹2 lakh of insurance", "₹20 की कटौती ₹2 लाख का बीमा हो सकती है")}</h2>
      <div className="mt-7 w-fit max-w-full overflow-hidden rounded-card text-ink">
        <p className="whitespace-pre bg-surface px-4 py-4 font-print text-[clamp(0.8rem,3.3vw,1.125rem)] font-bold sm:px-6" lang="en"><span className="bg-mark/35 px-2 py-1">01/06/2026  PMSBY PREMIUM  20.00</span></p>
        <p className="unfold flex items-center gap-4 bg-trust px-5 py-4 text-on-deep sm:px-7"><ArrowRight aria-hidden className="shrink-0" /><strong className="figure text-[clamp(2.5rem,6.4vw,5rem)]">₹2,00,000</strong></p>
      </div>
      <p className="mt-5 max-w-lg text-lg">{t("₹20 a year pays for PMSBY accident insurance, only if the person joined it. It covers accidental death or total disability, for ages 18 to 70. Other claims don't need it.", "₹20 साल का PMSBY दुर्घटना बीमा, सिर्फ़ तब जब व्यक्ति इसमें जुड़ा हो। दुर्घटना में मृत्यु या पूर्ण विकलांगता पर, उम्र 18 से 70। बाक़ी दावों के लिए यह ज़रूरी नहीं।")}</p>
      <p><SourceLink href={SOURCES.jansuraksha2026.url}>{t("Read the official notice", "सरकारी सूचना पढ़ें")}</SourceLink></p>
    </>
  );
}
const STEPS = [
  { Icon: Camera, title: tx("Take a photo", "फ़ोटो लें"), body: tx("Your phone reads the paper itself.", "काग़ज़ आपका फ़ोन ख़ुद पढ़ता है।") },
  { Icon: ListChecks, title: tx("Check the facts", "तथ्य जाँचें"), body: tx("We match them to official rules.", "हम उन्हें सरकारी नियमों से मिलाते हैं।") },
  { Icon: PenLine, title: tx("Sign the letter", "पत्र पर दस्तख़त करें"), body: tx("One for each claim, ready to print.", "हर दावे का एक, छापने को तैयार।") },
];
function Way() {
  const { t } = useLang();
  return (
    <>
      <h2 className="display-2 max-w-[10em]">{t("From a phone photo to a signed letter", "फ़ोन की फ़ोटो से दस्तख़त किए पत्र तक")}</h2>
      <ol data-steps className="mt-8 space-y-5">{STEPS.map(({ Icon, title, body }, i) => <li key={title.en} className="flex items-center gap-4"><span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-on-deep text-primary"><Icon size={26} /></span><span><strong className="block font-display text-2xl leading-tight">{i + 1}. {t(title)}</strong><span className="text-lg">{t(body)}</span></span></li>)}</ol>
    </>
  );
}
function Dawn() {
  const { t } = useLang();
  return (
    <>
      <h2 className="display sun-words mx-auto max-w-[8.5em]">{t("Let SaathiClaim show the way", "SaathiClaim रास्ता दिखाएगा").split(" ").map((w, i) => <Fragment key={w}><span className="lid"><span style={{ "--i": i } as CSSProperties}>{w}</span></span>{" "}</Fragment>)}</h2>
      <ButtonLink href="/case/story" className="mt-7 min-h-14 px-8 text-xl">{t("Start your case", "अपना मामला शुरू करें")}</ButtonLink>
    </>
  );
}

/** The road without 3D: the first paint, and the picture for devices that don't run the scene. */
const RoadStill = () => <div aria-hidden className="road-still"><span className="road" /><span className="line" /><span className="car"><i /><i /></span></div>;

/** The same moment of the road, saved from our own 3D scene (scripts/road-stills.mjs). */
function Frame({ n }: { n: number }) {
  return <picture><source media="(min-aspect-ratio: 11/10) and (min-width: 900px)" srcSet={`/road/${n}-wide.webp`} />
    <img src={`/road/${n}-tall.webp`} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" /></picture>;
}

/** Chapter one: a road from a rainy night to sunrise. One continuous drive in 3D, or the same story as still frames. */
export function Chapter() {
  const strong = useSyncExternalStore(none, can3d, () => false);
  const [lost, setLost] = useState(false);
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);
  const server = useSyncExternalStore(none, () => false, () => true); // the still pictures load only once we know they are needed
  const live = strong && !lost;
  const root = useRef<HTMLElement>(null), progress = useRef(0);

  // The scene loads after the page is usable: on the first touch or scroll, or once things are quiet.
  useEffect(() => {
    if (!live) return;
    const go = () => { if (hasWebgl()) setLoad(true); else setLost(true); }, names = ["scroll", "pointermove", "touchstart", "keydown"] as const;
    names.forEach((n) => addEventListener(n, go, { once: true, passive: true }));
    const id = setTimeout(go, isPhone() ? 6000 : 1200);
    return () => { clearTimeout(id); names.forEach((n) => removeEventListener(n, go)); };
  }, [live]);

  useEffect(() => {
    const html = document.documentElement;
    const day = (on: boolean) => { if (on) html.dataset.day = ""; else delete html.dataset.day; };
    if (!live) {
      // Still frames: the header turns light when the sunrise reaches it.
      const last = root.current!.querySelector("[data-beat='4']")!, check = () => day(last.getBoundingClientRect().top < 40);
      check(); addEventListener("scroll", check, { passive: true });
      return () => { removeEventListener("scroll", check); day(false); };
    }
    const show = (el: HTMLElement, o: number, y = 0) => { el.style.opacity = String(o); el.style.transform = y ? `translate3d(0,${y}px,0)` : ""; el.style.pointerEvents = o > 0.5 ? "" : "none"; };
    const beats = [...root.current!.querySelectorAll<HTMLElement>("[data-beat]")], steps = [...root.current!.querySelectorAll<HTMLElement>("[data-steps] > li")], sum = root.current!.querySelector<HTMLElement>(".unfold")!;
    const sunrise = root.current!.querySelector<HTMLElement>("[data-beat='4']")!;
    const shade = root.current!.querySelector<HTMLElement>("[data-shade]")!;
    const paint = (p: number) => {
      progress.current = p;
      shade.style.opacity = String(Math.min(between(p, 0.13, 0.19), 1 - between(p, 0.8, 0.85)));
      beats.forEach((el, i) => {
        const [a, b, c, d] = BEATS.text[i], out = between(p, c, d), kids = [...el.children] as HTMLElement[];
        show(el, i && p <= a ? 0 : 1 - out, -56 * out);
        if (i) kids.forEach((kid, n) => { const at = a + n * 0.011, k = between(p, at, at + (b - a)); show(kid, k, (1 - settle(k)) * 40); });
      });
      sum.style.setProperty("--k", String(settle(between(p, ...BEATS.sum))));
      sunrise.style.setProperty("--up", String(between(p, 0.865, 0.965)));
      steps.forEach((el, i) => { const k = between(p, BEATS.steps[i], BEATS.steps[i] + 0.028); show(el, k, (1 - settle(k)) * 34); });
      day(p > BEATS.day);
    };
    paint(0);
    let kill = () => {}, on = true;
    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (!on) return;
      gsap.registerPlugin(ScrollTrigger);
      const st = ScrollTrigger.create({ trigger: root.current, start: "top 64px", end: "bottom bottom", onUpdate: (s) => paint(s.progress), onRefresh: (s) => paint(s.progress) });
      kill = () => st.kill();
    });
    return () => { on = false; kill(); day(false); };
  }, [live]);

  const onLost = useCallback(() => {
    const p = progress.current, beat = BEATS.text.findLastIndex(([a]) => p >= a); setLost(true);
    // Keep the reader at the same point of the story when it turns into still frames.
    if (beat > 0) requestAnimationFrame(() => root.current?.querySelector(`[data-beat='${beat}']`)?.scrollIntoView());
  }, []);
  /** Keyboard users who tab to something the scroll has faded out are taken back to it. */
  const reach = (to: number) => () => {
    const r = root.current!; if (Math.abs(progress.current - to) > 0.06) scrollTo({ top: r.offsetTop - 64 + to * (r.offsetHeight - innerHeight + 64), behavior: "instant" });
  };
  const wrap = "mx-auto w-full max-w-page px-4";
  const place = cx(wrap, "absolute inset-x-0 inset-y-0 flex flex-col items-start pt-7 wide:justify-center wide:pb-[6cqh] wide:pt-0");

  if (live) return (
    <section ref={root} data-chapter="live" className="relative h-[820svh]">
      <div className="stage on-deep sticky top-16 h-[calc(100svh-4rem)] overflow-hidden bg-night text-on-deep">
        <RoadStill />
        {load && <div className={cx("absolute inset-0 transition-opacity duration-700", ready ? "opacity-100" : "opacity-0")}><Scene progress={progress} phone={isPhone()} onReady={() => setReady(true)} onLost={onLost} /></div>}
        <div aria-hidden data-shade style={{ opacity: 0 }} className="absolute inset-0 bg-linear-to-b from-deep/85 from-35% to-transparent to-68% wide:bg-linear-to-r wide:from-15% wide:to-62%" />
        <div data-beat="0" onFocusCapture={reach(0)} className={cx(place, "intro")}><Hero /></div>
        {[Unclaimed, Twenty, Way].map((Part, i) => <div key={i} data-beat={i + 1} style={{ opacity: 0, pointerEvents: "none" }} onFocusCapture={reach(BEATS.rest[i + 1])} className={place}><Part /></div>)}
        <div data-beat="4" style={{ opacity: 0, pointerEvents: "none" }} onFocusCapture={reach(1)} className={cx(wrap, "absolute inset-x-0 top-[9cqh] text-center text-ink")}><Dawn /></div>
      </div>
    </section>
  );
  return (
    <section ref={root} data-chapter="still">
      {[Hero, Unclaimed, Twenty, Way, Dawn].map((Part, i) => (
        <div key={i} data-beat={i} className={cx("relative scroll-mt-16 overflow-hidden", i === 4 ? "dawn text-ink" : "on-deep bg-deep text-on-deep")}>
          {i === 0 && <div className="stage absolute inset-0"><RoadStill /></div>}
          {!server && <Frame n={i} />}
          {i > 0 && i < 4 && <div aria-hidden className="absolute inset-0 bg-linear-to-b from-deep/85 from-35% to-transparent to-68% wide:bg-linear-to-r wide:from-15% wide:to-62%" />}
          <div data-testid={i ? undefined : "still"} className={cx(wrap, "relative flex min-h-[calc(100svh-4rem)] flex-col pb-24", i === 4 ? "items-center pt-[9svh] text-center" : "items-start pt-7 wide:justify-center wide:pb-[6svh] wide:pt-0")}><Part /></div>
        </div>
      ))}
    </section>
  );
}
