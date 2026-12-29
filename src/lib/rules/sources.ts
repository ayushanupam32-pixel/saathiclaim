import type { Source } from "./types";

/**
 * Only official hosts may be cited. tests/rules.test.ts fails the build if a rule
 * points anywhere else, so a blog or news link can't slip in later.
 */
export const OFFICIAL_HOSTS = [/\.gov\.in$/, /\.nic\.in$/, /^www\.rbi\.org\.in$/, /^sansad\.in$/];

export const isOfficial = (url: string) => {
  const u = new URL(url);
  return u.protocol === "https:" && OFFICIAL_HOSTS.some((h) => h.test(u.hostname));
};

const s = (id: string, title: string, url: string): Source => ({ id, title, url });

export const SOURCES = {
  hitRunPib: s("hitRunPib", "PIB: Hit-and-run compensation scheme, 2022", "https://www.pib.gov.in/PressReleasePage.aspx?PRID=1801656"),
  hitRunGazette: s("hitRunGazette", "Gazette G.S.R. 163(E): Hit-and-run scheme, 2022", "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2022/feb/doc202222720301.pdf"),
  hitRun2026: s("hitRun2026", "Gazette G.S.R. 153(E), 2 March 2026: amended scheme", "https://morth.gov.in/backend/documents/uploaded/1775644469_VjM3VV638p.pdf"),
  hitRunCourt: s("hitRunCourt", "Supreme Court, 12 January 2024: hit-and-run accidents and claims received (paras 4 and 5)", "https://api.sci.gov.in/supremecourt/2012/20376/20376_2012_7_1501_49426_Judgement_12-Jan-2024.pdf"),
  mvAct2019: s("mvAct2019", "Motor Vehicles (Amendment) Act, 2019 (ss. 149, 164, 166)", "https://egazette.gov.in/WriteReadData/2019/210413.pdf"),
  janVishwas: s("janVishwas", "PIB: Jan Vishwas Bill 2026, more time for accident claims (s. 166)", "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2248925&reg=3&lang=1"),
  irdaiPa: s("irdaiPa", "IRDAI circular: owner-driver cover of at least ₹15 lakh", "https://www.irdai.gov.in/ADMINCMS/cms/whatsNew_Layout.aspx?page=PageNo3600&flag=1"),
  jansuraksha2026: s("jansuraksha2026", "PIB, April 2026: PMSBY and PMJJBY cover and premium", "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/apr/doc2026423855201.pdf"),
  pmsbyRules: s("pmsbyRules", "Jan Suraksha: PMSBY rules", "https://jansuraksha.gov.in/Files/PMSBY/English/Rules.pdf"),
  pmjjbyRules: s("pmjjbyRules", "Jan Suraksha: PMJJBY rules", "https://www.jansuraksha.gov.in/Files/PMJJBY/English/Rules.pdf"),
  pmjdy: s("pmjdy", "PM Jan Dhan Yojana: scheme details", "https://pmjdy.gov.in/scheme"),
  rupayFaq: s("rupayFaq", "PM Jan Dhan Yojana: RuPay insurance FAQ (2016-17 edition)", "https://pmjdy.gov.in/files/QuickLinks/FAQ-RuPay%20Insurance%20Program%20FY%202016-17.pdf"),
  socialCode: s("socialCode", "Code on Social Security, 2020 (ss. 74, 82)", "https://www.labour.gov.in/static/uploads/2025/07/b0620548445580767b5c0d18c95c26f7.pdf"),
  esic: s("esic", "ESIC: dependants' benefit", "https://roassam.esic.gov.in/ro-sro-information-benefits"),
  rahat: s("rahat", "PIB: PM RAHAT cashless treatment", "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2228172&reg=3&lang=2"),
  rbi: s("rbi", "RBI: Claims of Deceased Customers Directions, 2025", "https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=12901&Mode=0"),
  pranay: s("pranay", "Supreme Court: National Insurance v. Pranay Sethi (2017)", "https://api.sci.gov.in/supremecourt/2013/38980/38980_2013_Judgement_31-Oct-2017.pdf"),
} as const;
