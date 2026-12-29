"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLang } from "@/i18n";
import { readStory } from "@/lib/case/pipeline";
import { patchCase, setCase, useCase } from "@/lib/case/store";
import type { Relation } from "@/lib/case/types";
import { Button, Card, Check, cx, Disclosure, Field, Input, PageTitle, Textarea } from "../ui";
import { VoiceButton } from "../ui/speech";
import { SampleCards } from "./sample-cards";

const RELATIONS: [Relation, string, string][] = [["husband", "My husband", "मेरे पति"], ["wife", "My wife", "मेरी पत्नी"], ["father", "My father", "मेरे पिता"], ["mother", "My mother", "मेरी माँ"], ["son", "My son", "मेरा बेटा"], ["daughter", "My daughter", "मेरी बेटी"], ["self", "Me", "मैं ख़ुद"], ["helper", "Someone I'm helping", "जिसकी मैं मदद कर रहा/रही हूँ"]];
const URGENT: [string, string, string][] = [
  ["treat", "Tell the hospital it was a road accident and ask for PM RAHAT cashless treatment.", "अस्पताल को बताएँ कि यह सड़क हादसा है और PM RAHAT कैशलेस इलाज माँगें।"],
  ["police", "Get the accident recorded at the police station. Ask for a free FIR copy.", "थाने में हादसा दर्ज कराएँ। FIR की मुफ़्त प्रति माँगें।"],
  ["photos", "Take photos of the place, the vehicles and any injuries.", "जगह, वाहनों और चोटों की फ़ोटो लें।"],
  ["witness", "Write down the names and numbers of people who saw it.", "देखने वालों के नाम और नंबर लिख लें।"],
  ["sign", "Don't sign a settlement or a blank paper for anyone.", "किसी के लिए समझौते या कोरे काग़ज़ पर दस्तख़त न करें।"],
];

export function StoryStep() {
  const { t } = useLang();
  const c = useCase();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [missing, setMissing] = useState(false);
  const next = async () => {
    if (!c.relation) { setMissing(true); document.getElementById("who")?.scrollIntoView({ block: "center" }); return; }
    setBusy(true);
    await readStory().catch(() => {});
    router.push("/case/papers");
  };
  return (
    <div className="max-w-3xl">
      <PageTitle title={t("Tell us what happened", "बताइए क्या हुआ")}>{t("Say as much or as little as you like. You can change it later.", "जितना चाहें उतना बताएँ। बाद में बदल सकते हैं।")}</PageTitle>
      <div className="space-y-6">
        <Card>
          <fieldset id="who"><legend className="mb-3 text-xl font-semibold">{t("Who was in the accident?", "हादसा किसके साथ हुआ?")}</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{RELATIONS.map(([id, en, hi]) => <label key={id} className={cx("flex min-h-13 cursor-pointer items-center justify-center rounded-control border px-2 py-2 text-center has-focus-visible:outline-3 has-focus-visible:outline-primary", c.relation === id ? "border-ink bg-primary font-semibold text-on-primary" : "border-field transition-colors hover:border-ink hover:bg-soft")}><input type="radio" name="relation" className="sr-only" checked={c.relation === id} onChange={() => { patchCase({ relation: id }); setMissing(false); }} />{t(en, hi)}</label>)}</div>
            {missing && <p role="alert" className="mt-2 text-danger">{t("Choose who was in the accident.", "चुनें कि हादसा किसके साथ हुआ।")}</p>}
          </fieldset>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label={c.relation === "self" ? t("Your name", "आपका नाम") : t("Their name", "उनका नाम")}><Input value={c.personName} maxLength={80} autoComplete="off" onChange={(e) => patchCase({ personName: e.target.value })} /></Field>
            {c.relation !== "self" && <Field label={t("Your name", "आपका नाम")}><Input value={c.claimantName} maxLength={80} autoComplete="off" onChange={(e) => patchCase({ claimantName: e.target.value })} /></Field>}
          </div>
          <p className="mt-2 text-base text-muted">{t("Names stay on this device. We use them only to fill in your letters.", "नाम इसी फ़ोन में रहते हैं। केवल आपके पत्र भरने के काम आते हैं।")}</p>
        </Card>
        <Card>
          <Field label={t("What happened?", "क्या हुआ?")} hint={t("The date, the place, the vehicle, and what happened to them.", "तारीख, जगह, वाहन, और उन्हें क्या हुआ।")}><Textarea rows={6} maxLength={4000} value={c.story} onChange={(e) => patchCase({ story: e.target.value })} /></Field>
          <div className="mt-3"><VoiceButton onText={(s) => setCase((x) => ({ ...x, story: `${x.story} ${s}`.trim() }))} /></div>
        </Card>
        <Card className="py-3"><details><summary className="min-h-11 py-2 text-lg font-semibold">{t("Did it happen in the last 48 hours?", "क्या यह पिछले 48 घंटों में हुआ?")}</summary>
          <div className="pb-2">{URGENT.map(([id, en, hi]) => <Check key={id} label={t(en, hi)} checked={c.urgent.includes(id)} onChange={(e) => patchCase({ urgent: e.target.checked ? [...c.urgent, id] : c.urgent.filter((u) => u !== id) })} />)}</div></details></Card>
        <Button onClick={next} disabled={busy} className="w-full sm:w-auto">{busy ? t("Reading your story…", "आपकी बात पढ़ रहे हैं…") : t("Next: add papers", "आगे: काग़ज़ जोड़ें")}</Button>
        <Disclosure title={t("No papers with you? Try a sample case", "काग़ज़ पास नहीं? नमूना देखें")}><SampleCards /></Disclosure>
      </div>
    </div>
  );
}
