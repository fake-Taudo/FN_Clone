// Bilder der Kartenwahl und der Modus-Seiten: runde Modus-Knöpfe, Medaillen, Kartenstufen, Schloss, Pfeile, Affengeld.
// Gleiche Regeln wie die übrigen Zeichnungen (stil.ts), aber mit weichen Verläufen, weil sie groß zu sehen sind.
import { KONTUR, bild, dunkler, funkel, glanz, glied, heller, kennung, kreis, mische, platte, teil, zahnkranz } from "./stil";
import { affenKopf } from "./affen";
import { faust, handOffen, kopf, stirnband, type KopfOpt } from "./figuren/bau";
import { bananenform, blattform, g, linie, strich, zacken } from "./symboleUpgrades";

const TUERKIS = "#12C4EC", GOLDTON = "#FFC21A";

/** Form mit Verlauf statt einer glatten Farbe. */
function guss(d: string, oben: string, unten: string, o: { k?: number; kontur?: string; s?: number; h?: number; innen?: string; quer?: boolean } = {}): string {
  const id = kennung(), c = kennung(), k = o.k ?? 6, s = o.s ?? 6, h = o.h ?? 4;
  return `<linearGradient id="${id}" x1="${o.quer ? 1 : 0.7}" y1="0" x2="${o.quer ? 0 : 0.3}" y2="1"><stop offset="0" stop-color="${oben}"/><stop offset="1" stop-color="${unten}"/></linearGradient><clipPath id="${c}"><path d="${d}"/></clipPath>`
    + `<g clip-path="url(#${c})"><path d="${d}" fill="url(#${id})"/>`
    + (s ? `<path d="M-4000-4000H6000V6000H-4000Z${d}" fill="${dunkler(unten, 0.34)}" fill-rule="evenodd" opacity=".75" transform="translate(${s} ${-s})"/>` : "")
    + (h ? `<path d="M-4000-4000H6000V6000H-4000Z${d}" fill="${heller(oben, 0.6)}" fill-rule="evenodd" opacity=".8" transform="translate(${-h * 0.7} ${h})"/>` : "")
    + (o.innen ?? "") + `</g>` + (k ? `<path d="${d}" fill="none" stroke="${o.kontur ?? KONTUR}" stroke-width="${k}"/>` : "");
}
/** Weicher Lichtschein. */
function schein(x: number, y: number, r: number, farbe: string, o = 0.9): string {
  const id = kennung();
  return `<radialGradient id="${id}"><stop offset="0" stop-color="${farbe}" stop-opacity="${o}"/><stop offset=".55" stop-color="${farbe}" stop-opacity="${o * 0.45}"/><stop offset="1" stop-color="${farbe}" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`;
}

/** Weißes Stirnband mit rotem Streifen. */
const fanband = (): { hinten: string; vorn: string } => { const b = stirnband("#F6F8FF"); return { hinten: b.hinten, vorn: b.vorn + strich("M-88-13C-76-46-44-57-2-57C44-57 76-46 88-15", 9, "#E8342A") }; };
/** Grüne Kappe mit zwei Dosen und Trinkhalmen. */
const trinkhelm = (): string => {
  const dose = (x: number, dreh: number) => g(`translate(${x} -58) rotate(${dreh})`, guss("M-17-30H17V30H-17Z", "#FF6A5A", "#C01424", { k: 7, s: 5, h: 3, innen: strich("M-20-8H20M-20 8H20", 6, "#fff") }) + strich("M0-30V-42", 6, "#F6F8FF"));
  return linie("M-78-84Q-112-20-40 44", "#F6F8FF", 6, KONTUR, 5) + linie("M80-84Q116-20 60 44", "#F6F8FF", 6, KONTUR, 5) + dose(-88, -8) + dose(90, 8)
    + guss("M-84-26C-84-74-48-104 0-104C50-104 86-74 86-26Q0-52-84-26Z", "#7FD63A", "#2F8A14", { k: 8, s: 8, h: 5, innen: strich("M-2-104V-42", 6, "#1F6A0C", 0.6) }) + guss("M-20-42Q50-60 108-26Q104-10 84-14Q30-28-14-22Z", "#5CB823", "#256E10", { k: 7, s: 4, h: 3 });
};
/** Zwei Köpfe, darunter treffen sich die Fäuste. */
const faustgruss = (l: KopfOpt, r: KopfOpt): string => {
  const eins = (o: KopfOpt, dreh: number) => g(`translate(-8 -14) rotate(${dreh}) scale(.6)`, kopf(o)) + glied("M-54 120C-34 104-14 90 22 80", o.fell ?? "#8A5330", 30) + faust(32, 77, -14, o.hell, 1.75);
  return schein(121, 176, 74, "#FFF3B0", 0.95) + g("translate(67 104)", eins(l, -4)) + g("translate(175 104) scale(-1 1)", eins(r, -4))
    + [[121, 140, 121, 116], [121, 214, 121, 232], [98, 214, 88, 230], [144, 214, 154, 230]].map(([a, b, c, d]) => `<path d="M${a} ${b}L${c} ${d}" stroke="${KONTUR}" stroke-width="13"/><path d="M${a} ${b}L${c} ${d}" stroke="#FFE45C" stroke-width="7"/>`).join("");
};

const RING = "M121 26C178 22 219 66 220 122C223 180 181 221 122 220C64 222 21 181 20 124C18 66 60 28 121 26Z";
const SCHEIBE = "M121 45C167 43 201 78 202 123C203 169 169 203 122 202C75 203 39 169 38 124C37 78 72 46 121 45Z";
/** Runder Modus-Knopf: heller Holzring mit Goldglanz unten, türkise Scheibe; das Bild ragt über den Rand. 240 × 240. */
function modus(inhalt: string, farbe = TUERKIS): string {
  const id = kennung();
  return bild("-10 -12 260 260", `<radialGradient id="${id}" cx=".5" cy=".62" r=".62"><stop offset="0" stop-color="${heller(farbe, 0.28)}"/><stop offset=".6" stop-color="${farbe}"/><stop offset="1" stop-color="${mische(farbe, "#0A5E93", 0.55)}"/></radialGradient>`
    + `<path d="${RING}" fill="#0A1A24" opacity=".3" transform="translate(0 8)"/>`
    + guss(RING, "#E9CFA0", "#EBA21C", { k: 5, kontur: "#6B4416", s: 5, h: 5, innen: strich("M34 92Q58 40 112 36M206 160Q188 196 150 208", 4, "#FFF1CF", 0.75) })
    + `<path d="${SCHEIBE}" fill="url(#${id})" stroke="#7A4E1C" stroke-width="5"/><path d="M56 86Q84 54 124 53Q170 54 190 94" fill="none" stroke="#fff" stroke-width="5" opacity=".28"/>` + inhalt);
}

const dreieck = (x: number, k: number, links = false): string => {
  const d = "M-34 -46Q-34 -62 -20 -54L44 -11Q56 0 44 11L-20 54Q-34 62 -34 46Z";
  return g(`translate(${x} 122) scale(${links ? -k : k} ${k})`, `<path d="${d}" fill="#0878A8" opacity=".55" transform="translate(0 7)"/>` + guss(d, "#FFFFFF", "#E3F4FC", { k: 0, s: 0, h: 0 }));
};

/** Glänzender Ballon um (0,0), etwa 150 hoch, mit Knoten unten. */
function ballon(oben: string, unten: string, kontur: string, innen = ""): string {
  const koerper = "M0 -74C44 -74 66 -40 65 -4C64 36 36 66 0 70C-36 66 -64 36 -65 -4C-66 -40 -44 -74 0 -74Z";
  return guss("M-10 64L-18 86Q0 94 18 86L10 64Z", oben, unten, { k: 6, kontur, s: 3, h: 0 })
    + guss(koerper, oben, unten, { k: 6, kontur, s: 9, h: 0, innen: innen + `<path d="M26 -58C48 -46 55 -20 50 10C44 -14 40 -34 22 -48Z" fill="#fff" opacity=".88"/><ellipse cx="-12" cy="-20" rx="40" ry="38" fill="${heller(oben, 0.3)}" opacity=".28"/>` });
}
/** Totenkopf um (0,0), etwa 92 breit. */
const schaedel = (oben: string, unten: string, kontur: string, auge: string): string =>
  guss("M0 -44C32 -44 48 -24 47 0C46 14 40 20 32 24L30 40Q0 50 -30 40L-32 24C-40 20 -46 14 -47 0C-48 -24 -32 -44 0 -44Z", oben, unten, { k: 5.5, kontur, s: 5, h: 4, innen: strich("M-10 30V46M10 30V46", 5, kontur) })
  + `<path d="M-32 -2C-30 -14 -12 -14 -9 -2C-8 12 -30 14 -32 -2ZM32 -2C30 -14 12 -14 9 -2C8 12 30 14 32 -2Z" fill="${auge}" stroke="${kontur}" stroke-width="4"/><path d="M0 8L-6 20H6Z" fill="${kontur}"/>`;
const knochen = (dreh: number, farbe: string, kontur: string): string => g(`rotate(${dreh})`, teil("M-44 -7C-50 -20 -66 -14 -62 0C-66 14 -50 20 -44 7H44C50 20 66 14 62 0C66 -14 50 -20 44 -7Z", farbe, { s: 4, h: 3, k: 5, kontur }));

/** Zeppelin um (0,0), Bug links, etwa 150 lang. */
function zeppelin(): string {
  const k = "#0B2458";
  return guss("M44 -30L82 -52L76 -10ZM44 26L84 48L72 6Z", "#3E8BF2", "#1650B4", { k: 5.5, kontur: k, s: 4, h: 3 })
    + guss("M-78 2C-74 -34 -34 -50 8 -46C44 -42 66 -22 74 0C64 24 42 44 6 48C-36 50 -76 36 -78 2Z", "#5FB2FF", "#1A56C4", { k: 6, kontur: k, s: 9, h: 5, innen: `<path d="M-90 -60H-52Q-66 0 -52 60H-90Z" fill="#BFE2FF"/><path d="M22 -60Q40 0 22 60H34Q54 0 34 -60ZM44 -60Q60 0 44 60H52Q68 0 52 -60Z" fill="#E8F5FF" opacity=".9"/>` })
    + `<path d="M-40 -30Q-6 -42 14 -36" fill="none" stroke="#fff" stroke-width="7" opacity=".75"/>` + guss("M50 -8C66 -14 84 -14 98 -6Q102 2 96 10C82 16 66 14 50 10Z", "#8FCBFF", "#2E74DA", { k: 5.5, kontur: k, s: 3, h: 2 })
    + teil(kreis(-30, 0, 15, 17), "#fff", { s: 0, h: 0, k: 5, kontur: k }) + `<circle cx="-34" cy="2" r="7" fill="${k}"/><circle cx="-31" cy="-2" r="2.600" fill="#fff"/>` + `<path d="M-50 -20L-14 -10" stroke="${k}" stroke-width="8"/>`;
}
const HERZFORM = "M0 34C-36 10 -44 -8 -42 -22C-40 -42 -14 -46 0 -22C14 -46 40 -42 42 -22C44 -8 36 10 0 34Z";
/** Bananenbüschel um (0,0). */
const buendel = (): string => [[-10, -6, 24, 0.82], [0, 4, 4, 0.9], [8, 14, -16, 0.86]].map(([x, y, d, k]) => g(`translate(${x} ${y}) rotate(${d}) scale(${k})`, bananenform())).join("");

const pfeilschaft = (): string => // Wurfpfeil um (0,0), Spitze nach rechts, etwa 130 lang
  guss("M-34 -9C-40 -32 -62 -40 -80 -34C-80 -20 -72 -8 -60 0C-72 8 -80 20 -80 34C-62 40 -40 32 -34 9Z", "#FFE24A", "#F29A0A", { k: 6, s: 4, h: 3, innen: strich("M-38 -10Q-54 -14 -70 -28M-38 10Q-54 14 -70 28", 4, "#C97806") })
  + guss("M-32 -8C-48 -14 -72 -10 -88 0C-72 10 -48 14 -32 8Z", "#FFEE8A", "#FFB81A", { k: 5.5, s: 3, h: 0 })
  + guss("M26 -13L70 0L26 13Z", "#F2F6FC", "#9AA9C2", { k: 6, s: 4, h: 0 })
  + guss("M-44 0C-36 -20 -6 -25 30 -14Q36 0 30 14C-6 25 -36 20 -44 0Z", "#5A678A", "#252C44", { k: 6, s: 5, h: 4, innen: `<path d="M-14 -30Q-4 0 -14 30H4Q14 0 4 -30Z" fill="#FFC62B"/><path d="M-30 -11Q-6 -19 24 -11" fill="none" stroke="#fff" stroke-width="4" opacity=".7"/>` });

/** Klemmbrett mit Kartenskizze um (0,0), etwa 130 × 170. */
const klemmbrett = (): string => guss(platte(-64, -80, 128, 164, 14), "#D98F4A", "#8E4E1C", { k: 7, s: 8, h: 5 })
  + guss(platte(-52, -62, 104, 136, 6), "#FFFDF2", "#E8DCC0", { k: 4.5, s: 4, h: 0, innen: `<path d="M-60 34Q-30 6 0 26T60 14V90H-60Z" fill="#BFE68E"/>` + strich("M-40 58C-10 60 -22 30 4 34S26 60 40 40", 9, "#E9C07A") + strich("M-40 58C-10 60 -22 30 4 34S26 60 40 40", 3, "#A9702E") })
  + [-42, -18].map((y) => `<path d="M-40 ${y}L-32 ${y + 9}L-19 ${y - 10}" fill="none" stroke="#2E9E2A" stroke-width="8"/><path d="M-6 ${y}H38" stroke="#8C7A5C" stroke-width="7"/>`).join("")
  + guss("M-30 -72V-86Q-30 -92 -22 -92H-14Q-12 -106 0 -106T14 -92H22Q30 -92 30 -86V-72Z", "#EEF3FB", "#8D9BB5", { k: 6, s: 4, h: 3 }) + `<circle cy="-93" r="5" fill="${KONTUR}"/>`;
/** Türschloss mit Tasten um (0,0), etwa 140 × 160. */
const codeschloss = (): string => guss(platte(-68, -80, 136, 162, 18), "#4C8BEB", "#163E92", { k: 7, kontur: "#0A1E4E", s: 9, h: 5 })
  + `<path d="${platte(-54, -66, 108, 36, 8)}" fill="#0C2A1C" stroke="#0A1E4E" stroke-width="5"/>` + [-38, -19, 0, 19, 38].map((x, i) => `<path d="${zacken(x, -48, 9, 4, 5)}" fill="${i < 3 ? "#8CFF7A" : "#2E6B3E"}"/>`).join("")
  + [0, 1, 2].flatMap((y) => [0, 1, 2].map((x) => guss(platte(-51 + x * 36, -18 + y * 31, 30, 25, 6), ["#FFE36A", "#8BEB62", "#FF9A86"][(x + y) % 3], ["#EFA30C", "#35A02A", "#DB3A2C"][(x + y) % 3], { k: 4.5, kontur: "#0A1E4E", s: 3, h: 2 }))).join("");
/** Abreißkalender um (0,0), etwa 140 × 150; in der Mitte der Tag oder ein Stern. */
const kalender = (tag?: string): string => guss("M-62 -44L-54 72Q-52 82 -42 81L58 72Q66 71 66 62L60 -50Z", "#E9DDC4", "#B49A6C", { k: 6, s: 4, h: 0 })
  + guss("M-66 -50Q-66 -58 -58 -58H52Q60 -58 60 -50V34Q58 58 32 70H-58Q-66 70 -66 62Z", "#FFFFFF", "#EFE7D4", { k: 6, s: 4, h: 0, innen: `<path d="M-70 -62H64V-24H-70Z" fill="#F0452F"/><path d="M-70 -30H64V-24H-70Z" fill="#B71F14"/>` })
  + guss("M60 34Q58 58 32 70Q36 48 34 40Q48 42 60 34Z", "#FFF9EA", "#CDBB94", { k: 5, s: 0, h: 0 }) + [-36, 30].map((x) => teil(platte(x - 6, -74, 12, 30, 6), "#C9D2E2", { s: 3, h: 2, k: 5 })).join("")
  + (tag ? `<text x="-4" y="46" text-anchor="middle" font-family="'Lilita One', Fredoka, sans-serif" font-size="74" fill="#5A2A10">${tag}</text>` : guss(zacken(-6, 20, 38, 17, 5), "#FFE66A", "#F2A00E", { k: 5.5, s: 4, h: 3 }));
/** Kalenderblatt des Tages im Holzring. */
export const kalenderbild = (tag?: string): string => modus(g("translate(116 122) rotate(-7) scale(1.12)", kalender(tag)) + g("translate(196 186) rotate(24) scale(.86)", blattform()) + faust(172, 196, -18, undefined, 1.7));

export const MODUSBILD = {
  tag: () => kalenderbild(),
  schnell: () => modus(schein(120, 120, 96, "#FFF3B0", 0.7) + g("translate(164 104) scale(.66)", affenKopf("T16")) + g("translate(82 128) scale(.76)", affenKopf("T05"))
    + g("translate(142 188) rotate(10) scale(.92)", guss("M8 -46L-34 8H-8L-18 48L34 -10H8L22 -46Z", "#FFF07A", "#F5A40C", { k: 7, s: 5, h: 4 }))),
  // Schnelles Spiel: zwei Affen, Faust an Faust; je länger das Spiel, desto besser sind sie ausgerüstet
  jedes: () => modus(faustgruss({ miene: "froh" }, { miene: "froh", fell: "#B9783F", hell: "#F6D9AE" })),
  mittellang: () => modus(faustgruss({ miene: "keck", ...fanband() }, { miene: "keck", fell: "#B9783F", hell: "#F6D9AE", ...fanband() }), "#2F9BF0"),
  lang: () => modus(faustgruss({ miene: "zaehne", ...stirnband("#E8342A") }, { miene: "grimmig", fell: "#B9783F", hell: "#F6D9AE", schopf: false, vorn: trinkhelm() }), "#8A56E8"),
  erstellen: () => modus(g("translate(116 112) rotate(-8) scale(1.08)", klemmbrett()) + glied("M236 236C222 214 206 200 184 190", "#B4662C", 22) + faust(172, 184, -28, undefined, 2)),
  beitreten: () => modus(g("translate(112 112) rotate(9) scale(1.06)", codeschloss()) + glied("M236 240C222 220 214 206 200 190", "#B4662C", 22) + g("translate(182 170) rotate(-138) scale(1.75)", handOffen(0, 0))),
  leer: () => modus(""),
  standard: () => modus(dreieck(124, 1)),
  boss: () => modus(schein(121, 122, 92, "#FFB02E", 0.95)
    + [1, -1].map((s) => g(`translate(121 96) scale(${s} 1)`, guss("M38 6C62 2 78 -18 82 -56C104 -26 104 18 74 44C62 54 48 52 40 42Z", "#FFF3D2", "#C98E3E", { k: 7, kontur: "#3A0508", s: 6, h: 4, innen: strich("M60 0L78 14M74 -20L92 -8", 5, "#A66A22", 0.8) }))).join("")
    + g("translate(121 132) scale(1.62)", schaedel("#FF6A5A", "#A00F1E", "#3A0508", "#1A0204")) + [[92, 128], [150, 128]].map(([x, y]) => schein(x, y, 26, "#FFD23A", 1) + `<circle cx="${x}" cy="${y}" r="8" fill="#FFF3A8"/>`).join("")
    + `<path d="M70 98L108 114M172 98L134 114" stroke="#3A0508" stroke-width="13"/>`, "#D8322E"),
  rueckwaerts: () => modus(dreieck(88, 0.72, true) + dreieck(152, 0.72, true)),
  primaer: () => modus(
    g("translate(-4 0)", linie("M76 60Q68 42 54 44", "#F0CF97", 6, KONTUR, 5) + guss("M70 72L82 48L106 60L96 86Z", "#7D8BA8", "#424E6B", { k: 6, s: 4, h: 3 })
      + [[-20, -26], [6, -34], [-34, -2]].map(([x, y]) => `<path d="M${52 + x * 0.55} ${44 + y * 0.55}L${52 + x} ${44 + y}" stroke="#FF9A1F" stroke-width="7"/>`).join("") + schein(50, 44, 26, "#FFE27A", 1) + funkel(50, 44, 15, "#FFF6C8")
      + guss(kreis(104, 126, 61), "#4A5474", "#141828", { k: 7, s: 11, h: 5, innen: `<ellipse cx="126" cy="92" rx="17" ry="11" fill="#fff" opacity=".85" transform="rotate(32 126 92)"/><path d="M58 146Q74 176 108 178" fill="none" stroke="#7C8AB2" stroke-width="6" opacity=".6"/>` }))
    + guss("M152 20C164 8 184 12 192 30C214 74 222 112 212 140C202 162 160 172 122 168C106 164 106 146 120 142C148 138 168 130 170 112C170 88 158 62 146 40C142 32 146 24 152 20Z", "#FFA63C", "#D5610C", { k: 7, s: 7, h: 5, innen: `<path d="M138 46L200 22L190 -10L130 6ZM136 130L130 180H90V130Z" fill="#8E3E0C"/><path d="M172 34C196 78 204 112 196 134" fill="none" stroke="#FFE0A8" stroke-width="6" opacity=".8"/>` })
    + g("translate(128 188) rotate(-4) scale(1.02)", pfeilschaft())),
  luftablassen: () => modus(
    guss("M112 178L86 196Q80 212 92 218L126 204L128 182Z", "#F0463C", "#A50E1C", { k: 6, kontur: "#4A0410", s: 4, h: 0 })
    + guss("M56 60C78 22 134 18 158 56C174 82 172 106 160 128C152 144 156 164 134 180C122 188 106 186 96 176C78 166 60 150 48 124C40 100 44 80 56 60Z", "#FF6455", "#C2101E", { k: 7, kontur: "#4A0410", s: 11, h: 0, innen: `<path d="M124 38C148 50 156 76 146 98C142 74 134 60 116 50Z" fill="#fff" opacity=".85"/>` + strich("M92 172Q88 140 72 122M114 180Q120 150 112 134M136 172Q134 152 142 138", 6, "#7E0713", 0.75) + `<ellipse cx="70" cy="86" rx="7" ry="13" fill="#FFC2B8" opacity=".85" transform="rotate(16 70 86)"/>` })
    + [[150, 100, 1, -12], [138, 150, 0.92, 16]].map(([x, y, k, d]) => g(`translate(${x} ${y}) rotate(${d}) scale(${k})`, `<path d="M0 0C20 -4 26 -22 44 -20C56 -30 76 -22 76 -8C90 -4 90 16 74 20C66 30 50 28 44 20C28 22 16 12 0 6Z" fill="#fff" stroke="#5E8FB8" stroke-width="6"/><path d="M20 2Q40 8 66 6M44 -8Q56 -12 64 -6" fill="none" stroke="#B8DAF0" stroke-width="5"/>`)).join("")),
  militaer: () => modus(
    guss("M104 210L112 138L214 128Q212 168 196 186Q160 210 104 210Z", "#35510F", "#122104", { k: 6, s: 0, h: 0, kontur: "#1B2C06" })
    + guss("M34 180C22 88 62 26 128 24C186 22 216 62 220 116C190 108 150 116 122 134C108 154 112 190 100 214C72 218 40 208 34 180Z", "#8FD33A", "#3E7C12", { k: 7, s: 12, h: 6, kontur: "#1B2C06", innen: `<path d="M112 34C74 46 50 84 50 134" fill="none" stroke="#D9F79A" stroke-width="9" opacity=".7"/><path d="M34 176Q70 190 108 182" fill="none" stroke="#2C5A0C" stroke-width="6"/><circle cx="74" cy="160" r="9" fill="#2C5A0C"/><circle cx="76" cy="157" r="4" fill="#C6F07C"/>` })
    + guss("M112 134C146 106 196 98 230 108C238 116 234 130 224 134C186 126 150 134 122 152C110 152 106 142 112 134Z", "#A5E24C", "#4F9418", { k: 7, s: 5, h: 4, kontur: "#1B2C06" })
    + guss("M112 82L152 52L196 72L194 94L152 75L118 103Z", "#FFE65A", "#F0AE12", { k: 5.5, s: 4, h: 3, kontur: "#4B4A06" })),
  aplatz: () => modus(g("translate(122 104) scale(1.14)", ballon("#515A73", "#0C0E18", "#05060C"))
    + g("translate(120 152)", knochen(24, "#E8F1FB", "#141826") + knochen(-24, "#E8F1FB", "#141826")) + g("translate(120 92) scale(.98)", schaedel("#FFFFFF", "#B7CBE4", "#141826", "#141826"))),
  sandkasten: () => modus(
    guss("M30 92L84 190V232L36 136Z", "#D98A3A", "#9A5316", { k: 6, s: 0, h: 0 }) + guss("M84 190L218 142L210 186L84 232Z", "#F0A64E", "#B8661E", { k: 6, s: 5, h: 0, innen: strich("M96 204Q150 182 206 164M150 202Q160 190 174 192Q180 200 168 204", 4, "#8A4A14", 0.8) })
    + guss("M30 92L160 54L218 142L84 190Z", "#FFC877", "#D98A34", { k: 6, s: 4, h: 4 }) + guss("M54 100L150 72L192 138L94 170Z", "#FFE27C", "#F3B428", { k: 5.5, s: 0, h: 0, innen: `<path d="M50 96L152 66L160 82L62 112Z" fill="#8A4A14" opacity=".55"/><path d="M84 150C96 118 128 112 146 124C162 118 186 128 200 146L94 182Z" fill="#FFF0A6"/>` + [[80, 124], [108, 146], [150, 148], [128, 132], [170, 138]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.500" fill="#D48E14"/>`).join("") })
    + g("translate(132 92) rotate(17)", guss("M-6 -50H8V22H-6Z", "#6FBBFF", "#1F6FC9", { k: 6, s: 3, h: 2, kontur: "#0B2458" }) + `<path d="M-24 -82H26L16 -52H-14Z" fill="none" stroke="#0B2458" stroke-width="22"/><path d="M-24 -82H26L16 -52H-14Z" fill="none" stroke="#4AA2F5" stroke-width="10"/>`
      + guss("M-32 14Q0 6 34 14L30 44Q24 56 14 50Q2 60 -12 50Q-24 58 -28 44Z", "#F2F8FF", "#A6BEDB", { k: 6, s: 5, h: 3, kontur: "#0B2458" })) + `<path d="M78 146C92 128 118 138 126 146C140 136 160 142 166 150L96 172Z" fill="#FFE27C"/>`),
  zauber: () => modus(
    [[196, 26, 168, 92], [226, 54, 192, 116]].map(([a, b, c, d]) => `<path d="M${a} ${b}L${c} ${d}" stroke="#FF3B8A" stroke-width="17"/><path d="M${a} ${b}L${c} ${d}" stroke="#FFF0F7" stroke-width="7"/>`).join("")
    + g("translate(58 82) rotate(-32)", guss("M0 -40C28 -40 40 -18 38 4C36 26 22 34 14 64C8 48 2 58 -4 76C-10 56 -18 50 -22 38C-36 26 -40 8 -38 -6C-34 -28 -20 -40 0 -40Z", "#FFD23A", "#F4430E", { k: 6, kontur: "#7A1604", s: 0, h: 0 }) + schein(0, -4, 32, "#FFF9C4", 1) + glanz(12, -20, 9, 6, -20, 0.9))
    + glied("M120 214C116 180 124 140 120 92", "#8A5330", 21) + glied("M120 104Q100 96 98 68M120 104Q140 96 142 68", "#8A5330", 13)
    + schein(120, 46, 50, "#7FE4FF", 0.9) + guss(kreis(120, 46, 29), "#7EDBFF", "#0D6FE0", { k: 6, kontur: "#0B2458", s: 6, h: 3, innen: `<ellipse cx="130" cy="33" rx="9" ry="6" fill="#fff" opacity=".95"/><circle cx="110" cy="56" r="7" fill="#fff" opacity=".35"/>` })
    + schein(184, 108, 54, "#FF7FD0", 0.9) + guss(kreis(184, 108, 37), "#FFB3EA", "#D61C9E", { k: 6, kontur: "#6A0A50", s: 6, h: 0, innen: strich("M152 108L170 100L176 116L196 98L200 116L218 108M176 80L184 94M190 140L184 126", 4, "#fff") }) + schein(190, 98, 24, "#fff", 1)
    + g("translate(66 158) rotate(-22)", guss("M-13 -34H13V-14C32 -8 40 10 38 24C36 44 20 50 0 50C-20 50 -36 44 -38 24C-40 10 -32 -8 -13 -14Z", "#EAF8FF", "#A9D2EA", { k: 6, s: 5, h: 0, innen: `<path d="M-46 14Q-20 4 0 14T46 12V60H-46Z" fill="#E81E2C"/><path d="M-46 14Q-20 4 0 14T46 12" fill="none" stroke="#FF8A84" stroke-width="5"/><circle cx="-12" cy="32" r="5" fill="#FF8A84"/><circle cx="12" cy="28" r="3.500" fill="#FF8A84"/>` }) + `<path d="M22 0Q30 10 28 20" fill="none" stroke="#fff" stroke-width="5"/>` + guss("M-15 -56H15L12 -34H-12Z", "#E5B17A", "#A86A34", { k: 6, s: 4, h: 0, innen: `<circle cx="-4" cy="-46" r="3" fill="#7A4A1E"/><circle cx="7" cy="-40" r="2.500" fill="#7A4A1E"/>` }))
    + g("translate(174 180) rotate(12)", guss(zacken(0, 0, 50, 16, 4), "#C9D2E2", "#5D687F", { k: 6, s: 5, h: 4 }) + `<circle r="8" fill="#12C4EC" stroke="${KONTUR}" stroke-width="5"/>`)),
  doppelhp: () => modus(g("translate(144 80) rotate(6) scale(.92)", zeppelin()) + g("translate(104 158) rotate(-6) scale(1.24)", zeppelin())),
  halb: () => {
    const halb = (d: string, dreh: number, x: number, y: number, innen: string): string => g(`translate(${x} ${y}) rotate(${dreh})`, `<path d="${d}" fill="#A85A06" stroke="#5E2E02" stroke-width="7" transform="translate(-5 11)"/>` + guss(d, "#FFE257", "#F2A10C", { k: 7, kontur: "#5E2E02", s: 7, h: 6, innen }));
    const ring = `<circle r="50" fill="none" stroke="#C97806" stroke-width="7"/><circle r="50" fill="none" stroke="#FFF2A0" stroke-width="4" stroke-dasharray="70 300" stroke-dashoffset="-190"/>`, ban = g("scale(.74) rotate(-14)", bananenform("#FFE98A", "#D88C0A"));
    return modus(`<path d="M104 16L128 70L170 36L140 104L166 124L134 148L142 224L114 160L84 184L104 122L78 106L108 88Z" fill="#fff" stroke="#8FC6EA" stroke-width="5"/>`
      + halb("M8 -74C-42 -78 -78 -44 -78 0C-78 46 -40 78 4 74L-12 44L10 26L-10 0L12 -24L-6 -46Z", -13, 88, 134, ring + ban) + halb("M8 -74C48 -76 78 -40 78 0C78 42 46 76 4 74L-12 44L10 26L-10 0L12 -24L-6 -46Z", 14, 152, 108, ring + ban));
  },
  alternativ: () => modus(g("translate(72 90) rotate(-12) scale(.84)", ballon("#45BDFF", "#0A68C8", "#06285C")) + g("translate(172 82) rotate(12) scale(.9)", ballon("#FFE14A", "#F59B06", "#6E3A02"))
    + g("translate(118 136) scale(1.06)", ballon("#FF5A4A", "#BE0C1A", "#4A0410"))),
  unplatzbar: () => {
    const k = "#02331F";
    return modus(guss("M120 14C186 12 222 60 218 124C216 168 196 198 172 206H68C44 198 24 168 22 124C18 60 54 12 120 14Z", "#1FA36A", "#04452C", { k: 7, kontur: k, s: 10, h: 6, innen: `<path d="M92 0C76 60 78 100 84 130L156 130C162 100 164 60 148 0Z" fill="#0B6B45" opacity=".85"/><path d="M176 40Q204 74 202 122" fill="none" stroke="#fff" stroke-width="8" opacity=".85"/>` })
      + [[34, 1], [206, -1]].map(([x, s]) => g(`translate(${x} 156) scale(${s} 1)`, guss("M16 -26C-8 -30 -26 -14 -24 6C-22 26 -4 34 18 26Z", "#33C987", "#0A6A45", { k: 7, kontur: k, s: 5, h: 0 }) + `<path d="M8 -10Q-10 -8 -8 6Q-6 14 6 14" fill="none" stroke="#054A30" stroke-width="7"/>`)).join("")
      + guss("M120 78C168 60 200 86 196 126C196 142 190 150 184 156C186 192 160 212 120 212C80 212 54 192 56 156C50 150 44 142 44 126C40 86 72 60 120 78Z", "#4BE3A0", "#0C8557", { k: 7, kontur: k, s: 9, h: 5 })
      + schein(84, 122, 48, "#B6FFE0", 0.95) + schein(156, 122, 48, "#B6FFE0", 0.95)
      + `<path d="M58 108Q58 96 70 96L98 98Q110 100 109 116Q108 146 84 146Q58 146 58 108ZM182 108Q182 96 170 96L142 98Q130 100 131 116Q132 146 156 146Q182 146 182 108Z" fill="#fff" stroke="#8CFFD2" stroke-width="5"/>`
      + `<path d="M52 92L104 100M188 92L136 100" stroke="${k}" stroke-width="10"/><path d="M98 188Q120 170 142 188" fill="none" stroke="${k}" stroke-width="8"/><path d="M112 162H128L120 170Z" fill="${k}"/>`);
  },
  schimpansen: () => {
    const id = kennung();
    return modus(g("translate(92 62) rotate(-14) scale(1.02)", guss("M-38 -54H38Q50 -54 50 -44V44Q50 54 38 54H-38Z", "#A678FF", "#5A2FC0", { k: 6.5, kontur: "#230F5C", s: 6, h: 4, innen: `<path d="M-38 -60V60H-26V-60Z" fill="#3F1E96"/>` + g("translate(12 -4) scale(.62)", teil(kreis(-34, 0, 13), GOLDTON, { s: 0, h: 0, k: 6, kontur: "#9A5A02" }) + teil(kreis(34, 0, 13), GOLDTON, { s: 0, h: 0, k: 6, kontur: "#9A5A02" }) + guss("M0 -44C26 -44 36 -20 34 4C32 30 18 42 0 42C-18 42 -32 30 -34 4C-36 -20 -26 -44 0 -44Z", "#FFE86A", "#F2A50E", { k: 6, kontur: "#9A5A02", s: 5, h: 0 }) + `<circle cx="-13" cy="0" r="9" fill="#fff"/><circle cx="13" cy="0" r="9" fill="#fff"/><path d="M-14 24Q0 32 14 24" fill="none" stroke="#9A5A02" stroke-width="6"/>`) })
        + `<path d="M50 -44L60 -38V50L50 46Z" fill="#FFF4DC" stroke="#230F5C" stroke-width="5"/>`)
      
      + `<path d="M121 40C172 38 206 76 207 123C208 172 170 206 122 206C72 207 34 172 33 124C32 76 70 40 121 40Z" fill="none" stroke="#5C0A02" stroke-width="31"/><path id="${id}" d="M121 40C172 38 206 76 207 123C208 172 170 206 122 206C72 207 34 172 33 124C32 76 70 40 121 40Z" fill="none" stroke="#FF3D14" stroke-width="20"/><path d="M46 88Q68 52 112 46M200 150Q186 184 148 196" fill="none" stroke="#FFA07A" stroke-width="5"/>`
      + g("translate(72 142)", guss("M-22 -36H22L42 0L22 36H-22L-42 0Z", "#FFE45C", "#F29A0A", { k: 6.5, kontur: "#6E3A02", s: 6, h: 4 }) + `<path d="M8 -24L-16 6H-2L-8 26L18 -6H4Z" fill="#fff" stroke="#C97806" stroke-width="4"/>`)
      + g("translate(188 118) scale(.98)", buendel()) + g("translate(140 178) scale(1.02)", guss(HERZFORM, "#FF6A64", "#D30C22", { k: 6.5, kontur: "#4A0410", s: 6, h: 0, innen: glanz(22, -22, 9, 6, 30, 0.95) }))
      + `<path d="M64 186L182 66" stroke="#5C0A02" stroke-width="32"/><path d="M64 186L182 66" stroke="#FF3D14" stroke-width="21"/><path d="M72 170L172 68" stroke="#FFA07A" stroke-width="5"/>`);
  },
} as const;
export type ModusBild = keyof typeof MODUSBILD;

// ---------- Kartenstufen ----------
const TOTENGOLD = () => schaedel("#FFE66A", "#F09A08", "#5E2E02", "#F0301E");
export const STUFENBILD = {
  anfaenger: () => modus(g("translate(116 118) rotate(40) scale(1.42)", pfeilschaft())),
  mittel: () => modus(g("translate(60 126) rotate(84) scale(.98)", pfeilschaft()) + g("translate(180 126) rotate(96) scale(.98)", pfeilschaft()) + g("translate(120 112) rotate(90) scale(1.32)", pfeilschaft())),
  fortgeschritten: () => modus(
    [-58, 58].map((d) => g(`translate(120 134) rotate(${d})`, guss("M-20 -34L0 -106L20 -34Z", "#F4F8FF", "#93A3BE", { k: 6, s: 5, h: 0 }))).join("")
    + [[-128, 1], [128, 1], [180, 0.9]].map(([d, k]) => g(`translate(120 134) rotate(${d}) scale(${k})`, guss("M-18 -30C-34 -60 -22 -90 0 -96C22 -90 34 -60 18 -30Z", "#FFD84A", "#F2A00E", { k: 6, s: 5, h: 3 }))).join("")
    + guss(kreis(120, 134, 50), "#66749A", "#1C2238", { k: 7, s: 9, h: 5, innen: `<path d="M66 168L150 74L172 92L88 190Z" fill="#FFC62B"/><path d="M98 100Q118 88 142 96" fill="none" stroke="#fff" stroke-width="6" opacity=".7"/>` })
    + g("translate(120 48)", guss(zacken(0, 0, 40, 18, 5), "#FFE66A", "#F2A00E", { k: 6.5, s: 4, h: 3 }) + `<path d="${zacken(0, 1, 23, 10, 5)}" fill="#F0301E" stroke="#8A0E06" stroke-width="3"/>`)),
  experte: () => modus(g("translate(118 100) scale(1.62)", TOTENGOLD()) + g("translate(126 176) rotate(-3) scale(1.22)", pfeilschaft())),
} as const;

// ---------- Medaillen ----------
export type MedaillenArt = "bronze" | "silber" | "gold" | "schaedel" | "rot" | "schwarz";
const MEDTON: Record<MedaillenArt, { rand: [string, string]; band: string; mitte: [string, string]; k: string }> = {
  bronze: { rand: ["#FFC98A", "#D0661E"], band: "#E2411C", mitte: ["#5FD6FF", "#1590D8"], k: "#4A1C06" },
  silber: { rand: ["#F4FAFF", "#93ABC8"], band: "#2F8FF0", mitte: ["#7FDCFF", "#1E9BE8"], k: "#14305C" },
  gold: { rand: ["#FFF07A", "#F5A40C"], band: "#8A35D8", mitte: ["#5FD6FF", "#1590D8"], k: "#3A1470" },
  schaedel: { rand: ["#DCE8FF", "#7C96D8"], band: "#FFC21A", mitte: ["#C04AFF", "#7A12D0"], k: "#1A1E5E" },
  rot: { rand: ["#FF9A86", "#C81426"], band: "#3A3F52", mitte: ["#FFE45C", "#F29A0A"], k: "#3E0410" },
  schwarz: { rand: ["#6E7690", "#141826"], band: "#E0A91C", mitte: ["#FF5A4A", "#D30C22"], k: "#05060C" },
};
/** Medaille mit Stoffband. `mitte`: Farbe der Mitte (die Untermodi tragen Lila, Grün oder Rosa). 120 × 140. */
export function medaillenbild(art: MedaillenArt, mitte?: [string, string]): string {
  const t = MEDTON[art], m = mitte ?? t.mitte, band = (x: number, d: number) => g(`translate(${x} 92) rotate(${d})`, guss("M-14 -20H14V40L0 30L-14 40Z", heller(t.band, 0.2), t.band, { k: 6, kontur: t.k, s: 4, h: 0, innen: `<path d="M-4 -24V44H4V-24Z" fill="#fff" opacity=".3"/>` }));
  if (art === "schaedel" || art === "rot" || art === "schwarz") {
    const zacke = [-52, 52, -128, 128].map((d) => g(`translate(60 56) rotate(${d})`, guss("M-13 -30L-5 -62L4 -52L14 -30Z", t.rand[0], t.rand[1], { k: 5.5, kontur: t.k, s: 3, h: 0 }))).join("");
    return bild("0 0 120 140", [-30, -10, 10, 30].map((x, i) => g(`translate(${60 + x} 96) rotate(${-x * 0.5})`, teil("M-8 -10H8V34L0 26L-8 34Z", i % 2 ? t.band : dunkler(t.band, 0.45), { s: 3, h: 0, k: 5, kontur: t.k }))).join("") + zacke
      + g("translate(60 58) scale(.98)", schaedel(t.rand[0], t.rand[1], t.k, m[1]) + `<circle cx="-18" cy="-2" r="4" fill="${m[0]}"/><circle cx="18" cy="-2" r="4" fill="${m[0]}"/>`));
  }
  const stern = zacken(60, 55, 24, 11, 5), strahl = art === "gold" ? zahnkranz(60, 55, 55, 46, 8, 0.24) : "M60 4L104 28V80L60 104L16 80V28Z";
  return bild("0 0 120 140", band(40, 14) + band(80, -14) + guss(strahl, t.rand[0], t.rand[1], { k: art === "gold" ? 5 : 6, kontur: t.k, s: 5, h: 4 })
    + g(art === "gold" ? "translate(60 55) scale(.84) translate(-60 -54)" : "", guss("M60 20L90 37V71L60 88L30 71V37Z", m[0], m[1], { k: 4.5, kontur: art === "gold" ? "#9A5A04" : t.k, s: 0, h: 0 })) + guss(stern, "#FFF6B8", art === "silber" ? "#E8F1FF" : "#FFC21A", { k: 3.5, kontur: t.k, s: 0, h: 0 }));
}
/** Leerer Platz einer Medaille, in das Holz gedrückt. */
export const medaillenplatz = (): string => bild("0 0 120 140", `<path d="M60 12L100 34V92L82 84L60 104L38 84L20 92V34Z" fill="#8F6630" opacity=".75"/><path d="M60 12L100 34V92L82 84L60 104L38 84L20 92V34Z" fill="none" stroke="#F2D29A" stroke-width="5" opacity=".7" transform="translate(0 5)"/><path d="M60 30L84 44V72L60 86L36 72V44Z" fill="#A97C40"/>`);

// ---------- Kleinteile ----------
export const schlossbild = (): string => bild("0 0 120 130", `<path d="M34 66V40A26 27 0 0 1 86 40V66" fill="none" stroke="#2B3348" stroke-width="27"/><path d="M34 66V40A26 27 0 0 1 86 40V66" fill="none" stroke="#C3CCDC" stroke-width="15"/><path d="M38 60V41A22 23 0 0 1 58 18" fill="none" stroke="#fff" stroke-width="5"/>`
  + guss("M24 58H96Q112 60 112 88Q112 120 84 122H36Q8 120 8 88Q8 60 24 58Z", "#FFE94E", "#EFA808", { k: 6.5, kontur: "#4A2C02", s: 7, h: 5 }) + `<path d="M22 78Q24 68 36 68H66" fill="none" stroke="#fff" stroke-width="6" opacity=".85"/><path d="M60 78A11 11 0 0 1 66 98L70 112H50L54 98A11 11 0 0 1 60 78Z" fill="#4A2C02"/>`);
/** Pfeil der Freischalt-Kette, zeigt nach rechts. `an`: der Weg ist frei. */
export const kettenpfeil = (an: boolean): string => {
  const d = "M18 20Q12 8 27 9C52 14 78 28 95 45Q99 50 95 55C78 72 52 86 27 91Q12 92 18 80L38 56Q42 50 38 44Z";
  return bild("0 0 112 100", an ? `<path d="${d}" fill="#fff" stroke="#0A3A52" stroke-width="20" opacity=".35" transform="translate(0 3)"/><path d="${d}" fill="#fff" stroke="#fff" stroke-width="15"/>` + guss(d, "#4FE0FF", "#0AA4DC", { k: 0, s: 5, h: 5 })
    : `<path d="${d}" fill="#4F93AC" stroke="#9FBECB" stroke-width="9" opacity=".95"/><path d="${d}" fill="#2F7E9C"/>`);
};
/** Geldschein mit Affenkopf. */
const schein1 = (x: number, y: number, d: number): string => g(`translate(${x} ${y}) rotate(${d})`, guss(platte(-52, -28, 104, 56, 6), "#E4F6B8", "#93C765", { k: 5.5, kontur: "#1E4A16", s: 4, h: 3, innen: `<path d="${platte(-43, -19, 86, 38, 4)}" fill="none" stroke="#4E8B32" stroke-width="3.500"/>` })
    + `<circle r="17" fill="#5DA43C" stroke="#1E4A16" stroke-width="3"/><circle cx="-16" cy="-2" r="6" fill="#5DA43C" stroke="#1E4A16" stroke-width="3"/><circle cx="16" cy="-2" r="6" fill="#5DA43C" stroke="#1E4A16" stroke-width="3"/><path d="M0 -9C-5 -14 -13 -11 -12 -3C-12 8 -7 13 0 13C7 13 12 8 12 -3C13 -11 5 -14 0 -9Z" fill="#E4F6B8"/><circle cx="-4.500" cy="-3" r="2.400" fill="#1E4A16"/><circle cx="4.500" cy="-3" r="2.400" fill="#1E4A16"/><path d="M-5 5Q0 9 5 5" fill="none" stroke="#1E4A16" stroke-width="2.600"/>`
    + [[-34, 0], [34, 0]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="4.500" fill="#4E8B32"/>`).join(""));
/** Zwei Geldscheine ohne Rahmen (130 × 90). */
export const geldscheine = (): string => schein1(70, 52, 7) + schein1(62, 38, -5);
/** Affengeld; `viel` legt einen Stapel daneben (erste Belohnung). */
export function affengeld(viel = false): string {
  return viel ? bild("-4 0 138 118", `<path d="${zacken(65, 58, 62, 34, 10)}" fill="#fff" opacity=".45"/>` + schein1(66, 78, 8) + schein1(64, 62, -4) + schein1(66, 40, -14)) : bild("0 0 130 90", geldscheine());
}
/** Spielstand vorhanden: Diskette im grünen Kreis. */
export const spielstandbild = (): string => bild("0 0 120 120", guss(kreis(60, 60, 53), "#F3D9A8", "#E0A038", { k: 5, kontur: "#6B4416", s: 3, h: 3 }) + guss(kreis(60, 60, 43), "#59E04A", "#1C9A1E", { k: 4, kontur: "#0C4A10", s: 5, h: 0 })
  + g("rotate(-7 60 60)", guss("M36 34H78L86 42V86Q86 88 84 88H36Q34 88 34 86V36Q34 34 36 34Z", "#FFFFFF", "#DDF2DA", { k: 5, kontur: "#0C4A10", s: 0, h: 0 }) + `<path d="M44 34H70V52H44Z" fill="#1C9A1E"/><path d="M60 37H66V49H60Z" fill="#fff"/><path d="M42 62H78V88H42Z" fill="#1C9A1E" opacity=".9"/><path d="M48 70H72M48 78H72" stroke="#fff" stroke-width="4"/>`));
const weiss = (d: string): string => `<path d="${d}" fill="#fff"/>`;
const PERSONFORM = "M30 34A20 22 0 0 1 70 34A20 22 0 0 1 30 34ZM14 90C14 66 30 60 50 60S86 66 86 90Z";
const PERSON = (farbe: string): string => g("translate(26 15) scale(.52)", `<path d="${PERSONFORM}" fill="${farbe}"/>`);
const SPRECHBLASE = weiss("M52 6C80 6 96 22 96 44S80 82 52 82C44 82 36 81 30 78L10 92Q6 94 7 89L13 68C9 61 8 53 8 44C8 22 24 6 52 6Z");
const STRICH = `<path d="M14 86L86 14" stroke="#4A0410" stroke-width="22" stroke-linecap="round"/><path d="M14 86L86 14" stroke="#FF4A2E" stroke-width="12" stroke-linecap="round"/>`;
export const TASTENBILD = {
  zurueck: () => bild("0 0 100 100", `<path d="M44 16L14 42L44 68V52H62Q74 53 74 65Q74 78 60 78H40V92H62Q88 90 89 65Q88 38 62 34H44Z" fill="#0B5E8E" opacity=".5" transform="translate(0 4)"/>` + weiss("M44 14Q48 10 48 18V32H62Q88 36 89 63Q88 88 62 90H42Q36 90 36 83Q36 76 42 76H60Q74 76 74 63Q74 51 62 50H48V64Q48 72 42 68L14 45Q10 41 14 37Z")),
  suche: () => bild("0 0 100 100", `<circle cx="42" cy="42" r="24" fill="none" stroke="#fff" stroke-width="13"/><path d="M61 61L82 82" stroke="#fff" stroke-width="17"/>`),
  koop: () => bild("0 0 100 100", [[24, 40, 0.74], [76, 40, 0.74]].map(([x, y, k]) => g(`translate(${x} ${y}) scale(${k})`, weiss("M-16 -8A16 17 0 0 1 16 -8A16 17 0 0 1 -16 -8ZM-28 42C-28 18 -14 14 0 14C14 14 28 18 28 42Q28 46 22 46H-22Q-28 46 -28 42Z"))).join("") + g("translate(50 46)", `<path d="M-17 -10A17 19 0 0 1 17 -10A17 19 0 0 1 -17 -10ZM-31 42C-31 18 -16 13 0 13C16 13 31 18 31 42Q31 46 25 46H-25Q-31 46 -31 42Z" fill="#fff" stroke="#1FA6DE" stroke-width="7"/>` + weiss("M-17 -10A17 19 0 0 1 17 -10A17 19 0 0 1 -17 -10ZM-31 42C-31 18 -16 13 0 13C16 13 31 18 31 42Q31 46 25 46H-25Q-31 46 -31 42Z"))),
  haus: () => bild("0 0 100 100", weiss("M44 14Q50 8 56 14L88 44Q93 50 85 51H80V82Q80 88 74 88H60V64H40V88H26Q20 88 20 82V51H15Q7 50 12 44Z")),
  weiter: () => bild("0 0 100 100", weiss("M48 18Q48 8 56 15L88 45Q93 50 88 55L56 85Q48 92 48 82V66H18Q12 66 12 60V40Q12 34 18 34H48Z")),
  vorlauf: () => bild("0 0 100 100", weiss("M10 22Q10 12 19 18L46 41V22Q46 12 55 18L90 45Q95 50 90 55L55 82Q46 88 46 78V59L19 82Q10 88 10 78Z")),
  neustart: () => bild("0 0 100 100", `<path d="M30 34A29 29 0 1 1 23 62" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round"/>` + weiss("M14 12Q14 7 19 10L44 30Q48 34 43 36L18 47Q13 49 13 43Z")),
  karte: () => bild("0 0 100 100", weiss("M10 24Q10 20 14 18L34 11V74L15 82Q10 84 10 79ZM40 11L61 19V84L40 76ZM67 19L86 12Q91 10 91 15V70Q91 74 87 76L67 84Z")),
  zahlen: () => bild("0 0 100 100", weiss("M14 58Q14 54 18 54H28Q32 54 32 58V84Q32 88 28 88H18Q14 88 14 84ZM41 36Q41 32 45 32H55Q59 32 59 36V84Q59 88 55 88H45Q41 88 41 84ZM68 16Q68 12 72 12H82Q86 12 86 16V84Q86 88 82 88H72Q68 88 68 84Z")),
  buch: () => bild("0 0 100 100", weiss("M46 24V84Q30 74 14 77Q9 78 9 72V24Q9 19 14 18Q32 15 46 24ZM54 24Q68 15 86 18Q91 19 91 24V72Q91 78 86 77Q70 74 54 84Z")),
  flagge: () => bild("0 0 100 100", weiss("M20 12Q20 8 24 8T28 12V16H80Q86 16 82 22L72 37L82 52Q86 58 80 58H28V88Q28 92 24 92T20 88Z")),
  zahnrad: () => bild("0 0 100 100", `<path fill-rule="evenodd" d="${zahnkranz(50, 50, 42, 32, 8)}M50 36A14 14 0 1 0 50 64A14 14 0 1 0 50 36Z" fill="#fff"/>`),
  tuer: () => bild("0 0 100 100", weiss("M16 14Q16 10 20 10H52Q56 10 56 14V30H48V18H24V82H48V70H56V86Q56 90 52 90H20Q16 90 16 86ZM64 32Q64 26 69 30L89 47Q92 50 89 53L69 70Q64 74 64 68V58H38Q34 58 34 54V46Q34 42 38 42H64Z")),
  wiederholen: () => bild("0 0 100 100", weiss("M90 22Q90 12 81 18L54 41V22Q54 12 45 18L10 45Q5 50 10 55L45 82Q54 88 54 78V59L81 82Q90 88 90 78Z")),
  musik: () => bild("0 0 100 100", weiss("M36 22Q36 16 42 15L80 8Q86 7 86 13V66A13 11 0 1 1 74 56V32L48 37V76A13 11 0 1 1 36 66Z")),
  laut: () => bild("0 0 100 100", weiss("M10 38Q10 34 14 34H28L48 17Q54 13 54 20V80Q54 87 48 83L28 66H14Q10 66 10 62Z") + `<path d="M65 37Q74 50 65 63M78 25Q95 50 78 75" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`),
  treffer: () => bild("0 0 100 100", `<circle cx="46" cy="54" r="34" fill="none" stroke="#fff" stroke-width="9"/><circle cx="46" cy="54" r="16" fill="none" stroke="#fff" stroke-width="8"/><path d="M46 54L74 26" stroke="#fff" stroke-width="8" stroke-linecap="round"/>` + weiss("M68 18L82 6L84 16L94 18L82 32L70 30Z")),
  freunde: () => bild("0 0 100 100", weiss("M22 34A17 19 0 0 1 56 34A17 19 0 0 1 22 34ZM8 86C8 64 22 57 39 57S66 64 68 80Q68 88 62 88H14Q8 88 8 86Z") + `<path d="M78 34V62M64 48H92" stroke="#fff" stroke-width="10" stroke-linecap="round"/>`),
  /** Taschenuhr für die Restzeit der Tagesaufgabe. */
  uhr: () => bild("0 0 100 100", guss("M42 4H58Q64 4 64 10V20H36V10Q36 4 42 4Z", "#FFE66A", "#F2A00E", { k: 5, s: 2, h: 2 }) + guss(kreis(50, 56, 39), "#FFE66A", "#F2A00E", { k: 5.5, s: 4, h: 3 }) + `<circle cx="50" cy="56" r="27" fill="#fff" stroke="${KONTUR}" stroke-width="5"/><path d="M50 38V57L63 63" fill="none" stroke="#2F6FD0" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`),
  anfrage: () => bild("0 0 100 100", SPRECHBLASE + PERSON("#1295DA")),
  anfrageaus: () => bild("0 0 100 100", `<g opacity=".55">${SPRECHBLASE}${PERSON("#1295DA")}</g>` + STRICH),
  online: () => bild("0 0 100 100", g("translate(-6 0)", weiss(PERSONFORM)) + `<circle cx="80" cy="76" r="17" fill="#0B4A78"/><circle cx="80" cy="76" r="12" fill="#6BFF4A"/>`),
  onlineaus: () => bild("0 0 100 100", `<g opacity=".55">${g("translate(-6 0)", weiss(PERSONFORM))}</g><circle cx="80" cy="76" r="17" fill="#fff"/><circle cx="80" cy="76" r="12" fill="#1C2A3E"/>` + STRICH),
  plus: () => bild("0 0 100 100", weiss("M42 18H58Q62 18 62 22V38H78Q82 38 82 42V58Q82 62 78 62H62V78Q62 82 58 82H42Q38 82 38 78V62H22Q18 62 18 58V42Q18 38 22 38H38V22Q38 18 42 18Z")),
  minus: () => bild("0 0 100 100", weiss("M24 38H76Q82 38 82 44V56Q82 62 76 62H24Q18 62 18 56V44Q18 38 24 38Z")),
  haken: () => bild("0 0 100 100", `<path d="M20 54L42 76L82 28" fill="none" stroke="#fff" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>`),
  info: () => bild("0 0 100 100", weiss("M50 10A12 12 0 1 1 49.900 10ZM36 42H58Q62 42 62 46V76H68Q72 76 72 80V86Q72 90 68 90H34Q30 90 30 86V80Q30 76 34 76H40V56H36Q32 56 32 52V46Q32 42 36 42Z")),
  auge: () => bild("0 0 100 100", `<path fill-rule="evenodd" d="M6 50Q50 4 94 50Q50 96 6 50ZM50 31A19 19 0 1 0 50 69A19 19 0 1 0 50 31Z" fill="#fff"/><circle cx="50" cy="50" r="9" fill="#fff"/>`),
  augezu: () => bild("0 0 100 100", `<path d="M8 40Q50 84 92 40" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/><path d="M22 56L12 70M50 64V82M78 56L88 70" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`),
  teilen: () => bild("0 0 100 100", weiss("M43 26L32 37Q26 42 22 36T24 28L45 8Q50 3 55 8L76 28Q82 32 78 36T68 37L57 26V62Q57 68 50 68T43 62Z") + `<path d="M24 50H20Q14 50 14 56V84Q14 91 21 91H79Q86 91 86 84V56Q86 50 80 50H76" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/>`),
  neuladen: () => bild("0 0 100 100", `<path d="M20 44A31 31 0 0 1 74 28M80 56A31 31 0 0 1 26 72" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/>` + weiss("M86 10V38Q86 42 82 42H56Q50 42 54 37L78 10Q86 3 86 10ZM14 90V62Q14 58 18 58H44Q50 58 46 63L22 90Q14 97 14 90Z")),
  einladen: () => bild("0 0 100 100", weiss("M8 30Q8 22 16 22H84Q92 22 92 30V32L54 58Q50 61 46 58L8 32ZM8 42L42 65Q50 70 58 65L92 42V74Q92 82 84 82H16Q8 82 8 74Z")),
  /** Großer gelber Blätterpfeil, zeigt nach rechts. */
  blaettern: () => bild("0 0 80 110", `<path d="M14 14Q12 2 24 8L70 48Q78 55 70 62L24 102Q12 108 14 96Z" fill="#fff" stroke="#2C1407" stroke-width="13" opacity=".35" transform="translate(0 3)"/>` + `<path d="M14 14Q12 2 24 8L70 48Q78 55 70 62L24 102Q12 108 14 96Z" fill="#fff" stroke="#fff" stroke-width="11"/>` + guss("M14 14Q12 2 24 8L70 48Q78 55 70 62L24 102Q12 108 14 96Z", "#FFD738", "#F78A0A", { k: 0, s: 5, h: 5 })),
} as const;
