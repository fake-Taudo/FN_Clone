// Werkbuch-Wissen (11.4): Texte zu Statuseffekten und Schadensarten, Schichtenfolge, Tipps je Turm.
// Alles wird aus den Spieldaten abgeleitet, damit das Werkbuch nie etwas anderes sagt als die Simulation tut.
import type { Content, UnitDef } from "@sim/content";
import { computeStats } from "@sim/towerStats";
import type { DamageType, PathId, StatusId, TowerDef } from "@sim/types";
import { TEXTS, fill } from "@sim/texts";
import { DMG_NAME } from "./names";

const L = TEXTS.lexikon;

/** Statuseffekte und Schadensarten stehen in der Textdatei (lexikon.status, lexikon.schaden). */
export const STATUS_INFO = L.status as Record<StatusId, { name: string; text: string }>;
export const DMG_INFO = L.schaden as Record<DamageType, string>;

export const DMG_TYPES: DamageType[] = ["stich", "wucht", "energie", "hitze", "frost", "saeure", "explosion", "natur"];

export function joinDe(xs: string[], last = "und"): string {
  return xs.length <= 1 ? xs.join("") : xs.slice(0, -1).join(", ") + ` ${last} ` + xs[xs.length - 1];
}

/** Schichtenfolge (Ballonkunde): diese Schicht und alle darunter, je Stufe das erste Kind mit seiner Anzahl. */
export function layerChain(c: Content, u: UnitDef): { unit: UnitDef; anzahl: number }[] {
  const out: { unit: UnitDef; anzahl: number }[] = [];
  let cur: UnitDef | undefined = u, anzahl = 1;
  while (cur && out.length < 16) {
    out.push({ unit: cur, anzahl });
    const next: { id: string; anzahl: number } | undefined = cur.kinder[0];
    if (!next) break;
    anzahl = next.anzahl;
    cur = c.units.get(next.id);
  }
  return out;
}

/** Welche Türme einen Status auslösen (Grundangriff, Fähigkeit oder Upgrade), sortiert nach Freischalt-Level. */
export function statusSources(c: Content, levelOf: (towerId: string) => number): Map<StatusId, { tower: string; where: string; level: number }[]> {
  const out = new Map<StatusId, { tower: string; where: string; level: number }[]>();
  const add = (st: string, tower: string, where: string) => {
    const k = st as StatusId;
    if (!out.has(k)) out.set(k, []);
    const list = out.get(k)!;
    if (!list.some((x) => x.tower === tower)) list.push({ tower, where, level: levelOf(tower) });
  };
  for (const d of c.towers) {
    for (const k of Object.keys(d.angriff.status || {})) add(k, d.id, "Grundangriff");
    for (const k of Object.keys(d.angriff.zoneStatus || {})) add(k, d.id, "Grundangriff");
    for (const f of d.faehigkeiten) for (const k of Object.keys((f.wirkung as { status?: object }).status || {})) add(k, d.id, f.name);
    for (const p of ["A", "B", "C"] as PathId[]) d.pfade[p].forEach((u, i) => { for (const e of u.effekte) if (e.modus === "status" && e.status) add(e.status, d.id, `${d.pfadNamen[p]} ${i + 1}`); });
  }
  for (const list of out.values()) list.sort((a, b) => a.level - b.level || a.tower.localeCompare(b.tower));
  return out;
}

/** Erstes Upgrade (Pfad, Stufe), ab dem eine Eigenschaft gilt; null = nie, "basis" = von Anfang an. */
function firstWith(def: TowerDef, test: (s: ReturnType<typeof computeStats>) => boolean): "basis" | { path: PathId; stufe: number } | null {
  if (test(computeStats(def, { A: 0, B: 0, C: 0 }))) return "basis";
  for (let stufe = 1; stufe <= 5; stufe++) {
    for (const path of ["A", "B", "C"] as PathId[]) {
      const lv = { A: 0, B: 0, C: 0, [path]: stufe };
      if (test(computeStats(def, lv))) return { path, stufe };
    }
  }
  return null;
}

/** Tipps je Turm: Tarnung, wer gegen die Schadensart immun ist. Aus den Daten berechnet, Sätze aus lexikon.tipps. */
export function towerTips(c: Content, def: TowerDef): string[] {
  const tips: string[] = [];
  if (def.angriff.spezial?.plantage) return [TEXTS.ui.plantage.wbTipp, fill(TEXTS.ui.plantage.wbMax, { n: def.maxProSpieler ?? 1 })];
  const isAura = def.angriff.typ === "aura" || def.angriff.typ === "keiner";
  if (!isAura) {
    const P = L.tipps;
    const ab = (x: { path: PathId; stufe: number }) => ({ upgrade: def.pfade[x.path][x.stufe - 1].name, pfad: def.pfadNamen[x.path], stufe: x.stufe });
    if (!def.angriff.trifft.includes("luft")) tips.push(P.nurBoden);
    const det = firstWith(def, (s) => s.erkennung);
    if (det === "basis") tips.push(P.tarnBasis);
    else if (det) tips.push(fill(P.tarnAb, ab(det)));
    else if (def.angriff.typ === "puls" || def.angriff.typ === "minen") tips.push(P.tarnFlaeche);
    else tips.push(P.tarnNie);
    const art = def.angriff.art;
    const immune = c.enemies.filter((e) => e.klasse !== "sonder" && e.immun.includes(art)).map((e) => e.name);
    if (immune.length) tips.push(fill(P.immunAn, { art: DMG_NAME[art], namen: joinDe(immune) }));
    else tips.push(fill(P.immunKein, { art: DMG_NAME[art] }));
  } else {
    tips.push(L.tipps.aura);
  }
  return tips;
}

/** Icon je Status (vorhandene Symbole) und Farbe des Chips. */
export const STATUS_ICON: Record<StatusId, [icon: string, color: string]> = {
  langsam: ["uhr", "#8ECAE6"], frost: ["frost", "#BDE0FE"], brand: ["hitze", "#FF9F5A"], saeure: ["saeure", "#B5E48C"],
  wurzel: ["natur", "#8BD450"], hack: ["energie", "#4CC9F0"], mark: ["stern", "#FFC93C"], klebrig: ["gedaempft", "#E9C46A"],
  schwach: ["immun", "#FF8FA3"], halt: ["pause", "#CDB4DB"], rueckstoss: ["wucht", "#F4A261"], zurueck: ["zurueck", "#A0C4FF"],
  rueckwaerts: ["neustart", "#BDB2FF"], schock: ["energie", "#FF8A80"], enthuellen: ["getarnt", "#FFD6A5"],
  reinigen: ["getarnt", "#A8E6CF"], vergolden: ["stern", "#FFD23F"], spore: ["natur", "#C7F9CC"],
};

export const STATUS_IDS = Object.keys(STATUS_INFO) as StatusId[];

