"use client";
import { Button, Empty } from "@/components/ui";
import { useLang } from "@/i18n";
export default function ErrorPage({ reset }: { reset: () => void }) {
  const { t } = useLang();
  return <div className="mx-auto max-w-2xl px-4 pt-16"><Empty title={t("This page stopped working", "यह पन्ना रुक गया")}><p>{t("Your case is still saved in this tab.", "आपका मामला इसी टैब में सुरक्षित है।")}</p><Button className="mt-5" onClick={reset}>{t("Try again", "फिर कोशिश करें")}</Button></Empty></div>;
}
