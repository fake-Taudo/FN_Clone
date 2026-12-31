// Belohnungen außerhalb der Partie (data/belohnungen.json): was an welchem Tag in der Truhe liegt, Post mit Geschenk,
// Bilder und Banner fürs Profil, die Pokale kosten.
import datei from "@data/belohnungen.json";

/** Eine Sache aus der Truhe. */
export type Ding = { art: "kraft"; id: string; n: number } | { art: "geld"; n: number } | { art: "xp"; n: number };
export interface PostDef { id: string; /** Tag im Kalender, „2026-12-31“. */ datum: string; titel: string; text: string[]; /** Affengeld beim ersten Öffnen. */ geschenk: number }
export interface BildDef { id: string; name: string; /** Preis in Pokalen, 0 = für alle frei. */ preis: number }
interface TagDef { art: "kraft" | "geld" | "xp" | "kiste"; n: number; /** XP: mindestens dieser Anteil des laufenden Levels. */ anteil?: number }

const D = datei as { kraefte: string[]; woche: TagDef[]; post: PostDef[]; avatare: BildDef[]; banner: BildDef[] };
export const KRAFTREIHE: readonly string[] = D.kraefte;
export const TAGE = D.woche.length;
/** Neueste Nachricht zuerst. */
export const POST: readonly PostDef[] = D.post;
export const AVATARE: readonly BildDef[] = D.avatare;
export const BANNER: readonly BildDef[] = D.banner;
/** So viele Werte zeigt man höchstens seinen Freunden. */
export const TEILEN_MAX = 7;

const preise = new Map([...AVATARE, ...BANNER].map((b) => [b.id, b.preis]));
export const bildPreis = (id: string): number | undefined => preise.get(id);
export const istAvatar = (id: unknown): id is string => typeof id === "string" && AVATARE.some((b) => b.id === id);
export const istBanner = (id: unknown): id is string => typeof id === "string" && BANNER.some((b) => b.id === id);

/** So viele Kräfte verteilt ein Tag der Woche. */
const reihenplaetze = (t: TagDef): number => (t.art === "kraft" ? 1 : t.art === "kiste" ? t.n : 0);
const JE_WOCHE = D.woche.reduce((n, t) => n + reihenplaetze(t), 0);

/** Inhalt der Truhe am Tag `nr` (ab 1, zählt endlos weiter). Die Kräfte kommen reihum dran, damit jede Woche andere drin sind. */
export function truheAm(nr: number, xpZiel = 0): Ding[] {
  const i = Math.max(1, Math.floor(nr)) - 1, tag = D.woche[i % TAGE];
  if (tag.art === "geld") return [{ art: "geld", n: tag.n }];
  if (tag.art === "xp") return [{ art: "xp", n: Math.max(tag.n, Math.round((xpZiel * (tag.anteil ?? 0)) / 50) * 50) }];
  const vorher = Math.floor(i / TAGE) * JE_WOCHE + D.woche.slice(0, i % TAGE).reduce((n, t) => n + reihenplaetze(t), 0);
  const kraft = (k: number): string => KRAFTREIHE[(vorher + k) % KRAFTREIHE.length];
  return tag.art === "kraft" ? [{ art: "kraft", id: kraft(0), n: tag.n }] : Array.from({ length: tag.n }, (_, k) => ({ art: "kraft" as const, id: kraft(k), n: 1 }));
}
