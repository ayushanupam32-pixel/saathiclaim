/**
 * Saves a case on this device, locked with a passphrase only the family knows.
 * PBKDF2 (SHA-256, 600,000 rounds) makes the key; AES-256-GCM locks and seals the data.
 */
const ROUNDS = 600_000;
const KEY = "saathiclaim.saved";
type Sealed = { app: "saathiclaim"; v: 1; rounds: number; salt: string; iv: string; data: string; savedAt: string };

const b64 = (b: Uint8Array) => { let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s); };
const un64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function keyFrom(pass: string, salt: Uint8Array<ArrayBuffer>, rounds: number) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass.normalize("NFKC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: rounds }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
export async function seal(value: unknown, pass: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await keyFrom(pass, salt, ROUNDS), new TextEncoder().encode(JSON.stringify(value)));
  return JSON.stringify({ app: "saathiclaim", v: 1, rounds: ROUNDS, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(data)), savedAt: new Date().toISOString() } satisfies Sealed);
}
/** Throws "format" for a wrong file and "passphrase" when it can't be unlocked. */
export async function unseal(text: string, pass: string): Promise<unknown> {
  let s: Sealed;
  try { s = JSON.parse(text); if (s.app !== "saathiclaim" || s.v !== 1 || !(s.rounds >= 100_000 && s.rounds <= 2_000_000)) throw 0; } catch { throw new Error("format"); }
  try {
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: un64(s.iv) }, await keyFrom(pass, un64(s.salt), s.rounds), un64(s.data));
    return JSON.parse(new TextDecoder().decode(plain));
  } catch { throw new Error("passphrase"); }
}
export const vault = {
  read: () => localStorage.getItem(KEY),
  write: (s: string) => localStorage.setItem(KEY, s),
  remove: () => localStorage.removeItem(KEY),
};
