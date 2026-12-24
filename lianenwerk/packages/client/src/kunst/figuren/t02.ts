// T02 Reißnagelwerfer: Kuppel mit Rohren rundum, ohne Affen. Ab Stufe 3: oben Feuer, Mitte Sägeblätter, unten immer mehr Rohre.
import { GOLD, KONTUR_KALT, dunkler, funkel, g, glanz, heller, kalt, kreis, platte, schein, stoss, strich, teil, type Figur, type Stufen, type Teil } from "./bau";
import { flammenform, saegeform } from "../symboleUpgrades";

/** Reißnagel um (0,0), Spitze nach rechts, etwa 70 lang. */
export function reissnagel(farbe = "#8B94A8", kopf = farbe, k = 1): string {
  return g(`scale(${k})`, teil("M-22-7L34 0L-22 7Z", farbe, { ...kalt, s: 3, h: 2, k: 5.5 }) + teil("M-34-16C-24-20-18-14-18 0C-18 14-24 20-34 16C-40 8-40-8-34-16Z", kopf, { ...kalt, s: 4, h: 3, k: 5.5 }));
}
/** Sägeblatt um (0,0). */
export const blatt = (st: number, r = 34): string => (st >= 5 ? schein(0, 0, r * 1.5, "#FFB52E", 0.5) : "") + saegeform(r, st >= 5 ? "#FFD75A" : st >= 4 ? "#FFB0A0" : "#D5DEEE");

const nagelkreuz = (x: number, y: number, k: number, farbe: string): string => g(`translate(${x} ${y}) scale(${k} ${k * 0.62})`, [-1, 1].map((s) => g(`scale(${s} 1) rotate(38)`, `<path d="M-6-34C-22-38-30-34-34-26C-20-26-10-24-5-18L-7 52L0 66L7 52L5-18C12-24 22-24 30-18C28-32 18-38 6-34Z" fill="${farbe}"/>`)).join(""));

export function reissnagelwerfer(l: Stufen): Figur {
  const { A, B, C } = l;
  const w = A >= 3 ? 1 : B >= 3 ? 2 : C >= 3 ? 3 : 0, st = [0, A, B, C][w];
  const huelle = w === 1 ? ["#FFB81E", "#C9572B", "#4A2A2E"][st - 3] : w === 2 ? ["#7F8DB8", "#C9302B", "#3A2F52"][st - 3] : w === 3 ? ["#9A55E8", "#2F7FE0", "#C22BB0"][st - 3] : A >= 2 ? "#F2714F" : "#F25FA0";
  const metall = w === 1 ? ["#59606E", "#5A4640", "#2B2028"][st - 3] : w === 2 ? ["#59627F", "#3E3440", "#221C32"][st - 3] : w === 3 ? ["#4B4278", "#28407C", "#4B1C5C"][st - 3] : "#59606E";
  const rohrfarbe = w === 1 ? "#4A5060" : w === 3 && st >= 5 ? GOLD : w === 3 && st >= 4 ? "#8FE3FF" : w === 0 && A >= 1 ? "#FFD98A" : "#C5CFE2", zier = w === 1 ? "#FF6A1E" : w === 2 ? ["#E6ECF8", "#FFD23C", GOLD][st - 3] : w === 3 ? ["#fff", "#8FE3FF", "#FFE27A"][st - 3] : "#1B1420";
  const gross = st >= 5 ? 1.12 : st >= 4 ? 1.06 : 1, lang = B === 1 || B === 2 ? 1 + B * 0.16 : 1;
  // Rohre rundum in Schrägsicht; hintere zuerst
  const n = w === 3 ? [12, 12, 16][st - 3] : C === 2 ? 12 : C === 1 ? 10 : 8, saege = w === 2, feuer = w === 1 && st >= 4;
  const rohr = (i: number): Teil & { yy: number } => {
    const a = ((i + 0.5) / n) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), cx = 155 + x * 74, cy = 214 + y * 24, vorn = y > -0.05, q = (vorn ? 0.86 + y * 0.24 : 0.72) * (n > 12 ? 0.76 : n > 8 ? 0.86 : 1);
    const winkel = (Math.atan2(y * 0.5 + 0.06, x) * 180) / Math.PI, kurz = Math.abs(x) * 0.55 + 0.45;
    const form = saege ? teil(platte(-6, -17, 34 * kurz + 8, 34, 5), metall, { ...kalt, s: 5, h: 3 }) + teil(platte(20 * kurz, -21, 15, 42, 5), rohrfarbe, { ...kalt, s: 4, h: 3, k: 5.5 }) + strich(`M${28 * kurz}-12V12`, 7, "#14121C")
      : teil(platte(-8, -15, 40 * kurz * lang + 10, 30, 6), rohrfarbe, { ...kalt, s: 6, h: 4 }) + teil(kreis(34 * kurz * lang, 0, 4 + (1 - Math.abs(x)) * 12, 15), dunkler(rohrfarbe, 0.12), { ...kalt, s: 2, h: 2, k: 5 }) + `<ellipse cx="${34 * kurz * lang + 1}" cy="0" rx="${2 + (1 - Math.abs(x)) * 9}" ry="9.5" fill="${w === 1 ? "#FF8A1E" : "#14121C"}"/>`;
    return { id: "r" + i, an: "koerper", um: [cx - x * 20, cy - y * 10], svg: g(`translate(${cx} ${cy}) rotate(${winkel}) scale(${q})`, form), yy: y };
  };
  const rohre = feuer ? [] : Array.from({ length: n }, (_, i) => rohr(i)).sort((a, b) => a.yy - b.yy);
  const nieten = (y: number, rx: number, m = 7) => Array.from({ length: m }, (_, i) => { const a = Math.PI * (0.12 + (0.76 * i) / (m - 1)); return `<circle cx="${155 - Math.cos(a) * rx}" cy="${y + Math.sin(a) * rx * 0.24}" r="4.5" fill="${heller(metall, 0.45)}" stroke="${KONTUR_KALT}" stroke-width="3"/>`; }).join("");
  const kuppelbild = w === 1 ? g(`translate(155 132) scale(.86 .72)`, flammenform(st >= 5 ? "#FF3C1E" : "#FF6A1E")) : w === 2 ? "" : w === 3 && st >= 4 ? g("translate(155 134) scale(.95 .66)", Array.from({ length: 8 }, (_, i) => g(`rotate(${i * 45}) translate(26 0)`, reissnagel(zier, zier, 0.52))).join("")) : nagelkreuz(155, 128, 0.78, zier);
  const teile: Teil[] = [
    ...(st >= 4 ? [{ id: "aura", um: [155, 250] as [number, number], svg: schein(155, 236, 150, w === 1 ? "#FF6A1E" : w === 2 ? "#FFB52E" : st >= 5 ? "#FF5CE0" : "#5CC8FF", 0.35) }] : []),
    { id: "sockel", svg: teil("M66 262C66 240 246 240 246 262L254 292C254 322 58 322 58 292Z", metall, { ...kalt, s: 10, h: 5, innen: strich("M58 292Q156 330 254 292", 5, dunkler(metall, 0.4)) }) + nieten(278, 86) },
    { id: "koerper", um: [155, 280], svg: "" },
    ...rohre.filter((r) => r.yy < -0.05),
    { id: "leib", an: "koerper", um: [155, 262], svg: teil("M74 196C74 170 236 170 236 196C244 222 240 244 232 256C212 282 98 282 78 256C70 244 66 222 74 196Z", huelle, { s: 11, h: 6, innen: glanz(204, 206, 12, 22, 14, 0.4) + (feuer ? [100, 132, 164, 196].map((x, i) => g(`translate(${x + 8} ${244 + (i % 2) * 6}) scale(.4 .5)`, flammenform())).join("") : "") }) + (feuer ? nieten(204, 78) : "") },
    ...rohre.filter((r) => r.yy >= -0.05),
    { id: "kuppel", an: "koerper", um: [155, 186], svg: teil("M84 172C84 154 226 154 226 172L230 188C230 208 80 208 80 188Z", metall, { ...kalt, s: 7, h: 4 }) + nieten(180, 72, 6)
      + teil("M94 164C90 126 118 92 155 92C192 92 220 126 216 164C200 180 110 180 94 164Z", feuer ? dunkler(huelle, 0.2) : w === 2 && st === 3 ? "#A8B4D8" : huelle, { s: 11, h: 6, innen: (feuer ? "" : kuppelbild) + glanz(190, 118, 12, 7, 34, 0.75) }) + (w === 3 && st >= 5 ? teil("M118 98L104 58L134 76L155 42L176 76L206 58L192 98Q155 84 118 98Z", GOLD, { s: 6, h: 4 }) : "") },
    ...(w === 2 ? [{ id: "saege", an: "koerper", um: [155, 104] as [number, number], svg: g(`translate(155 ${st >= 4 ? 104 : 108}) scale(1 .62)`, blatt(st, st >= 5 ? 76 : st >= 4 ? 64 : 50) + teil(kreis(0, 0, 16), metall, { ...kalt, s: 4, h: 3 })) }] : []),
    ...(feuer ? [{ id: "flamme", an: "koerper", um: [155, 132] as [number, number], svg: g(`translate(155 ${st >= 5 ? 62 : 76}) scale(${st >= 5 ? 1.7 : 1.35})`, flammenform(st >= 5 ? "#FF3C1E" : "#FF6A1E")) + g("translate(108 104) rotate(-14) scale(.8)", flammenform()) + g("translate(202 104) rotate(14) scale(.8)", flammenform()) }] : []),
    ...(C >= 4 || A === 5 ? [{ id: "funken", svg: funkel(48, 128, 13, heller(huelle, 0.6)) + funkel(262, 142, 11, heller(huelle, 0.6)) + funkel(240, 70, 9) }] : []),
  ];
  return { teile, karte: feuer ? (st >= 5 ? "translate(16 48) scale(.86)" : "translate(8 22) scale(.94)") : st >= 4 ? "translate(-4 -4) scale(1.02)" : "translate(-14 -34) scale(1.09)", muendung: [{ an: "leib", x: 155, y: 236 }], bewegung: (p) => {
    const r = stoss(p.alter, 0.2), nach = p.alter < 0.5 ? Math.sin(p.alter * 24) * (1 - p.alter * 2) * 0.04 : 0, lagen: Record<string, { r?: number; x?: number; y?: number; sx?: number; sy?: number; a?: number }> = {
      koerper: { sx: (1 + r * 0.11 - nach) * gross, sy: (1 - r * 0.13 + nach) * gross }, kuppel: { y: r * 8 - Math.sin(p.t * 2.2) * 1.2, r: 0 }, saege: { r: 0 }, aura: { a: 0.65 + 0.25 * Math.sin(p.t * 3) + r * 0.3, sx: 1 + r * 0.12, sy: 1 + r * 0.12 },
      flamme: { sx: 1 + Math.sin(p.t * 11) * 0.05 + r * 0.24, sy: 1 + Math.sin(p.t * 8 + 1) * 0.09 + r * 0.3 }, funken: { a: 0.5 + 0.5 * Math.sin(p.t * 5) }, sockel: { sx: gross, sy: gross } };
    for (const q of rohre) { const [ux, uy] = q.um!, dx = ux - 155, dy = uy - 214, d = Math.hypot(dx, dy) || 1; lagen[q.id] = { x: (-dx / d) * r * 13, y: (-dy / d) * r * 9 }; }
    return lagen;
  } };
}
