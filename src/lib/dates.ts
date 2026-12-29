/** Date helpers. All dates in the app are plain ISO days ("2026-12-20"), handled in UTC. */
const DAY = 86_400_000;
const parse = (iso: string) => new Date(`${iso}T00:00:00Z`);
const toIso = (d: Date) => d.toISOString().slice(0, 10);

export const isIsoDate = (s: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(parse(s).getTime()) && toIso(parse(s)) === s;

export const addDays = (iso: string, days: number) => toIso(new Date(parse(iso).getTime() + days * DAY));

/** Adds calendar months, clamping to the month's last day (31 Aug + 6 months = 28 Feb). */
export function addMonths(iso: string, months: number) {
  const d = parse(iso);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return toIso(d);
}

export const daysBetween = (from: string, to: string) =>
  Math.round((parse(to).getTime() - parse(from).getTime()) / DAY);

/** Today in India, whatever the device's time zone. */
export const todayInIndia = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

export const formatDate = (iso: string, lang: "en" | "hi" = "en") =>
  new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  }).format(parse(iso));
