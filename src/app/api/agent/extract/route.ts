import { getProvider } from "@/lib/ai";
import { extractInput, verifyFound } from "@/lib/ai/provider";
import { guardText } from "@/lib/documents/guard";
import { maskText } from "@/lib/documents/mask";
import { handle } from "@/lib/http";

export const POST = (req: Request) => handle(req, "extract", extractInput, async ({ text, today }) => {
  // The device already masks and checks the text. Both run again here in case a client skips them.
  const { clean, findings } = guardText(maskText(text).text);
  const ai = getProvider();
  return { provider: ai.name, facts: verifyFound(await ai.extract({ text: clean, today }), clean), flagged: findings.length };
});
