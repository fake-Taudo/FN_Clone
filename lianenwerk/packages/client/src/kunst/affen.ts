// Große Affen-Illustrationen (Panel, Upgrade-Baum, Menüknöpfe, Spielfeld). T01, T02, T05, Held 1 und Ranka stehen hier,
// alle weiteren Türme in affenTuerme.ts, die Helden 2 und 3 in affenHelden.ts. Ausgebaute Affen bekommen Ausrüstung dazu.
import { type Miene, HAUT, fuss, hand, kopf, rumpf, schwanz, stirnbrille } from "./affenbau";
import type { PathId, TowerDef } from "@sim/types";
import { KONTUR, KONTUR_KALT, bild, dunkler, glanz, glied, heller, kreis, platte, teil } from "./stil";
import { HELDENFIGUREN, HELDENKOEPFE } from "./affenHelden";
import { TURMFIGUREN, TURMKOEPFE, mitWucht } from "./affenTuerme";
import { symbolInhalt } from "./symbole";
import { zacken } from "./symboleUpgrades";

// ---------- Köpfe (auch einzeln für runde Knöpfe) ----------

const koepfe: Record<string, () => string> = {
  ...TURMKOEPFE, ...HELDENKOEPFE,
  T01: () => {
    const f = "#B0642C";
    return kopf({ fell: f, miene: "entschlossen", iris: "#4FA33A", dreh: -5, vorn: stirnbrille("#5FE0C4", "#2D9A50") });
  },
  T02: () => {
    const f = "#9A5B34", lila = "#8E4FC4", dorn = "#C58BF2";
    const stachel = (x: number, y: number, w: number, dreh: number, farbe = dorn, l = 58) => `<g transform="translate(${x} ${y}) rotate(${dreh})">` + teil(`M${-w} 0Q${-w * 0.5} ${-l * 0.5} 0 ${-l}Q${w * 0.5} ${-l * 0.5} ${w} 0Z`, farbe, { s: 4, h: 3, k: 6, innen: `<path d="M${-w} 0L0-14L${w} 0Z" fill="${dunkler(farbe, 0.45)}"/>` }) + `</g>`;
    const helm = stachel(-60, -40, 13, -62) + stachel(74, -40, 12, 58) + stachel(-34, -68, 14, -32) + stachel(48, -70, 13, 28) + stachel(6, -78, 16, -3, dorn, 66)
      + teil("M-88-6C-92-60-52-92 2-92C56-92 94-58 88-8C80-26 62-38 40-42C20-46-16-46-38-40C-62-34-80-22-88-6Z", lila, { s: 8, h: 5, innen: `<path d="M-78-24Q-40-66 6-64Q56-66 80-26" fill="none" stroke="${dunkler(lila)}" stroke-width="5"/><path d="M-50-72Q-20-88 14-86" fill="none" stroke="#fff" opacity=".45" stroke-width="7"/>` });
    return kopf({ fell: f, miene: "frech", iris: "#9B5BD6", dreh: 5, schopf: false, schatten: "M-80-60H90V-26Q10-46-66-14Z", vorn: helm });
  },
  T05: () => {
    const f = "#A9683A", gelb = "#FFC928";
    const helm = `<g transform="translate(0 -13)">` + teil("M-84-22C-86-74-46-98 2-98C52-98 90-72 86-24Z", gelb, { s: 9, h: 6, innen: `<path d="M-16-100Q-26-60-22-20M24-100Q34-60 30-20" fill="none" stroke="${dunkler(gelb, 0.22)}" stroke-width="6"/><path d="M-62-52Q-50-78-28-86" fill="none" stroke="#fff" stroke-width="8" opacity=".8"/>` })
      + teil("M-94-20C-40-38 50-38 98-22C106-14 98-4 88-6C40-20-40-18-84-4C-98-4-102-14-94-20Z", gelb, { s: 4, h: 3 })
      + teil(platte(-6, -78, 44, 40, 12), "#7C8BA3", { s: 4, h: 3, kontur: KONTUR_KALT }) + teil(kreis(17, -58, 14), "#FFF6B8", { s: 0, h: 0, k: 5, innen: `<circle cx="17" cy="-58" r="8" fill="#fff"/>` }) + `</g>`;
    return kopf({ fell: f, miene: "froh", iris: "#2F9FD0", dreh: -5, schopf: false, schatten: "M-80-60H90V-26Q10-44-70-20Z", vorn: helm });
  },
  H01: () => {
    const f = "#D9752A", maehne = "#FFB52E";
    const zacken = Array.from({ length: 17 }, (_, i) => { const a = (i / 17) * Math.PI * 2 - Math.PI / 2, b = a + Math.PI / 17, u = Math.sin(a) > 0.35 ? 0.86 : 1, r = (120 + (i % 2) * 14) * u; return `${i ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r * 0.96).toFixed(1)}Q${(Math.cos(b) * 104).toFixed(1)} ${(Math.sin(b) * 100).toFixed(1)} ${(Math.cos(b + 0.04) * 94).toFixed(1)} ${(Math.sin(b + 0.04) * 90).toFixed(1)}`; }).join("") + "Z";
    const mitte = Array.from({ length: 17 }, (_, i) => { const a = (i / 17) * Math.PI * 2 - Math.PI / 2; return `M${(Math.cos(a) * 88).toFixed(1)} ${(Math.sin(a) * 86).toFixed(1)}L${(Math.cos(a) * 112).toFixed(1)} ${(Math.sin(a) * 107).toFixed(1)}`; }).join("");
    const reif = `<path d="M-82-26Q-40-58 4-58Q54-58 84-28" fill="none" stroke="${KONTUR}" stroke-width="21"/><path d="M-82-26Q-40-58 4-58Q54-58 84-28" fill="none" stroke="#F6D25A" stroke-width="9"/>` + teil("M8-80L26-60L8-36L-10-60Z", "#3FD0A2", { s: 4, h: 3, k: 6, innen: glanz(13, -65, 5, 3, -40) });
    return kopf({ fell: f, miene: "stolz", iris: "#E08A1C", dreh: -3, schopf: false, ohren: false, hinten: teil(zacken, maehne, { s: 10, h: 6, innen: `<path d="${mitte}" stroke="${dunkler(maehne, 0.28)}" stroke-width="6"/>` }), vorn: reif });
  },
  ranka: () => rankaKopf("froh"),
};
function rankaKopf(miene: Miene): string {
    const f = "#E2672B", kabel = "#1D93A3";
    const zopf = (s: 1 | -1) => glied(s < 0 ? "M-74 22C-112 40-90 76-116 104" : "M80 20C112 40 92 74 112 102", kabel, 13) + `<g transform="translate(${s < 0 ? -118 : 114} 110) rotate(${s < 0 ? 24 : -20})">` + teil(platte(-13, -8, 26, 24, 5), "#F0953C", { s: 4, h: 2, k: 5.5 }) + `<path d="M-6 18v9M6 18v9" stroke="${KONTUR}" stroke-width="6"/></g>`;
    return kopf({ fell: f, miene, iris: "#2C9C8C", dreh: 3, hinten: zopf(-1) + zopf(1), vorn: stirnbrille("#4FE3D2", "#8A5328") });
}
/** Kopf um (0,0), etwa 190 breit. */
export const affenKopf = (id: string): string => koepfe[id]();

/** T01 Schleuder-Späher: spannt eine große Astgabel-Schleuder. */
function spaeher(): string {
  const f = "#B0642C", weste = "#35B25C";
  const holz = "#C98743";
  const gabel = teil("M262 246L268 196C252 186 244 166 247 142Q256 134 264 142C263 160 270 170 281 172C292 170 298 160 299 144Q308 136 315 145C315 170 305 188 290 197L283 248Q271 256 262 246Z", holz, { s: 5, h: 3, innen: `<path d="M273 240l5-42M255 150q2 22 18 32M306 152q-3 20-17 30" fill="none" stroke="${dunkler(holz)}" stroke-width="3.500"/>` });
  const band = (d: string) => `<path d="${d}" fill="none" stroke="${KONTUR}" stroke-width="13"/><path d="${d}" fill="none" stroke="#E2503C" stroke-width="5.500"/>`;
  return schwanz("M118 282C78 300 34 288 32 248C30 220 58 212 64 232", f, "0 18 9 15 9 15 9 15 9 15 9 400")
    + band("M304 150L132 216")
    + glied("M176 226C200 236 226 232 258 222", f, 20)
    + glied("M128 286C114 300 104 306 98 318", f, 24) + fuss(94, 322, 4) + glied("M176 286C190 298 198 304 204 314", f, 24) + fuss(206, 319, -4)
    + rumpf(f, `<path d="M90 190H134Q126 250 132 310H90ZM214 190H178Q188 250 180 310H214Z" fill="${weste}"/><path d="M90 190H112Q104 250 110 310H90Z" fill="${dunkler(weste)}"/><path d="M134 196Q126 250 132 306M178 196Q188 250 180 306" fill="none" stroke="${KONTUR}" stroke-width="5"/><path d="M96 278Q150 292 206 276" fill="none" stroke="${KONTUR}" stroke-width="19"/><path d="M96 278Q150 292 206 276" fill="none" stroke="#7B4A22" stroke-width="9"/>`)
    + teil(platte(166, 266, 34, 30, 8), "#C07A3A", { s: 4, h: 2, k: 5.5, innen: `<path d="M164 278h40" stroke="${KONTUR}" stroke-width="4.500"/>` }) + `<circle cx="183" cy="279" r="4" fill="#FFD75A" stroke="${KONTUR}" stroke-width="3"/>`
    + gabel + hand(268, 222, -86, HAUT)
    + `<g transform="translate(158 122)">` + koepfe.T01() + `</g>`
    + band("M256 148L130 212")
    + glied("M118 228C92 236 84 220 108 212", f, 20)
    + teil(kreis(140, 210, 13), "#9AA7B8", { s: 4, h: 3, k: 5, kontur: KONTUR_KALT }) + hand(120, 212, -8);
}

/** T02 Dornenwerfer: Helm aus Dornenranken, ein Fächer Dornen zwischen den Fingern. */
function dornenwerfer(): string {
  const f = "#9A5B34", lila = "#8E4FC4";
  const stachel = (x: number, y: number, w: number, dreh: number, farbe: string, l: number) => `<g transform="translate(${x} ${y}) rotate(${dreh})">` + teil(`M${-w} 0Q${-w * 0.5} ${-l * 0.5} 0 ${-l}Q${w * 0.5} ${-l * 0.5} ${w} 0Z`, farbe, { s: 4, h: 3, k: 6, innen: `<path d="M${-w} 0L0-14L${w} 0Z" fill="${dunkler(farbe, 0.45)}"/>` }) + `</g>`;
  const wurf = [-66, -38, -10].map((a, i) => stachel(44 + i * 9, 86 - i * 3, 9, a + 8, "#7FD447", 56)).join("");
  return schwanz("M118 284C74 296 40 276 50 244C58 220 84 230 78 248", f, "0 18 9 15 9 15 9 15 9 400")
    + glied("M124 228C92 214 66 178 58 118", f, 20)
    + glied("M126 286C112 300 100 306 92 316", f, 24) + fuss(88, 321, 6) + glied("M178 284C196 292 208 300 216 308", f, 24) + fuss(220, 313, -10)
    + rumpf(f, `<path d="M90 190H214V246Q152 232 90 252Z" fill="${lila}"/><path d="M90 190H116V246H90Z" fill="${dunkler(lila)}"/><path d="M90 252Q152 232 214 246" fill="none" stroke="${KONTUR}" stroke-width="5.500"/><path d="M96 284Q150 296 206 282" fill="none" stroke="${KONTUR}" stroke-width="17"/><path d="M96 284Q150 296 206 282" fill="none" stroke="#5BA83A" stroke-width="8"/>`)
    + wurf + hand(58, 102, -84, HAUT, -1)
    + `<g transform="translate(176 128) scale(.96)">` + koepfe.T02() + `</g>`
    + glied("M182 226C214 224 236 216 262 206", f, 20) + hand(274, 202, -14);
}

/** T05 Funken-Ingenieur: Grubenhelm mit Lampe, Funkenspule in der Hand. */
function funkeningenieur(): string {
  const f = "#A9683A", blau = "#23B3AE";
  const zacke = (x: number, y: number, k: number, dreh: number) => `<path d="M0-26L-15 5H-3L-9 27L15-6H3L10-26Z" fill="#FFF066" stroke="${KONTUR}" stroke-width="5" transform="translate(${x} ${y}) rotate(${dreh}) scale(${k})"/>`;
  const spule = `<circle cx="278" cy="140" r="46" fill="#8FF3FF" opacity=".32"/><circle cx="278" cy="140" r="33" fill="#D8FCFF" opacity=".5"/>`
    + `<g transform="translate(8 -8)">` + glied("M262 246L270 196", "#7A4A28", 15) + teil(platte(250, 168, 42, 34, 8), "#8E9DB5", { s: 5, h: 3, kontur: KONTUR_KALT }) + [176, 186, 195].map((y) => `<path d="M250 ${y}h42" stroke="#D9822B" stroke-width="5.500"/>`).join("") + `<path d="${platte(250, 168, 42, 34, 8)}" fill="none" stroke="${KONTUR_KALT}" stroke-width="6"/>`
    + teil(kreis(271, 148, 19), "#57DCF2", { s: 5, h: 0, k: 5.5, kontur: KONTUR_KALT, innen: glanz(277, 140, 7, 4.5, -30, 0.95) }) + zacke(262, 104, 0.66, -22) + zacke(296, 106, 0.7, 30) + zacke(306, 146, 0.6, 78) + `</g>`;
  return schwanz("M118 282C76 290 44 270 40 236C38 212 64 206 68 226", f, "0 18 9 15 9 15 9 15 9 400")
    + glied("M126 228C98 238 88 262 104 276", f, 20)
    + glied("M128 288C124 300 118 306 114 314", f, 24) + fuss(110, 321, 0) + glied("M174 288C180 300 184 306 188 314", f, 24) + fuss(190, 321, 0)
    + rumpf(f, `<path d="M90 236H214V320H90Z" fill="${blau}"/><path d="M90 236H122V320H90Z" fill="${dunkler(blau)}"/><path d="M90 236H214" stroke="${KONTUR}" stroke-width="5.500"/><path d="M116 190L122 240M186 190L184 240" stroke="${KONTUR}" stroke-width="18"/><path d="M116 190L122 240M186 190L184 240" stroke="${blau}" stroke-width="8"/>`)
    + teil(platte(132, 256, 42, 28, 6), heller(blau, 0.22), { s: 4, h: 0, k: 5 }) + `<circle cx="122" cy="243" r="5" fill="#FFD75A" stroke="${KONTUR}" stroke-width="3.500"/><circle cx="184" cy="243" r="5" fill="#FFD75A" stroke="${KONTUR}" stroke-width="3.500"/>`
    + `<g transform="translate(142 128) scale(.94)">` + koepfe.T05() + `</g>`
    + spule + glied("M182 230C206 246 232 246 256 232", f, 20) + hand(266, 226, -80) + hand(108, 278, 40, HAUT, -1);
}

/** Held 1, Entwurf: Löwenäffchen mit goldener Mähne, rotem Tuch und Bernsteinstab. */
function heldLoewe(): string {
  const f = "#D9752A", rot = "#D8373F";
  const stab = `<g transform="translate(24 0)">` + glied("M246 330L262 92", "#8A5328", 13) + `<circle cx="263" cy="72" r="40" fill="#FFD23C" opacity=".35"/>` + teil("M263 34C284 48 290 74 278 96Q263 106 249 96C236 74 244 48 263 34Z", "#FFB01F", { s: 7, h: 4, innen: `<path d="M263 48Q274 66 268 90" fill="none" stroke="#FFF1A8" stroke-width="6"/>` + glanz(271, 56, 5, 9, -20) })
    + teil("M240 104Q236 84 226 78Q250 74 256 100ZM286 104Q292 86 300 80Q278 74 272 100Z", "#5DBB45", { s: 3, h: 2, k: 5.5 }) + `</g>`;
  return teil("M112 214C74 236 44 280 34 322Q66 306 84 318Q100 300 128 306L172 222Z", rot, { s: 8, h: 4, innen: `<path d="M106 232Q74 268 62 306M122 244Q100 276 96 304" fill="none" stroke="${dunkler(rot)}" stroke-width="5"/>` })
    + glied("M128 288C120 300 114 306 110 314", f, 24) + fuss(106, 321, 0) + glied("M176 288C186 298 192 306 196 314", f, 24) + fuss(198, 321, 0)
    + rumpf(f, `<path d="M90 252Q152 236 214 252V320H90Z" fill="#7A4524"/><path d="M90 252Q152 236 214 252" fill="none" stroke="${KONTUR}" stroke-width="5.500"/><path d="M96 262Q150 250 206 262" fill="none" stroke="#F6D25A" stroke-width="7"/>`)
    + stab
    + `<g transform="translate(144 130) scale(.94)">` + koepfe.H01() + `</g>`
    + teil("M92 212Q150 246 208 210Q216 230 200 240Q150 262 102 242Q86 230 92 212Z", rot, { s: 5, h: 3 })
    + glied("M184 236C210 252 240 248 266 234", f, 20) + hand(277, 226, -84) + glied("M116 232C92 246 92 268 116 274", f, 20) + hand(122, 274, 8, HAUT, -1);
}

/** Ranka, die Ingenieurin: Kabelzöpfe, Schweißerbrille, Schraubenschlüssel. Steht im Dorf und spricht in den Blasen. */
const RANKA_FELL = "#E2672B", RANKA_KABEL = "#1D93A3";
const schluessel = (x: number, y: number, dreh: number) => `<g transform="translate(${x} ${y}) rotate(${dreh})">` + teil("M-8 60V-10C-24-18-28-40-16-54L-6-44V-28H8V-44L18-54C30-40 26-18 10-10V60Q1 68-8 60Z", "#A9B6CB", { s: 5, h: 4, kontur: KONTUR_KALT }) + `</g>`;
/** Beine und Latzhose. */
function rankaRumpf(): string {
  const f = RANKA_FELL, kabel = RANKA_KABEL;
  return glied("M128 288C124 300 118 306 114 314", f, 24) + fuss(110, 321, 0) + glied("M174 288C180 300 184 306 188 314", f, 24) + fuss(190, 321, 0)
    + rumpf(f, `<path d="M90 240H214V320H90Z" fill="${kabel}"/><path d="M90 240H122V320H90Z" fill="${dunkler(kabel)}"/><path d="M90 240H214" stroke="${KONTUR}" stroke-width="5.500"/><path d="M116 190L124 244M186 190L182 244" stroke="${KONTUR}" stroke-width="18"/><path d="M116 190L124 244M186 190L182 244" stroke="${kabel}" stroke-width="8"/>`)
    + teil(platte(132, 258, 42, 28, 6), heller(kabel, 0.2), { s: 4, h: 0, k: 5 });
}
const rankaHaupt = (m: Miene, cls = "") => `<g${cls}><g transform="translate(152 126)">` + rankaKopf(m) + `</g></g>`;
function ranka(): string {
  const f = RANKA_FELL;
  return glied("M126 228C96 236 86 258 108 270", f, 21) + rankaRumpf() + rankaHaupt("froh")
    + schluessel(268, 196, 24) + glied("M182 230C206 250 230 250 254 236", f, 21) + hand(262, 230, -66) + hand(114, 272, 10, HAUT, -1);
}
/** Porträt für Sprechblasen. */
export const rankaPortrait = (): string => bild("-128 -120 250 246", rankaKopf("froh"));
/** Sieg und Level-Up: Arme hoch, der Schlüssel in der Hand. Arme und Kopf sind Gruppen, damit CSS sie bewegen kann. */
export const rankaJubel = (): string => bild("-22 -62 348 396", `<g class="ranka-arm-l">` + glied("M120 226C70 214 34 160 34 70", RANKA_FELL, 22) + hand(34, 52, -96) + `</g><g class="ranka-arm-r">` + schluessel(276, 6, 12) + glied("M184 226C236 214 268 160 270 78", RANKA_FELL, 22) + hand(270, 58, -84, HAUT, -1) + `</g>` + rankaRumpf() + rankaHaupt("jubel", ` class="ranka-kopf"`));
/** Niederlage: Hand am Herzen, sanfter Blick. */
export const rankaTrost = (): string => bild("8 -12 300 352", glied("M124 228C92 238 84 262 104 276", RANKA_FELL, 21) + hand(110, 278, 14, HAUT, -1) + rankaRumpf() + rankaHaupt("trost", ` class="ranka-kopf"`) + glied("M182 230C222 246 214 274 170 250", RANKA_FELL, 20) + hand(160, 244, 200));

const FIGUREN: Record<string, () => string> = { ...TURMFIGUREN, ...HELDENFIGUREN, T01: spaeher, T02: dornenwerfer, T05: funkeningenieur, H01: heldLoewe, ranka };
/** Gibt es zu diesem Turm oder Helden eine Illustration? */
export const hatAffenbild = (id: string): boolean => id in FIGUREN;

/** Ausbau eines Turms: Stufe je Pfad und Symbol des zuletzt gekauften Upgrades je Pfad. */
export interface Ausbau { A: number; B: number; C: number; icons: Partial<Record<"A" | "B" | "C", string>> }
/** Ausbau aus den gekauften Stufen eines Turms; ohne Upgrades undefined. */
export function ausbauVon(def: TowerDef, l?: Record<PathId, number>): Ausbau | undefined {
  if (!l || l.A + l.B + l.C === 0) return undefined;
  // Helden wachsen alle zwei Stufen ein Stück; der Strahlenkranz kommt mit Stufe 10
  if (def.held) { const A = l.A >= def.pfade.A.length ? 5 : Math.min(4, l.A >> 1); return A ? { A, B: 0, C: 0, icons: {} } : undefined; }
  const sym = (p: PathId) => def.pfade[p][l[p] - 1]?.icon;
  return { A: l.A, B: l.B, C: l.C, icons: { A: sym("A"), B: sym("B"), C: sym("C") } };
}
const PFADFARBE = { A: "#19BFB4", B: "#FF8A1E", C: "#A05BE0" };

/** Schulterstück in der Pfadfarbe, ab Stufe 4 mit goldenem Rand. */
function schulter(x: number, y: number, seite: 1 | -1, farbe: string, stufe: number): string {
  const d = "M-24 10C-26-12-8-22 8-18C22-14 28 0 24 14Q0 2-24 10Z";
  return `<g transform="translate(${x} ${y}) scale(${seite * (stufe > 4 ? 1.22 : 1)} ${stufe > 4 ? 1.22 : 1})">` + teil(d, stufe > 3 ? "#FFC83A" : "#C5CFE2", { s: 5, h: 4, k: 6 }) + `<path d="M-14 0C-12-10-2-13 7-11C14-9 18-2 17 4Q2-3-14 0Z" fill="${farbe}" stroke="${KONTUR}" stroke-width="4"/></g>`;
}
/** Strahlenkranz hinter Türmen auf Stufe 5. */
const glorie = (farbe: string): string => `<path d="${zacken(156, 178, 176, 138, 18)}" fill="${farbe}" opacity=".42"/><path d="${zacken(156, 178, 150, 120, 18)}" fill="#FFF3B0" opacity=".5"/>`;

function figurMit(id: string, a?: Ausbau): string {
  const f = FIGUREN[id];
  if (!a) return f();
  const m = Math.max(a.A, a.B, a.C), farbe = PFADFARBE[a.A === m ? "A" : a.B === m ? "B" : "C"];
  const stueck = (name: string | undefined, x: number, y: number, k: number, dreh: number) => (name ? `<g transform="translate(${x} ${y}) rotate(${dreh}) scale(${k}) translate(-50 -50)">${symbolInhalt(name)}</g>` : "");
  // Pfad B auf dem Rücken, Pfad A am Boden neben der Waffe, Pfad C als Anstecker am Kopf
  return (m === 5 ? glorie(farbe) : "") + stueck(a.B ? a.icons.B : undefined, 50, 176, 0.42 + a.B * 0.09, -14)
    + mitWucht(1 + a.A * 0.045, f)
    + (m > 2 ? schulter(106, 224, -1, farbe, m) + schulter(198, 228, 1, farbe, m) : "")
    + stueck(a.A ? a.icons.A : undefined, 296, 300 - a.A * 2, 0.36 + a.A * 0.07, 8)
    + (a.C && a.icons.C ? `<g transform="translate(${212 + a.C} ${66 - a.C * 2}) scale(${0.62 + a.C * 0.1})">` + teil(kreis(0, 0, 27), PFADFARBE.C, { s: 5, h: 4, k: 7 }) + `<circle r="21" fill="#fff" opacity=".9"/><g transform="scale(.36) translate(-50 -50)">${symbolInhalt(a.icons.C)}</g></g>` : "");
}
/** Ganze Figur, 356 × 364, auf Wunsch mit Ausbau. */
export const BILDMASS = { b: 356, h: 364 };
export const affenbild = (id: string, a?: Ausbau): string => bild("-12 -22 356 364", figurMit(id, a));
/** Schlüssel für Zwischenspeicher. */
export const ausbauKey = (id: string, a?: Ausbau): string => (a && a.A + a.B + a.C ? `affe:${id}:${a.A}${a.B}${a.C}` : `affe:${id}`);
/** Brustbild für runde Menüknöpfe. */
export const affenbrust = (id: string): string => bild("40 0 240 240", FIGUREN[id]());
