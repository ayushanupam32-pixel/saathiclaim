"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ButtonLink, Empty } from "../ui";
import { useLang } from "@/i18n";
import { startSample } from "@/lib/case/pipeline";
import { setFact } from "@/lib/case/facts-merge";
import { decodeFacts } from "@/lib/case/share";
import { getCase, logged, setCase, useReady } from "@/lib/case/store";
import { emptyCase } from "@/lib/case/types";
import type { FactKey } from "@/lib/rules";

/** /case continues the open case. ?sample=id starts a sample. #c=... opens facts shared from another phone. */
export function OpenCase() {
  const router = useRouter();
  const { t } = useLang();
  const ready = useReady();
  const damaged = ready && location.hash.startsWith("#c=") && !decodeFacts(location.hash.slice(3));
  useEffect(() => {
    if (location.hash.startsWith("#c=")) {
      const facts = decodeFacts(location.hash.slice(3));
      if (!facts) return;
      let c = emptyCase();
      for (const [k, v] of Object.entries(facts)) c = setFact(c, k as FactKey, v, { source: "shared", confirmed: false });
      setCase(logged({ ...c, confirmed: true }, "opened_shared"));
      history.replaceState(null, "", "/case");
      return router.replace("/case/owed");
    }
    const sample = new URLSearchParams(location.search).get("sample");
    if (sample && startSample(sample)) return router.replace("/case/papers");
    const c = getCase();
    router.replace(c.confirmed ? "/case/owed" : c.docs.length ? "/case/check" : c.relation ? "/case/papers" : "/case/story");
  }, [router]);
  if (damaged) return <Empty title={t("This link is damaged", "यह लिंक ख़राब है")}><p>{t("Part of it may be missing. Ask for the link or code again.", "इसका कुछ हिस्सा छूट गया होगा। लिंक या कोड फिर से माँगें।")}</p><ButtonLink href="/case/story" className="mt-4">{t("Start your case", "अपना मामला शुरू करें")}</ButtonLink></Empty>;
  return <p className="py-20 text-center text-muted" role="status">{t("Opening your case…", "आपका मामला खुल रहा है…")}</p>;
}
