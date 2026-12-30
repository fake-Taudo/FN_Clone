// Bedienelemente des Homescreens: Knöpfe im Holzring, Sternabzeichen, Briefumschlag, Goldpodeste, Bildrahmen.
// Raster je Knopf 200 × 200 um (100, 100); Köpfe und Gegenstände ragen über den Ring hinaus.
import { glied, kreis, platte, zahnkranz } from "../stil";
import { faust, handOffen, kopf, stirnband } from "../figuren/bau";
import { affenKopf } from "../affen";
import { bild, eck, ei, kurve, m, oval, strich, v } from "./mal";

const K = "#33180A", BLAU = "#3FB6F2,#2B9BE4@.5,#1C7CCB";
const RINGFORM = "100,5 137,12 166,33 187,63 194,100 188,137 167,167 137,187 100,194 62,187 33,167 13,137 6,100 13,63 34,33 63,13";
const INNENFORM = "100,24 130,30 154,46 170,70 176,100 170,130 154,154 130,170 100,176 70,170 46,154 30,130 24,100 30,70 46,46 70,30";
const RING = kurve(RINGFORM), INNEN = kurve(INNENFORM);
const BOX = "-34 -36 268 268";

type RingArt = "holz" | "leuchtet" | "blau";
/** Holzring (oben hell, unten golden angeleuchtet) mit farbiger Scheibe. */
function ring(farbe: string, art: RingArt = "holz"): string {
  const holz = art === "blau" ? "#5FA8F0,#3E86DC@.5,#2A62B4" : art === "leuchtet" ? "#D9B98C,#B08556@.5,#7E5230" : "#CDAE84,#B4966A@.4,#A98544@.68,#D09A30";
  return (art === "holz" ? `<path d="${RING}" fill="#1D0E05" opacity=".25" transform="translate(0 7)"/>` : `<path d="${RING}" fill="none" stroke="#FFF36A" stroke-width="30" opacity=".22"/><path d="${RING}" fill="none" stroke="#FFF36A" stroke-width="20" opacity=".4"/><path d="${RING}" fill="none" stroke="#FFFBE4" stroke-width="13"/>`)
    + m(RING, holz, { k: 4, kontur: art === "blau" ? "#17305F" : "#4A2C12", licht: [art === "blau" ? "#A9D4FF" : "#EBD3AC", -1, 5], innen: strich("M20 66Q56 12 112 16M14 120Q30 176 92 186M186 128Q174 166 138 184", 3, art === "blau" ? "#2A5CA8" : "#8A6A40", 0.6) })
    + m(INNEN, farbe, { k: 4, kontur: art === "blau" ? "#17305F" : "#4A2C12", schatten: ["#0F4F8E", 0, 9] });
}
/** Ring vorn: deckt unten ab, was in der Scheibe steht. */
const vorn = (art: RingArt = "holz") => { const holz = art === "blau" ? "#3E86DC,#2A62B4" : art === "leuchtet" ? "#A47A4C,#7E5230" : "#A98544,#D09A30"; return m("M24 100L28 130L45 156L70 172L100 176L130 172L154 156L171 130L176 100L195 100L188 138L168 170L136 190L100 195L62 190L32 170L11 138L5 100Z", holz) + strich("M24 104C28 150 62 176 100 176C140 176 172 150 176 104", 4, art === "blau" ? "#17305F" : "#4A2C12") + strich("M5 104C10 160 52 195 100 195C150 195 190 158 195 104", 4, art === "blau" ? "#17305F" : "#4A2C12"); };
let nr = 0;
/** Inhalt, der unten in der Scheibe verschwindet und oben herausragt. */
const steckt = (s: string): string => { const id = "hk" + nr++; return `<clipPath id="${id}"><path d="M-60-60H260V104H176C174 146 140 176 100 176C60 176 26 146 24 104H-60Z"/></clipPath><g clip-path="url(#${id})">${s}</g>`; };
const knopf = (farbe: string, s: string, o: { art?: RingArt; frei?: string; ganz?: boolean } = {}): string => bild(BOX, ring(farbe, o.art) + (o.ganz ? s : steckt(s) + vorn(o.art)) + (o.frei ?? ""));

const tafel = (d: string, x: number, y: number) => m(d, "#8FB4DA,#5F88B8@.5,#3E6494", { r: "sr", k: 5, kontur: "#1C2A44", licht: ["#C7DDF2", 2, 3] }) + `<path d="M${x} ${y - 8}L${x + 9} ${y}L${x} ${y + 8}L${x + 2} ${y}Z" fill="#17223A"/>`;

// ---------- Untere Reihe ----------

/** Wurfpfeil-Affe zeigt nach links. */
const affen = () => { const b = stirnband("#6CBF2E"); return knopf(BLAU, v("translate(100 0)", m(kurve("-34,150 -20,138 24,138 44,156 60,200 -50,200"), "#A65A2C,#7B3C1A", { k: 5, kontur: K }) + oval(2, 176, 24, 24, "#D88A42")), {
  frei: v("translate(72 156) rotate(16)", glied("M10 4C-14 0 -34 -8 -56 -18", "#8D4D24", 15)) + v("translate(8 134) scale(-.86 .86) rotate(-14)", handOffen(0, 0)) + v("translate(108 92) scale(-.86 .86) rotate(-4)", kopf({ miene: "keck", hinten: b.hinten, haube: b.vorn })) }); };
const helden = (id = "H01") => knopf(BLAU, "", { frei: v("translate(100 100) scale(.9)", affenKopf(id)) });

/** Schwarze Runenscheibe mit blauem Kristall. */
const bosse = () => {
  const pt = (r: number, a: number) => [100 + Math.cos(a) * r, 98 + Math.sin(a) * r].map((n) => n.toFixed(1)).join(" "), S = Math.PI / 4, runen = ["", "M0-13A13 13 0 1 1-.1-13", "M-12-12L10 12M12-12L-10 12", "M-4-12Q-14 0-4 12M-4-12Q8-8 6 0Q8 8-4 12M14-12L18-17M18 0H24M14 12L18 17", "", "M-8-12L8-10L-6 0L10 3L-6 14", "M-14-12V12M-5-12V12M4 12V-12L14 8", "M-11-11L11 11M11-11L-11 11"];
  let felder = "";
  for (let i = 0; i < 8; i++) {
    const a = i * S - Math.PI / 2, g = 0.035, d = `M${pt(37, a - S / 2 + g * 2)}L${pt(83, a - S / 2 + g)}L${pt(86, a)}L${pt(83, a + S / 2 - g)}L${pt(37, a + S / 2 - g * 2)}Z`;
    const [x, y] = pt(61, a).split(" "), rune = i === 0 ? `<circle cx="-9" cy="-7" r="4.500"/><circle cx="9" cy="-7" r="4.500"/><circle cx="0" cy="9" r="4.500"/>` : i === 4 ? "" : i === 1 ? `<circle r="4"/>` : "";
    felder += m(d, "#5A5D74,#3A3C50@.5,#232433", { k: 4.5, kontur: "#0C0D16", licht: ["#7C8098", 0, 3], schatten: ["#191A26", 3, -3] }) + v(`translate(${x} ${y})`, i === 4 ? `<path d="M-14-10C-14-18 14-18 14-10C16 4 10 10 7 16H-7C-10 10-16 4-14-10ZM-9-7a4 4 0 1 0 .1 0M9-7a4 4 0 1 0 .1 0M-3 6H3" fill="none" stroke="#54586E" stroke-width="3.500"/>` : `<g opacity=".45">${strich(runen[i], 11, "#1E8FE0")}</g>` + strich(runen[i], 4.5, "#5FD6FF") + `<g fill="#5FD6FF">${rune}</g>`);
  }
  const acht = (r: number) => eck(Array.from({ length: 8 }, (_, i) => pt(r, i * S + S / 2).replace(" ", ",")).join(" "));
  return bild(BOX, ring("#20222F") + `<circle cx="100" cy="98" r="86" fill="#0C0D16"/>` + felder + m(acht(37), "#6FC9FF,#2E95EE@.5,#1A62C2", { k: 5, kontur: "#0C0D16", licht: ["#B4E6FF", 0, 3], innen: strich(acht(28), 3, "#1A5FB8", 0.8) + strich(acht(20), 3, "#8AD8FF", 0.8) + strich(acht(11), 3, "#1A5FB8", 0.9) + `<circle cx="100" cy="98" r="4" fill="#D9F5FF"/>` }));
};
const spielen = () => bild(BOX, ring("#A6E83C,#5FCB26@.45,#2F9E16") + `<path d="M100 32C62 32 34 62 34 98C62 78 138 78 166 98C166 62 138 32 100 32Z" fill="#fff" opacity=".2"/>` + `<path d="M76 56Q76 44 88 50L146 90Q156 98 146 107L88 147Q76 154 76 141Z" fill="#1C5C0C" opacity=".45" transform="translate(0 6)"/>` + m("M76 56Q76 44 88 50L146 90Q156 98 146 107L88 147Q76 154 76 141Z", "#FFFFFF,#FFFFFF@.6,#E4F2DC"));
/** Zwei Affen mit Spieltafeln. */
const zusammen = () => knopf(BLAU, v("translate(140 0)", m(kurve("-30,140 0,128 36,140 48,200 -40,200"), "#A65A2C,#7B3C1A", { k: 5, kontur: K })), {
  frei: v("translate(134 74) scale(-.72 .72) rotate(-6)", kopf({ miene: "wach", schopf: false })) + m(kurve("116,140 150,128 176,138 172,166 148,176 122,170"), "#8D4D24,#7B3C1A", { k: 5, kontur: K })
    + m(kurve("24,150 60,136 96,144 108,178 66,194 26,180"), "#E8412A,#B8241A", { k: 5, kontur: K }) + v("translate(54 98) scale(.74) rotate(5)", kopf({ miene: "froh" }))
    + tafel("M108 116L156 124L150 164L104 154Z", 128, 140) + tafel("M66 156L108 142L118 178L76 190Z", 88, 166) + faust(160, 150, 80, undefined, 0.8) + faust(112, 172, 70, undefined, 0.75) + faust(66, 182, 100, undefined, 0.75) });
/** Gelbes Sechseck mit Blitz. */
const kraefte = () => bild(BOX, ring(BLAU) + m("M58 30L144 34Q150 35 153 40L184 104Q186 109 183 114L138 172Q134 177 128 176L46 164Q40 163 38 157L18 86Q16 80 20 75L50 34Q53 30 58 30Z", "#FFE85A,#FFD02C@.45,#F5A414", { r: "sr", k: 5, kontur: "#B06A08", licht: ["#FFF9B8", -2, 6], schatten: ["#E08A0E", 5, -6] })
  + `<path d="M90 52L132 52L114 86L136 90L78 156L92 108L66 104Z" fill="#C87808" opacity=".6" transform="translate(2 6)"/>` + m("M90 52L132 52L114 86L136 90L78 156L92 108L66 104Z", "#FFFFFF,#FFFDE8", { k: 3, kontur: "#FFF3B0" }) + strich("M140 44L156 66", 7, "#FFFBD0", 0.9));

/** Goldene Affenmaske auf einem Kreuz. */
const maske = (f = "#FFE56A,#F9BE2C@.6,#DB9014") => m("M-9-50Q0-58 9-50L12-26L46-12Q52-8 46 4L24 10L12 26L14 48Q0 58-14 48L-12 26L-24 10L-46 4Q-52-8-46-12L-12-26Z", f, { k: 4, kontur: "#9A5D08" }) + m(kurve("0,-32 20,-28 29,-8 24,12 12,24 -12,24 -24,12 -29,-8 -20,-28"), f, { k: 4, kontur: "#9A5D08", licht: ["#FFF6B8", -1, 4] })
  + oval(-11, -6, 7, 9, "#FFFFFF") + oval(12, -6, 7, 9, "#FFFFFF") + strich("M-8 14Q0 18 9 13", 4, "#9A5D08");
/** Violettes Buch, links ein grüner Edelstein. */
const wissen = () => bild(BOX, ring(BLAU) + v("rotate(-11 100 98)", m("M64 176L156 166Q164 164 163 154L156 30L142 26L60 160Z", "#FFF7E2,#F3DFB4@.6,#D9BC84", { r: "r", k: 5, kontur: K, innen: strich("M150 32L156 158M146 34L151 160M70 170L154 160", 2.5, "#CDAE78") }) + m("M146 20L162 18Q168 18 168 24L176 156Q176 164 168 165L150 168L148 160L160 158L152 28Z", "#8A4FD8,#5E2BAA", { k: 5, kontur: K })
  + m("M40 40Q38 28 50 26L138 16Q148 15 149 26L156 144Q157 156 146 158L60 170Q48 172 47 160Z", "#A96BF0,#7E42CE@.5,#5A2AA2", { r: "sr", k: 5.5, kontur: K, licht: ["#D3A8FF", 2, 5], innen: strich("M58 30L64 168", 5, "#4A1F8C") + `<path d="M36 40H56V52H36ZM42 140H64V152H42Z" fill="#F9BE2C" stroke="#8A5206" stroke-width="3"/>` + strich("M70 36L138 28L144 148", 3, "#C79AF8", 0.6) }) + v("translate(105 92) scale(1.02)", maske()))
  + m("M-2 76L24 102L-2 128L-28 102Z", "#E5C06A,#B4822C", { k: 4, kontur: K }) + m("M-2 86L14 102L-2 118L-18 102Z", "#9BF03E,#4FC01C@.6,#2C8A12", { r: "sr", k: 3, kontur: "#1E5208", licht: ["#DFFFA8", 1, 4] }));

// ---------- Linke Leiste ----------

const zahnrad = () => bild(BOX, ring(BLAU) + `<path d="${zahnkranz(100, 98, 92, 68, 8, 0.2)}" fill="#0F4F8E" opacity=".35" transform="translate(4 8)"/>` + m(zahnkranz(96, 98, 90, 67, 8, 0.2), "#8FB0C4,#5F8AA6") + m(zahnkranz(101, 95, 89, 67, 8, 0.2), "#FFFFFF,#E3F1F8@.45,#B9D3E0", { k: 5, kontur: "#23405A", licht: ["#FFFFFF", -2, 5], schatten: ["#9CBCCD", 4, -5] })
  + m(kreis(100, 95, 25), "#7FA6BC,#5D8BA6", { k: 5, kontur: "#23405A" }) + m(eck("92,82 108,84 114,98 102,110 90,104"), "#5FD8F2,#2AA6D8", { k: 4, kontur: "#23405A" }));
const steuer = () => bild(BOX, ring(BLAU) + v("rotate(-9 100 100)", m("M44 44Q60 36 76 44H124Q140 36 158 46Q172 54 180 84Q192 128 184 148Q176 162 160 152Q144 140 132 122H68Q58 144 42 156Q24 164 18 146Q12 124 24 82Q32 52 44 44Z", "#FFD24A,#F5AE22@.45,#C97A10", { k: 5.5, kontur: K, licht: ["#FFF0A0", 0, 6], schatten: ["#A9610A", 3, -7], innen: `<path d="M76 40L132 122H200V40Z" fill="#B0690C" opacity=".22"/>` })
  + m(kreis(60, 84, 19), "#6E3F0C,#8E5814", { k: 3, kontur: "#4A2806" }) + m("M55 70H65V79H74V89H65V98H55V89H46V79H55Z", "#FFFFFF,#D9DDE4", { k: 2.5, kontur: "#4A2806" }) + ([[142, 68], [158, 84], [142, 100], [126, 84]] as const).map(([x, y]) => oval(x, y + 2, 9, 9, "#6E3F0C") + m(kreis(x, y, 7.5), "#FFFFFF,#C9CEDA")).join("")));
/** Registrierkasse mit Schild „LADEN“ (gemalte Buchstaben: Bilder kennen die Schrift der Seite nicht). */
const kasse = () => bild(BOX, ring(BLAU) + v("rotate(-10 100 100)", m("M44 26H74V66H44Z", "#FFFFFF,#E7E0D0", { k: 4, kontur: K }) + strich("M52 54L59 34L66 54M55 47H63", 4.5, "#2C8A12")
  + m("M24 66L60 54L66 176L36 180Q24 178 24 168Z", "#B02A1C,#7E1710", { k: 5.5, kontur: K }) + m("M58 56L160 56Q168 56 170 66L182 164Q183 176 172 177L64 178Z", "#F2593E,#DE3A28@.5,#A8211A", { k: 5.5, kontur: K, licht: ["#FF9A7E", 0, 5], innen: `<path d="M56 142H190V182H56Z" fill="#8E1812" opacity=".45"/>` + strich("M58 142L182 140", 4, "#6E100C") + oval(122, 160, 16, 5, "#F9BE2C") })
  + m("M68 42H164L166 78H72Z", "#FFFDF0,#EFE4C4", { k: 5, kontur: K }) + v("translate(77 50)", strich("M0 0V20H9M16 20L23 0L30 20M19 14H27M37 0V20H40Q49 19 49 10Q49 1 40 0ZM66 0H56V20H66M56 10H64M73 20V0L84 20V0", 6, "#2C1407"))
  + [0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => m(ei(84 + c * 24 + r * 2, 94 + r * 17, 9, 6.5, 0), "#FFE56A,#F2A91E", { k: 2.5, kontur: "#7E1710" })).join("")).slice(0, 2 + 1).join("")));
const pokal = () => bild(BOX, ring(BLAU) + m("M-8 34L30 26L36 66L-2 74L10 52Z", "#5E35B0,#3E1C86", { k: 5, kontur: K }) + m("M150 46L196 52L186 96L150 108Z", "#4A2596,#2E1266", { k: 5, kontur: K })
  + v("rotate(-9 100 90)", strich("M52 58C16 50 16 104 60 104M148 58C184 50 184 104 140 104", 27, K) + strich("M52 58C16 50 16 104 60 104M148 58C184 50 184 104 140 104", 16, "#F5B428") + strich("M50 54C22 50 20 80 32 92M150 54C178 50 180 78 170 92", 5, "#FFF0A0")
    + m("M78 134H122L132 160H68Z", "#F9BE2C,#C97A10", { k: 5, kontur: K }) + m("M44 30Q100 14 156 30Q158 116 118 138H82Q42 116 44 30Z", "#FFE56A,#FBC02E@.45,#D98A12", { r: "sr", k: 5.5, kontur: K, licht: ["#FFFBD0", 3, 5], schatten: ["#C27008", 6, -4] }) + m(ei(100, 32, 54, 12, 0), "#C97A10,#F2A91E", { k: 4.5, kontur: K })
    + m(stern5(100, 86, 24, 12), "#FFF3A0,#FFD23A", { k: 4.5, kontur: "#9A4A08" }))
  + m("M-10 132Q100 176 196 164L188 184L198 204Q96 216 -6 174L4 156Z", "#8E4BE0,#6A2EC0@.5,#47189A", { k: 5, kontur: K, innen: strich("M-4 142Q100 184 190 172", 4, "#E9C24A") + strich("M0 168Q96 206 192 197", 4, "#E9C24A") }));
function stern5(x: number, y: number, r: number, r2: number): string {
  let d = ""; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r2 : r; d += `${i ? "L" : "M"}${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }
  return d + "Z";
}

// ---------- Rechte Leiste ----------

/** Drei Freunde. */
const freunde = () => bild(BOX, ring("#8FD0FF,#4F9CEC@.5,#2E6CC8", "blau") + v("translate(120 40) scale(.5)", kopf({ miene: "froh", schopf: false })) + m(kurve("30,150 56,138 82,146 92,184 60,190 34,182"), "#8E4BE0,#5E2BB0", { k: 5, kontur: K }) + v("translate(56 104) scale(.6) rotate(-6)", kopf({ miene: "froh" }))
  + m(kurve("112,164 140,156 168,162 170,186 136,194 108,188"), "#F0862E,#C95F14", { k: 5, kontur: K }) + v("translate(142 122) scale(-.6 .6) rotate(-6)", kopf({ miene: "wach" })) + faust(64, 178, 40, undefined, 0.7) + faust(128, 184, 20, undefined, 0.6));
/** Helm mit Lorbeerkranz. */
const lorbeer = () => { const zweig = Array.from({ length: 9 }, (_, i) => { const a = (128 + i * 14.5) * (Math.PI / 180), x = 100 + Math.cos(a) * 80, y = 100 + Math.sin(a) * 82, w = (a * 180) / Math.PI + 90; return [w - 34, w + 34].map((d) => m(ei(x + Math.cos((d * Math.PI) / 180) * 9, y + Math.sin((d * Math.PI) / 180) * 9, 13, 6, d), "#FFE07A,#E9A42A", { k: 3, kontur: "#7A4408" })).join(""); }).join("");
  return bild(BOX, ring(BLAU, "leuchtet") + zweig + v("translate(200 0) scale(-1 1)", zweig) + v("translate(100 0)", m(kurve("-26,158 0,150 30,158 40,186 -36,186"), "#8D4D24,#6A3416", { k: 5, kontur: K })) + v("translate(102 104) scale(.56)", kopf({ miene: "grimmig", schopf: false, ohren: false, hinten: m("M-34-96C-50-150 40-172 92-126C112-108 110-70 96-40L70-84Z", "#F2603A,#D23A22@.6,#8E1E14", { k: 9, kontur: K, innen: strich("M-10-104L-2-150M24-100L38-150M54-88L76-130M74-70L104-94", 6, "#8E1E14") }),
    haube: m("M-6-92C60-98 104-54 102 8C102 46 92 78 74 92L52 84C58 62 64 40 62 12L30-8C10-20-12-20-34-8L-60 10C-62 44-56 66-44 88L-66 96C-94 74-104 42-104 6C-104-54-64-90-6-92Z", "#FFD66A,#EBA534@.5,#B86E16", { r: "sr", k: 9, kontur: K, licht: ["#FFF0B4", -3, 7] }) }))); };
/** Goldenes Totem mit Flügeln. */
const totem = () => { const G = "#FFEF8A,#FBC52E@.45,#D98A12", o = { k: 4.5, kontur: "#6B3A06" }; return bild(BOX, ring(BLAU, "leuchtet") + [1, -1].map((n) => v(`translate(100 0) scale(${n} 1)`, m("M14 84L78 82Q92 84 90 98Q86 116 66 118L14 116Z", G, { ...o, innen: strich("M34 84V116M52 84L50 116M70 84L66 116M14 100H88", 3, "#B4700C") }))).join("")
  + m("M74 160H126L134 190H66Z", G, { ...o, innen: strich("M100 172V190M82 176H92M108 176H118", 4, "#8A4E08") }) + m("M68 126H132L126 162H74Z", G, { ...o, innen: strich("M82 138L94 142M118 138L106 142M84 152Q100 158 116 152", 4, "#8A4E08") }) + m("M64 76H136V128H64Z", G, { ...o, licht: ["#FFF9C8", 0, 4], innen: strich("M76 90L94 96M124 90L106 96", 6, "#8A2A12") + oval(84, 100, 5, 4, "#8A2A12") + oval(116, 100, 5, 4, "#8A2A12") }) + m("M100 98L112 112L100 126L88 112Z", "#F2603A,#B8241A", { k: 4, kontur: "#6B3A06" })
  + m("M46 62Q42 4 100 2Q158 4 154 62L134 60Q130 34 100 34Q70 34 66 60Z", G, { ...o, licht: ["#FFF9C8", 0, 5], innen: strich("M62 18L78 40M86 6L92 34M114 6L108 34M138 18L122 40", 4, "#B4700C") }) + m(kurve("66,52 100,40 134,52 134,72 122,82 78,82 66,72"), G, { ...o, innen: strich("M78 62Q86 68 94 62M106 62Q114 68 122 62M92 74H108", 4, "#8A4E08") }) + m("M100 24L108 34L100 46L92 34Z", "#7FF2DC,#22B4A0", { k: 3, kontur: "#0E5A50" })); };
/** Polizei-Affe mit Eintrittskarte. */
const schnell = () => bild(BOX, ring("#FFD23A,#F5A81E", "blau") + steckt(v("translate(92 0)", m(kurve("-34,164 0,150 34,164 44,200 -44,200"), "#A65A2C,#7B3C1A", { k: 5, kontur: K }))) + v("translate(92 112) scale(.68)", kopf({ miene: "froh", schopf: false, vorn: m("M-96-30C-104-78-70-112-4-112C64-112 100-78 92-30Q0-62-96-30Z", "#5C9BF0,#2F6ED0@.5,#1C4796", { k: 9, kontur: "#17223A", licht: ["#A9CCFF", 0, 8] }) + m("M-104-26Q0-74 100-28Q112-8 92-6Q0-44-92-2Q-114-6-104-26Z", "#2A5AB4,#17357A", { k: 9, kontur: "#17223A" }) + m("M-20-98L0-104L20-98V-74Q16-60 0-54Q-16-60-20-74Z", "#FFF08A,#F2B32A", { k: 6, kontur: "#7A4408" }) }))
  + glied("M140 158C168 146 172 118 162 88", "#8D4D24", 17) + v("translate(158 34) rotate(-12)", strich("M-50-24H50V24H-50Z", 12, "#FFFFFF") + m("M-50-24H50V-8A8 8 0 0 0 50 8V24H-50V8A8 8 0 0 0-50-8Z", "#FFDF7A,#E9A42A", { k: 4.5, kontur: "#6B3A06", innen: strich("M-38-15H38V15H-38Z", 3, "#A8650E") }) + m(kurve("-14,-10 0,-14 14,-10 16,4 0,13 -16,4"), "#B8701A,#8A4E08")) + faust(162, 72, -70, undefined, 0.85));

/** Uhr auf gelbem Band: Heute wartet ein Geschenk. */
export const uhrband = (): string => bild("0 0 150 90", m("M4 26L70 18V72L4 80L18 52Z", "#FFD23A,#F2A01C", { k: 4, kontur: "#C2560E" }) + m("M146 18L80 18V72L146 72L130 46Z", "#FFD23A,#F2A01C", { k: 4, kontur: "#C2560E" }) + m("M60 2L78 -1L82 14L62 17Z", "#FFE07A,#E09A1C", { k: 4, kontur: "#7A4408" }) + m(kreis(74, 48, 33), "#FFDF6A,#E79A1C", { k: 4.5, kontur: "#7A4408" }) + m(kreis(74, 48, 23), "#FFFFFF,#E4EAF2", { k: 3.5, kontur: "#7A4408" }) + strich("M74 48L62 38", 5, "#1C3F86") + strich("M74 48L86 42", 4.5, "#D8442E"));

export const HEIMKNOPF = { affen, helden: () => helden(), bosse, spielen, zusammen, kraefte, wissen, zahnrad, steuer, kasse, pokal, freunde, lorbeer, totem, schnell };
export type HeimKnopf = keyof typeof HEIMKNOPF;
/** Heldenknopf mit dem gewählten Helden. */
export const heldKnopfHeim = (id: string): string => helden(id);

// ---------- Rest ----------

/** Dunkelblauer Stern auf violetter Blüte, violette Mitte für das Level. */
export function sternabzeichen(): string {
  const bl = Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4 + 0.2, b = a + Math.PI / 8; return `${i ? "" : `M${(100 + Math.cos(a - Math.PI / 8) * 74).toFixed(1)} ${(104 + Math.sin(a - Math.PI / 8) * 74).toFixed(1)}`}Q${(100 + Math.cos(a) * 104).toFixed(1)} ${(104 + Math.sin(a) * 104).toFixed(1)} ${(100 + Math.cos(b) * 74).toFixed(1)} ${(104 + Math.sin(b) * 74).toFixed(1)}`; }).join("") + "Z";
  const p: string[] = [];
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * Math.PI * 2) / 5, b = a + Math.PI / 5, q = (r: number, w: number) => `${(100 + Math.cos(w) * r).toFixed(1)} ${(104 + Math.sin(w) * r).toFixed(1)}`; p.push(`${i ? "L" : "M"}${q(86, a - 0.12)}Q${q(101, a)} ${q(86, a + 0.12)}L${q(58, b - 0.12)}Q${q(54, b)} ${q(58, b + 0.12)}`); }
  return bild("0 0 200 204", `<path d="${bl}" fill="#1D0E05" opacity=".25" transform="translate(0 6)"/>` + m(bl, "#8E2BE8,#6A12C4@.5,#4A0A94", { k: 6, kontur: "#1C0A3A", licht: ["#C47BFF", 0, 5] }) + m(p.join("") + "Z", "#3E4A78,#28315A@.45,#2C4C9A", { k: 6, kontur: "#0C1028", licht: ["#8FA2E0", 3, 6], schatten: ["#1A2148", 5, -5] })
    + m(kreis(100, 106, 47), "#E23DF4,#B21FE4@.5,#8A12C8", { k: 6, kontur: "#0C1028", schatten: ["#6A0AA0", 0, 6] }) + strich("M64 134A46 46 0 0 0 136 134", 4, "#6FC9FF", 0.8) + strich("M30 74Q44 70 54 64", 7, "#FFFFFF", 0.85));
}
export const umschlag = (offen = false): string => bild("0 0 150 124", v("rotate(-4 75 62)", `<path d="M10 14H140V112H10Z" fill="#1D0E05" opacity=".25" transform="translate(0 5)"/>` + (offen ? m("M22 8H128V70H22Z", "#FFFFFF,#EEF3FA", { k: 4, kontur: "#7A4A14", innen: strich("M34 24H116M34 38H116M34 52H92", 5, "#8FA9C8") }) : "")
  + m("M14 12H136Q142 12 142 18V106Q142 112 136 112H14Q8 112 8 106V18Q8 12 14 12Z", "#FBEAC0,#F3D898@.6,#E2BC70", { k: 5, kontur: "#7A4A14", innen: strich("M8 42L58 76M142 42L92 76M12 108L56 72M138 108L94 72", 3.5, "#A8772E") }) + m("M12 14Q75 118 138 14Q75 8 12 14Z", "#FFF4D2,#F7E2AC", { k: 3.5, kontur: "#A8772E" })
  + m(kurve("75,42 88,46 96,56 96,70 88,80 75,84 62,80 54,70 54,56 62,46"), "#E0304A,#B8182E@.6,#8A0E22", { k: 4, kontur: "#5A0814", licht: ["#FF7A8A", -1, 4], innen: strich("M66 60Q75 52 84 60M66 68H84", 4, "#8A0E22") })));
/** Goldenes Podest unter den drei mittleren Knöpfen: zwei Hörner, dazwischen dunkle Stufen. */
export const podest = (): string => bild("0 0 260 150", m("M10 16L44 8L78 34H182L216 0L248 10L256 150H2Z", "#F2D27A,#D9A840@.35,#A8781E", { k: 4, kontur: "#6B4410", licht: ["#FFF0B4", 0, 6], innen: `<path d="M44 8L78 34H182L216 0L200 60Q130 88 62 60Z" fill="#8A5E16" opacity=".55"/>` + strich("M22 40L52 34L64 100H18M238 34L206 28L196 100H242", 4, "#8A5E16", 0.8) + strich("M26 45L48 41L58 96M234 39L210 34L201 96", 3, "#FFE8A0", 0.7) + `<path d="M78 60H182L196 150H64Z" fill="#7A5010" opacity=".4"/>` }));
/** Banknoten der Geldtafel. */
export const banknoten = (): string => { const schein = (t: string) => v(t, m(platte(-58, -34, 116, 68, 5), "#EAF2C4,#CBDDA0@.6,#A9C47C", { k: 5, kontur: "#1E3A16", innen: `<path d="${platte(-48, -24, 96, 48, 3)}" fill="none" stroke="#5E7F42" stroke-width="3"/>` + strich("M-54-14L-40-30M54-14L40-30M-54 14L-40 30M54 14L40 30", 4, "#5E7F42") + oval(0, 0, 22, 25, "#7E9E5C") + v("scale(.23)", kopf({ fell: "#7E9E5C", hell: "#DCE8B4", miene: "froh", schopf: false })) + oval(-36, 0, 8, 8, "#5E7F42") + oval(-36, 0, 4, 4, "#DCE8B4") + oval(36, 0, 8, 8, "#5E7F42") + oval(36, 0, 4, 4, "#DCE8B4") })); return bild("0 0 144 104", schein("translate(74 60) rotate(-2)") + schein("translate(70 48) rotate(-13)")); };
export const plus = (): string => bild("0 0 120 120", `<circle cx="60" cy="64" r="54" fill="#1D0E05" opacity=".3"/>` + m(kurve("60,5 90,11 112,34 115,62 106,92 80,112 52,113 22,98 6,70 9,38 28,14"), "#FFFFFF,#F2EEE2") + m(kurve("60,16 84,21 101,40 104,62 96,86 76,101 54,102 30,89 17,68 20,42 34,24"), "#FFD23A,#FBAE24@.5,#F28A14", { k: 3, kontur: "#C9650A", licht: ["#FFF0A0", 0, 5] }) + m("M51 34H69V51H86V69H69V86H51V69H34V51H51Z", "#FFFFFF,#FFF8E4"));
