// Zentrale Texte (17.3): data/texts.de.json mit stabilen Schlüsseln. Simulation, Server und Browser lesen
// dieselbe Datei; Texte von Türmen, Ballons, Karten und Hindernissen stehen bei ihren Datensätzen.
import raw from "@data/texts.de.json";

export type TextsFile = typeof raw;
export const TEXTS: TextsFile = raw;

/** Ersetzt Platzhalter wie {n} oder {name}; unbekannte bleiben stehen (fällt in Tests auf). */
export function fill(s: string, vars?: Record<string, string | number>): string {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Ranka-Sprüche einer Gruppe. Auf Karten ohne Herzbaum bleiben die Sätze über ihn weg. */
export function sprueche(k: SpruchKey, mitHerzbaum = true): string[] {
  const alle = TEXTS.ranka.sprueche[k] as string[], ohne = mitHerzbaum ? alle : alle.filter((s) => !s.includes("Herzbaum"));
  return ohne.length ? ohne : alle;
}

export type FehlerKey = keyof TextsFile["fehler"];
export type MeldungKey = keyof TextsFile["meldungen"];
export type SpruchKey = keyof TextsFile["ranka"]["sprueche"];
export type HinweisKey = keyof TextsFile["hinweise"];

export const fehler = (k: FehlerKey, vars?: Record<string, string | number>): string => fill(TEXTS.fehler[k], vars);
export const meldung = (k: MeldungKey, vars?: Record<string, string | number>): string => fill(TEXTS.meldungen[k], vars);
export const tooltip = (k: keyof TextsFile["tooltips"]): string => TEXTS.tooltips[k];
