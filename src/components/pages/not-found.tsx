"use client";
import Image from "next/image";
import { useLang } from "@/i18n";
import { ButtonLink } from "../ui";
export function NotFound() {
  const { t } = useLang();
  return (
    <div className="on-deep relative mx-2 mt-2 min-h-[76svh] overflow-hidden rounded-panel bg-deep px-6 py-20 text-on-deep sm:mx-4 sm:px-14">
      <Image src="/road/3-wide.webp" alt="" fill sizes="100vw" className="object-cover object-[80%_100%]" /><span aria-hidden className="absolute inset-0 bg-linear-to-b from-deep/80 to-transparent to-75%" />
      <div className="relative"><h1 className="display-2 max-w-[8em]">{t("We can't find that page", "यह पन्ना नहीं मिला")}</h1><p className="mt-5 max-w-lg text-xl">{t("The link may be old. Your case is still open in this tab.", "लिंक पुराना हो सकता है। आपका मामला इसी टैब में खुला है।")}</p><ButtonLink href="/case" variant="paper" className="mt-8">{t("Go to my case", "मेरे मामले पर जाएँ")}</ButtonLink></div>
    </div>
  );
}
