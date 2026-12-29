export type Lang = "en" | "hi";
/** Every user-facing string is written once, in both languages, next to where it is used. */
export type Text = { en: string; hi: string };
export const tx = (en: string, hi: string): Text => ({ en, hi });
