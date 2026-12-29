import { z } from "zod";
import { isIsoDate } from "../dates";
import { tx, type Text } from "@/i18n/types";

// Our security policy blocks code made from text, so Zod uses its plain mode.
z.config({ jitless: true });

const isoDate = z.string().refine(isIsoDate, "Use a real date as YYYY-MM-DD");

/** Everything the rules can use. All optional: an unknown fact is never guessed. */
export const factsSchema = z.object({
  incidentType: z.enum(["death", "disability", "grievous", "minor"]),
  accidentDate: isoDate,
  vehicleIdentified: z.boolean(),
  otherVehicleInsured: z.boolean(),
  victimAge: z.number().int().min(0).max(120),
  victimRole: z.enum(["own_vehicle", "other_vehicle", "passenger", "pedestrian"]),
  isRegisteredOwner: z.boolean(),
  hadLicence: z.boolean(),
  ownPolicyActive: z.boolean(),
  ownPolicyHasPA: z.boolean(),
  paSumInsured: z.number().min(0).max(100_000_000),
  lossType: z.enum(["total", "one", "other"]),
  pmsbyDebited: z.boolean(),
  pmjjbyDebited: z.boolean(),
  hasRupayJanDhan: z.boolean(),
  lastCardUse: isoDate,
  janDhanAfterAug2018: z.boolean(),
  onDutyOrCommuting: z.boolean(),
  esicInsured: z.boolean(),
  gigOnTrip: z.boolean(),
  inHospital: z.boolean(),
  bankBalance: z.number().min(0).max(1_000_000_000),
  firRegistered: z.boolean(),
  monthlyIncome: z.number().min(0).max(100_000_000),
}).partial().strict();

export type Facts = z.infer<typeof factsSchema>;
export type FactKey = keyof Facts;

type FieldMeta = {
  label: Text;
  question: Text;
  kind: "bool" | "date" | "number" | "money" | "choice";
  options?: { value: string; label: Text }[];
};

/** One place that describes each fact: its label, its question and how to edit it. */
export const FACT_META: Record<FactKey, FieldMeta> = {
  incidentType: {
    kind: "choice", label: tx("What happened", "क्या हुआ"),
    question: tx("What happened to the person?", "व्यक्ति को क्या हुआ?"),
    options: [
      { value: "death", label: tx("They died", "मृत्यु हो गई") },
      { value: "disability", label: tx("Permanent disability", "स्थायी विकलांगता") },
      { value: "grievous", label: tx("Serious injury", "गंभीर चोट") },
      { value: "minor", label: tx("Minor injury", "मामूली चोट") },
    ],
  },
  accidentDate: { kind: "date", label: tx("Accident date", "हादसे की तारीख"), question: tx("When did the accident happen?", "हादसा कब हुआ?") },
  vehicleIdentified: { kind: "bool", label: tx("Other vehicle identified", "दूसरा वाहन पहचाना गया"), question: tx("Do the police know which vehicle caused it?", "क्या पुलिस को पता है कि किस वाहन से हादसा हुआ?") },
  otherVehicleInsured: { kind: "bool", label: tx("Other vehicle insured", "दूसरे वाहन का बीमा"), question: tx("Was the vehicle that caused it insured?", "क्या हादसा करने वाले वाहन का बीमा था?") },
  victimAge: { kind: "number", label: tx("Age", "उम्र"), question: tx("How old was the person?", "व्यक्ति की उम्र कितनी थी?") },
  victimRole: {
    kind: "choice", label: tx("Where they were", "वे कहाँ थे"),
    question: tx("Where was the person when it happened?", "हादसे के समय व्यक्ति कहाँ था?"),
    options: [
      { value: "own_vehicle", label: tx("Driving or riding own vehicle", "अपना वाहन चला रहे थे") },
      { value: "other_vehicle", label: tx("Driving someone else's vehicle", "किसी और का वाहन चला रहे थे") },
      { value: "passenger", label: tx("Passenger or pillion", "सवारी या पीछे बैठे थे") },
      { value: "pedestrian", label: tx("Walking or cycling", "पैदल या साइकिल पर") },
    ],
  },
  isRegisteredOwner: { kind: "bool", label: tx("Registered owner", "पंजीकृत मालिक"), question: tx("Was the vehicle registered in their name?", "क्या वाहन उनके नाम पर था?") },
  hadLicence: { kind: "bool", label: tx("Valid driving licence", "वैध ड्राइविंग लाइसेंस"), question: tx("Did they have a valid driving licence?", "क्या उनके पास वैध ड्राइविंग लाइसेंस था?") },
  ownPolicyActive: { kind: "bool", label: tx("Own vehicle insured that day", "उस दिन अपने वाहन का बीमा"), question: tx("Was their own vehicle insured on that date?", "क्या उस तारीख को उनके वाहन का बीमा था?") },
  ownPolicyHasPA: { kind: "bool", label: tx("Owner-driver cover on policy", "पॉलिसी में मालिक-चालक कवर"), question: tx("Does the policy list 'PA cover for owner-driver'?", "क्या पॉलिसी में 'PA cover for owner-driver' लिखा है?") },
  paSumInsured: { kind: "money", label: tx("Owner-driver cover amount", "मालिक-चालक कवर की राशि"), question: tx("What amount is shown for owner-driver cover?", "मालिक-चालक कवर की राशि कितनी है?") },
  lossType: {
    kind: "choice", label: tx("Kind of permanent loss", "स्थायी नुकसान का प्रकार"),
    question: tx("What was permanently lost?", "स्थायी रूप से क्या नुकसान हुआ?"),
    options: [
      { value: "total", label: tx("Both eyes, hands or feet, or one eye and one limb", "दोनों आँखें, हाथ या पैर, या एक आँख और एक अंग") },
      { value: "one", label: tx("One eye, hand or foot", "एक आँख, हाथ या पैर") },
      { value: "other", label: tx("Something else", "कुछ और") },
    ],
  },
  pmsbyDebited: { kind: "bool", label: tx("₹20 PMSBY debit", "₹20 PMSBY कटौती"), question: tx("Does the passbook show a ₹20 'PMSBY' debit this year?", "क्या पासबुक में इस साल ₹20 की 'PMSBY' कटौती है?") },
  pmjjbyDebited: { kind: "bool", label: tx("₹436 PMJJBY debit", "₹436 PMJJBY कटौती"), question: tx("Does the passbook show a 'PMJJBY' debit (₹436 for a full year)?", "क्या पासबुक में 'PMJJBY' कटौती (पूरे साल के ₹436) है?") },
  hasRupayJanDhan: { kind: "bool", label: tx("RuPay Jan Dhan card", "रुपे जन धन कार्ड"), question: tx("Did they have a RuPay card on a Jan Dhan account?", "क्या उनके जन धन खाते पर रुपे कार्ड था?") },
  lastCardUse: { kind: "date", label: tx("Card last used", "कार्ड का आखिरी उपयोग"), question: tx("When was the RuPay card last used before the accident?", "हादसे से पहले रुपे कार्ड आखिरी बार कब इस्तेमाल हुआ?") },
  janDhanAfterAug2018: { kind: "bool", label: tx("Account opened after 28 Aug 2018", "खाता 28 अगस्त 2018 के बाद खुला"), question: tx("Was the Jan Dhan account opened after 28 August 2018?", "क्या जन धन खाता 28 अगस्त 2018 के बाद खुला?") },
  onDutyOrCommuting: { kind: "bool", label: tx("On duty or commuting", "ड्यूटी पर या आते-जाते"), question: tx("Were they at work, or travelling between home and work?", "क्या वे काम पर थे या घर और काम के बीच यात्रा कर रहे थे?") },
  esicInsured: { kind: "bool", label: tx("ESIC insured", "ESIC बीमित"), question: tx("Did they have an ESIC card through their employer?", "क्या नियोक्ता की ओर से उनका ESIC कार्ड था?") },
  gigOnTrip: { kind: "bool", label: tx("Working for a delivery or ride app", "डिलीवरी या राइड ऐप पर काम"), question: tx("Were they working for a delivery or ride app at the time?", "क्या वे उस समय डिलीवरी या राइड ऐप के लिए काम कर रहे थे?") },
  inHospital: { kind: "bool", label: tx("Treated in hospital", "अस्पताल में इलाज"), question: tx("Are they being treated in a hospital for this accident?", "क्या इस हादसे के लिए अस्पताल में इलाज चल रहा है?") },
  bankBalance: { kind: "money", label: tx("Balance in their account", "उनके खाते में शेष राशि"), question: tx("What is the last balance in their passbook?", "पासबुक में आखिरी शेष राशि कितनी है?") },
  firRegistered: { kind: "bool", label: tx("FIR registered", "FIR दर्ज"), question: tx("Has an FIR been registered?", "क्या FIR दर्ज हुई है?") },
  monthlyIncome: { kind: "money", label: tx("Monthly income", "मासिक आय"), question: tx("What did they earn each month?", "उनकी मासिक आय कितनी थी?") },
};
