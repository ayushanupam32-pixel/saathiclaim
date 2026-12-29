"use client";
import Image from "next/image";
import Link from "next/link";
import { useLang } from "@/i18n";
import { SAMPLES } from "@/lib/case/samples";

/** A piece of the road for each story: night lamps, the car, the first light. */
const VIEW = [["2-wide", "92% 0%", "none"], ["0-tall", "0% 100%", "translateY(-22%) scale(1.15)"], ["3-tall", "70% 100%", "translateY(-14%) scale(1.2)"]];

export function SampleCards() {
  const { t } = useLang();
  return <ul className="grid gap-4 sm:grid-cols-3">{SAMPLES.map((s, i) => <li key={s.id}><Link href={`/case?sample=${s.id}`} prefetch={false} className="on-deep group relative flex h-full min-h-[21rem] flex-col justify-end overflow-hidden rounded-card bg-deep p-5 text-on-deep transition-transform duration-200 ease-settle hover:-translate-y-1 sm:min-h-[27rem] lg:p-6">
    <span aria-hidden className="absolute inset-0 transition-transform duration-700 ease-settle group-hover:scale-[1.06]"><Image src={`/road/${VIEW[i][0]}.webp`} alt="" fill sizes="(min-width: 640px) 390px, 92vw" className="origin-top object-cover" style={{ objectPosition: VIEW[i][1], transform: VIEW[i][2] }} /></span>
    <span aria-hidden className="absolute inset-0 bg-linear-to-t from-night/95 from-30% via-night/65 via-55% to-transparent to-85%" />
    <h3 className="relative text-2xl">{t(s.title)}</h3><p className="relative mt-2">{t(s.summary)}</p><p className="relative mt-4 font-semibold"><span className="pen">{t(`Open sample, ${s.papers.length} papers`, `नमूना खोलें, ${s.papers.length} काग़ज़`)}</span></p>
  </Link></li>)}</ul>;
}
