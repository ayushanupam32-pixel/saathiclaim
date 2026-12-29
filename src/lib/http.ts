import type { z } from "zod";

/** Request limits held in memory: enough for one server, swap for a shared store when scaling out. */
const hits = new Map<string, { n: number; reset: number }>();
export function limited(req: Request, bucket: string, max = Number(process.env.RATE_LIMIT_PER_MINUTE) || 40) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  const key = `${bucket}:${ip}`;
  const h = hits.get(key);
  if (!h || h.reset < now) { hits.set(key, { n: 1, reset: now + 60_000 }); return null; }
  if (++h.n <= max) return null;
  const wait = Math.ceil((h.reset - now) / 1000);
  return Response.json({ error: "Too many requests. Try again shortly.", retryAfter: wait }, { status: 429, headers: { "Retry-After": String(wait) } });
}

/** Rate limit, size limit, JSON parsing and validation in one place. Never logs the body. */
export async function handle<T extends z.ZodType>(req: Request, bucket: string, schema: T, run: (data: z.infer<T>) => unknown | Promise<unknown>, headers: HeadersInit = {}) {
  const stop = limited(req, bucket);
  if (stop) return stop;
  let json: unknown;
  try {
    const text = await req.text();
    if (text.length > 100_000) return Response.json({ error: "Request is too large." }, { status: 413, headers });
    json = JSON.parse(text);
  } catch { return Response.json({ error: "Send valid JSON." }, { status: 400, headers }); }
  const parsed = schema.safeParse(json);
  if (!parsed.success) return Response.json({ error: "Some values are not valid.", issues: parsed.error.issues.slice(0, 10).map((i) => ({ path: i.path.join("."), message: i.message })) }, { status: 400, headers });
  try { return Response.json(await run(parsed.data), { headers: { "Cache-Control": "no-store", ...headers } }); }
  catch (e) {
    console.error(`[${bucket}]`, e instanceof Error ? e.name : "error");
    return Response.json({ error: "This service isn't working right now. Try again." }, { status: 502, headers });
  }
}
export const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
