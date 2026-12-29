import { addDays } from "../dates";

export type CalEvent = { id: string; date: string; title: string; details: string };
const compact = (d: string) => d.replace(/-/g, "");

export const googleUrl = (e: CalEvent) =>
  `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: e.title, details: e.details, dates: `${compact(e.date)}/${compact(addDays(e.date, 1))}` })}`;

/** iCalendar needs escaped text and lines of at most 75 bytes. */
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
function fold(line: string) {
  const out: string[] = []; let cur = "", size = 0;
  for (const ch of line) { const n = new TextEncoder().encode(ch).length; if (size + n > 73) { out.push(cur); cur = " "; size = 1; } cur += ch; size += n; }
  return [...out, cur].join("\r\n");
}
export function toIcs(events: CalEvent[], stamp: string) {
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SaathiClaim//EN", "CALSCALE:GREGORIAN",
    ...events.flatMap((e) => ["BEGIN:VEVENT", `UID:${e.id}@saathiclaim`, `DTSTAMP:${compact(stamp)}T000000Z`, `DTSTART;VALUE=DATE:${compact(e.date)}`, `DTEND;VALUE=DATE:${compact(addDays(e.date, 1))}`, `SUMMARY:${esc(e.title)}`, `DESCRIPTION:${esc(e.details)}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-P7D", `DESCRIPTION:${esc(e.title)}`, "END:VALARM", "END:VEVENT"]),
    "END:VCALENDAR", ""].map(fold).join("\r\n");
}
