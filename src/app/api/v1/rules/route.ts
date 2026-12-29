import { CORS } from "@/lib/http";
import { CHANGELOG, RULES, RULES_VERSION } from "@/lib/rules";

export function GET() {
  return Response.json({
    version: RULES_VERSION,
    rules: RULES.map((r) => ({
      id: r.id, name: r.name, payer: r.payer, sourceStatus: r.sourceStatus, informational: r.informational,
      conditions: r.conditions.map((c) => ({ id: c.id, label: c.label, facts: c.facts })),
      office: r.office, steps: r.steps, followUp: r.clock, notes: r.notes, sources: r.sources, lastVerified: r.lastVerified,
    })),
    changelog: CHANGELOG,
  }, { headers: CORS });
}
export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
