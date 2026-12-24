// T09 Ballonverschrotter: Affe mit großem Saugtrichter. Ab Stufe 3: oben Xenotrichter, Warpring und Omniring, Mitte
// Schrottfresser, Rülpser mit Stahlzähnen und Schmelzofen, unten Raupenfahrzeug mit Schleifwalze.
import { zacken } from "../symboleUpgrades";
import { DUNKEL, GOLD, HAUBE, HELL, KONTUR_KALT, STAHL, dunkler, g, glanz, glied, heller, kalt, kreis, platte, schein, stirnbrille, stoss, strich, teil, zahnkranz, type Figur, type KopfOpt, type Stufen, type Teil } from "./bau";
import { affe, guertel, haende, panzer, schulter, weste, zielen, zweihand } from "./affe";

const FELLB = "#6E3B22";
/** Farben des Trichters je Ausbau: Blech, Rand, Schlund. */
export function trichterfarben(l: Stufen): { blech: string; rand: string; schlund: string; glut: string } {
  if (l.A >= 5) return { blech: "#F2F6FF", rand: "#7CFF6B", schlund: "#123A2A", glut: "#7CFF6B" };
  if (l.A >= 4) return { blech: "#3A3F6E", rand: "#C77BFF", schlund: "#24123E", glut: "#C77BFF" };
  if (l.A >= 3) return { blech: "#4F8F5E", rand: "#B6FF5A", schlund: "#16301A", glut: "#9BFF4A" };
  if (l.B >= 5) return { blech: "#4A3036", rand: "#FF7A2A", schlund: "#FF9A2E", glut: "#FF7A2A" };
  if (l.B >= 4) return { blech: "#5A6072", rand: "#FFC531", schlund: "#2A1A1E", glut: "#FF9A3C" };
  if (l.B >= 3) return { blech: "#9A4A34", rand: "#C5CFE2", schlund: "#3A1218", glut: "#FF5A3C" };
  if (l.C >= 5) return { blech: "#2B2F45", rand: "#FF3A3A", schlund: "#3A0E14", glut: "#FF3A3A" };
  if (l.C >= 4) return { blech: "#C2302C", rand: "#FFC531", schlund: "#3A1218", glut: "#C77BFF" };
  if (l.C >= 3) return { blech: "#D9A53C", rand: "#4A5268", schlund: "#2B2430", glut: "#5FD3FF" };
  return { blech: "#7C8CA8", rand: "#5B6480", schlund: "#22283A", glut: "#9BD0FF" };
}
/** Saugtrichter entlang +x: Motor bei (0,0), Öffnung bei x ≈ 92. */
export function trichter(l: Stufen): string {
  const f = trichterfarben(l), h = (l.B >= 1 ? 62 : 52) + (l.A >= 5 || l.B >= 5 ? 10 : l.B >= 4 || l.A >= 4 ? 6 : 0), rund = l.A >= 4, x = 74;
  const oeff = rund ? kreis(x + 8, 0, 20, h) : `M${x - 4}-${h}L${x + 26}-${h - 16}V${h - 16}L${x - 4} ${h}Z`;
  const zaehne = l.B >= 3 && !rund ? Array.from({ length: 5 }, (_, i) => { const y = -h + 18 + i * ((h * 2 - 36) / 4); return teil(`M${x + 1} ${y - 9}L${x + 25} ${y}L${x + 1} ${y + 9}Z`, l.B >= 5 ? "#FFE27A" : "#E4EAF5", { ...kalt, s: 3, h: 2, k: 4.5 }); }).join("") : "";
  return (l.C >= 2 && !rund ? teil(platte(-58, -44, 34, 34, 10), dunkler(f.blech, 0.15), { ...kalt, s: 5, h: 3 }) : "") + teil(`M-46-26H8C28-26 50-${h * 0.7} ${x}-${h}V${h}C50 ${h * 0.7} 28 26 8 26H-46C-58 18-58-18-46-26Z`, f.blech, { ...kalt, s: 13, h: 6, innen: strich(`M14-60V60`, 10, f.rand) + strich(`M34-${h}Q50-${h * 0.3} 50 0T34 ${h}`, 4, dunkler(f.blech, 0.35)) + (l.B === 4 ? `<path d="M-60 6L-30-34H-14L-44 40ZM-22 40L8-34H14L-10 40Z" fill="#FFC531"/>` : "") })
    + teil(oeff, f.schlund, { ...kalt, s: 0, h: 0, k: 7, innen: (l.B >= 5 ? `<ellipse cx="${x + 8}" cy="${h * 0.4}" rx="30" ry="${h * 0.6}" fill="#FFE27A"/>` : "") + (l.B < 5 && !rund ? strich(`M${x + 4}-${h}V${h}M${x + 14}-${h}V${h}M${x - 8}-${h * 0.36}L${x + 28}-${h * 0.26}M${x - 8} ${h * 0.36}L${x + 28} ${h * 0.26}`, 3.5, heller(f.schlund, 0.22)) : "") }) + strich(rund ? kreis(x + 8, 0, 20, h) : `M${x - 4}-${h}L${x + 26}-${h - 16}V${h - 16}L${x - 4} ${h}Z`, 5, f.rand) + zaehne
    + (rund ? [-0.8, -0.3, 0.3, 0.8].map((q) => teil(kreis(x + 8 - Math.sqrt(1 - q * q) * 20, q * h, 7), f.glut, { ...kalt, s: 2, h: 0, k: 4.5 })).join("") : "")
    + teil(kreis(-24, 0, l.C >= 2 ? 27 : 23), STAHL, { ...kalt, s: 7, h: 4 }) + teil(kreis(-24, 0, 11), f.glut, { ...kalt, s: 3, h: 0, k: 5, innen: glanz(-20, -4, 3.5, 2.5) });
}
/** Raupenfahrwerk mit Sitz, Boden bei y = 326. */
const fahrwerk = (st: number, f: ReturnType<typeof trichterfarben>): string => teil(platte(34, 262, 246, 30, 10), st >= 5 ? "#2B2F45" : st >= 4 ? "#A82A26" : "#C9912E", { ...kalt, s: 8, h: 4, innen: strich("M34 270H280", 6, f.rand) }) + teil("M46 282H268C290 282 296 296 292 308C288 322 276 326 262 326H52C38 326 26 322 22 308C18 296 24 282 46 282Z", DUNKEL, { ...kalt, s: 8, h: 4, innen: strich(Array.from({ length: 15 }, (_, i) => `M${20 + i * 19} 318V332M${20 + i * 19} 276V288`).join(""), 6, "#22283A") }) + [58, 104, 156, 208, 256].map((x, i) => teil(kreis(x, 304, i % 4 ? 13 : 17), STAHL, { ...kalt, s: 4, h: 3 }) + `<circle cx="${x}" cy="304" r="5" fill="${f.rand}"/>`).join("");
/** Schleifwalze, Mitte (0,0). */
export const walze = (r: number, farbe: string, glut?: string): string => (glut ? schein(0, 0, r * 1.7, glut, 0.5) : "") + teil(zacken(0, 0, r * 1.22, r * 0.94, 12), farbe, { ...kalt, s: r * 0.14, h: 4 }) + teil(kreis(0, 0, r * 0.72), "#C5CFE2", { ...kalt, s: 6, h: 4, innen: Array.from({ length: 6 }, (_, i) => `<path d="M0 0L${r * 0.2} ${-r}L${r * 0.62} ${-r * 0.7}Z" fill="#5B6480" transform="rotate(${i * 60})"/>`).join("") }) + teil(kreis(0, 0, r * 0.22), glut ?? GOLD, { ...kalt, s: 2, h: 2, k: 5 });

export function ballonverschrotter(l: Stufen): Figur {
  const { A, B, C } = l, w = A >= 3 ? 1 : B >= 3 ? 2 : C >= 3 ? 3 : 0, st = [0, A, B, C][w], f = trichterfarben(l);
  const anzug = w === 1 ? ["#3F7A4E", "#2B2F5A", "#DCE6F6"][st - 3] : w === 2 ? ["#6E3A2C", "#3F4658", "#3A2430"][st - 3] : w === 3 ? ["#8A6A2E", "#8E1F22", "#23273A"][st - 3] : undefined, hand = w ? (w === 1 ? ["#B6FF5A", "#C77BFF", "#7CFF6B"][st - 3] : DUNKEL) : HELL;
  const brille = A >= 1 && !w ? stirnbrille(A >= 2 ? "#9BFF4A" : "#7FD6F5", "#4A5268") : "";
  let kopf: KopfOpt = { fell: FELLB, miene: "keck", dreh: -4, vorn: brille };
  const visier = (glas: string, helmf: string): KopfOpt => ({ fell: FELLB, miene: "keck", dreh: -4, schopf: false, braue: null, augen: teil("M-68-34C-36-54 58-56 92-34C98-20 96 6 84 18C48 30-32 30-60 18C-72 4-74-18-68-34Z", glas, { ...kalt, s: 8, h: 4, innen: glanz(48, -28, 22, 6, 6, 0.8) + `<circle cx="-18" cy="-4" r="9" fill="#12201A" opacity=".55"/><circle cx="44" cy="-6" r="9" fill="#12201A" opacity=".55"/>` }), haube: teil(HAUBE, helmf, { ...kalt, s: 10, h: 5, innen: strich("M-64-50Q-6-96 68-46", 8, glas) }), vorn: teil(kreis(-94, 14, 17), STAHL, { ...kalt, s: 4, h: 3 }) + strich("M-94-2V-60", 8, KONTUR_KALT) + strich("M-94-2V-60", 3, STAHL) + teil(kreis(-94, -64, 8), glas, { ...kalt, s: 2, h: 0, k: 5 }) });
  if (w === 1) kopf = st === 3 ? { ...kopf, miene: "grimmig", vorn: stirnbrille("#9BFF4A", "#3F7A4E") } : { ...visier(f.glut, st >= 5 ? "#F2F6FF" : "#3A3F6E"), miene: st >= 5 ? "zaehne" : "keck" };
  const schweiss = (farbe: string, rand: string, glas: string) => teil("M-92-26C-88-92-48-116 4-116C60-116 98-86 102-28C104-4 98 14 88 22C40 34-32 34-74 24C-88 14-94-4-92-26Z", farbe, { ...kalt, s: 13, h: 6, innen: strich("M-94 10Q8 26 104 6", 6, dunkler(farbe, 0.4)) }) + teil(platte(-52, -34, 124, 40, 10), glas, { ...kalt, s: 6, h: 0, innen: glanz(40, -22, 20, 5, 4, 0.85) }) + strich("M-52-34H72V6H-52Z", 5, rand);
  if (w === 2) kopf = st === 3 ? { ...kopf, miene: "zaehne", vorn: stirnbrille("#FF9A3C", "#4A5268") } : { ...kopf, schopf: false, augen: "", braue: null, miene: "zaehne", vorn: schweiss(st >= 5 ? "#3A2430" : "#4A5268", st >= 5 ? "#FF7A2A" : "#FFC531", st >= 5 ? "#FFC531" : "#FF9A3C") + (st >= 5 ? [-1, 1].map((s) => g(`translate(${4 + s * 62} -100) rotate(${s * 26})`, teil("M-14 10L0-44L14 10Z", "#FF7A2A", { ...kalt, s: 5, h: 4 }))).join("") : "") };
  if (w === 3) kopf = { ...kopf, miene: st >= 4 ? "zaehne" : "froh", schopf: false, haube: teil(HAUBE, st >= 5 ? "#23273A" : st >= 4 ? "#C2302C" : "#8A5630", { s: 9, h: 5, innen: strich("M-64-50Q-6-96 68-46", 8, st >= 4 ? f.rand : "#D9A53C") }), vorn: stirnbrille(st >= 5 ? "#FF3A3A" : st >= 4 ? "#C77BFF" : "#7FD6F5", st >= 4 ? "#2B2F45" : "#4A5268", -58) };
  const tank = w === 2 && st >= 4 ? g("translate(84 208)", teil(platte(-34, -56, 66, 112, 18), st >= 5 ? "#4A3036" : "#5A6072", { ...kalt, s: 11, h: 5, innen: strich("M-38-24H38M-38 26H38", 7, f.rand) }) + teil(kreis(-2, 2, 17), st >= 5 ? "#FFE27A" : "#FF9A3C", { ...kalt, s: 4, h: 0, innen: glanz(4, -4, 5, 4) }) + teil(platte(-26, -86, 16, 36, 4), STAHL, { ...kalt, s: 4, h: 3 }) + teil(platte(6, -94, 16, 44, 4), STAHL, { ...kalt, s: 4, h: 3 }))
    : w === 1 && st >= 4 ? g("translate(84 214)", schein(0, 0, 60, f.glut, 0.5) + teil(platte(-28, -44, 56, 92, 20), st >= 5 ? "#F2F6FF" : "#3A3F6E", { ...kalt, s: 9, h: 5 }) + [-22, 2, 26].map((y) => strich(`M-20 ${y}H20`, 9, f.glut)).join("")) : g("translate(92 226)", teil("M-34-40C-46-10-44 34-22 44C2 50 22 40 26 20V-40Z", w === 2 ? "#6E3A2C" : w === 1 ? "#3F7A4E" : C >= 2 ? "#D9A765" : "#5B6480", { s: 10, h: 5, innen: strich("M-40-14H30M-40 12H30", 4, dunkler("#5B6480", 0.3)) }) + (C >= 1 && !w ? strich("M-26-40V-66", 9) + teil(kreis(-26, -70, 8), "#FF5A3C", { s: 2, h: 2, k: 5 }) : ""));
  const T = trichter(l), teile: Teil[] = [], fahr = w === 3, dy = fahr ? -34 : 0;
  const a = affe({ fell: FELLB, kopf, ky: 118, kk: st >= 5 && w === 2 ? 0.9 : 0.96, anzug, stiefel: w ? DUNKEL : undefined, schwanz: null, schwanzFell: FELLB, ruecken: tank, kleid: w ? (st >= 4 ? panzer(w === 1 ? (st >= 5 ? "#B8C6DE" : "#4A4F8E") : w === 2 ? "#59627F" : st >= 5 ? "#3A4058" : "#C2302C", f.glut) : weste(dunkler(anzug!, 0.2)) + guertel(DUNKEL, f.rand)) : strich("M108 204L204 276", 14, "#4A5268") + strich("M108 204L204 276", 5, "#8A96B0") });
  const rohr = { id: "rohr", an: "koerper", svg: glied(`M88 ${w === 2 && st >= 4 ? 262 : 250}C96 306 150 316 176 274`, w === 1 ? f.glut : "#5B6480", 13, kalt) };
  const waffe = zweihand(g(`translate(210 246) scale(${st >= 5 ? 1.06 : 1})`, T), haende({ farbe: anzug ?? FELLB, hx: 184, hy: 262, vx: 232, vy: 226, handschuh: hand }));
  const luft: Teil = { id: "luft", an: "waffe", um: [306, 246], svg: strich("M352 206Q326 222 316 236M362 246H322M352 286Q326 270 316 256", 6, w ? f.glut : "#EAF6FF", 0.95) };
  if (fahr) {
    teile.push({ id: "raupe", svg: fahrwerk(st, f) }, { id: "sitz", um: [156, 290], svg: teil("M58 268C44 210 52 178 74 172C92 172 96 200 100 232H196V268Z", st >= 5 ? "#3A4058" : st >= 4 ? "#8E1F22" : "#8A5630", { ...kalt, s: 9, h: 5 }) });
    for (const t of a) if (t.id !== "beine") teile.push(t);
    teile.push(rohr, ...waffe, luft);
    if (st >= 4) teile.push({ id: "walze", um: [292, 292], svg: strich("M236 282L292 292", 22, KONTUR_KALT) + strich("M236 282L292 292", 11, STAHL) + g("translate(292 292)", walze(st >= 5 ? 40 : 33, st >= 5 ? "#FF3A3A" : "#8B94A8", st >= 5 ? "#FF3A3A" : "#C77BFF")) });
    if (st >= 5) teile.push({ id: "platteR", an: "koerper", svg: schulter(114, 214, "#FF3A3A", -16) }, { id: "rad2", um: [48, 262], svg: g("translate(48 258)", teil(zahnkranz(0, 0, 30, 22, 9), "#FF3A3A", { ...kalt, s: 5, h: 4 }) + `<circle r="9" fill="#23273A"/>`) });
  } else {
    teile.push(...a, rohr, ...waffe, luft);
    if (B >= 2) teile.push({ id: "saege", an: "waffe", um: [226, 206], svg: g(`translate(228 ${w === 2 && st >= 4 ? 196 : 202})`, teil(zacken(0, 0, 25, 17, 11), w === 2 && st >= 5 ? "#FF9A2E" : "#C5CFE2", { ...kalt, s: 4, h: 3, k: 5 }) + `<circle r="6" fill="${KONTUR_KALT}"/>`) });
    if (st >= 5) teile.push({ id: "platteR", an: "koerper", svg: schulter(114, 214, w === 1 ? "#7CFF6B" : "#FF7A2A", -16) });
  }
  if (w === 1 && st >= 4) teile.push({ id: "ring", an: "waffe", um: [292, 246], svg: `<ellipse cx="300" cy="246" rx="${st >= 5 ? 30 : 25}" ry="${st >= 5 ? 88 : 76}" fill="none" stroke="${f.glut}" stroke-width="7" stroke-dasharray="26 16" opacity=".9"/>` });
  if (st >= 5) teile.unshift({ id: "aura", svg: schein(156, 200, 160, f.glut, 0.34) });
  void GOLD;
  return { teile, karte: fahr ? "translate(2 18) scale(.86)" : "translate(-2 24) scale(.9)", muendung: [{ an: "waffe", x: 304, y: 246, blitz: "staub", k: 0.8 }],
    bewegung: zielen({ rueck: -5, dauer: 0.22, ruhe: 10, extra: (p, z) => {
      const an = p.wach, zitter = p.ruhig ? 0 : an, s = stoss(p.alter, 0.25);
      return { waffe: { r: z + Math.sin(p.t * 46) * 0.7 * zitter, x: Math.sin(p.t * 38) * 1.2 * zitter - s * 5, sx: 1 - s * 0.05, sy: 1 + s * 0.1 }, luft: { x: -((p.t * 3) % 1) * 26, a: an * (1 - ((p.t * 3) % 1)) * 0.9 }, rohr: { y: Math.sin(p.t * 30) * 1.5 * zitter }, saege: { r: p.t * (60 + an * 540) }, walze: { r: p.t * (30 + an * 500) }, rad2: { r: -p.t * 120 }, ring: { sy: 1 + Math.sin(p.t * 6) * 0.05, sx: 1 + Math.sin(p.t * 6 + 1) * 0.12, a: 0.6 + an * 0.4 }, aura: { a: 0.75 + Math.sin(p.t * 2.6) * 0.25 } };
    } }) };
}
