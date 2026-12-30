// Gemeinsame deutsche Namen für Schadensarten und Zusätze (Camo, Regrow, Fortified; aus den Ballondaten).
import enemies from "@data/enemies.json";

export const DMG_NAME: Record<string, string> = { stich: "Stich", wucht: "Wucht", energie: "Energie", hitze: "Hitze", frost: "Frost", saeure: "Säure", explosion: "Explosion", natur: "Natur" };
export const MOD_NAME: Record<string, string> = Object.fromEntries(enemies.zusaetze.map((m) => [m.id, m.name]));

/** Aufzählung: „Stich, Frost und Energie“. */
export function joinDe(xs: string[], last = "und"): string {
  return xs.length <= 1 ? xs.join("") : xs.slice(0, -1).join(", ") + ` ${last} ` + xs[xs.length - 1];
}
