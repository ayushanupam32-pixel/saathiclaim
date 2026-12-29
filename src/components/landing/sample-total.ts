import { evaluate, type Facts } from "@/lib/rules";

/** The first sample's facts, so every number on the landing page comes from the live rules. */
const FACTS: Facts = { incidentType: "death", accidentDate: "2026-11-28", vehicleIdentified: false, victimAge: 38, victimRole: "own_vehicle", isRegisteredOwner: true, hadLicence: true, ownPolicyActive: true, ownPolicyHasPA: true, paSumInsured: 1_500_000, pmsbyDebited: true, pmjjbyDebited: true, hasRupayJanDhan: true, lastCardUse: "2026-11-02", janDhanAfterAug2018: true };
export const sampleResult = () => {
  const r = evaluate(FACTS, "2026-12-20");
  return { total: r.confirmedTotal, claims: r.results.filter((x) => x.status === "eligible" && !x.informational && x.amount.value) };
};
