import { z } from "zod";
import { CORS } from "@/lib/http";
import { RULES_VERSION, compensationSchema, factsSchema } from "@/lib/rules";

/* Built from the same schemas that validate requests, so the description can't go out of date. */
const json = (schema: unknown) => ({ content: { "application/json": { schema } } });
const responses = { 200: { description: "Result" }, 400: { description: "A value is not valid" }, 429: { description: "Too many requests" } };
const js = (s: z.ZodType) => z.toJSONSchema(s, { io: "input", unrepresentable: "any" });

export const GET = () => Response.json({
  openapi: "3.1.0",
  info: { title: "SaathiClaim rules API", version: RULES_VERSION, description: "Road accident entitlements in India. Information, not legal advice. Send no names or ID numbers." },
  paths: {
    "/api/v1/rules": { get: { summary: "List every rule with its official sources", responses: { 200: responses[200] } } },
    "/api/v1/evaluate": { post: { summary: "Check facts against every rule", requestBody: { required: true, ...json({ type: "object", required: ["facts"], properties: { facts: js(factsSchema), today: { type: "string", format: "date" } } }) }, responses } },
    "/api/v1/compensation": { post: { summary: "Estimate compensation and check an offer", requestBody: { required: true, ...json(js(compensationSchema)) }, responses } },
  },
}, { headers: CORS });
