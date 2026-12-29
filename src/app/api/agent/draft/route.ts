import { getProvider } from "@/lib/ai";
import { allowedInLetter, mockProvider } from "@/lib/ai/mock";
import { draftInput } from "@/lib/ai/provider";
import { verifyLetter } from "@/lib/ai/verify";
import { handle } from "@/lib/http";

export const POST = (req: Request) => handle(req, "draft", draftInput, async (input) => {
  const allowed = allowedInLetter(input);
  const ai = getProvider();
  let provider: string = ai.name;
  let paragraphs: string[] = [];
  let checks: ReturnType<typeof verifyLetter> = [];
  // One retry, then the fixed template: a letter that fails its checks is never returned.
  for (let i = 0; i < 2 && !(checks.length && checks.every((c) => c.ok)); i++) {
    try { paragraphs = await ai.draft(input); checks = verifyLetter(paragraphs, allowed); } catch { checks = []; }
  }
  if (!checks.length || checks.some((c) => !c.ok)) {
    provider = "template";
    paragraphs = await mockProvider.draft(input);
    checks = verifyLetter(paragraphs, allowed);
  }
  return { provider, paragraphs, checks };
});
