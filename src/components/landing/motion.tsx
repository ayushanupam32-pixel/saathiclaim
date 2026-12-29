"use client";
import { useEffect, useRef, type RefObject } from "react";
import { isPhone, isWide, wantsMotion } from "@/lib/motion";

/** Marks sections `data-in` as they come into view. The `.motion` class switches the hidden start states on. */
export function useReveal(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el || !wantsMotion()) return;
    const io = new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) { (e.target as HTMLElement).dataset.in = ""; io.unobserve(e.target); } }), { threshold: 0.35, rootMargin: "0px 0px -8% 0px" });
    const parts = el.querySelectorAll<HTMLElement>("[data-slip],[data-stack],[data-rise],[data-line]");
    // Anything already on screen stays as it is, so nothing the reader is looking at disappears.
    parts.forEach((p) => { if (p.getBoundingClientRect().top < innerHeight) p.dataset.in = ""; else io.observe(p); });
    el.classList.add("motion");
    return () => { io.disconnect(); el.classList.remove("motion"); };
  }, [root]);
}

/** Smooth wheel scrolling, joined to ScrollTrigger. Landing page only; phones and reduced motion keep native scrolling. */
export function useSmoothScroll() {
  useEffect(() => {
    if (!wantsMotion() || isPhone()) return;
    let stop = () => {}, live = true;
    void Promise.all([import("lenis"), import("gsap"), import("gsap/ScrollTrigger")]).then(([{ default: Lenis }, { gsap }, { ScrollTrigger }]) => {
      if (!live) return;
      gsap.registerPlugin(ScrollTrigger);
      const lenis = new Lenis({ lerp: 0.11, anchors: true });
      const tick = (time: number) => lenis.raf(time * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
      stop = () => { gsap.ticker.remove(tick); lenis.destroy(); };
    });
    return () => { live = false; stop(); };
  }, []);
}

/** Counts up once when it scrolls into view. The final number is in the HTML from the start. */
export function CountUp({ to, prefix = "" }: { to: number; prefix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!wantsMotion()) return;
    let raf = 0;
    const show = (n: number) => { el.textContent = prefix + Math.round(n).toLocaleString("en-IN"); };
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (now: number) => { const k = Math.min(1, (now - t0) / 1400); show(to * (1 - Math.pow(1 - k, 4))); if (k < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.8 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); show(to); };
  }, [to, prefix]);
  return <span ref={ref}>{prefix}{to.toLocaleString("en-IN")}</span>;
}

/** How far the gold line runs from the side of the page. */
export const lineEdge = (width: number) => (width >= 1024 ? Math.max(18, (width - 1216) / 4) : 5);

/** The road's gold centre line, carried on down the page beside the sections. It is drawn as the reader scrolls. */
export function GoldLine() {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = ref.current!, box = svg.parentElement!, path = svg.querySelector("path")!;
    let end = 0, frame = 0;
    const draw = () => { frame = 0; const seen = wantsMotion() ? Math.max(0, innerHeight * 0.72 - box.getBoundingClientRect().top) : end; svg.style.clipPath = `inset(0 0 ${Math.max(0, end - seen)}px 0)`; };
    const plan = () => {
      const w = box.clientWidth, wide = w >= 1024, edge = lineEdge(w), half = wide ? 150 : 56;
      end = box.querySelector<HTMLElement>("[data-line-stop]")!.offsetTop - 28; // from here the road in the picture carries it, then the last section draws its own end
      const turns = [...box.querySelectorAll<HTMLElement>("[data-turn]")].map((el) => el.offsetTop);
      const start = w / 2 + 0.36 * (isWide() ? 0.3 : 0.28) * (innerHeight - 64); // where the road scene's line leaves the screen at sunrise
      let x = w - edge, d = `M ${start} -10 C ${start + w * 0.035} ${half}, ${x} ${half * 0.2}, ${x} ${half * 1.6}`;
      for (const y of turns) { const to = x > w / 2 ? edge : w - edge; d += ` L ${x} ${y - half} C ${x} ${y + half * 0.12}, ${to} ${y - half * 0.12}, ${to} ${y + half}`; x = to; }
      path.setAttribute("d", `${d} L ${x} ${end}`); path.setAttribute("stroke-width", wide ? "12" : "6");
      draw();
    };
    const queue = () => { frame ||= requestAnimationFrame(draw); }, ro = new ResizeObserver(plan);
    ro.observe(box); addEventListener("scroll", queue, { passive: true });
    return () => { ro.disconnect(); removeEventListener("scroll", queue); cancelAnimationFrame(frame); };
  }, []);
  return <svg ref={ref} aria-hidden className="pointer-events-none absolute inset-0 size-full"><path fill="none" stroke="var(--gold)" strokeLinecap="round" /></svg>;
}

/** A sentence that brightens word by word as it is scrolled through. Fully readable until then, and with reduced motion. */
export function Brighten({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!wantsMotion()) return;
    const words = [...el.children] as HTMLElement[]; let frame = 0;
    const draw = () => { frame = 0; const r = el.getBoundingClientRect(); if (r.top > innerHeight * 1.3 || r.bottom < -innerHeight) return; const k = (innerHeight * 0.86 - r.top) / (innerHeight * 0.5); words.forEach((w, i) => { w.style.opacity = String(Math.min(1, Math.max(0.16, 0.16 + (k * (words.length + 3) - i) * 0.4))); }); };
    const queue = () => { frame ||= requestAnimationFrame(draw); };
    addEventListener("scroll", queue, { passive: true });
    return () => { removeEventListener("scroll", queue); cancelAnimationFrame(frame); words.forEach((w) => { w.style.opacity = ""; }); };
  }, [text]);
  return <span ref={ref}>{text.split(" ").map((w, i) => <span key={i}>{w} </span>)}</span>;
}
