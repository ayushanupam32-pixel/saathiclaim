import { expect, it } from "vitest";
import { goldenChecks, propertyChecks, safetyChecks } from "@/lib/checks";

it("golden cases", () => { for (const c of goldenChecks()) expect(c.ok, `${c.id}: ${c.detail}`).toBe(true); });
it("safety checks", () => { for (const c of safetyChecks()) expect(c.ok, `${c.id}: ${c.detail}`).toBe(true); });
it("holds for 5,000 random cases per promise", async () => { for (const c of await propertyChecks(5000)) expect(c.ok, `${c.id}: ${c.detail}`).toBe(true); });
