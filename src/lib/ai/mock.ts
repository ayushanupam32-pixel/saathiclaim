import { addDays, addMonths, daysBetween, formatDate } from "../dates";
import { DOCS, RULES, RULE_BY_ID, evaluate, type RuleId } from "../rules";
import { rupees } from "../money";
import { datesIn } from "../documents/parse";
import type { AiProvider, FoundFact } from "./provider";

/* PRACTICE PROVIDER. No model is called: these are plain keyword rules and templates. */

const STORY: [FoundFact["fact"], unknown, RegExp][] = [
  ["incidentType", "death", /\b(died|dead|passed away|killed|death|no more|expired)\b|मृत्यु|मौत|गुज़र|गुजर|नहीं रहे|nahi rahe|guzar gay/i],
  ["incidentType", "disability", /amputat\w*|lost (his|her|their|my) (leg|hand|arm|foot|eye)|paraly[sz]ed|अपाहिज|विकलांग/i],
  ["incidentType", "grievous", /fractur\w*|broken|surgery|\bicu\b|serious(ly)? (hurt|injur\w*)|फ्रैक्चर|हड्डी|ऑपरेशन|गंभीर/i],
  ["vehicleIdentified", false, /(ran|sped|drove|fled) away|hit[ -]and[ -]run|didn'?t stop|did not stop|unknown (vehicle|car|truck)|भाग गय\S*|अज्ञात|bhag gay\w*/i],
  ["vehicleIdentified", true, /(police|we) (have |has )?(caught|found|traced|seized)|driver (was|is) (caught|arrested)|noted the number|गाड़ी पकड़/i],
  ["victimRole", "passenger", /pillion|sitting behind|back seat|passenger|पीछे बैठ\S*/i],
  ["victimRole", "pedestrian", /walking|crossing the road|on foot|on (his|her|my) (bi)?cycle|पैदल|सड़क पार/i],
  ["victimRole", "own_vehicle", /(his|her|my|their) own (scooter|bike|motorcycle|car)|(riding|driving) (his|her|my) (scooter|bike|motorcycle|car)|अपनी (बाइक|स्कूटी|गाड़ी|कार)/i],
  ["gigOnTrip", true, /deliver(ing|y)|\bride app\b|food order|डिलीवरी/i],
  ["onDutyOrCommuting", true, /(coming|returning|going|way) (home |back )?(from|to) (work|office|duty|the factory)|on duty|काम से (लौट|आ)|ड्यूटी/i],
  ["inHospital", true, /in (the )?hospital|admitted|अस्पताल में (है|हैं|भर्ती)/i],
  ["hadLicence", true, /(had|has) (a |his |her )?(valid )?(driving )?licen[cs]e/i],
];

const topics: { re: RegExp; answer: [string, string] }[] = [
  { re: /lawyer|legal aid|वकील/i, answer: ["You can get a free lawyer from the District Legal Services Authority. Call NALSA on 15100. You don't need to pay an agent a share of your money.", "ज़िला विधिक सेवा प्राधिकरण से मुफ़्त वकील मिलता है। NALSA को 15100 पर फ़ोन करें। किसी एजेंट को हिस्सा देने की ज़रूरत नहीं।"] },
  { re: /privacy|data|store|safe|aadhaar|आधार|डेटा/i, answer: ["Photos stay on this device. Names and ID numbers are hidden before any text is sent, and our server keeps nothing.", "फ़ोटो इसी फ़ोन में रहती हैं। भेजने से पहले नाम और पहचान संख्या छिपा दी जाती हैं, और हमारा सर्वर कुछ नहीं रखता।"] },
  { re: /fir|police|थाना|पुलिस/i, answer: ["Ask the police station for a free copy of the FIR. The person who gave the information is entitled to one. Check that the date, place and vehicle details are correct.", "थाने से FIR की मुफ़्त प्रति माँगें। सूचना देने वाले को यह मिलती है। तारीख, जगह और वाहन की जानकारी जाँच लें।"] },
];

const KEYWORDS: Record<RuleId, RegExp> = {
  HIT_RUN: /hit.?and.?run|unknown vehicle|हिट/i, MACT: /tribunal|mact|court|न्यायाधिकरण/i, INTERIM: /interim|अंतरिम/i,
  OWNER_PA: /owner|own insurance|personal accident|मालिक/i, PMSBY: /pmsby|suraksha|₹ ?20\b|सुरक्षा बीमा/i, PMJJBY: /pmjjby|jeevan|436|जीवन ज्योति/i,
  RUPAY: /rupay|jan dhan|card|रुपे|जन धन/i, EMPLOYER: /employer|esic?|office|factory|नियोक्ता/i, GIG: /delivery|app|डिलीवरी/i,
  PM_RAHAT: /rahat|cashless|treatment|इलाज/i, BANK_BALANCE: /balance|bank account|बैलेंस|खाते/i,
};

export const mockProvider: AiProvider = {
  name: "mock",

  async extract({ text }) {
    const out: FoundFact[] = [];
    for (const [fact, value, re] of STORY) {
      const m = text.match(re);
      if (m && !out.some((o) => o.fact === fact)) out.push({ fact, value, quote: m[0] });
    }
    const age = text.match(/\b(?:aged?|was|is)\s+(\d{1,2})\b(?: years?)?|(\d{1,2})[- ]years?[- ]old|(\d{1,2})\s*(?:साल|वर्ष)/i);
    if (age) out.push({ fact: "victimAge", value: Number(age[1] ?? age[2] ?? age[3]), quote: age[0] });
    const sentence = text.split(/[.\n।]/).find((s) => datesIn(s).length);
    if (sentence) out.push({ fact: "accidentDate", value: datesIn(sentence)[0], quote: sentence.trim() });
    return out;
  },

  async draft({ ruleId, kind, facts, today, lang, filedDate }) {
    const r = evaluate(facts, today).results.find((x) => x.id === ruleId)!;
    const date = facts.accidentDate ? formatDate(facts.accidentDate, lang) : null;
    const enc = r.documents.map((d) => DOCS[d].name[lang]).join(", ");
    const amount = r.amount.value;
    if (lang === "hi") {
      const what = facts.incidentType === "death" ? "की सड़क हादसे में मृत्यु हो गई" : "सड़क हादसे में घायल हुए";
      const intro = `मैं, {{CLAIMANT}}, यह पत्र {{PERSON}} के बारे में लिख रहा/रही हूँ, जो${date ? ` ${date} को` : ""} ${what}।`;
      return kind === "claim"
        ? [intro, `मैं "${r.name.hi}" के तहत दावा कर रहा/रही हूँ।${amount && !r.informational ? ` राशि ${rupees(amount)} है (${r.amount.label.hi.replace(/[।.]\s*$/, "")})।` : ""}`, `साथ में लगे काग़ज़: ${enc}।`, "कृपया इस दावे को दर्ज करें, मुझे दावा संख्या दें, और कोई काग़ज़ कम हो तो लिखित में बताएँ।"]
        : [intro, `मैंने "${r.name.hi}" के तहत${filedDate ? ` ${formatDate(filedDate, lang)} को` : ""} दावा किया था। अब तक कोई निर्णय नहीं मिला।`, "कृपया दावे की स्थिति, देरी का कारण और फ़ैसले की तारीख लिखित में बताएँ।", "दावे की रसीद की प्रति साथ में है।"];
    }
    const what = facts.incidentType === "death" ? "died in a road accident" : "was hurt in a road accident";
    const intro = `I am {{CLAIMANT}}. I am writing about {{PERSON}}, who ${what}${date ? ` on ${date}` : ""}.`;
    return kind === "claim"
      ? [intro, `I am making a claim under "${r.name.en}".${amount && !r.informational ? ` The amount is ${rupees(amount)} (${r.amount.label.en.replace(/\.\s*$/, "")}).` : ""}`, `I have attached: ${enc}.`, "Please register this claim, give me a claim number, and tell me in writing if any paper is missing."]
      : [intro, `I claimed under "${r.name.en}"${filedDate ? ` on ${formatDate(filedDate, lang)}` : ""}. I have not received a decision.`, "Please tell me in writing the status of my claim, the reason for the delay and the date by which it will be decided.", "A copy of my claim receipt is attached."];
  },

  async ask({ question, facts, today, lang, ruleId }) {
    const e = evaluate(facts, today);
    const pick = (en: string, hi: string) => (lang === "hi" ? hi : en);
    const id = ruleId ?? RULES.find((r) => KEYWORDS[r.id].test(question))?.id;
    if (id) {
      const r = e.results.find((x) => x.id === id)!;
      const rule = RULE_BY_ID[id];
      if (/document|paper|need|काग़ज़|कागज/i.test(question)) return { ruleIds: [id], answer: pick(`For ${r.short.en} you need: ${r.documents.map((d) => DOCS[d].name.en).join(", ")}.`, `${r.short.hi} के लिए चाहिए: ${r.documents.map((d) => DOCS[d].name.hi).join(", ")}।`) };
      if (/when|deadline|last date|how long|time|कब|तारीख|समय/i.test(question)) return { ruleIds: [id], answer: `${r.deadline.date ? `${formatDate(r.deadline.date, lang)}. ` : ""}${r.deadline.label[lang]} ${rule.clock.label[lang]}` };
      const failed = r.conditions.find((c) => c.result === false);
      const status = r.status === "eligible" ? pick("You can claim this.", "आप यह दावा कर सकते हैं।") : r.status === "possible" ? pick("We need to check a few things first.", "पहले कुछ बातें जाँचनी हैं।") : pick(`It doesn't fit your case because this isn't met: ${failed?.label.en}.`, `यह आपके मामले में लागू नहीं, क्योंकि यह शर्त पूरी नहीं: ${failed?.label.hi}।`);
      return { ruleIds: [id], answer: `${r.name[lang]}. ${status} ${r.amount.value ? `${rupees(r.amount.value)}, ` : ""}${r.amount.label[lang]} ${pick("Go to", "यहाँ जाएँ")}: ${r.office[lang]}.` };
    }
    const topic = topics.find((t) => t.re.test(question));
    if (topic) return { ruleIds: [], answer: pick(...topic.answer) };
    const ready = e.results.filter((r) => r.status === "eligible" && !r.informational);
    if (/how much|total|money|amount|कितना|पैसा|राशि/i.test(question) && ready.length)
      return { ruleIds: ready.map((r) => r.id), answer: pick(`So far ${rupees(e.confirmedTotal)} looks ready to claim, across ${ready.length} claims.`, `अभी तक ${ready.length} दावों में ${rupees(e.confirmedTotal)} तैयार दिखते हैं।`) };
    if (/first|start|do now|next|पहले|शुरू|अब क्या/i.test(question) && ready.length) {
      const first = e.results.find((r) => r.id === e.plan.claims[0])!;
      return { ruleIds: [first.id], answer: pick(`Start with ${first.short.en}. ${first.steps[0].en}`, `${first.short.hi} से शुरू करें। ${first.steps[0].hi}`) };
    }
    return { ruleIds: [], answer: pick("I can't answer that from the official rules I have. Ask about a claim, a deadline or a paper, or call NALSA free on 15100.", "मेरे पास मौजूद सरकारी नियमों से मैं इसका जवाब नहीं दे सकता। किसी दावे, तारीख या काग़ज़ के बारे में पूछें, या NALSA को 15100 पर मुफ़्त फ़ोन करें।") };
  },
};

/** Every amount and date a letter may contain, taken from the rules and the family's facts. */
export function allowedInLetter(i: { ruleId: RuleId; facts: Parameters<typeof evaluate>[0]; today: string; filedDate?: string }) {
  const r = evaluate(i.facts, i.today).results.find((x) => x.id === i.ruleId)!;
  const acc = i.facts.accidentDate;
  return {
    amounts: [r.amount.value, i.facts.paSumInsured, i.facts.monthlyIncome, 20, 436].filter((x): x is number => typeof x === "number"),
    dates: [...(i.ruleId === "RUPAY" ? ["2018-08-28"] : []), acc, i.today, i.filedDate, r.deadline.date, r.deadline.extendedDate, acc && addMonths(acc, 6), acc && addDays(acc, 90), i.facts.lastCardUse].filter((x): x is string => !!x),
    daysSinceFiled: i.filedDate ? daysBetween(i.filedDate, i.today) : null,
  };
}
