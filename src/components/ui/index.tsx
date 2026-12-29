"use client";
import Link from "next/link";
import { useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { X } from "lucide-react";
import { useLang } from "@/i18n";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

const VARIANT = {
  primary: "bg-primary text-on-primary hover:bg-primary-strong border-transparent",
  paper: "bg-on-deep text-primary hover:bg-white hover:text-primary-strong border-transparent",
  secondary: "bg-surface text-ink border-field hover:border-ink hover:bg-soft",
  dark: "bg-transparent text-on-deep border-on-deep/45 hover:bg-on-deep hover:text-ink hover:border-on-deep",
  quiet: "bg-transparent text-primary border-transparent hover:bg-soft",
  danger: "bg-surface text-danger border-line hover:border-danger",
};
const button = (v: keyof typeof VARIANT, small?: boolean) =>
  cx("inline-flex items-center justify-center gap-2 rounded-full border-2 font-semibold text-center transition-[background-color,border-color,color,transform] duration-150 active:translate-y-px disabled:opacity-50 disabled:active:translate-y-0", small ? "min-h-11 px-4 text-base" : "min-h-13 px-6", VARIANT[v]);

/** Main buttons: the gold line fills in under them on hover; links also carry an arrow. */
const leads = (v: keyof typeof VARIANT, small?: boolean) => !small && (v === "primary" || v === "paper");

/** `loading` keeps the button's size, blocks a second press and tells screen readers it is busy. */
export function Button({ variant = "primary", small, loading, className, children, ...p }: ComponentProps<"button"> & { variant?: keyof typeof VARIANT; small?: boolean; loading?: boolean }) {
  return <button type="button" {...p} disabled={p.disabled || loading} aria-busy={loading || undefined} className={cx(button(variant, small), leads(variant, small) && "go", className)}>{loading && <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />}{children}</button>;
}
export function ButtonLink({ variant = "primary", small, className, children, ...p }: ComponentProps<typeof Link> & { variant?: keyof typeof VARIANT; small?: boolean }) {
  return <Link {...p} className={cx(button(variant, small), leads(variant, small) && "go", className)}>{children}{leads(variant, small) && <span aria-hidden className="arrow">→</span>}</Link>;
}
/** `deep` is the sage green card kept for the one number that matters on a page. */
export function Card({ className, deep, ...p }: ComponentProps<"section"> & { deep?: boolean }) {
  return <section {...p} className={cx("rounded-card border p-5 sm:p-6", deep ? "on-deep border-trust bg-trust text-on-deep" : "border-line bg-surface", className)} />;
}
const TONE = { ok: "bg-trust-soft text-trust", warn: "bg-warn-soft text-warn", danger: "bg-danger-soft text-danger", plain: "bg-bg text-muted" };
export function Badge({ tone = "plain", children }: { tone?: keyof typeof TONE; children: ReactNode }) {
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-[0.9375rem] font-medium", TONE[tone])}>{children}</span>;
}
export function Notice({ tone = "plain", title, children, role }: { tone?: keyof typeof TONE; title?: string; children?: ReactNode; role?: string }) {
  return <div role={role} className={cx("rounded-control px-4 py-3", tone === "plain" ? "border border-line bg-surface text-muted" : TONE[tone])}>{title && <p className="font-semibold">{title}</p>}{children}</div>;
}
export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return <header className="mb-8"><h1 className="text-4xl sm:text-5xl">{title}</h1>{children && <p className="mt-3 max-w-2xl text-lg text-muted">{children}</p>}</header>;
}
const control = "w-full min-h-12 rounded-control border border-field bg-surface px-3 py-2 text-ink transition-colors hover:border-ink placeholder:text-muted";
export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return <label className="block"><span className="mb-1 block font-medium">{label}</span>{hint && <span className="mb-1 block text-base text-muted">{hint}</span>}{children}{error && <span role="alert" className="mt-1 block text-danger">{error}</span>}</label>;
}
export const Input = ({ className, ...p }: ComponentProps<"input">) => <input {...p} className={cx(control, className)} />;
export const Select = ({ className, ...p }: ComponentProps<"select">) => <select {...p} className={cx(control, className)} />;
export const Textarea = ({ className, ...p }: ComponentProps<"textarea">) => <textarea {...p} className={cx(control, className)} />;
export function Check({ label, sub, ...p }: Omit<ComponentProps<"input">, "type"> & { label: ReactNode; sub?: ReactNode }) {
  return <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5"><input type="checkbox" {...p} className="mt-1 size-5 shrink-0 accent-[var(--primary)]" /><span>{label}{sub && <span className="block text-base text-muted">{sub}</span>}</span></label>;
}
export function Disclosure({ title, children, open }: { title: ReactNode; children: ReactNode; open?: boolean }) {
  return <details open={open} className="group border-t border-line pt-3"><summary className="min-h-11 py-2 font-medium text-primary">{title}</summary><div className="pb-2 pt-1">{children}</div></details>;
}
/** Native dialog: traps focus and closes with Escape. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useLang();
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} className="m-auto w-[min(46rem,94vw)] max-h-[92dvh] rounded-card bg-surface p-0 text-ink backdrop:bg-black/60">
      <div className="p-5"><div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-xl">{title}</h2><button type="button" onClick={onClose} aria-label={t("Close", "बंद करें")} className="grid size-11 shrink-0 place-items-center rounded-control hover:bg-bg"><X aria-hidden /></button></div>{children}</div>
    </dialog>
  );
}
export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return <Card className="py-10 text-center"><h2 className="text-2xl">{title}</h2><div className="mx-auto mt-2 max-w-md text-muted">{children}</div></Card>;
}
export { cx };
