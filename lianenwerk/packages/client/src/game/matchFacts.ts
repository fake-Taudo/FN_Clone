// Auswertung eines Partieberichts (16.3) ohne DOM: Ranglisten, MVP, Ursachen der Durchbrüche.
// Reine Funktionen, damit Statistik-Bildschirm, Teilen-Bild und Tests dieselben Zahlen sehen.
import type { Content } from "@sim/content";
import type { MatchReport } from "@sim/report";
import { leaksPerRound, type TowerRecord } from "@sim/stats";
import type { DamageType } from "@sim/types";
import { DMG_NAME } from "../ui/names";

export interface LeakCause {
  runde: number;
  /** Verlorene Leben in dieser Runde. */
  leben: number;
  /** Rostling, der am meisten Leben gekostet hat. */
  unit: string;
  /** Eigenschaft, die das Problem war („Tarnung“, „Flieger“, „Stich-Immunität“) oder null. */
  grund: string | null;
}

/** Türme nach Schaden (Gleichstand: mehr Hüllen, dann kleinere ID). */
export function rankTowers(r: MatchReport, n = 8): TowerRecord[] {
  return r.tuerme.filter((t) => t.schaden > 0 || t.huellen > 0)
    .sort((a, b) => b.schaden - a.schaden || b.huellen - a.huellen || a.id - b.id)
    .slice(0, n);
}

/** Wertvollster Turm der Partie oder null, wenn keiner Schaden gemacht hat. */
export function mvpTower(r: MatchReport): TowerRecord | null {
  return rankTowers(r, 1)[0] || null;
}

/** Zerstörte Hüllen je Rostling-Typ, absteigend. */
export function topKills(r: MatchReport, n = 5): { unit: string; n: number }[] {
  return Object.entries(r.stats.getoetet).filter(([, v]) => v > 0)
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
    .slice(0, n).map(([unit, v]) => ({ unit, n: v }));
}

/** Schaden je Art in fester Reihenfolge (Farbe folgt der Art, nicht dem Rang). */
export function damageShares(r: MatchReport, order: readonly DamageType[]): { art: DamageType; schaden: number; anteil: number }[] {
  const total = order.reduce((s, a) => s + (r.stats.schaden[a] || 0), 0);
  return order.filter((a) => (r.stats.schaden[a] || 0) > 0).map((a) => ({ art: a, schaden: r.stats.schaden[a] || 0, anteil: total > 0 ? (r.stats.schaden[a] || 0) / total : 0 }));
}

/**
 * Je Runde mit Durchbrüchen: wer am meisten Leben gekostet hat und warum.
 * Tarnung und Flieger stehen im Durchbruch selbst; sonst zählt eine Immunität gegen die Schadensart,
 * mit der in dieser Partie am meisten Schaden gemacht wurde.
 */
export function leakCauses(c: Content, r: MatchReport): LeakCause[] {
  const per = leaksPerRound(r.stats, Math.max(r.runde, ...r.stats.leaks.map((l) => l.r), 0));
  const used = (Object.entries(r.stats.schaden) as [DamageType, number][]).filter(([, v]) => v > 0).sort(([, a], [, b]) => b - a).map(([a]) => a);
  const out: LeakCause[] = [];
  per.forEach((leben, i) => {
    if (leben <= 0) return;
    const runde = i + 1;
    const recs = r.stats.leaks.filter((l) => l.r === runde).sort((a, b) => b.leben - a.leben || a.unit.localeCompare(b.unit));
    const top = recs[0];
    let grund: string | null = null;
    if (top.tarn) grund = "Tarnung";
    else if (top.flug) grund = "Flieger";
    else {
      const imm = c.units.get(top.unit)?.immun || [];
      const hit = used.find((a) => imm.includes(a));
      if (hit) grund = `${DMG_NAME[hit]}-Immunität`;
    }
    out.push({ runde, leben, unit: top.unit, grund });
  });
  return out;
}

/** Klartext „Verloren durch: Stahlkäfer (Stich-Immunität)“. */
export function causeText(c: Content, l: LeakCause): string {
  const name = c.units.get(l.unit)?.name || l.unit;
  return `Verloren durch: ${name}${l.grund ? ` (${l.grund})` : ""}`;
}

/** Häufigste Ursache über die ganze Partie (meiste verlorene Leben), für die Kurzfassung. */
export function mainCause(causes: LeakCause[]): LeakCause | null {
  return causes.slice().sort((a, b) => b.leben - a.leben || a.runde - b.runde)[0] || null;
}
