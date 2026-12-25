// Auswertung eines Partieberichts (16.3) ohne DOM: Ranglisten, MVP, Ursachen der Durchbrüche.
// Reine Funktionen, damit Statistik-Bildschirm, Teilen-Bild und Tests dieselben Zahlen sehen.
import type { Content } from "@sim/content";
import type { MatchReport } from "@sim/report";
import { leaksPerRound, type TowerRecord } from "@sim/stats";
import { TEXTS, fill } from "@sim/texts";
import type { DamageType, PathId, TowerDef } from "@sim/types";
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

/** Am häufigsten gebauter Turm (Gleichstand: mehr Schaden, dann kleinere ID) oder null. */
export function lieblingsTurm(r: MatchReport): string | null {
  const schaden = (id: string) => r.tuerme.reduce((a, t) => a + (t.typ === id ? t.schaden : 0), 0);
  return Object.entries(r.stats.gebaut).filter(([, n]) => n > 0)
    .sort(([a, x], [b, y]) => y - x || schaden(b) - schaden(a) || a.localeCompare(b))[0]?.[0] ?? null;
}

// ---------- Statistikkarte und Auszeichnung (erster Teil des Endbildschirms) ----------

/** Geplatzte Zeppeline: Wächter und Bosse. */
export const zeppeline = (r: MatchReport): number => Object.entries(r.stats.getoetet).reduce((a, [id, n]) => a + (/^[WB]\d/.test(id) ? n : 0), 0);

export interface SpielerWerte { tuerme: number; schichten: number; schaden: number; verdient: number; ausgegeben: number; upgrades: number }
/** Was ein Spieler beigetragen hat. Allein zählt die ganze Partie, im Koop zählen die eigenen Türme. */
export function spielerWerte(r: MatchReport, id: string): SpielerWerte {
  const p = r.spieler.find((x) => x.id === id), allein = r.spieler.length < 2, eigene = r.tuerme.filter((t) => allein || (t.owner || t.placer) === id);
  const summe = (f: (t: TowerRecord) => number) => eigene.reduce((a, t) => a + f(t), 0);
  return {
    tuerme: eigene.length,
    schichten: allein ? r.stats.huellen : summe((t) => t.huellen),
    schaden: allein ? Object.values(r.stats.schaden).reduce((a, n) => a + (n || 0), 0) : summe((t) => t.schaden),
    upgrades: allein ? r.stats.upgrades : summe((t) => t.stufen.reduce((a, n) => a + n, 0)),
    verdient: p?.verdient ?? 0, ausgegeben: p?.ausgegeben ?? 0,
  };
}

/** Bester Turm eines Spielers nach Schaden, sonst der teuerste Unterstützer. */
export function starTurm(r: MatchReport, id: string): TowerRecord | null {
  const eigene = r.tuerme.filter((t) => r.spieler.length < 2 || (t.owner || t.placer) === id);
  return rankTowers({ ...r, tuerme: eigene }, 1)[0] ?? eigene.slice().sort((a, b) => b.kerne - a.kerne || a.id - b.id)[0] ?? null;
}

export type OrdenArt = keyof typeof TEXTS.ui.ergebnis.orden;
export interface Orden { art: OrdenArt; n: number }
/**
 * Auszeichnung je Spieler: Es zählt, was in dieser Partie am weitesten über dem Üblichen lag. Im Koop bekommt jede Person eine andere.
 */
export function auszeichnungen(r: MatchReport): Map<string, Orden> {
  const runden = Math.max(1, r.runde - r.startRunde + 1), koop = r.spieler.length > 1, out = new Map<string, Orden>(), vergeben = new Set<OrdenArt>();
  const werte = new Map(r.spieler.map((p) => [p.id, spielerWerte(r, p.id)]));
  const anteil = (n: number, f: (w: SpielerWerte) => number) => { const s = [...werte.values()].reduce((a, w) => a + f(w), 0); return s > 0 ? (n / s) * r.spieler.length : 0; };
  for (const p of r.spieler) {
    const w = werte.get(p.id)!, st = r.stats, b = st.beitrag[p.id], ernte = st.bananen?.[p.id];
    const wahl: [OrdenArt, number, number][] = [];
    const dazu = (art: OrdenArt, n: number, punkte: number) => { if (n > 0) wahl.push([art, Math.round(n), punkte]); };
    if (r.frei) dazu("dauer", r.runde, 9);
    if (koop) {
      dazu("hilfe", b?.geholfen ?? 0, 1 + (b?.geholfen ?? 0) * 0.25);
      dazu("spende", b?.gesendet ?? 0, 0.8 + (b?.gesendet ?? 0) / Math.max(1, p.verdient) * 4);
      dazu("schaden", w.schaden, anteil(w.schaden, (x) => x.schaden));
      dazu("schichten", w.schichten, anteil(w.schichten, (x) => x.schichten) * 0.98);
      dazu("upgrades", w.upgrades, anteil(w.upgrades, (x) => x.upgrades) * 0.96);
      dazu("ernte", (ernte?.ertrag ?? 0) + (ernte?.bank ?? 0), 0.7 + ((ernte?.ertrag ?? 0) + (ernte?.bank ?? 0)) / Math.max(1, p.verdient) * 3);
      dazu("tuerme", w.tuerme, anteil(w.tuerme, (x) => x.tuerme) * 0.9);
    } else {
      if (r.ergebnis === "sieg" && st.durchbrueche === 0) dazu("heil", 1, 3);
      if (r.ergebnis === "sieg" && w.tuerme <= 6) dazu("sparsam", w.tuerme, 4 - w.tuerme * 0.2);
      // Was sich über viele Runden sammelt, sticht „ohne Durchbruch“ und „mit wenigen Affen“ nie aus
      const oft = (x: number) => Math.min(2.8, x);
      dazu("zeppeline", zeppeline(r), oft(zeppeline(r) / (runden / 11)));
      dazu("faehigkeiten", st.faehigkeiten, oft(st.faehigkeiten / (runden * 0.3)));
      dazu("upgrades", w.upgrades, oft(w.upgrades / (runden * 0.8)));
      dazu("ernte", (ernte?.ertrag ?? 0) + (ernte?.bank ?? 0), ((ernte?.ertrag ?? 0) + (ernte?.bank ?? 0)) / Math.max(1, p.verdient) * 3);
      dazu("schaden", w.schaden, 0.9);
    }
    const best = wahl.sort((a, z) => z[2] - a[2]).find((x) => !vergeben.has(x[0])) ?? wahl[0];
    if (!best) continue;
    vergeben.add(best[0]);
    out.set(p.id, { art: best[0], n: best[1] });
  }
  return out;
}

// ---------- „So klappt es besser“ (Teil 4, 7.9) ----------

const PFADE: PathId[] = ["A", "B", "C"];

/** Ab wann ein Turm Getarnte sieht: von Haus aus (pfad null) oder über den frühesten Pfad. Null: nie. */
export function erkennungBei(t: TowerDef): { pfad: PathId | null; stufe: number } | null {
  if (t.angriff.erkennung) return { pfad: null, stufe: 0 };
  let best: { pfad: PathId; stufe: number } | null = null;
  for (const pfad of PFADE) t.pfade[pfad].forEach((u, i) => {
    const hat = u.effekte.some((e) => (e.modus === "flag" && e.flag === "erkennung") || (e.modus === "buff" && !!e.param?.erkennung));
    if (hat && (!best || i + 1 < best.stufe)) best = { pfad, stufe: i + 1 };
  });
  return best;
}

export type TippArt = keyof typeof TEXTS.ui.ergebnis.tipps;

/**
 * Ein Hinweis aus der Partie: zuerst die Eigenschaft, die am meisten Leben gekostet hat, sonst Ausbau, Bananen oder Anfang.
 * `frei` sagt, welche Türme der Spieler bauen darf; vorgeschlagen wird bevorzugt, was er schon genutzt hat.
 */
export function besserTipp(c: Content, r: MatchReport, frei: (turm: string) => boolean): { art: TippArt; text: string } {
  const T = TEXTS.ui.ergebnis.tipps;
  const tipp = (art: TippArt, werte: Record<string, string | number> = {}) => ({ art, text: fill(T[art], werte) });
  const genutzt = new Set(r.tuerme.map((t) => t.typ));
  // Eigene Türme zuerst (nach Schaden), dann freigeschaltete nach Preis; Wassertürme nur, wenn die Karte sie schon trug
  const eigene = [...new Set(rankTowers(r, 99).map((t) => t.typ).concat([...genutzt]))].map((id) => c.tower.get(id)!).filter(Boolean);
  const andere = c.towers.filter((t) => !genutzt.has(t.id) && frei(t.id) && t.platzierung !== "wasser").sort((a, b) => a.kosten - b.kosten);
  const main = mainCause(leakCauses(c, r));
  const unit = main ? c.units.get(main.unit) : undefined;
  if (main?.grund === "Tarnung") {
    const sieht = r.tuerme.some((t) => { const e = erkennungBei(c.tower.get(t.typ)!); return !!e && (e.pfad === null || t.stufen[PFADE.indexOf(e.pfad)] >= e.stufe); });
    if (sieht) return tipp("tarnungMehr");
    const t = [...eigene, ...andere].find((x) => erkennungBei(x));
    const e = t && erkennungBei(t);
    if (t && e) return e.pfad ? tipp("tarnung", { pfad: e.pfad, stufe: e.stufe, turm: t.name }) : tipp("tarnungBasis", { turm: t.name });
  }
  if (main?.grund === "Flieger") {
    const luft = (x: TowerDef) => x.angriff.trifft.includes("luft");
    const alt = eigene.find(luft);
    if (alt) return tipp("fliegerMehr", { turm: alt.name });
    const neu = andere.find(luft);
    if (neu) return tipp("flieger", { turm: neu.name });
  }
  if (unit && unit.kind !== "rostling") return tipp("boss", { ballon: unit.name });
  if (main?.grund && unit) {
    const art = unit.immun.find((a) => DMG_NAME[a] + "-Immunität" === main.grund);
    const t = [...andere, ...eigene].find((x) => x.angriff.trifft.length && !unit.immun.includes(x.angriff.art) && x.angriff.trifft.includes("boden"));
    if (art && t) return tipp("immun", { ballon: unit.name, art: DMG_NAME[art], zweite: DMG_NAME[t.angriff.art], turm: t.name });
  }
  const gebaut = Object.values(r.stats.gebaut).reduce((a, b) => a + b, 0);
  if (gebaut <= 2) return tipp("wenig");
  if (gebaut >= 4 && r.stats.upgrades < gebaut * 1.5) return tipp("upgrades", { tuerme: gebaut, upgrades: r.stats.upgrades });
  const rest = Math.max(0, ...r.spieler.map((p) => p.kerne));
  if (rest >= 900) return tipp("sparen", { n: Math.floor(rest).toLocaleString("de-DE") });
  return main ? tipp("mischung", { runde: main.runde }) : tipp("wenig");
}
