"use client";
import { useLang } from "@/i18n";
import { useCase, useReady } from "@/lib/case/store";
import { Compensation } from "../case/compensation";
import { PageTitle } from "../ui";

export function OfferPage() {
  const { t } = useLang();
  const { facts } = useCase();
  const ready = useReady();
  return <div className="mx-auto max-w-page px-4 pt-10"><PageTitle title={t("Is the offer fair?", "क्या प्रस्ताव सही है?")}>{t("When someone has died and the insurer offers a settlement, compare it with the method the Supreme Court set. Nothing you type here leaves this device.", "किसी की मृत्यु के बाद बीमा कंपनी समझौता दे, तो उसे सुप्रीम कोर्ट के तरीक़े से मिलाएँ। यहाँ लिखी बात इस फ़ोन से बाहर नहीं जाती।")}</PageTitle><Compensation key={String(ready)} age={facts.victimAge} income={facts.monthlyIncome} /></div>;
}
