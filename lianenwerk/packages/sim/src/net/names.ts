// Spielernamen im Koop (12.3): höchstens 12 Zeichen, einfacher Filter gegen Beleidigungen.
// Treffer werden freundlich ersetzt („Affenfreund 123“). Der Filter ist absichtlich schlicht: Er soll grobe
// Ausrutscher abfangen, ohne harmlose Namen wie „Marschall“ zu treffen.
import blocklist from "@data/blocklist.json";
import { NAME_MAX } from "./protocol";

interface Blocklist { ersatz: string; ueberall: string[]; wortanfang: string[] }
const BL = blocklist as unknown as Blocklist;

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "€": "e", "!": "i" };

/** Angleichen: klein, Umlaute ausgeschrieben, Ziffern-Ersatz, nur Buchstaben, Dehnungen („fiiick“) gekürzt. */
export function normalizeForFilter(s: string): string {
  let t = s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
  t = [...t.normalize("NFKD")].filter((ch) => { const c = ch.codePointAt(0)!; return c < 0x300 || c > 0x36f; }).join("");
  t = [...t].map((ch) => LEET[ch] ?? ch).join("");
  t = t.replace(/[^a-z]/g, "");
  return t.replace(/(.)\1{2,}/g, "$1");
}

const ANYWHERE = BL.ueberall.map(normalizeForFilter);
const AT_START = BL.wortanfang.map(normalizeForFilter);

/** Enthält der Name ein Wort der Blockliste? */
export function isBlockedName(name: string): boolean {
  const all = normalizeForFilter(name);
  if (ANYWHERE.some((w) => all.includes(w))) return true;
  // Wortteile: Leerzeichen, Satzzeichen und Binnenmajuskeln („DuArsch“) trennen
  const parts = name.replace(/([a-zäöüß])([A-ZÄÖÜ])/g, "$1 $2").split(/[\s_\-.,;:+*#'"/\\|()[\]{}<>~^°]+/);
  for (const p of parts) {
    const n = normalizeForFilter(p);
    if (n && AT_START.some((w) => n.startsWith(w))) return true;
  }
  return AT_START.some((w) => all.startsWith(w));
}

/** Unsichtbare und steuernde Zeichen (Steuerzeichen, Nullbreite, Richtungswechsel). */
function invisible(c: number): boolean {
  return c < 0x20 || (c >= 0x7f && c <= 0x9f) || (c >= 0x200b && c <= 0x200f) || (c >= 0x2028 && c <= 0x202e) || (c >= 0x2060 && c <= 0x206f) || c === 0xfeff;
}

/** Name säubern: Steuerzeichen raus, Leerraum zusammenfassen, kürzen; leer oder gesperrt → Ersatzname. */
export function cleanName(raw: unknown, rnd: () => number = Math.random): string {
  let s = typeof raw === "string" ? raw : "";
  s = [...s].filter((ch) => !invisible(ch.codePointAt(0)!)).join("").replace(/\s+/g, " ").trim();
  s = [...s].slice(0, NAME_MAX).join("").trim();
  if (!s || isBlockedName(s)) return `${BL.ersatz} ${1 + Math.floor(rnd() * 999)}`;
  return s;
}
