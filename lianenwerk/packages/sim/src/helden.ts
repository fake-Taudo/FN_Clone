// Helden: höchstens einer je Spieler. Sie sammeln am Rundenende XP und steigen dadurch von selbst auf (Stufe 1 bis 10);
// die nächste Stufe lässt sich auch sofort mit Bananen kaufen. Ab festen Stufen kommen zwei Fähigkeiten dazu.
import { round5 } from "./balance";
import type { Tower } from "./entities";
import type { Game } from "./game";
import { setzeWerte } from "./besonderes";
import type { HeldenRegeln, HeldFaehigkeit, ModeDef, PathId, PfadFaehigkeit, TowerDef } from "./types";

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
export function heldStufenPreis(r: HeldenRegeln, stufe: number, xp: number, mode: ModeDef, rabatt = 0): number | null {
  if (stufe >= heldMax(r)) return null;
  return Math.max(5, round5(Math.max(0, heldXpBis(r, stufe + 1) - xp) * r.preisJeXp * mode.kostenFaktor * (1 - rabatt)));
}

/** Eigener Held eines Spielers, falls er schon steht. */
export function heldVon(g: { towers: readonly Tower[] }, spieler: string): Tower | null {
  for (const t of g.towers) if (t.def.held && t.owner === spieler) return t;
  return null;
}

/** Fähigkeit, die ein Turm mit diesen Stufen hat: im passenden Pfad die höchste erreichte. */
export function turmFaehigkeit(def: TowerDef, l: Record<PathId, number>): PfadFaehigkeit | null {
  let best: PfadFaehigkeit | null = null;
  for (const f of def.faehigkeiten) if ((f.pfad ? l[f.pfad] : Math.max(l.A, l.B, l.C)) >= f.ab && (!best || f.ab > best.ab)) best = f;
  return best;
}

/** Fähigkeit `nr` (0 oder 1) in der Fassung für diese Stufe; Türme haben höchstens eine. */
export function faehigkeitVon(t: Tower, nr: number): PfadFaehigkeit | HeldFaehigkeit | null {
  const f = grundFaehigkeit(t, nr);
  return f && !t.wissen.leer ? t.wissen.faehigkeit(t.def, f, nr, t.levels) : f;
}
const starke = new WeakMap<HeldFaehigkeit, HeldFaehigkeit>();
function grundFaehigkeit(t: Tower, nr: number): PfadFaehigkeit | HeldFaehigkeit | null {
  if (!t.def.held) return nr ? null : (turmFaehigkeit(t.def, t.levels) ?? (t.abilityGift ? (t.def.faehigkeiten[0] ?? null) : null));
  const f = t.def.held.faehigkeiten[nr];
  if (!f || !f.verstaerkt || t.heldStufe < f.verstaerkt.ab) return f ?? null;
  let s = starke.get(f);
  if (!s) starke.set(f, (s = { ...f, wirkung: { ...f.wirkung, ...f.verstaerkt.wirkung } }));
  return s;
}
export const faehigkeitFrei = (t: Tower, nr: number): boolean => (t.def.held ? t.heldStufe >= (t.def.held.faehigkeiten[nr]?.ab ?? 99) : faehigkeitVon(t, nr) !== null);

/** Setzt XP und passt Stufe und Werte an. Jede neue Stufe meldet sich einzeln. */
export function setzeHeldXp(g: Game, t: Tower, xp: number, still = false): void {
  const r = g.c.heldenRegeln, vor = t.heldStufe;
  t.heldXp = Math.min(xp, heldXpBis(r, heldMax(r)));
  const nach = heldStufeBei(r, t.heldXp);
  if (nach !== vor) {
    t.levels = { A: nach - 1, B: 0, C: 0 };
    setzeWerte(t);
    g.buffDirty = true;
    if (!still) for (let s = vor + 1; s <= nach; s++) g.events.push({ k: "heldStufe", tower: t.id, stufe: s });
  }
  g.markTowersChanged();
}

/** Rundenende: Jeder Held auf dem Feld lernt dazu. */
export function heldenRundenende(g: Game, runde: number): void {
  for (const t of g.towers) if (t.def.held && t.heldStufe < heldMax(g.c.heldenRegeln)) setzeHeldXp(g, t, t.heldXp + Math.round(heldRundenXp(g.c.heldenRegeln, runde) * (1 + t.wissen.regel("heldXp"))));
}
