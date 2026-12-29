"use client";
import { useEffect, useSyncExternalStore } from "react";
import { useLang } from "@/i18n";

/** Registers the offline shell and tells people when the connection drops. */
export function Offline() {
  const { t } = useLang();
  const online = useSyncExternalStore((f) => { addEventListener("online", f); addEventListener("offline", f); return () => { removeEventListener("online", f); removeEventListener("offline", f); }; }, () => navigator.onLine, () => true);
  useEffect(() => { if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {}); }, []);
  if (online) return null;
  return <p role="status" className="fixed inset-x-0 bottom-0 z-30 bg-ink px-4 py-3 text-center text-surface">{t("You're offline. Your case is still here, but letters and questions need a connection.", "इंटरनेट नहीं है। आपका मामला यहीं है, पर पत्र और सवालों के लिए इंटरनेट चाहिए।")}</p>;
}
