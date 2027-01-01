// Gemeinsame deutsche Namen für Schadensarten und Zusätze (Camo, Regrow, Fortified; aus den Ballondaten).
import enemies from "@data/enemies.json";
import type { Unlock } from "@sim/progression";
import { TEXTS } from "@sim/texts";
import { gruppenWort, type Gruppe } from "./gruppen";

/** Dauer in Sekunden: „3 h 12 min“, „12 min“, „40 s“. */
export function fmtDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec)), hrs = Math.floor(s / 3600), min = Math.floor((s % 3600) / 60);
  return hrs > 0 ? `${hrs} h ${min} min` : min > 0 ? `${min} min` : `${s} s`;
}
/** Text zu einer Freischaltung: „neuer Militär-Affe“ oder „Geschenkbox“. */
export const unlockLabel = (u: Unlock): string => (u.kind === "wahl" ? TEXTS.ui.wahl.neu[gruppenWort(u.id as Gruppe)] : TEXTS.ui.box.titel);

export const DMG_NAME: Record<string, string> = { stich: "Stich", wucht: "Wucht", energie: "Energie", hitze: "Hitze", frost: "Frost", saeure: "Säure", explosion: "Explosion", natur: "Natur" };
export const MOD_NAME: Record<string, string> = Object.fromEntries(enemies.zusaetze.map((m) => [m.id, m.name]));

/** Aufzählung: „Stich, Frost und Energie“. */
export function joinDe(xs: string[], last = "und"): string {
  return xs.length <= 1 ? xs.join("") : xs.slice(0, -1).join(", ") + ` ${last} ` + xs[xs.length - 1];
}
