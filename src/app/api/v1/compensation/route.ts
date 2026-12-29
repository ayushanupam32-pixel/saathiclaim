import { todayInIndia } from "@/lib/dates";
import { CORS, handle } from "@/lib/http";
import { compensationSchema, estimate } from "@/lib/rules";

export const POST = (req: Request) => handle(req, "compensation", compensationSchema, (i) => estimate(i, todayInIndia()), CORS);
export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
