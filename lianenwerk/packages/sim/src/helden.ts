// Helden: höchstens einer je Spieler. Sie sammeln am Rundenende XP und steigen dadurch von selbst auf (Stufe 1 bis 10);
// die nächste Stufe lässt sich auch sofort mit Bananen kaufen. Ab festen Stufen kommen zwei Fähigkeiten dazu.
import { round5 } from "./balance";
import type { Tower } from "./entities";
import type { Game } from "./game";
import { computeStats } from "./towerStats";
import type { AbilityDef, HeldenRegeln, HeldFaehigkeit, ModeDef } from "./types";

export const heldMax = (r: HeldenRegeln): number => r.stufenXp.length + 1;

/** Gesamte XP, die ein Held bis zu dieser Stufe braucht (Stufe 1 = 0). */
export function heldXpBis(r: HeldenRegeln, stufe: number): number {
  let n = 0;
  for (let i = 0; i < stufe - 1 && i < r.stufenXp.length; i++) n += r.stufenXp[i];
  return n;
}

/** Stufe, die zu dieser XP-Summe gehört. */
export function heldStufeBei(r: HeldenRegeln, xp: number): number {
  let s = 1;
  while (s < heldMax(r) && xp >= heldXpBis(r, s + 1)) s++;
  return s;
}

export const heldRundenXp = (r: HeldenRegeln, runde: number): number => r.xpProRunde.basis + r.xpProRunde.linear * runde;

/** Preis, um sofort auf die nächste Stufe zu steigen; null auf der höchsten Stufe. */
export function heldStufenPreis(r: HeldenRegeln, stufe: number, xp: number, mode: ModeDef): number | null {
  if (stufe >= heldMax(r)) return null;
  return Math.max(5, round5(Math.max(0, heldXpBis(r, stufe + 1) - xp) * r.preisJeXp * mode.kostenFaktor));
}

/** Eigener Held eines Spielers, falls er schon steht. */
export function heldVon(g: { towers: readonly Tower[] }, spieler: string): Tower | null {
  for (const t of g.towers) if (t.def.held && t.owner === spieler) return t;
  return null;
}

/** Fähigkeit `nr` (0 oder 1) in der Fassung für diese Stufe; Türme haben nur die eine. */
export function faehigkeitVon(t: Tower, nr: number): AbilityDef | HeldFaehigkeit {
  const f = t.def.held?.faehigkeiten[nr];
  if (!f) return t.def.aktiv;
  return f.verstaerkt && t.heldStufe >= f.verstaerkt.ab ? { ...f, wirkung: { ...f.wirkung, ...f.verstaerkt.wirkung } } : f;
}
export const faehigkeitFrei = (t: Tower, nr: number): boolean => (t.def.held ? t.heldStufe >= (t.def.held.faehigkeiten[nr]?.ab ?? 99) : nr === 0 && t.abilityUnlocked);

/** Setzt XP und passt Stufe und Werte an. Jede neue Stufe meldet sich einzeln. */
export function setzeHeldXp(g: Game, t: Tower, xp: number, still = false): void {
  const r = g.c.heldenRegeln, vor = t.heldStufe;
  t.heldXp = Math.min(xp, heldXpBis(r, heldMax(r)));
  const nach = heldStufeBei(r, t.heldXp);
  if (nach !== vor) {
    t.levels = { A: nach - 1, B: 0, C: 0 };
    t.stats = computeStats(t.def, t.levels);
    g.buffDirty = true;
    if (!still) for (let s = vor + 1; s <= nach; s++) g.events.push({ k: "heldStufe", tower: t.id, stufe: s });
  }
  g.markTowersChanged();
}

/** Rundenende: Jeder Held auf dem Feld lernt dazu. */
export function heldenRundenende(g: Game, runde: number): void {
  for (const t of g.towers) if (t.def.held && t.heldStufe < heldMax(g.c.heldenRegeln)) setzeHeldXp(g, t, t.heldXp + heldRundenXp(g.c.heldenRegeln, runde));
}
