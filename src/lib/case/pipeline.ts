"use client";
import { guardText } from "../documents/guard";
import { maskText } from "../documents/mask";
import { readImage } from "../documents/ocr";
import { parseDocument } from "../documents/parse";
import type { Found, Line } from "../documents/types";
import { api } from "./api";
import { addFound, refreshCombined, setFact } from "./facts-merge";
import { SAMPLES } from "./samples";
import { caseToday, getCase, images, logged, setCase } from "./store";
import { emptyCase, type Case, type CaseDoc } from "./types";

export type Stage = "read" | "mask" | "guard" | "understand" | "match";
export type Progress = (stage: Stage, paper: number, share: number) => void;

/** Mask, check and parse lines from one paper. Pure, so tests can run it without a browser. */
export function processLines(id: string, name: string, lines: Line[], confidence: number, names: string[], person: string): CaseDoc {
  const raw = lines.map((l) => l.text);
  const { text, counts } = maskText(raw.join("\n"), names);
  const guard = guardText(raw.join("\n"));
  const bad = new Set(guard.findings.map((f) => f.line));
  const masked = text.split("\n").map((l, i) => (bad.has(i) ? "[removed]" : l));
  const parsed = parseDocument(raw.map((l, i) => (bad.has(i) ? "" : l)), masked, person);
  // Positions and masked text are enough from here on; the original words are dropped.
  return { id, name, lines: lines.map((l, i) => ({ text: masked[i], box: l.box })), masked, hidden: counts, findings: guard.findings.map((f) => ({ ...f, text: maskText(f.text, names).text })), parsed, confidence };
}

export function addDocToCase(c: Case, doc: CaseDoc): Case {
  return refreshCombined(addFound({ ...c, docs: [...c.docs, doc], confirmed: false }, doc.parsed.found, "paper", doc.id));
}

export async function addPapers(files: { name: string; src: Blob | string }[], progress: Progress) {
  const failed: string[] = [];
  const added: CaseDoc[] = [];
  for (const [n, f] of files.entries()) {
    try {
      progress("read", n, 0);
      const { lines, confidence } = await readImage(f.src, (p) => progress("read", n, p));
      if (lines.map((l) => l.text).join("").replace(/\W/g, "").length < 20) { failed.push(f.name); continue; }
      const c = getCase();
      progress("mask", n, 1);
      const id = crypto.randomUUID().slice(0, 8);
      const doc = processLines(id, f.name, lines, confidence, [c.personName, c.claimantName], c.personName);
      if (typeof f.src === "string") doc.imageUrl = f.src; else images.set(id, URL.createObjectURL(f.src));
      progress("guard", n, 1);
      added.push(doc);
      setCase((cur) => logged(addDocToCase(cur, doc), "paper_read", `${doc.parsed.kind}, ${Object.values(doc.hidden).reduce((a, b) => a + b, 0)} hidden, ${doc.findings.length} flagged`));
    } catch { failed.push(f.name); }
  }
  if (added.length) {
    progress("understand", files.length - 1, 0);
    await understand(added.map((d) => d.masked.join("\n")).join("\n\n"), "paper").catch(() => {});
    progress("match", files.length - 1, 1);
  }
  return { failed, added };
}

/** Sends masked text to the language provider for anything the fixed patterns missed. */
async function understand(text: string, source: "story" | "paper") {
  const today = caseToday(getCase());
  setCase((c) => ({ ...c, aiSaw: `${c.aiSaw}${c.aiSaw ? "\n\n" : ""}${text}`.slice(-20_000) }));
  const { facts, provider } = await api.extract({ text, today });
  setCase((c) => {
    let next = c;
    if (source === "story") next = addFound(c, facts as Found[], "story");
    // Paper facts found by the model only fill gaps; they never replace what the patterns read.
    else for (const f of facts) if (next.facts[f.fact] === undefined) {
      const doc = next.docs.find((d) => d.masked.some((l) => l.includes(f.quote)));
      if (doc) next = setFact(next, f.fact, f.value, { source: "paper", docId: doc.id, line: doc.masked.findIndex((l) => l.includes(f.quote)), quote: f.quote, confirmed: false });
    }
    return logged(refreshCombined(next), source === "story" ? "story_read" : "papers_understood", provider);
  });
}

export async function readStory() {
  const c = getCase();
  if (c.relation === "self") setCase((x) => ({ ...x, claimantName: x.personName }));
  if (!c.story.trim()) return;
  const masked = guardText(maskText(c.story, [c.personName, c.claimantName]).text).clean;
  await understand(masked, "story");
}

export function startSample(id: string) {
  const s = SAMPLES.find((x) => x.id === id);
  if (!s) return false;
  setCase({ ...emptyCase(), sampleId: s.id, asOf: s.asOf, relation: s.relation, personName: s.personName, claimantName: s.claimantName, story: s.story });
  return true;
}
