import { z } from "zod";
import { todayInIndia } from "@/lib/dates";
import { CORS, handle } from "@/lib/http";
import { evaluate, factsSchema } from "@/lib/rules";

const schema = z.object({ facts: factsSchema, today: z.iso.date().optional() }).strict();
export const POST = (req: Request) => handle(req, "evaluate", schema, ({ facts, today }) => evaluate(facts, today ?? todayInIndia()), CORS);
export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
