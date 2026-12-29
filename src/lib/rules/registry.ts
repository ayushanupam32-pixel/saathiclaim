import { tx } from "@/i18n/types";
import { addDays, addMonths, daysBetween } from "../dates";
import { rupees } from "../money";
import type { Facts } from "./facts";
import { SOURCES as S } from "./sources";
import type { Condition, DocKey, Rule } from "./types";

export const RULES_VERSION = "2026.12.29";
const VERIFIED = "2026-12-29";

/* ---------- small helpers so each rule reads like the law it encodes ---------- */
const is = <T,>(v: T | undefined, test: (v: T) => boolean) => (v === undefined ? null : test(v));
const isDeath = (f: Facts) => f.incidentType === "death";
const serious = (f: Facts) => is(f.incidentType, (t) => t !== "minor");
const deathOrPermanent = (f: Facts) => is(f.incidentType, (t) => t === "death" || t === "disability");

const cond = (id: string, en: string, hi: string, facts: Condition["facts"], test: Condition["test"]): Condition =>
  ({ id, label: tx(en, hi), facts, test });

const injuryDocs = (f: Facts): DocKey[] =>
  isDeath(f) ? ["POST_MORTEM", "DEATH_CERT", "RELATION"] : f.incidentType === "disability" ? ["HOSPITAL", "DISABILITY_CERT"] : ["HOSPITAL"];

const LEGAL_AID = {
  office: tx("District Legal Services Authority (free lawyer)", "ज़िला विधिक सेवा प्राधिकरण (मुफ़्त वकील)"),
  how: tx("Call NALSA on 15100 or visit the district court complex", "NALSA को 15100 पर फ़ोन करें या ज़िला अदालत जाएँ"),
};
const INSURER_LADDER = [
  { office: tx("The insurer's Grievance Redressal Officer", "बीमा कंपनी के शिकायत निवारण अधिकारी"), how: tx("Write with your claim number and keep proof of sending", "दावा संख्या के साथ लिखें और भेजने का सबूत रखें") },
  { office: tx("Bima Bharosa, IRDAI's complaint portal", "बीमा भरोसा, IRDAI का शिकायत पोर्टल"), how: tx("File at bimabharosa.irdai.gov.in", "bimabharosa.irdai.gov.in पर दर्ज करें") },
  LEGAL_AID,
];
const BANK_SCHEME_LADDER = [
  { office: tx("The Branch Manager", "शाखा प्रबंधक"), how: tx("Ask in writing for the claim's status", "दावे की स्थिति लिखित में पूछें") },
  { office: tx("CPGRAMS, the government's grievance portal", "CPGRAMS, सरकार का शिकायत पोर्टल"), how: tx("File at pgportal.gov.in, Department of Financial Services", "pgportal.gov.in पर वित्तीय सेवा विभाग में दर्ज करें") },
  LEGAL_AID,
];
const reminder = (days: number) => ({
  days, legal: false,
  label: tx(`We remind you after ${days} days. This is our reminder, not a legal deadline.`, `हम ${days} दिन बाद याद दिलाएँगे। यह हमारी याद है, कानूनी समय-सीमा नहीं।`),
});

/* ---------- the 11 rules ---------- */
export const RULES: Rule[] = [
  {
    id: "HIT_RUN",
    name: tx("Hit-and-run compensation (Motor Vehicles Act, s. 161)", "हिट-एंड-रन मुआवज़ा (मोटर वाहन अधिनियम, धारा 161)"),
    short: tx("Hit-and-run compensation", "हिट-एंड-रन मुआवज़ा"),
    payer: tx("Motor Vehicle Accident Fund, Government of India", "मोटर वाहन दुर्घटना कोष, भारत सरकार"),
    sourceStatus: "official", informational: false,
    conditions: [
      cond("untraced", "The vehicle that caused it is not known", "हादसा करने वाला वाहन पता नहीं", ["vehicleIdentified"], (f) => is(f.vehicleIdentified, (v) => !v)),
      cond("serious", "Death or serious injury", "मृत्यु या गंभीर चोट", ["incidentType"], serious),
    ],
    amount: (f) => isDeath(f)
      ? { value: 200_000, label: tx("fixed amount for death", "मृत्यु पर तय राशि") }
      : { value: 50_000, label: tx("fixed amount for serious injury", "गंभीर चोट पर तय राशि") },
    deadline: () => ({ date: null, label: tx("We found no last date in the scheme. Apply as early as you can.", "योजना में हमें कोई आख़िरी तारीख नहीं मिली। जितना जल्दी हो आवेदन करें।") }),
    documents: (f) => ["FIR", ...injuryDocs(f), "CLAIMANT_ID", "BANK_DETAILS", "FORM_IV"],
    office: tx("Claims Enquiry Officer (SDM or Tehsildar) where the accident happened", "दावा जाँच अधिकारी (SDM या तहसीलदार), जहाँ हादसा हुआ"),
    steps: [
      tx("Fill Form I and the Form IV undertaking.", "फ़ॉर्म I और फ़ॉर्म IV (वचन-पत्र) भरें।"),
      tx("Submit them to the Claims Enquiry Officer, on paper or electronically, and keep the receipt.", "इन्हें दावा जाँच अधिकारी को काग़ज़ पर या ऑनलाइन जमा करें और रसीद रखें।"),
      tx("Payment comes straight to your bank account.", "पैसा सीधे आपके बैंक खाते में आता है।"),
    ],
    clock: { days: 60, legal: true, label: tx("About 60 days: enquiry within a month, sanction in 15 days, payment in 15 days", "लगभग 60 दिन: एक महीने में जाँच, 15 दिन में मंज़ूरी, 15 दिन में भुगतान") },
    escalation: [
      { office: tx("Claims Settlement Commissioner (District Magistrate)", "दावा निपटान आयुक्त (ज़िलाधिकारी)"), how: tx("Write with your application receipt", "आवेदन की रसीद के साथ लिखें") },
      LEGAL_AID,
    ],
    notes: [tx("Since March 2026, hospital treatment costs are no longer taken out of this amount.", "मार्च 2026 से अस्पताल के इलाज का ख़र्च इस राशि से नहीं काटा जाता।")],
    sources: [S.hitRunPib, S.hitRunGazette, S.hitRun2026], lastVerified: VERIFIED,
  },
  {
    id: "MACT",
    name: tx("Accident Tribunal compensation (Motor Vehicles Act, ss. 164 and 166)", "दुर्घटना न्यायाधिकरण मुआवज़ा (मोटर वाहन अधिनियम, धारा 164 और 166)"),
    short: tx("Accident Tribunal claim", "दुर्घटना न्यायाधिकरण दावा"),
    payer: tx("Insurer or owner of the vehicle that caused it", "हादसा करने वाले वाहन की बीमा कंपनी या मालिक"),
    sourceStatus: "official", informational: false,
    conditions: [
      cond("identified", "The vehicle that caused it is known", "हादसा करने वाला वाहन पता है", ["vehicleIdentified"], (f) => is(f.vehicleIdentified, (v) => v)),
      cond("serious", "Death or serious injury", "मृत्यु या गंभीर चोट", ["incidentType"], serious),
      cond("inTime", "Within 18 months of the accident", "हादसे के 18 महीने के भीतर", ["accidentDate"], (f, today) => is(f.accidentDate, (d) => today <= addMonths(d, 18))),
    ],
    amount: (f) => isDeath(f)
      ? { value: 500_000, label: tx("fixed, without proving fault. A fault claim can give more.", "तय राशि, ग़लती साबित किए बिना। ग़लती के दावे में ज़्यादा मिल सकता है।") }
      : { value: 250_000, label: tx("fixed, without proving fault. A fault claim can give more.", "तय राशि, ग़लती साबित किए बिना। ग़लती के दावे में ज़्यादा मिल सकता है।") },
    deadline: (f) => f.accidentDate
      ? { date: addMonths(f.accidentDate, 6), extendedDate: addMonths(f.accidentDate, 18), label: tx("Six months from the accident. The Tribunal can allow up to 12 more if you show a good reason.", "हादसे से छह महीने। सही कारण बताने पर न्यायाधिकरण 12 महीने और दे सकता है।") }
      : { date: null, label: tx("Six months from the accident", "हादसे से छह महीने") },
    documents: (f) => ["FIR", ...injuryDocs(f), "CLAIMANT_ID", "BANK_DETAILS", "EMPLOYER"],
    office: tx("Motor Accident Claims Tribunal at the district court", "ज़िला अदालत में मोटर दुर्घटना दावा न्यायाधिकरण"),
    steps: [
      tx("Ask the police for the accident report they sent to the Tribunal.", "पुलिस से वह दुर्घटना रिपोर्ट माँगें जो उन्होंने न्यायाधिकरण को भेजी।"),
      tx("Get a free lawyer from the District Legal Services Authority.", "ज़िला विधिक सेवा प्राधिकरण से मुफ़्त वकील लें।"),
      tx("Compare any insurer offer with the Supreme Court method before accepting.", "बीमा कंपनी का प्रस्ताव मानने से पहले सुप्रीम कोर्ट के तरीक़े से मिलाएँ।"),
    ],
    clock: { days: 30, legal: true, label: tx("The insurer's officer has 30 days to make an offer (s. 149)", "बीमा अधिकारी को 30 दिन में प्रस्ताव देना है (धारा 149)") },
    escalation: [
      { office: tx("The Station House Officer investigating the accident", "हादसे की जाँच कर रहे थाना प्रभारी"), how: tx("Ask in writing whether the report was filed", "लिखित में पूछें कि रिपोर्ट भेजी गई या नहीं") },
      LEGAL_AID,
    ],
    notes: [tx("Accepting the fixed amount can end a larger claim before the Tribunal. Speak to a legal-aid lawyer first.", "तय राशि लेने से न्यायाधिकरण में बड़ा दावा ख़त्म हो सकता है। पहले मुफ़्त वकील से बात करें।")],
    sources: [S.mvAct2019, S.janVishwas], lastVerified: VERIFIED,
  },
  {
    id: "INTERIM",
    name: tx("Interim relief scheme for accident victims, 2026", "दुर्घटना पीड़ितों के लिए अंतरिम राहत योजना, 2026"),
    short: tx("Interim relief (new)", "अंतरिम राहत (नई)"),
    payer: tx("Insurer of the vehicle that caused it", "हादसा करने वाले वाहन की बीमा कंपनी"),
    sourceStatus: "unverified", informational: false,
    conditions: [
      cond("identified", "The vehicle that caused it is known", "हादसा करने वाला वाहन पता है", ["vehicleIdentified"], (f) => is(f.vehicleIdentified, (v) => v)),
      cond("insured", "That vehicle was insured", "उस वाहन का बीमा था", ["otherVehicleInsured"], (f) => is(f.otherVehicleInsured, (v) => v)),
      cond("serious", "Death or serious injury", "मृत्यु या गंभीर चोट", ["incidentType"], serious),
    ],
    amount: () => ({ value: null, label: tx("amount not confirmed on an official site", "राशि सरकारी साइट पर पुष्ट नहीं") }),
    deadline: () => ({ date: null, label: tx("Not confirmed on an official site", "सरकारी साइट पर पुष्ट नहीं") }),
    documents: (f) => ["FIR", ...injuryDocs(f), "CLAIMANT_ID", "BANK_DETAILS"],
    office: tx("Ask the District Legal Services Authority (15100) whether it is running in your district", "ज़िला विधिक सेवा प्राधिकरण (15100) से पूछें कि यह आपके ज़िले में चालू है या नहीं"),
    steps: [tx("Ask the legal-aid office about interim relief under section 164A.", "विधिक सहायता कार्यालय से धारा 164A की अंतरिम राहत के बारे में पूछें।")],
    clock: reminder(30), escalation: [LEGAL_AID],
    notes: [tx("The law allows such a scheme (s. 164A), but we could not find its official text. It is never counted in your total.", "कानून ऐसी योजना की अनुमति देता है (धारा 164A), पर हमें इसका सरकारी पाठ नहीं मिला। इसे कुल में नहीं जोड़ा जाता।")],
    sources: [S.mvAct2019], lastVerified: VERIFIED,
  },
  {
    id: "OWNER_PA",
    name: tx("Personal accident cover for the owner-driver", "मालिक-चालक के लिए व्यक्तिगत दुर्घटना कवर"),
    short: tx("Owner-driver accident cover", "मालिक-चालक दुर्घटना कवर"),
    payer: tx("Insurer of the person's own vehicle", "व्यक्ति के अपने वाहन की बीमा कंपनी"),
    sourceStatus: "official", informational: false,
    conditions: [
      cond("driving", "They were driving their own vehicle", "वे अपना वाहन चला रहे थे", ["victimRole"], (f) => is(f.victimRole, (r) => r === "own_vehicle")),
      cond("outcome", "Death or permanent disability", "मृत्यु या स्थायी विकलांगता", ["incidentType"], deathOrPermanent),
      cond("owner", "The vehicle was in their name", "वाहन उनके नाम था", ["isRegisteredOwner"], (f) => is(f.isRegisteredOwner, (v) => v)),
      cond("policy", "The vehicle was insured that day", "उस दिन वाहन का बीमा था", ["ownPolicyActive"], (f) => is(f.ownPolicyActive, (v) => v)),
      cond("pa", "The policy includes owner-driver cover", "पॉलिसी में मालिक-चालक कवर है", ["ownPolicyHasPA"], (f) => is(f.ownPolicyHasPA, (v) => v)),
      cond("licence", "They had a valid licence", "वैध लाइसेंस था", ["hadLicence"], (f) => is(f.hadLicence, (v) => v)),
    ],
    amount: (f) => {
      const sum = f.paSumInsured && f.paSumInsured > 0 ? f.paSumInsured : 1_500_000;
      return isDeath(f)
        ? { value: sum, label: f.paSumInsured ? tx("cover shown on the policy", "पॉलिसी में दिखा कवर") : tx("the minimum cover set by IRDAI. Check the policy.", "IRDAI का न्यूनतम कवर। पॉलिसी देखें।") }
        : { value: null, label: tx(`depends on the disability, up to ${rupees(sum)}`, `विकलांगता पर निर्भर, अधिकतम ${rupees(sum)}`) };
    },
    deadline: () => ({ date: null, label: tx("Tell the insurer straight away. Your policy sets the time limit.", "बीमा कंपनी को तुरंत बताएँ। समय-सीमा पॉलिसी में लिखी है।") }),
    documents: (f) => ["POLICY", "FIR", ...injuryDocs(f), "LICENCE", "RC", "CLAIMANT_ID", "BANK_DETAILS"],
    office: tx("Claims desk of the vehicle's insurer (phone number is on the policy)", "वाहन की बीमा कंपनी का दावा विभाग (फ़ोन नंबर पॉलिसी पर है)"),
    steps: [
      tx("Call the insurer and get a claim number.", "बीमा कंपनी को फ़ोन करें और दावा संख्या लें।"),
      tx("Send the claim letter with copies of the papers.", "काग़ज़ों की प्रतियों के साथ दावा पत्र भेजें।"),
    ],
    clock: reminder(30), escalation: INSURER_LADDER,
    notes: [tx("Many families don't know this cover exists. It is separate from the other vehicle's insurance.", "कई परिवारों को इस कवर का पता नहीं होता। यह दूसरे वाहन के बीमे से अलग है।")],
    sources: [S.irdaiPa], lastVerified: VERIFIED,
  },
  {
    id: "PMSBY",
    name: tx("Pradhan Mantri Suraksha Bima Yojana (PMSBY)", "प्रधानमंत्री सुरक्षा बीमा योजना (PMSBY)"),
    short: tx("PMSBY accident insurance", "PMSBY दुर्घटना बीमा"),
    payer: tx("The insurer working with their bank", "उनके बैंक से जुड़ी बीमा कंपनी"),
    sourceStatus: "official", informational: false,
    conditions: [
      cond("premium", "The ₹20 premium was debited", "₹20 प्रीमियम कटा था", ["pmsbyDebited"], (f) => is(f.pmsbyDebited, (v) => v)),
      cond("age", "Aged 18 to 70", "उम्र 18 से 70", ["victimAge"], (f) => is(f.victimAge, (a) => a >= 18 && a <= 70)),
      cond("outcome", "Death, or permanent loss of an eye, hand or foot", "मृत्यु, या आँख, हाथ या पैर का स्थायी नुकसान", ["incidentType", "lossType"], (f) => {
        if (f.incidentType === undefined) return null;
        if (f.incidentType === "death") return true;
        if (f.incidentType !== "disability") return false;
        return is(f.lossType, (l) => l !== "other");
      }),
    ],
    amount: (f) => f.incidentType === "disability" && f.lossType === "one"
      ? { value: 100_000, label: tx("for loss of one eye, hand or foot", "एक आँख, हाथ या पैर के नुकसान पर") }
      : { value: 200_000, label: tx("for accidental death or total loss", "दुर्घटना में मृत्यु या पूर्ण नुकसान पर") },
    deadline: () => ({ date: null, label: tx("Submit to the bank as soon as you can. We found no last date on an official site.", "जितना जल्दी हो बैंक में जमा करें। सरकारी साइट पर कोई आख़िरी तारीख नहीं मिली।") }),
    documents: (f) => ["FIR", ...injuryDocs(f), "PASSBOOK", "CLAIMANT_ID", "BANK_DETAILS"],
    office: tx("The bank branch where the ₹20 was debited", "वह बैंक शाखा जहाँ से ₹20 कटे"),
    steps: [
      tx("Ask the branch for the PMSBY claim form.", "शाखा से PMSBY दावा फ़ॉर्म माँगें।"),
      tx("Submit it with the papers and get a stamped copy.", "काग़ज़ों के साथ जमा करें और मुहर लगी प्रति लें।"),
    ],
    clock: reminder(30), escalation: BANK_SCHEME_LADDER,
    notes: [], sources: [S.jansuraksha2026, S.pmsbyRules], lastVerified: VERIFIED,
  },
  {
    id: "PMJJBY",
    name: tx("Pradhan Mantri Jeevan Jyoti Bima Yojana (PMJJBY)", "प्रधानमंत्री जीवन ज्योति बीमा योजना (PMJJBY)"),
    short: tx("PMJJBY life cover", "PMJJBY जीवन बीमा"),
    payer: tx("The life insurer working with their bank", "उनके बैंक से जुड़ी जीवन बीमा कंपनी"),
    sourceStatus: "official", informational: false,
    conditions: [
      cond("death", "The person died", "व्यक्ति की मृत्यु हुई", ["incidentType"], (f) => is(f.incidentType, (t) => t === "death")),
      cond("premium", "The PMJJBY premium was debited", "PMJJBY प्रीमियम कटा था", ["pmjjbyDebited"], (f) => is(f.pmjjbyDebited, (v) => v)),
      cond("age", "Aged 18 to 55", "उम्र 18 से 55", ["victimAge"], (f) => is(f.victimAge, (a) => a >= 18 && a <= 55)),
    ],
    amount: () => ({ value: 200_000, label: tx("on death from any cause", "किसी भी कारण से मृत्यु पर") }),
    deadline: () => ({ date: null, label: tx("Submit to the bank as soon as you can. We found no last date on an official site.", "जितना जल्दी हो बैंक में जमा करें। सरकारी साइट पर कोई आख़िरी तारीख नहीं मिली।") }),
    documents: () => ["DEATH_CERT", "PASSBOOK", "CLAIMANT_ID", "BANK_DETAILS", "RELATION"],
    office: tx("The bank branch where the premium was debited", "वह बैंक शाखा जहाँ से प्रीमियम कटा"),
    steps: [
      tx("Ask the branch for the PMJJBY claim form.", "शाखा से PMJJBY दावा फ़ॉर्म माँगें।"),
      tx("The nominee submits it with the death certificate.", "नामित व्यक्ति इसे मृत्यु प्रमाणपत्र के साथ जमा करे।"),
    ],
    clock: reminder(30), escalation: BANK_SCHEME_LADDER,
    notes: [tx("Accidental death is covered even in the first 30 days after joining.", "जुड़ने के पहले 30 दिनों में भी दुर्घटना से मृत्यु कवर है।")],
    sources: [S.jansuraksha2026, S.pmjjbyRules], lastVerified: VERIFIED,
  },
  {
    id: "RUPAY",
    name: tx("Accident cover on a RuPay Jan Dhan card", "रुपे जन धन कार्ड पर दुर्घटना कवर"),
    short: tx("RuPay card accident cover", "रुपे कार्ड दुर्घटना कवर"),
    payer: tx("The insurer appointed for RuPay cards", "रुपे कार्ड के लिए नियुक्त बीमा कंपनी"),
    sourceStatus: "official", informational: false,
    conditions: [
      cond("card", "They had a RuPay Jan Dhan card", "रुपे जन धन कार्ड था", ["hasRupayJanDhan"], (f) => is(f.hasRupayJanDhan, (v) => v)),
      cond("outcome", "Accidental death or total permanent disability", "दुर्घटना में मृत्यु या पूर्ण स्थायी विकलांगता", ["incidentType", "lossType"], (f) => {
        if (f.incidentType === undefined) return null;
        if (f.incidentType === "death") return true;
        if (f.incidentType !== "disability") return false;
        return is(f.lossType, (l) => l === "total");
      }),
      cond("used", "The card was used in the 90 days before", "पिछले 90 दिनों में कार्ड इस्तेमाल हुआ", ["lastCardUse", "accidentDate"], (f) => {
        if (!f.lastCardUse || !f.accidentDate) return null;
        const gap = daysBetween(f.lastCardUse, f.accidentDate);
        return gap >= 0 && gap <= 90;
      }),
    ],
    amount: (f) => f.janDhanAfterAug2018 === true
      ? { value: 200_000, label: tx("account opened after 28 Aug 2018", "खाता 28 अगस्त 2018 के बाद खुला") }
      : f.janDhanAfterAug2018 === false
        ? { value: 100_000, label: tx("account opened on or before 28 Aug 2018", "खाता 28 अगस्त 2018 तक खुला") }
        : { value: 100_000, label: tx("at least. ₹2 lakh if the account opened after 28 Aug 2018.", "कम से कम। खाता 28 अगस्त 2018 के बाद खुला हो तो ₹2 लाख।") },
    deadline: (f) => ({ date: f.accidentDate ? addDays(f.accidentDate, 90) : null, label: tx("Tell the bank within 90 days of the accident", "हादसे के 90 दिन के भीतर बैंक को बताएँ") }),
    documents: (f) => ["FIR", ...injuryDocs(f), "PASSBOOK", "CLAIMANT_ID", "BANK_DETAILS"],
    office: tx("The bank branch that gave the RuPay card", "वह बैंक शाखा जिसने रुपे कार्ड दिया"),
    steps: [
      tx("Tell the branch in writing within 90 days.", "90 दिन के भीतर शाखा को लिखित में बताएँ।"),
      tx("Ask for a statement showing the card's last use.", "कार्ड के आख़िरी उपयोग वाला स्टेटमेंट माँगें।"),
    ],
    clock: reminder(30), escalation: BANK_SCHEME_LADDER,
    notes: [tx("The 90-day conditions come from an older government FAQ (2016-17). Ask the branch for this year's terms.", "90 दिन की शर्तें पुराने सरकारी FAQ (2016-17) से हैं। शाखा से इस साल की शर्तें पूछें।")],
    sources: [S.pmjdy, S.rupayFaq], lastVerified: VERIFIED,
  },
  {
    id: "EMPLOYER",
    name: tx("Work accident benefit (Code on Social Security, 2020)", "काम से जुड़ी दुर्घटना का लाभ (सामाजिक सुरक्षा संहिता, 2020)"),
    short: tx("ESIC or employer compensation", "ESIC या नियोक्ता मुआवज़ा"),
    payer: tx("ESIC if they were insured, otherwise the employer", "बीमित हों तो ESIC, नहीं तो नियोक्ता"),
    sourceStatus: "official", informational: false,
    conditions: [
      cond("work", "At work, or travelling between home and work", "काम पर, या घर और काम के बीच", ["onDutyOrCommuting"], (f) => is(f.onDutyOrCommuting, (v) => v)),
      cond("serious", "Death or serious injury", "मृत्यु या गंभीर चोट", ["incidentType"], serious),
      cond("inTime", "Within two years of the accident", "हादसे के दो साल के भीतर", ["accidentDate"], (f, today) => is(f.accidentDate, (d) => today <= addMonths(d, 24))),
    ],
    amount: (f) => f.esicInsured
      ? { value: null, label: isDeath(f) ? tx("monthly pension, up to 90% of wages, shared by dependants", "मासिक पेंशन, वेतन का अधिकतम 90%, आश्रितों में बँटती है") : tx("monthly benefit based on wages", "वेतन के आधार पर मासिक लाभ") }
      : { value: null, label: tx("worked out from wages and age by the authority", "वेतन और उम्र के आधार पर अधिकारी तय करते हैं") },
    deadline: (f) => ({ date: f.accidentDate ? addMonths(f.accidentDate, 24) : null, label: tx("Tell the employer now. The claim must be made within two years.", "नियोक्ता को अभी बताएँ। दावा दो साल के भीतर करना है।") }),
    documents: (f) => ["EMPLOYER", "FIR", ...injuryDocs(f), "CLAIMANT_ID", "BANK_DETAILS"],
    office: tx("The employer's HR, then the ESIC branch or the labour office", "नियोक्ता का HR, फिर ESIC शाखा या श्रम कार्यालय"),
    steps: [
      tx("Give the employer written notice of the accident.", "नियोक्ता को हादसे की लिखित सूचना दें।"),
      tx("If they had an ESIC card, claim at the ESIC branch office.", "ESIC कार्ड हो तो ESIC शाखा में दावा करें।"),
    ],
    clock: reminder(30),
    escalation: [
      { office: tx("The ESIC Branch Manager, or the labour office's competent authority", "ESIC शाखा प्रबंधक, या श्रम कार्यालय के सक्षम अधिकारी"), how: tx("Write with a copy of your notice", "अपनी सूचना की प्रति के साथ लिखें") },
      LEGAL_AID,
    ],
    notes: [tx("Travel between home and work counts if its time and place link it to the job.", "घर और काम के बीच की यात्रा गिनी जाती है अगर समय और जगह काम से जुड़ी हो।")],
    sources: [S.socialCode, S.esic], lastVerified: VERIFIED,
  },
  {
    id: "GIG",
    name: tx("Delivery or ride app accident cover", "डिलीवरी या राइड ऐप का दुर्घटना कवर"),
    short: tx("Delivery or ride app cover", "डिलीवरी या राइड ऐप कवर"),
    payer: tx("The app company's insurer, if it has one", "ऐप कंपनी की बीमा कंपनी, अगर हो"),
    sourceStatus: "unverified", informational: false,
    conditions: [
      cond("working", "They were working for an app at the time", "वे उस समय ऐप पर काम कर रहे थे", ["gigOnTrip"], (f) => is(f.gigOnTrip, (v) => v)),
      cond("serious", "Death or serious injury", "मृत्यु या गंभीर चोट", ["incidentType"], serious),
    ],
    amount: () => ({ value: null, label: tx("differs by app. No official figure exists.", "हर ऐप में अलग। कोई सरकारी आँकड़ा नहीं।") }),
    deadline: () => ({ date: null, label: tx("Report it in the app straight away", "ऐप में तुरंत सूचना दें") }),
    documents: (f) => ["APP_PROOF", "FIR", ...injuryDocs(f), "CLAIMANT_ID", "BANK_DETAILS"],
    office: tx("The app's help section, under insurance or accident", "ऐप के हेल्प सेक्शन में बीमा या दुर्घटना"),
    steps: [tx("Save screenshots of the trip and report the accident in the app.", "ट्रिप के स्क्रीनशॉट रखें और ऐप में हादसे की सूचना दें।")],
    clock: reminder(15), escalation: [{ office: tx("The app's Grievance Officer", "ऐप के शिकायत अधिकारी"), how: tx("Their contact is in the app or on its website", "संपर्क ऐप या वेबसाइट पर है") }, LEGAL_AID],
    notes: [tx("This depends on the app's own policy, so we never count it in your total.", "यह ऐप की अपनी नीति पर निर्भर है, इसलिए कुल में नहीं जोड़ते।")],
    sources: [S.socialCode], lastVerified: VERIFIED,
  },
  {
    id: "PM_RAHAT",
    name: tx("PM RAHAT cashless hospital treatment", "PM RAHAT कैशलेस अस्पताल इलाज"),
    short: tx("PM RAHAT treatment", "PM RAHAT इलाज"),
    payer: tx("Motor Vehicle Accident Fund or the insurer, paid to the hospital", "मोटर वाहन दुर्घटना कोष या बीमा कंपनी, अस्पताल को भुगतान"),
    sourceStatus: "official", informational: true,
    conditions: [
      cond("alive", "The person needs treatment now", "व्यक्ति को अभी इलाज चाहिए", ["incidentType"], (f) => is(f.incidentType, (t) => t !== "death")),
      cond("window", "Within 7 days of the accident", "हादसे के 7 दिन के भीतर", ["accidentDate"], (f, today) => is(f.accidentDate, (d) => today <= addDays(d, 7))),
      cond("hospital", "Being treated in a hospital", "अस्पताल में इलाज चल रहा है", ["inHospital"], (f) => is(f.inHospital, (v) => v)),
    ],
    amount: () => ({ value: 150_000, label: tx("maximum, paid to the hospital and not to you", "अधिकतम, अस्पताल को मिलता है, आपको नहीं") }),
    deadline: (f) => ({ date: f.accidentDate ? addDays(f.accidentDate, 7) : null, label: tx("Covers the first 7 days after the accident", "हादसे के बाद पहले 7 दिन कवर") }),
    documents: () => ["HOSPITAL", "FIR"],
    office: tx("The hospital's help desk. Call 112 for the nearest designated hospital.", "अस्पताल का हेल्प डेस्क। नज़दीकी नामित अस्पताल के लिए 112 पर फ़ोन करें।"),
    steps: [tx("Tell the hospital this is a road accident and ask for PM RAHAT.", "अस्पताल को बताएँ कि यह सड़क हादसा है और PM RAHAT माँगें।")],
    clock: reminder(3), escalation: [LEGAL_AID], notes: [],
    sources: [S.rahat], lastVerified: VERIFIED,
  },
  {
    id: "BANK_BALANCE",
    name: tx("Money in the person's own bank account", "व्यक्ति के अपने बैंक खाते का पैसा"),
    short: tx("Their bank balance", "उनका बैंक बैलेंस"),
    payer: tx("Their bank. This is already the family's money.", "उनका बैंक। यह पहले से परिवार का पैसा है।"),
    sourceStatus: "official", informational: true,
    conditions: [
      cond("death", "The account holder died", "खाताधारक की मृत्यु हुई", ["incidentType"], (f) => is(f.incidentType, (t) => t === "death")),
      cond("balance", "There is a balance in the account", "खाते में पैसा है", ["bankBalance"], (f) => is(f.bankBalance, (b) => b > 0)),
    ],
    amount: (f) => ({ value: f.bankBalance ?? null, label: tx("last balance in the passbook", "पासबुक में आख़िरी शेष") }),
    deadline: () => ({ date: null, label: tx("No last date. The bank must pay within 15 days of getting all papers.", "कोई आख़िरी तारीख नहीं। सभी काग़ज़ मिलने पर बैंक को 15 दिन में देना है।") }),
    documents: () => ["DEATH_CERT", "PASSBOOK", "CLAIMANT_ID", "BANK_DETAILS", "RELATION"],
    office: tx("Any branch of their bank", "उनके बैंक की कोई भी शाखा"),
    steps: [tx("Ask for the RBI standard claim form for a deceased customer.", "मृत ग्राहक के लिए RBI का मानक दावा फ़ॉर्म माँगें।")],
    clock: { days: 15, legal: true, label: tx("15 days after all papers, or interest of at least Bank Rate + 4% (RBI)", "सभी काग़ज़ों के 15 दिन बाद तक, नहीं तो कम से कम बैंक रेट + 4% ब्याज (RBI)") },
    escalation: [
      { office: tx("The bank's Principal Nodal Officer", "बैंक के प्रधान नोडल अधिकारी"), how: tx("Write with your stamped claim copy", "मुहर लगी दावा प्रति के साथ लिखें") },
      { office: tx("RBI Ombudsman", "RBI लोकपाल"), how: tx("File free at cms.rbi.org.in", "cms.rbi.org.in पर मुफ़्त दर्ज करें") },
    ],
    notes: [], sources: [S.rbi], lastVerified: VERIFIED,
  },
];

export const RULE_BY_ID = Object.fromEntries(RULES.map((r) => [r.id, r])) as Record<Rule["id"], Rule>;

export const CHANGELOG: { date: string; rules: Rule["id"][]; text: ReturnType<typeof tx> }[] = [
  { date: "2026-12-29", rules: ["INTERIM"], text: tx("Added the reported interim relief scheme as 'check first'. No official text found yet.", "बताई गई अंतरिम राहत योजना 'पहले जाँचें' के रूप में जोड़ी। सरकारी पाठ अभी नहीं मिला।") },
  { date: "2026-12-29", rules: ["MACT"], text: tx("Added up to 12 extra months for late Tribunal claims with good reason.", "सही कारण पर न्यायाधिकरण के देर से दावे के लिए 12 महीने तक और जोड़े।") },
  { date: "2026-12-29", rules: ["HIT_RUN"], text: tx("Updated for the March 2026 Gazette: Form IV added, treatment costs no longer deducted.", "मार्च 2026 के राजपत्र के अनुसार: फ़ॉर्म IV जोड़ा, इलाज का ख़र्च अब नहीं कटता।") },
];

export const DOCS: Record<DocKey, { name: ReturnType<typeof tx>; where: ReturnType<typeof tx> }> = {
  FIR: { name: tx("FIR copy", "FIR की प्रति"), where: tx("The police station that registered it", "जिस थाने में दर्ज हुई") },
  POST_MORTEM: { name: tx("Post-mortem report", "पोस्टमार्टम रिपोर्ट"), where: tx("The hospital that did it, or the police", "जिस अस्पताल ने किया, या पुलिस") },
  DEATH_CERT: { name: tx("Death certificate", "मृत्यु प्रमाणपत्र"), where: tx("Municipal office or Registrar of Deaths", "नगर निगम या मृत्यु पंजीयक") },
  HOSPITAL: { name: tx("Hospital records and bills", "अस्पताल के काग़ज़ और बिल"), where: tx("The hospital's records desk", "अस्पताल का रिकॉर्ड विभाग") },
  DISABILITY_CERT: { name: tx("Disability certificate", "विकलांगता प्रमाणपत्र"), where: tx("A government hospital's medical board", "सरकारी अस्पताल का मेडिकल बोर्ड") },
  CLAIMANT_ID: { name: tx("Your ID (masked Aadhaar is fine)", "आपका पहचान पत्र (मास्क्ड आधार चलेगा)"), where: tx("You already have this", "यह आपके पास है") },
  BANK_DETAILS: { name: tx("Your passbook's first page", "आपकी पासबुक का पहला पन्ना"), where: tx("You already have this", "यह आपके पास है") },
  RELATION: { name: tx("Proof you are the nominee or legal heir", "नामित या कानूनी वारिस होने का सबूत"), where: tx("Nominee entry, or an heir certificate from the Tehsil", "नामांकन, या तहसील से वारिस प्रमाणपत्र") },
  POLICY: { name: tx("Vehicle insurance policy", "वाहन बीमा पॉलिसी"), where: tx("With the vehicle papers, or ask the insurer", "वाहन के काग़ज़ों में, या बीमा कंपनी से") },
  LICENCE: { name: tx("Their driving licence", "उनका ड्राइविंग लाइसेंस"), where: tx("Their wallet, or DigiLocker", "उनका बटुआ, या DigiLocker") },
  RC: { name: tx("Vehicle registration (RC)", "वाहन पंजीकरण (RC)"), where: tx("With the vehicle papers, or DigiLocker", "वाहन के काग़ज़ों में, या DigiLocker") },
  PASSBOOK: { name: tx("Their bank passbook or statement", "उनकी बैंक पासबुक या स्टेटमेंट"), where: tx("At home, or ask their branch", "घर पर, या उनकी शाखा से") },
  EMPLOYER: { name: tx("Salary slip or employer letter", "वेतन पर्ची या नियोक्ता का पत्र"), where: tx("Their employer", "उनका नियोक्ता") },
  APP_PROOF: { name: tx("Screenshot of the trip or login", "ट्रिप या लॉगिन का स्क्रीनशॉट"), where: tx("The app on their phone", "उनके फ़ोन का ऐप") },
  FORM_IV: { name: tx("Form I and Form IV undertaking", "फ़ॉर्म I और फ़ॉर्म IV वचन-पत्र"), where: tx("The Claims Enquiry Officer's office", "दावा जाँच अधिकारी का कार्यालय") },
};
