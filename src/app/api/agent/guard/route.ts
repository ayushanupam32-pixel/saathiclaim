import { guardInput } from "@/lib/ai/provider";
import { guardText } from "@/lib/documents/guard";
import { handle } from "@/lib/http";
export const POST = (req: Request) => handle(req, "guard", guardInput, ({ text }) => guardText(text));
