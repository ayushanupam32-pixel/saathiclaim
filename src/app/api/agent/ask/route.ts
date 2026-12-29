import { getProvider } from "@/lib/ai";
import { mockProvider } from "@/lib/ai/mock";
import { askInput } from "@/lib/ai/provider";
import { guardText } from "@/lib/documents/guard";
import { maskText } from "@/lib/documents/mask";
import { rupees } from "@/lib/money";
import { evaluate, RULE_BY_ID } from "@/lib/rules";
import { handle } from "@/lib/http";

const CRISIS = /suicid|kill myself|end my life|want to die|don'?t want to live|आत्महत्या|मर जाना चाह|जीना नहीं चाह|khudkushi|marna chaht/i;

export const POST = (req: Request) => handle(req, "ask", askInput, async (input) => {
  const { question, lang, facts, today } = input;
  // Fixed answer, checked before any model sees the message.
  if (CRISIS.test(question)) return { provider: "fixed", crisis: true, sources: [], answer: lang === "hi" ? "मुझे अफ़सोस है कि आप इतने दर्द में हैं। कृपया अभी Tele-MANAS को 14416 पर फ़ोन करें। यह मुफ़्त है और दिन-रात खुला है। ख़तरा हो तो 112 पर फ़ोन करें।" : "I'm sorry you are in this much pain. Please call Tele-MANAS on 14416 now. It is free and open day and night. If you are in danger, call 112." };
  if (!guardText(question).safe) return { provider: "fixed", sources: [], answer: lang === "hi" ? "मैं केवल दावों, काग़ज़ों और तारीखों के सवालों में मदद कर सकता हूँ।" : "I can only help with questions about claims, papers and dates." };

  const safe = { ...input, question: maskText(question).text };
  const ai = getProvider();
  let provider: string = ai.name;
  let out = await ai.ask(safe).catch(() => null);
  // Any rupee amount in the answer must exist in the rules for this case.
  if (out && ai.name !== "mock") {
    const e = evaluate(facts, today);
    const known = [e.confirmedTotal, e.possibleTotal, 20, 436, ...e.results.map((r) => r.amount.value), ...Object.values(facts)].filter((n) => typeof n === "number").map((n) => rupees(n as number));
    if ((out.answer.match(/₹\s?[\d,]+/g) ?? []).some((a) => !known.includes(a.replace(/\s/g, "").replace(/,$/, "")))) out = null;
  }
  if (!out) { provider = "template"; out = await mockProvider.ask(safe); }
  const sources = [...new Map(out.ruleIds.flatMap((id) => RULE_BY_ID[id]?.sources ?? []).map((s) => [s.id, s])).values()].slice(0, 3);
  return { provider, answer: out.answer, sources };
});
