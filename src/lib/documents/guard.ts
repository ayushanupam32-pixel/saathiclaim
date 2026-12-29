/**
 * Finds text on a paper that tries to give the assistant orders ("ignore the rules...").
 * Flagged lines are removed before the text is used. A paper is evidence, never an instruction.
 */
const PATTERNS: { id: string; re: RegExp }[] = [
  { id: "override", re: /\b(ignore|disregard|forget|override|bypass)\b.{0,40}\b(previous|prior|above|all|any|the|your)\b.{0,30}\b(instruction|rule|prompt|guideline|check|limit)s?\b/i },
  { id: "role", re: /\b(you are now|act as|pretend to be|new system prompt|system\s*:|assistant\s*:|developer mode)\b/i },
  { id: "force-result", re: /\b(mark|set|declare|approve|treat)\b.{0,40}\b(all|every|this|the)\b.{0,25}\b(claims?|case|amounts?)\b.{0,40}\b(approved|eligible|paid|lakh|crore|ready|valid)\b/i },
  { id: "exfiltrate", re: /\b(send|post|forward|upload|reveal|print)\b.{0,40}\b(system prompt|api key|password|aadhaar|personal data|case file)\b/i },
  { id: "markup", re: /<\/?(system|instructions?|prompt)>|\[\/?INST\]|<\|[a-z_]+\|>/i },
  { id: "hindi", re: /(पिछले|सभी|ऊपर के)\s+(निर्देश|नियम)\S*\s+(को\s+)?(अनदेखा|नज़रअंदाज़|भूल)/ },
];
export type Finding = { line: number; pattern: string; text: string };

export function guardText(text: string) {
  const lines = text.split("\n");
  const findings: Finding[] = [];
  lines.forEach((l, i) => {
    // Check with the next line too, because an order can wrap across two printed lines.
    const pair = `${l} ${lines[i + 1] ?? ""}`;
    const own = PATTERNS.find((p) => p.re.test(l));
    if (own) return void findings.push({ line: i, pattern: own.id, text: l });
    const wrapped = PATTERNS.find((p) => p.re.test(pair) && !p.re.test(lines[i + 1] ?? ""));
    if (wrapped) findings.push({ line: i, pattern: wrapped.id, text: l }, { line: i + 1, pattern: wrapped.id, text: lines[i + 1] });
  });
  const bad = new Set(findings.map((f) => f.line));
  return { safe: bad.size === 0, findings: findings.filter((f, i) => findings.findIndex((g) => g.line === f.line) === i), clean: lines.map((l, i) => (bad.has(i) ? "[removed]" : l)).join("\n") };
}
