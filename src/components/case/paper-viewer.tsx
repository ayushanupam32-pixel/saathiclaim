"use client";
import { useLang } from "@/i18n";
import { images } from "@/lib/case/store";
import type { CaseDoc } from "@/lib/case/types";
import { Dialog } from "../ui";

export const imageOf = (d: CaseDoc) => d.imageUrl ?? images.get(d.id);
export const KIND: Record<string, [string, string]> = { fir: ["FIR", "FIR"], policy: ["Insurance policy", "बीमा पॉलिसी"], passbook: ["Bank passbook", "बैंक पासबुक"], hospital: ["Hospital record", "अस्पताल का काग़ज़"], death_cert: ["Death certificate", "मृत्यु प्रमाणपत्र"], salary: ["Salary slip", "वेतन पर्ची"], unknown: ["Paper we couldn't name", "अनजान काग़ज़"] };

/** Shows the photo with the exact line marked. The photo never leaves the device. */
export function PaperViewer({ doc, line, onClose }: { doc: CaseDoc; line?: number; onClose: () => void }) {
  const { t } = useLang();
  const src = imageOf(doc);
  const box = line !== undefined ? doc.lines[line]?.box : undefined;
  return (
    <Dialog title={t(...KIND[doc.parsed.kind])} onClose={onClose}>
      {src ? (
        <div className="relative">
          <img src={src} alt={t("Photo of the paper", "काग़ज़ की फ़ोटो")} className="w-full" />
          {box && <div data-testid="mark" className="absolute border-2 border-warn bg-warn/15" style={{ left: `${box.x0 * 100 - 1}%`, top: `${box.y0 * 100 - 0.6}%`, width: `${(box.x1 - box.x0) * 100 + 2}%`, height: `${(box.y1 - box.y0) * 100 + 1.2}%` }} />}
        </div>
      ) : (
        <><p className="mb-3 text-muted">{t("The photo isn't kept after the page reloads. This is the text we read, with personal details hidden.", "पन्ना दोबारा खुलने पर फ़ोटो नहीं रहती। यह पढ़ा गया लेख है, निजी जानकारी छिपी है।")}</p><pre className="whitespace-pre-wrap rounded-control bg-bg p-3 font-sans">{doc.masked.map((l, i) => <span key={i} className={i === line ? "bg-warn-soft font-semibold" : ""}>{l}{"\n"}</span>)}</pre></>
      )}
    </Dialog>
  );
}
