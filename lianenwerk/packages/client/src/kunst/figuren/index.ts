// Verzeichnis der Turm-Figuren aus beweglichen Teilen (bau.ts). Hier steht, welche Türme schon umgestellt sind.
import type { Figur, Stufen, Takt } from "./bau";
import { himmelswaechter } from "./t07";
import { hubschrauber } from "./t08";
import { ballonverschrotter } from "./t09";
import { fliegerass } from "./t10";
import { pfeilschuetze } from "./t11";
import { moerseraffe } from "./t13";
import { scharfschuetze } from "./t19";
import { wurfpfeilaffe } from "./t01";
import { reissnagelwerfer } from "./t02";
import { bumerangaffe } from "./t03";
import { biestzaehmer } from "./t04";
import { affenpionier } from "./t05";
import { superaffe } from "./t06";
import { nagelfabrik } from "./t12";
import { zaubereraffe } from "./t14";
import { eisaffe } from "./t15";
import { ninjaaffe } from "./t16";
import { alchemist } from "./t17";
import { klebstoffschuetze } from "./t18";
import { desperado } from "./t20";
import { bombenwerfer } from "./t21";
import { druide } from "./t22";
import { meeraffe } from "./t23";
import { affendorf } from "./t25";
import { freibeuter } from "./t26";
import { affenuboot } from "./t27";
import { bananenplantage } from "./t28";
import { BEGLEITER_FIGUREN } from "./begleiter";

export const FIGUREN_NEU: Record<string, (l: Stufen) => Figur> = { T01: wurfpfeilaffe, T02: reissnagelwerfer, T03: bumerangaffe, T04: biestzaehmer, T05: affenpionier, T06: superaffe, T07: himmelswaechter, T08: hubschrauber, T09: ballonverschrotter, T10: fliegerass, T11: pfeilschuetze, T12: nagelfabrik, T13: moerseraffe, T14: zaubereraffe, T15: eisaffe, T16: ninjaaffe, T17: alchemist, T18: klebstoffschuetze, T19: scharfschuetze, T20: desperado, T21: bombenwerfer, T22: druide, T23: meeraffe, T25: affendorf, T26: freibeuter, T27: affenuboot, T28: bananenplantage };
/** Türme und ihre Begleiter (Trägerflugzeug, Comanche …) für das Spielfeld. */
export const figurVon = (id: string): ((l: Stufen) => Figur) | undefined => FIGUREN_NEU[id] ?? BEGLEITER_FIGUREN[id];
export const hatFigur = (id: string): boolean => id in FIGUREN_NEU;
/** Haltung auf Karten und im Upgrade-Baum: ausgeholt und bereit zum Schuss. */
const BEREIT: Takt = { t: 0, alter: 9, ziel: -6, takt: 1, nr: 0, wach: 1, ruhig: true, aktiv: 0, tauch: 0 };
/** Die ganze Figur als ein Bild; jedes Teil steht in seiner Lage. */
export function figurSvg(f: Figur, takt: Takt = BEREIT): string {
  const lagen = f.bewegung(takt), nach = new Map(f.teile.map((t) => [t.id, t]));
  const z = (n: number) => +n.toFixed(3);
  const lage = (id: string): string => {
    const t = nach.get(id)!, q = lagen[id], [ux, uy] = t.um ?? [155, 326], vor = t.an ? lage(t.an) : "";
    return q ? `${vor}translate(${z(ux + (q.x ?? 0))} ${z(uy + (q.y ?? 0))})rotate(${z(q.r ?? 0)})scale(${z(q.sx ?? 1)} ${z(q.sy ?? 1)})translate(${z(-ux)} ${z(-uy)})` : vor;
  };
  const teile = f.teile.map((t) => {
    const a = lagen[t.id]?.a ?? 1;
    return !t.svg || a <= 0.01 ? "" : `<g transform="${lage(t.id)}"${a < 1 ? ` opacity="${z(a)}"` : ""}>${t.svg}</g>`;
  }).join("");
  return f.karte ? `<g transform="${f.karte}">${teile}</g>` : teile;
}
