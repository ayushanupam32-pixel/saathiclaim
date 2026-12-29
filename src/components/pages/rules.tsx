"use client";
import { ExternalLink } from "lucide-react";
import status from "../../../data/source-status.json";
import { useLang } from "@/i18n";
import { formatDate } from "@/lib/dates";
import { rupees } from "@/lib/money";
import { CHANGELOG, RULES, RULES_VERSION, RULE_BY_ID } from "@/lib/rules";
import { Badge, Card, PageTitle } from "../ui";

type Status = { status: string; checkedAt?: string };
export function RulesPage() {
  const { lang, t } = useLang();
  const states = status.sources as Record<string, Status | undefined>;
  return (
    <div className="mx-auto max-w-page px-4 pt-10">
      <PageTitle title={t("Rules and official sources", "नियम और सरकारी स्रोत")}>{t("Amounts and time limits come only from government and regulator sites. If we can't confirm one there, we say so and leave it out of your total.", "राशि और समय-सीमा केवल सरकारी और नियामक साइटों से हैं। जो वहाँ पुष्ट न हो, हम बताते हैं और कुल में नहीं जोड़ते।")}</PageTitle>
      <p className="mb-6 text-muted">{t("Version", "संस्करण")} {RULES_VERSION}. {t("Pages last compared on", "पन्ने आख़िरी बार मिलाए गए")} {formatDate(status.checkedAt.slice(0, 10), lang)}. {t("A person reviews every change before a rule is updated.", "नियम बदलने से पहले हर बदलाव को एक व्यक्ति देखता है।")}</p>
      <ul className="space-y-4">{RULES.map((r) => {
        const changed = r.sources.some((s) => states[s.id]?.status === "changed");
        const death = r.amount({ incidentType: "death" }), hurt = r.amount({ incidentType: "grievous" });
        return (
          <li key={r.id}><Card id={r.id}>
            <div className="flex flex-wrap items-start justify-between gap-2"><h2 className="max-w-xl text-xl">{t(r.name)}</h2>{r.sourceStatus === "unverified" ? <Badge tone="warn">{t("Not confirmed officially", "सरकारी पुष्टि नहीं")}</Badge> : changed ? <Badge tone="warn">{t("Under review: a source changed", "समीक्षा में: स्रोत बदला है")}</Badge> : <Badge tone="ok">{t("Official source", "सरकारी स्रोत")}</Badge>}</div>
            {death.value || hurt.value ? <p className="mt-1">{r.id === "HIT_RUN" || r.id === "MACT" ? `${t("Death", "मृत्यु")} ${rupees(death.value!)}, ${t("serious injury", "गंभीर चोट")} ${rupees(hurt.value!)}` : `${rupees(death.value ?? hurt.value!)} ${t(death.label)}`}</p> : <p className="mt-1 text-muted">{t(death.label)}</p>}
            <h3 className="mt-3 font-semibold">{t("Conditions", "शर्तें")}</h3><ul className="list-disc pl-5">{r.conditions.map((c) => <li key={c.id}>{t(c.label)}</li>)}</ul>
            <h3 className="mt-3 font-semibold">{t("Time limit", "समय-सीमा")}</h3><p>{t(r.deadline({}).label)}</p>
            <h3 className="mt-3 font-semibold">{t("Sources", "स्रोत")}</h3>
            <ul>{r.sources.map((s) => <li key={s.id}><a href={s.url} target="_blank" rel="noreferrer" className="inline-flex min-h-8 items-center gap-1 text-primary underline">{s.title}<ExternalLink size={16} aria-hidden /></a>{states[s.id]?.status === "unreachable" && <span className="text-base text-muted"> ({t("our automatic check can't open this page", "हमारी स्वचालित जाँच यह पन्ना नहीं खोल पाती")})</span>}</li>)}</ul>
            <p className="mt-2 text-base text-muted">{t("Last read by us", "हमने आख़िरी बार पढ़ा")}: {formatDate(r.lastVerified, lang)}</p>
          </Card></li>);
      })}</ul>
      <h2 className="mb-3 mt-12 text-2xl">{t("What changed", "क्या बदला")}</h2>
      <Card className="divide-y divide-line py-2">{CHANGELOG.map((c) => <div key={c.text.en} className="py-3"><p className="text-base text-muted">{formatDate(c.date, lang)}, {c.rules.map((id) => t(RULE_BY_ID[id].short)).join(", ")}</p><p>{t(c.text)}</p></div>)}</Card>
    </div>
  );
}
