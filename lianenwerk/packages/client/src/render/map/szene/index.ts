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
import { BACHTOR, maleBachlauf } from "./bachlauf";
import { DSCHUNGELTOR, FALL, maleRegenwald, wasserfallStreifen } from "./regenwald";
import { STRANDTOR, maleLagune } from "./lagune";
import { MANGROVENTOR, MANGROVE_R, mangroveBild, maleMangroven } from "./mangroven";
import { PALME_R, PALMGRUEN, palmeBild } from "./tropen";
import { maleWuestenstrasse } from "./wuestenstrasse";
import { RUNE, TEMPELLICHT, maleTempel } from "./tempel";
import { GIPFELTOR, HUETTENRAUCH, STERNLICHT, maleGipfel } from "./gipfel";
import { KLIPPENTOR, maleKlippen } from "./klippen";
import { AUSLASS, VULKANTOR, WARNLICHT, lavaVon, maleVulkan } from "./vulkan";
import { RADFARBE, SCHLOTE, TURMRAEDER, UHR, ZAHNRADTOR, maleZahnradstadt } from "./zahnradstadt";
import { SCHROTTTOR, maleSchrott } from "./schrott";
import { PULTLICHT, SCHWEISSER, HAUPTWERKTOR, maleHauptwerk } from "./hauptwerk";
import { TRIEBWERK, ORBITTOR, maleOrbit } from "./orbit";
import { HOEHLENTOR, KERN, maleHoehle } from "./hoehle";
import { BRUNNEN, KETTEN, MARKTTOR, maleNachtmarkt } from "./nachtmarkt";
import { DORFLICHT, KRONENTOR, maleKrone } from "./krone";
import { MUEHLENTOR, brandung, gasthaus, huettchen, maleMuehle, muehlenfluegel, scheune, windmuehle } from "./muehle";
import { BONBONTOR, kekshaus, maleBonbon, schokoblasen, zuckerflocken } from "./bonbon";
import { QUELLENTOR, basalt, maleQuellen, quellenBoden, quellenDampf } from "./quellen";
import { SCHLEIFENTOR, maleSchleifen, sonnenstaub } from "./schleifen";
import { KUERBISTOR, kuerbisBoden, kuerbisOben, maleKuerbis } from "./kuerbis";
import { KUBUSTOR, kubusglitzern, maleKubismus } from "./kubismus";
import { STRANDBADTOR, maleStrandbad, sonnenschirm, strandbadBoden } from "./strandbad";
import { LOTUSTOR, lotusBoden, lotusbusch, maleLotus } from "./lotus";
import { KAMINE, eislaufBoden, maleEislauf } from "./eislauf";
import { SCHNEETOR } from "./schneewald";
import { PARKTOR, maleWinterpark, parklaterne, winterparkBoden, winterparkOben } from "./winterpark";
import { TANNENTOR, maleTannenhof, rundenschild, tannenhofBoden } from "./tannenhof";
import { AUTOHOFTOR, autohofBoden, autohofOben, maleAutohof } from "./autohof";
import { LAUFTOR, laufbahnBoden, maleLaufbahn } from "./laufbahn";
import { STAMMTOR, maleHohlstamm, nieselregen, staemme, stammBodenLeben, stammRinde } from "./hohlstamm";
import { ENDETOR, endeStaub, hitzeflimmern, maleStrassenende } from "./strassenende";
import { SESSELTOR, sesselBoden, sesselFiguren, sesselOben, maleSesselbahn } from "./sesselbahn";
import { SAFTTOR, saftBoden, saftFiguren, saftOben, maleSaftfabrik } from "./saftfabrik";
import { GOLDTOR, goldBoden, goldFiguren, goldOben, maleGoldlager } from "./goldlager";
import { GARTENTOR, gartenBoden, gartenFiguren, gartenOben, maleHeckengarten } from "./heckengarten";
import { linie, zahnrad } from "./bau";
import { atem, bachfluss, blasen, blinken, dampf, dreher, funkenflug, fische, glitzer, libellen, moewen, schneefall } from "./leben2";
import { bodenSchatten, setze } from "./malkasten";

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

export const SZENEN: Record<MapStyle, Szene> = {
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
  bach: {
    male: maleBachlauf, tor: BACHTOR, deko: [],
    boden: (L) => { wolkenschatten(L, "#1C4A0C", 0.14); bachfluss(L, "#EAFBFF", LAUB); wasserringe(L, 585, 420, 110, 60, "#EAFBFF", 1); },
    oben: (L) => falter(L, [[420, 690, "#FFB42E"], [1010, 160, "#FF8FC0"], [1180, 640, "#7FB8FF"]]),
  },
  dschungel: {
    male: maleRegenwald, tor: DSCHUNGELTOR, deko: ["wasserfall", "palme"],
    boden: (L) => {
      const w = dekoOrt(L.def, "wasserfall");
      wolkenschatten(L, "#06301C", 0.16);
      if (w) { wasserfallStreifen(L.c, w[0], w[1], L.t); wasserringe(L, w[0] + FALL[0], w[1] + FALL[1] + 24, 130, 56, "#F0FFFF"); }
    },
    oben: (L) => {
      const w = dekoOrt(L.def, "wasserfall"); if (w) schleier(L, [[w[0] + FALL[0], w[1] + FALL[1] - 4]], "#F2FFFF", 0.16);
      falter(L, [[470, 470, "#4FC3FF"], [980, 610, "#FF7A4F"], [1180, 230, "#FFD23F"]]); schleier(L, [[420, 560], [1050, 460]], "#EAFFF2", 0.09);
    },
  },
  lagune: {
    male: maleLagune, tor: STRANDTOR, deko: ["strandhuette", "wrack", "palme"],
    boden: (L) => {
      glitzer(L, [[330, 90], [420, 200], [470, 640], [540, 330], [690, 640], [760, 120], [900, 820], [980, 300], [1010, 640], [1330, 420], [1390, 700], [1440, 300], [1240, 800], [620, 820]]);
      fische(L, [[395, 470, 46, 34], [1010, 180, 70, 30], [1420, 560, 40, 90], [700, 815, 110, 22]]); wasserringe(L, 1160, 210, 130, 50, "#FFFFFF", 1);
    },
    oben: (L) => moewen(L),
  },
  mangrove: {
    male: maleMangroven, tor: MANGROVENTOR, deko: ["stelzenhaus", "mangrovenbaum"],
    boden: (L) => { const h = dekoOrt(L.def, "stelzenhaus"); bachfluss(L, "#FFF1D6", ["#9CC542", "#E0B23A"], 12, 26); wasserringe(L, 340, 330, 60, 60, "#FFF1D6", 1); if (h) blinken(L, [[h[0] + 84, h[1] - 10, "#FFC45A", 46]], 3.4); },
    oben: (L) => { libellen(L, [[340, 480, "#2FC8E8"], [690, 330, "#FF7A4F"], [1090, 480, "#46D66E"]]); gluehwuermchen(L, [[150, 500], [520, 700], [960, 150], [1300, 640]], "#FFE07A"); },
  },
  wueste: {
    male: maleWuestenstrasse, tor: WESTERNTOR, deko: ["luftschiffwrack"],
    boden: (L) => { wolkenschatten(L, "#5A2A0A", 0.13); wasserringe(L, 1056, 585, 80, 50, "#D6FFF2", 1); glitzer(L, [[1000, 560], [1090, 620], [1120, 555], [190, 670], [230, 700]], "#EFFFFA"); },
    oben: (L) => { steppenlaeufer(L, 640); falter(L, [[1180, 560, "#FFE07A"]]); },
  },
  tempel: {
    male: maleTempel, tor: DSCHUNGELTOR, deko: ["tempel"],
    boden: (L) => { const t = dekoOrt(L.def, "tempel"); wolkenschatten(L, "#0C2A18", 0.14); if (t) atem(L, TEMPELLICHT.map(([a, b], i) => [t[0] + a, t[1] + b, i < 2 ? 90 : 46, RUNE] as [number, number, number, string])); },
    oben: (L) => { falter(L, [[560, 400, "#4FC3FF"], [1080, 560, "#FF8FC0"], [240, 260, "#FFD23F"]]); gluehwuermchen(L, [[700, 330], [900, 320], [800, 200], [1000, 420]], RUNE); },
  },
  schnee: {
    male: maleGipfel, tor: GIPFELTOR, deko: ["sternwarte", "berghuette"],
    boden: (L) => { const s = dekoOrt(L.def, "sternwarte"); wolkenschatten(L, "#2C5688", 0.12); if (s) blinken(L, [[s[0] + STERNLICHT[0], s[1] + STERNLICHT[1], "#8FE0FF", 34]], 2.6); },
    oben: (L) => { const h = dekoOrt(L.def, "berghuette"); if (h) rauch(L, h[0] + HUETTENRAUCH[0], h[1] + HUETTENRAUCH[1], "#FFFFFF"); schneefall(L); },
  },
  klippe: {
    male: maleKlippen, tor: KLIPPENTOR, deko: ["leuchtturm", "wrack"],
    boden: (L) => { wolkenschatten(L, "#0A2448", 0.16); for (const [x, y] of [[1445, 735], [1040, 860], [420, 852], [700, 850]] as const) wasserringe(L, x, y, 120, 46, "#F2FBFF"); glitzer(L, [[1530, 520], [1330, 800], [1550, 640], [840, 850], [260, 860], [1240, 860], [690, 480], [1070, 510]]); },
    oben: (L) => moewen(L, 4),
  },
  vulkan: {
    male: maleVulkan, tor: VULKANTOR, deko: ["fuellstation"],
    boden: (L) => { const b = lavaVon(L.def).map((p): [number, number, number, number] => { let x = 0, y = 0; for (const [u, v] of p) { x += u / p.length; y += v / p.length; } return [x, y, 62, 42]; }); atem(L, b.map(([x, y]) => [x, y, 170, "#FF7A1E"]), 0.3, 1.1); blasen(L, b, "#FFF3A8", "#E8541A"); },
    oben: (L) => { const d = dekoOrt(L.def, "fuellstation"); if (d) { for (const [i, [a, b]] of AUSLASS.entries()) dampf(L, d[0] + a, d[1] + b, "#D8C8D0", 0.8, i ? 7 : 0); blinken(L, [[d[0] + WARNLICHT[0], d[1] + WARNLICHT[1] + 6, "#FF4D3A", 30]], 1.8); } funkenflug(L, 18); },
  },
  zahnrad: {
    male: maleZahnradstadt, tor: ZAHNRADTOR, deko: ["uhrturm", "zahnradgrube"],
    boden: (L) => {
      const rad = (x: number, y: number, r: number, n: number, d: number, f: number) => dreher(L.c, `rad-${r}-${n}-${f}`, x, y, r, L.t * d, (c, q) => zahnrad(c, 0, 0, q, n, RADFARBE[f], { dick: 0, speichen: 6 }));
      for (const d of L.def.deko) if (d.typ === "zahnradgrube") { const v = d.variante || 0; rad(d.position[0] * CELL, d.position[1] * CELL, d.groesse * 25, 16, v % 2 ? -0.22 : 0.22, v % 3); }
      const t = dekoOrt(L.def, "uhrturm"); if (!t) return;
      for (const [a, b, r, n, d, f] of TURMRAEDER) rad(t[0] + a, t[1] + b, r, n, d * 0.5, f);
      const zeiger = (l: number, a: number, w: number) => { const x = t[0] + UHR[0], y = t[1] + UHR[1]; linie(L.c, [[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]], "#3A2014", w); }; zeiger(13, L.t * 0.02 - 0.4, 4); zeiger(20, L.t * 0.24, 2.6);
    },
    oben: (L) => { const t = dekoOrt(L.def, "uhrturm"); if (t) SCHLOTE.forEach(([a, b], i) => dampf(L, t[0] + a, t[1] + b, "#FFFFFF", 0.85, i ? 5 : 0)); },
  },
  schrott: {
    male: maleSchrott, tor: SCHROTTTOR, deko: ["zeppelinwrack"],
    boden: (L) => { wolkenschatten(L, "#2C1A10", 0.15); },
    oben: (L) => { steppenlaeufer(L, 800); schleier(L, [[300, 200], [980, 620], [1350, 260]], "#F0D2A0", 0.1); },
  },
  hauptwerk: {
    male: maleHauptwerk, tor: HAUPTWERKTOR, deko: ["zeppelinbau", "schaltpult"],
    boden: (L) => { const p = dekoOrt(L.def, "schaltpult"), z = dekoOrt(L.def, "zeppelinbau"); if (p) blinken(L, PULTLICHT.map(([a, b, f]) => [p[0] + a, p[1] + b, f, 20]), 1.9); if (z) for (const [i, [a, b]] of SCHWEISSER.entries()) if (Math.sin(L.t * 1.1 + i * 2) > 0.2) { const f = 0.6 + 0.4 * Math.sin(L.t * 23 + i); atem(L, [[z[0] + a, z[1] + b, 46 * f, "#9FE8FF"], [z[0] + a, z[1] + b, 16, "#FFFFFF"]], 0.8, 9); } },
    oben: (L) => { dampf(L, 62, -30, "#FFFFFF", 0.8, 6); dampf(L, 1500, 0, "#FFFFFF", 0.8, 8); },
  },
  orbit: {
    male: maleOrbit, tor: ORBITTOR, deko: ["planet", "raumgleiter"],
    boden: (L) => {
      glitzer(L, [[690, 66], [790, 50], [900, 72], [700, 850], [820, 862], [930, 846], [30, 380], [150, 520], [1540, 372], [1560, 556]], "#FFFFFF");
      const g = dekoOrt(L.def, "raumgleiter"); if (g) atem(L, TRIEBWERK.map(([a, b]) => [g[0] + a + 16, g[1] + b, 34, "#8FE8FF"]), 0.6, 5);
      blinken(L, [[1156, 455, "#19D3C5", 20], [1304, 455, "#19D3C5", 20], [1230, 382, "#FFD23F", 20], [1230, 528, "#FFD23F", 20]], 2);
    },
    oben: () => {},
  },
  hoehle: {
    male: maleHoehle, tor: HOEHLENTOR, nacht: true, deko: ["riesenkristall"],
    boden: (L) => { const d = dekoOrt(L.def, "riesenkristall"); if (d) atem(L, [[d[0], d[1], 190, "#2FE0D0"], ...KERN.map(([a, b]): [number, number, number, string] => [d[0] + a, d[1] + b, 46, "#FFFFFF"])], 0.3, 0.9); atem(L, (L.def.sonderplatten || []).map((p) => [p.position[0] * CELL, p.position[1] * CELL, 54, "#2FE0D0"]), 0.24, 1.4); },
    oben: (L) => { gluehwuermchen(L, [[320, 250], [620, 330], [900, 300], [1050, 480], [1280, 380], [820, 690], [480, 780], [1180, 760]], "#9CFFF0"); schleier(L, [[500, 420], [1180, 560]], "#8FA8FF", 0.1); },
  },
  nachtmarkt: {
    male: maleNachtmarkt, tor: MARKTTOR, nacht: true, deko: ["pagode", "basarzeile", "brunnen", "nachthaus", "laterne"],
    boden: (L) => { const b = dekoOrt(L.def, "brunnen"); if (b) wasserringe(L, b[0] + BRUNNEN[0], b[1] + BRUNNEN[1], 42, 23, "#E6FFFB", 2); atem(L, KETTEN.flatMap((k) => k.slice(1).map(([x, y], i): [number, number, number, string] => [(x + k[i][0]) / 2, y - 26, 84, "#FFB84A"])), 0.2, 1.2); },
    oben: (L) => { const b = dekoOrt(L.def, "brunnen"); if (b) glitzer(L, [[b[0] - 22, b[1] - 8], [b[0] + 24, b[1] - 4], [b[0] + 2, b[1] - 34]], "#FFFFFF"); gluehwuermchen(L, [[330, 300], [860, 270], [1290, 500], [760, 690], [1180, 700], [430, 520]], "#FFE08A"); },
  },
  krone: {
    male: maleKrone, tor: KRONENTOR, deko: ["baumhausdorf"],
    boden: (L) => { schleier(L, [[500, 160], [505, 640], [1080, 120], [1085, 560], [1070, 800]], "#F2FFFA", 0.2); wolkenschatten(L, "#0A4A2A", 0.15); const d = dekoOrt(L.def, "baumhausdorf"); if (d) atem(L, DORFLICHT.map(([a, b]) => [d[0] + a, d[1] + b, 40, "#FFC45A"]), 0.4, 1.3); },
    oben: (L) => { falter(L, [[700, 330, "#FF7AB8"], [900, 760, "#FFB42E"], [1330, 300, "#7FB8FF"]]); laubfall(L, ["#8ED04A", "#FFD23F", "#4FAE42"], 8); },
  },
  muehle: {
    male: maleMuehle, tor: MUEHLENTOR, deko: ["windmuehle", "gasthaus", "huettchen", "scheune"],
    boden: (L) => { brandung(L); wolkenschatten(L, "#3E6A08", 0.13); },
    oben: (L) => {
      const w = dekoOrt(L.def, "windmuehle"), g = dekoOrt(L.def, "gasthaus");
      if (g) rauch(L, g[0] + 45, g[1] - 246, "#F4F7F2");
      if (w) muehlenfluegel(L, w[0], w[1]);
      falter(L, [[980, 590, "#FFB42E"], [330, 560, "#FF8FC0"], [1230, 800, "#7FB8FF"]]);
    },
  },
  bonbon: {
    male: maleBonbon, tor: BONBONTOR, deko: ["kekshaus"],
    boden: (L) => { schokoblasen(L); wolkenschatten(L, "#012A20", 0.13); },
    oben: (L) => { const h = dekoOrt(L.def, "kekshaus"); if (h) rauch(L, h[0] - 62, h[1] - 222, "#FFF1E2"); zuckerflocken(L); falter(L, [[470, 500, "#FF8FD0"], [1120, 470, "#FFC52E"], [900, 690, "#7FD0FF"]]); },
  },
  quellen: {
    male: maleQuellen, tor: QUELLENTOR, deko: ["basalt"],
    boden: (L) => { quellenBoden(L); wolkenschatten(L, "#3A2A0E", 0.12); },
    oben: (L) => { quellenDampf(L); libellen(L, [[470, 420, "#2FC8E8"], [860, 300, "#FF7A4F"], [1120, 640, "#46D66E"]]); },
  },
  schleifen: {
    male: maleSchleifen, tor: SCHLEIFENTOR, deko: [],
    boden: (L) => { wolkenschatten(L, "#4A1E08", 0.13); wasserringe(L, 1016, 270, 70, 44, "#E4FFF6", 1); },
    oben: (L) => { sonnenstaub(L); laubfall(L, LAUB, 16); },
  },
  kuerbis: {
    male: maleKuerbis, tor: KUERBISTOR, nacht: true, deko: ["hexenkessel", "kahlbaum"],
    boden: (L) => { const k = dekoOrt(L.def, "hexenkessel"); if (k) kuerbisBoden(L, k[0], k[1]); schleier(L, [[300, 480], [760, 850]], "#B98AB0", 0.12); },
    oben: (L) => { const k = dekoOrt(L.def, "hexenkessel"); if (k) kuerbisOben(L, k[0], k[1]); gluehwuermchen(L, [[420, 130], [416, 680], [90, 700], [1060, 712], [1240, 480], [760, 210], [590, 520]], "#FFC84A"); },
  },
  laufbahn: {
    male: maleLaufbahn, tor: LAUFTOR, deko: [],
    boden: (L) => { laufbahnBoden(L); wolkenschatten(L, "#7A2A10", 0.1); falter(L, [[90, 420, "#FFFFFF"], [190, 700, "#FFD23F"], [1420, 760, "#FFFFFF"]]); },
  },
  hohlstamm: {
    male: maleHohlstamm, tor: STAMMTOR, deko: [],
    boden: (L) => { stammBodenLeben(L); wolkenschatten(L, "#1C0E04", 0.14); },
    oben: (L) => { schleier(L, [[260, 620], [820, 470], [1340, 300]], "#E8E2B0", 0.09); nieselregen(L); },
  },
  strassenende: {
    male: maleStrassenende, tor: ENDETOR, deko: [],
    boden: (L) => { wasserringe(L, mitte(L.def.wasser[0])[0], mitte(L.def.wasser[0])[1], 74, 84, "#BFF2DC", 2); endeStaub(L); wolkenschatten(L, "#7A3E10", 0.1); steppenlaeufer(L, 742); },
    oben: (L) => hitzeflimmern(L),
  },
  sesselbahn: {
    male: maleSesselbahn, tor: SESSELTOR, deko: [],
    boden: (L) => sesselBoden(L),
    oben: (L) => sesselOben(L),
  },
  saftfabrik: {
    male: maleSaftfabrik, tor: SAFTTOR, deko: [],
    boden: (L) => saftBoden(L),
    oben: (L) => saftOben(L),
  },
  goldlager: {
    male: maleGoldlager, tor: GOLDTOR, deko: [],
    boden: (L) => goldBoden(L),
    oben: (L) => goldOben(L),
  },
  heckengarten: {
    male: maleHeckengarten, tor: GARTENTOR, deko: [],
    boden: (L) => gartenBoden(L),
    oben: (L) => gartenOben(L),
  },
  kubismus: {
    male: maleKubismus, tor: KUBUSTOR, deko: [],
    boden: (L) => { kubusglitzern(L); wolkenschatten(L, "#2A3A08", 0.1); },
    oben: (L) => falter(L, [[520, 560, "#FF8FC0"], [1210, 330, "#FFB42E"], [1030, 640, "#7FB8FF"]]),
  },
  strandbad: {
    male: maleStrandbad, tor: STRANDBADTOR, deko: ["sonnenschirm"],
    boden: (L) => { strandbadBoden(L); wolkenschatten(L, "#6A2E1E", 0.11); },
    oben: (L) => { moewen(L, 2); falter(L, [[430, 20, "#FFB42E"], [1240, 24, "#FF8FC0"]]); },
  },
  lotus: {
    male: maleLotus, tor: LOTUSTOR, deko: ["lotusbusch"],
    boden: (L) => { lotusBoden(L); glitzer(L, [[90, 120], [60, 700], [700, 640], [690, 800], [1000, 110], [1180, 860], [1530, 130], [1540, 800], [300, 870], [860, 860], [480, 40], [1290, 30]], "#DFFFFF"); wolkenschatten(L, "#083A5A", 0.13); },
    oben: (L) => { libellen(L, [[430, 300, "#FF7A4F"], [1040, 560, "#2FC8E8"], [1310, 330, "#FFD23F"]]); moewen(L, 2); },
  },
  eislauf: {
    male: maleEislauf, tor: SCHNEETOR, deko: [],
    boden: (L) => { eislaufBoden(L); wolkenschatten(L, "#0E4A9A", 0.1); },
    oben: (L) => { for (const [i, [x, y]] of KAMINE.entries()) dampf(L, x, y, "#F4F6FA", 0.6, i * 2 + 5); schneefall(L); },
  },
  winterpark: {
    male: maleWinterpark, tor: PARKTOR, deko: ["parklaterne"],
    boden: (L) => winterparkBoden(L),
    oben: (L) => { winterparkOben(L); schneefall(L); },
  },
  tannenhof: {
    male: maleTannenhof, tor: TANNENTOR, deko: [],
    boden: (L) => { tannenhofBoden(L); wolkenschatten(L, "#3E5C94", 0.09); },
    oben: (L) => schneefall(L),
  },
  autohof: {
    male: maleAutohof, tor: AUTOHOFTOR, deko: [],
    boden: (L) => { autohofBoden(L); wolkenschatten(L, "#3A1810", 0.12); },
    oben: (L) => { autohofOben(L); schleier(L, [[260, 560], [1380, 700], [700, 860]], "#F0B070", 0.1); },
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

export const szeneVon = (def: MapDef): Szene => SZENEN[def.stil];

/** Dinge, die als Figur zwischen Türmen und Ballons stehen: Hindernisse und hohe, schlanke Deko. */
export interface Figur {
  x: number; y: number;
  /** Kasten um den Fußpunkt (links, oben, Breite, Höhe). */
  l: number; o: number; b: number; h: number;
  male(c: Ctx, m: Maler): void;
  /** Hindernis-Kennung; verschwindet, sobald es geräumt ist. */
  id?: string;
}

type Baum = (m: Maler, x: number, y: number, g: number, v: number) => void;
/** Einzelne Bäume und schlanke Dinge mitten auf dem Feld: `g` = Größe in Zellen. */
const BAEUME: Record<string, Baum> = {
  lotusbusch, parklaterne, sonnenschirm, kahlbaum, windmuehle, gasthaus, huettchen, scheune, kekshaus, basalt,
  palme: (m, x, y, g, v) => { bodenSchatten(m.c, x + 14, y + 4, g * 34, g * 17, 0.42, "#2A2410"); setze(m, palmeBild(m, "d", PALMGRUEN, v % 3), x, y, (g * CELL * 0.62) / PALME_R, v > 2); },
  mangrovenbaum: (m, x, y, g, v) => { bodenSchatten(m.c, x + 12, y + 6, g * 36, g * 18, 0.42, "#10281C"); setze(m, mangroveBild(m, v % 3), x, y, (g * CELL * 0.62) / MANGROVE_R, v > 2); },
};

/** Hohe Hindernisse: Ihr Bild braucht oben mehr Platz. */
const HOCH = new Set(["schneekanone", "skistaender", "saftpumpe", "goldader", "laternenkiste", "buchskugel", "blumenkuebel"]);
export function szenenFiguren(def: MapDef): Figur[] {
  const out: Figur[] = [];
  for (const o of def.hindernisse) {
    const x = o.position[0] * CELL, y = o.position[1] * CELL, r = o.radius * CELL;
    // Bäume mit Rundenschild ragen höher auf als andere Hindernisse
    // Kakteen auch, und sie werfen einen langen Schatten nach links
    const kaktus = o.typ === "saguaro" || o.typ === "saeulenkaktus", hoch = o.typ.startsWith("tanne") ? 1.9 : kaktus ? 1.2 : HOCH.has(o.typ) ? 0.9 : 0, links = kaktus ? 0.9 : 0;
    out.push({ x, y: y + r * 0.3, l: r * (1.9 + links), o: r * (2.1 + hoch), b: r * (4 + links), h: r * (3.6 + hoch), id: o.id, male: (c) => { maleHindernis(c, o.typ, x, y, r); } });
    // Das Schild gehört zum Baum, steht aber vor der nächsten Tanne der Reihe
    if (o.runde) { const n = o.runde; out.push({ x, y: y + r * 2.7, l: r * 1.9, o: r * 3, b: r * 2.4, h: r * 3.4, id: o.id, male: (c) => rundenschild(c, x, y, r, n) }); }
  }
  // Rinde der hohlen Stämme: liegende decken die Ballons bis zur Unterkante zu, aus den stehenden kommen sie vorn heraus
  if (def.stil === "hohlstamm") for (const s of staemme(def)) out.push({ x: s.x, y: s.quer ? s.y + s.h : s.y + s.h * 0.565 + 30, l: 34, o: (s.quer ? s.h : s.h * 0.565 + 30) + 24, b: s.w + 68, h: s.h + 50, male: (c) => stammRinde(c, s) });
  const eigene: Partial<Record<MapStyle, (def: MapDef) => Figur[]>> = { sesselbahn: sesselFiguren, saftfabrik: saftFiguren, goldlager: goldFiguren, heckengarten: gartenFiguren };
  out.push(...(eigene[def.stil]?.(def) ?? []));
  for (const d of def.deko) {
    const f = BAEUME[d.typ]; if (!f) continue;
    const x = d.position[0] * CELL, y = d.position[1] * CELL, s = d.groesse * CELL * 0.62;
    out.push({ x, y: y + s * 0.2, l: s * 2.2, o: s * 3.4, b: s * 4.4, h: s * 4.6, male: (c, m) => f({ ...m, c }, x, y, d.groesse, d.variante || 0) });
  }
  return out.sort((a, b) => a.y - b.y);
}

/** Blattwerk über den Eingängen (liegt über den Ballons). */
export function maleVorne(m: Maler, def: MapDef, rt: MapRuntime): void {
  maleTore(m, rt, szeneVon(def).tor);
}
export type { LebenBild };
