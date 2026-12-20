// Grobe Kampfkraft eines Turms aus seinen berechneten Werten (für die Kosten-Nutzen-Heuristik der Bots, 8.6).
// Keine exakte Schadensrechnung: Sie muss nur Türme und Upgrades untereinander vernünftig ordnen.
import type { TowerStats } from "../../packages/sim/src/towerStats";
import type { StatusId } from "../../packages/sim/src/types";

/** Nutzwert eines Status je Treffer (relativ zu 1 Schaden). */
const STATUS_WERT: Partial<Record<StatusId, number>> = {
  langsam: 0.9, frost: 1.4, brand: 1.1, saeure: 1.0, wurzel: 1.3, hack: 0.7, mark: 0.6, klebrig: 0.9,
  schwach: 0.9, halt: 1.1, rueckstoss: 0.6, zurueck: 1.2, rueckwaerts: 1.2, enthuellen: 0.3, spore: 0.8,
};

function statusWert(map: Map<StatusId, { dauer?: number; staerke?: number }>): number {
  let v = 0;
  for (const [id, p] of map) {
    const w = STATUS_WERT[id] ?? 0.4;
    const dauer = Math.min(4, p.dauer ?? 1.5);
    const staerke = p.staerke ?? 0.5;
    v += w * (0.5 + 0.35 * dauer) * (0.6 + staerke);
  }
  return v;
}

/** Wie viele Rostlinge ein Angriff im Mittel trifft (Fläche, Ketten, Durchschlag …). */
function trefferJeSchuss(s: TowerStats): number {
  let n = 1 + 0.45 * (Math.min(s.durchschlag, 8) - 1);
  if (s.flaeche > 0) n *= 1 + 1.6 * s.flaeche;
  if (s.sprunge > 0) n *= 1 + 0.55 * s.sprunge;
  if (s.ziele > 1) n *= 0.75 * s.ziele;
  if (s.linie > 0) n *= 1 + 0.4 * s.linie;
  switch (s.typ) {
    case "puls": n *= 1 + 0.55 * s.reichweite; break;
    case "kegel": n *= 2.2; break;
    case "strahl": n *= 1.2; break;
    case "prallend": n *= 1.6; break;
    default: break;
  }
  return n;
}

/** Schadenskraft pro Sekunde (ohne Lage). Unterstützer ohne eigenen Angriff liefern 0. */
export function attackPower(s: TowerStats): number {
  const salve = Math.max(1, s.projektile) * Math.max(1, s.salve) * (s.faecher > 1 ? 0.6 * s.faecher : 1);
  const drohnen = s.typ === "drohnen" ? Math.max(1, s.drohnen) : 1;
  const treffer = trefferJeSchuss(s);
  const proSchuss = s.schaden + statusWert(s.status) + 0.6 * s.zweitSchaden * (1 + s.zweitRadius) + 0.5 * s.splitter * s.splitterSchaden;
  let p = proSchuss * treffer * salve * drohnen * s.rate;
  if (s.zoneSchaden > 0 || s.zoneStatus.size) {
    const ticks = s.zoneIntervall > 0 ? Math.min(12, s.zoneDauer / s.zoneIntervall) : 4;
    p += (s.zoneSchaden * ticks * 0.35 + statusWert(s.zoneStatus)) * (1 + 1.4 * s.zoneRadius) * Math.min(1, s.rate * 1.5);
  }
  if (s.kerneBonus > 0) p *= 1 + 0.5 * s.kerneBonus;
  return p;
}

/** Summe der Unterstützer-Wirkung auf Nachbarn (Anteil ihrer Kraft). */
export function buffShare(s: TowerStats): number {
  const b = s.buff;
  let v = 0;
  for (const [k, w] of Object.entries(b)) {
    if (typeof w !== "number") continue;
    if (k === "rate" || k === "schaden") v += w;
    else if (k === "reichweite") v += 0.12 * w;
    else if (k === "durchschlag") v += 0.15 * w;
    else if (k === "preis" || k === "verkauf") v += 0.05 * Math.abs(w);
    else v += 0.05 * Math.abs(w);
  }
  return v;
}

/** Wegstück in Reichweite → Faktor. Lange Abdeckung hilft, aber mit abnehmendem Nutzen. */
export function coverageFactor(lenInRange: number): number {
  const a = Math.min(lenInRange, 8) / 8;
  const b = Math.min(Math.max(lenInRange - 8, 0), 24) / 24;
  return a + 0.35 * b;
}

// ---------- Gemessene Kraft (towerBench) ----------

/** Je Turm und Ausbaustand: Mittel, Strom- und Zäh-Wert (Schaden/s) und Wegstrecke am Messplatz. */
export type PowerTable = Record<string, Record<string, { dps: number; s: number; z: number; len: number }>>;
let TABLE: PowerTable | null = null;
export function setPowerTable(t: PowerTable | null): void { TABLE = t; }
export function powerTable(): PowerTable | null { return TABLE; }

/** Zäh-Werte auf die Größenordnung der Strom-Werte heben (Mittel über alle Türme, siehe Messung). */
export const ZAEH_NORM = 7.7;

/** Kontrollwirkung (Verlangsamen, Wurzeln, Hacken …) in Schaden-pro-Sekunde-Einheiten. */
export function controlPower(s: TowerStats): number {
  let v = statusWert(s.status) * trefferJeSchuss(s) * s.rate;
  if (s.zoneStatus.size) v += statusWert(s.zoneStatus) * (1 + 1.4 * s.zoneRadius) * Math.min(1, s.rate * 1.5);
  return v;
}

/**
 * Kampfkraft eines Ausbaustands an einem Platz mit `len` Zellen Weg in Reichweite.
 * Mit Messtabelle: gemessener Schaden/s, auf die Abdeckung umgerechnet, plus Kontrollwirkung.
 * Ohne Tabelle: Schätzung aus den Werten.
 */
export function powerAt(towerId: string, combo: string, s: TowerStats, len: number, wZaeh = 0.5): number {
  const m = TABLE?.[towerId]?.[combo];
  const cov = coverageFactor(len);
  if (!m) return attackPower(s) * cov;
  const dps = (1 - wZaeh) * m.s + wZaeh * ZAEH_NORM * m.z;
  return dps * (cov / Math.max(0.15, coverageFactor(m.len))) + 0.5 * controlPower(s) * cov;
}
