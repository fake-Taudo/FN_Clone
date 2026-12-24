// Verzeichnis der gemalten Szenen: je Kartenstil eine eigene, detailreiche Landschaft. Eine Szene hat vier Ebenen:
// das feste Bild, ruhige Bewegung am Boden, Figuren (nach Höhe sortiert mit Türmen und Ballons) und oben Blattwerk,
// Rauch und Laub über allem.
import type { MapDef, MapStyle } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { maleTore } from "./bewuchs";
import { LAUB, HERBSTTOR, maleHerbst } from "./herbst";
import { maleHindernis } from "./hindernisse";
import { augen, dekoOrt, falter, funken, gluehwuermchen, laubfall, mondglanz, rauch, schleier, steppenlaeufer, wasserringe, wolkenschatten, type LebenBild } from "./leben";
import { type Maler } from "./malkasten";
import { NACHTTOR, SCHORNSTEIN, kahlbaum, maleNachtwald, mitte } from "./nachtwald";
import { NABE, WESTERNTOR, maleWestern, windradFluegel } from "./western";
import { WIESENTOR, maleWiese } from "./wiese";

/** Pflanzen oder Felsen am Eingang: Darunter kommen die Ballons hervor. */
export type Tormaler = (m: Maler, x: number, y: number, z: number, i: number) => void;

export interface Szene {
  /** Festes Bild samt allen großen Dingen. */
  male(m: Maler, def: MapDef, rt: MapRuntime): void;
  /** Bewegung am Boden, unter den Figuren. */
  boden?(L: LebenBild): void;
  /** Bewegung über den Figuren. */
  oben?(L: LebenBild): void;
  tor: Tormaler;
  /** Deko-Arten, die diese Szene zeichnen kann. */
  deko: readonly string[];
  /** Nachtkarte: Reichweitenkreise kräftiger. */
  nacht?: boolean;
}

export const SZENEN: Partial<Record<MapStyle, Szene>> = {
  wiese: {
    male: maleWiese, tor: WIESENTOR, deko: [],
    boden: (L) => wolkenschatten(L),
    oben: (L) => falter(L, [[360, 250, "#FFB42E"], [980, 690, "#7FB8FF"], [1330, 470, "#FF8FC0"]]),
  },
  herbst: {
    male: maleHerbst, tor: HERBSTTOR, deko: ["riesenstumpf"],
    boden: (L) => wolkenschatten(L, "#2F4A08", 0.12),
    oben: (L) => laubfall(L, LAUB),
  },
  western: {
    male: maleWestern, tor: WESTERNTOR, deko: ["laden", "bank", "hotel", "stall", "sheriff", "saloon", "windrad", "unterstand", "wasserturm", "tank"],
    boden: (L) => {
      const w = dekoOrt(L.def, "windrad"), k = dekoOrt(L.def, "tank");
      if (w) windradFluegel(L.c, w[0] + NABE[0], w[1] + NABE[1], 70, L.t * 0.55);
      if (k) wasserringe(L, k[0], k[1] + 4, 80, 66, "#CFFFF4");
      steppenlaeufer(L, 450);
    },
  },
  nachtwald: {
    male: maleNachtwald, tor: NACHTTOR, nacht: true, deko: ["huette", "altesauto", "kahlbaum"],
    boden: (L) => {
      const [x, y] = mitte(L.def.wasser[0]);
      mondglanz(L, x + 74, y - 70); wasserringe(L, x - 60, y - 40, 170, 90, "#A9FFEB", 1);
      augen(L, [[78, 262], [168, 400], [1404, 214], [1502, 330], [92, 96], [1330, 96], [1520, 760]]);
      schleier(L, [[330, 520], [1180, 330], [820, 850]]);
    },
    oben: (L) => {
      const h = dekoOrt(L.def, "huette"), a = dekoOrt(L.def, "altesauto");
      if (h) rauch(L, h[0] + SCHORNSTEIN[0], h[1] + SCHORNSTEIN[1] - 14);
      if (a) funken(L, a[0] + 62, a[1] - 16);
      gluehwuermchen(L, [[420, 250], [1080, 260], [560, 560], [980, 560], [250, 470], [1180, 610], [720, 690], [1300, 420]]);
      schleier(L, [[520, 640], [1050, 800]], "#BFF3E6", 0.09);
    },
  },
};

export const szeneVon = (def: MapDef): Szene | undefined => SZENEN[def.stil];

/** Dinge, die als Figur zwischen Türmen und Ballons stehen: Hindernisse und hohe, schlanke Deko. */
export interface Figur {
  x: number; y: number;
  /** Kasten um den Fußpunkt (links, oben, Breite, Höhe). */
  l: number; o: number; b: number; h: number;
  male(c: Ctx, m: Maler): void;
  /** Hindernis-Kennung; verschwindet, sobald es geräumt ist. */
  id?: string;
}

export function szenenFiguren(def: MapDef): Figur[] {
  const out: Figur[] = [];
  for (const o of def.hindernisse) {
    const x = o.position[0] * CELL, y = o.position[1] * CELL, r = o.radius * CELL;
    out.push({ x, y: y + r * 0.3, l: r * 1.9, o: r * 2.1, b: r * 4, h: r * 3.6, id: o.id, male: (c) => { maleHindernis(c, o.typ, x, y, r); } });
  }
  for (const d of def.deko) {
    if (d.typ !== "kahlbaum") continue;
    const x = d.position[0] * CELL, y = d.position[1] * CELL, s = d.groesse * CELL * 0.62;
    out.push({ x, y: y + s * 0.2, l: s * 2.2, o: s * 3, b: s * 4.4, h: s * 4.2, male: (c, m) => kahlbaum({ ...m, c }, x, y, d.groesse, d.variante || 0) });
  }
  return out.sort((a, b) => a.y - b.y);
}

/** Blattwerk über den Eingängen (liegt über den Ballons). */
export function maleVorne(m: Maler, def: MapDef, rt: MapRuntime): void {
  const s = szeneVon(def);
  if (s) maleTore(m, rt, s.tor);
}
export type { LebenBild };
