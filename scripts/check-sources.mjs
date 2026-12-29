// Checks whether the official pages behind our rules have changed. It never edits a rule:
// a person reads the page, updates src/lib/rules if needed, then approves it.
//   npm run sources:check              compare every page with the approved copy
//   npm run sources:approve -- <id>    accept the current page (use "all" for every page)
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { SOURCES } from "../src/lib/rules/sources.ts";

const FILE = "data/source-status.json";
const old = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : { sources: {} };
const approve = process.argv[2] === "approve" ? process.argv[3] : null;

async function fingerprint(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(25_000), headers: { "User-Agent": "Mozilla/5.0 (compatible; rules-check)" } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const pdf = buf.subarray(0, 5).toString() === "%PDF-";
  if (!pdf && url.toLowerCase().includes(".pdf")) throw new Error("not a PDF");
  // For web pages keep only the words, without scripts, markup or digits-only counters.
  const body = pdf ? buf : buf.toString("utf8").replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&\w+;/g, " ").replace(/\b(visitor|last updated|posted on)[^.]{0,60}/gi, " ").replace(/\s+/g, " ").trim();
  if (!pdf && body.length < 400) throw new Error("page has no readable text");
  return createHash("sha256").update(body).digest("hex");
}

const now = new Date().toISOString();
const results = await Promise.all(Object.values(SOURCES).map(async (s) => {
  const was = old.sources[s.id] ?? {};
  try {
    const hash = await fingerprint(s.url);
    const accept = !was.approved || approve === s.id || approve === "all";
    return [s.id, { status: accept || hash === was.approved ? "ok" : "changed", approved: accept ? hash : was.approved, checkedAt: now }];
  } catch (e) {
    return [s.id, { ...was, status: was.status === "changed" ? "changed" : "unreachable", reason: String(e.cause?.code ?? e.message), triedAt: now }];
  }
}));
writeFileSync(FILE, JSON.stringify({ checkedAt: now, sources: Object.fromEntries(results) }, null, 2) + "\n");
for (const [id, r] of results) console.log(r.status.padEnd(12), id, r.reason ?? "");
if (results.some(([, r]) => r.status === "changed")) { console.log("\nA page changed. Read it, update the rule if needed, then approve it."); process.exitCode = 2; }
