// T18 Klebstoffschütze: Leimgewehr mit Tank und Schlauch. Ab Stufe 3: oben Säure, Mitte Schlauch, unten Superkleber.
import { DUNKEL, GOLD, HAUBE, KONTUR_KALT, STAHL, dunkler, g, glanz, glied, heller, kalt, klemm, kreis, platte, schein, stirnbrille, strich, teil, type Figur, type KopfOpt, type Stufen } from "./bau";
import { affe, guertel, haende, panzer, weste, zielen, zweihand } from "./affe";

const ROTFELL = "#6E2B1C";
/** Farbe des Klebers je Ausbau. */
export const kleberfarbe = (l: Stufen): string => (l.A >= 5 ? "#5BFF2E" : l.A >= 3 ? "#8BE93C" : l.C >= 5 ? "#FF6BE8" : l.C >= 3 ? "#D94BE0" : l.A >= 2 ? "#C3E63C" : l.B >= 4 ? "#FF9B1E" : "#FFC21E");
/** Klebetropfen mit Schweif, Spitze links, um (0,0). */
export const klecks = (farbe: string, r = 20): string => teil(`M${-r * 2.1} 0C${-r * 1.2} ${-r * 0.3} ${-r * 0.7} ${-r} ${r * 0.1} ${-r}C${r * 0.8} ${-r} ${r * 1.15} ${-r * 0.5} ${r * 1.15} 0C${r * 1.15} ${r * 0.6} ${r * 0.7} ${r} 0 ${r}C${-r * 0.8} ${r} ${-r * 1.1} ${r * 0.2} ${-r * 2.1} 0Z`, farbe, { s: r * 0.3, h: r * 0.18, k: 5.5, innen: glanz(r * 0.4, -r * 0.4, r * 0.3, r * 0.2, 20, 0.95) });

/** Leimgewehr entlang +x um (0,0), Mündung bei x ≈ 100. */
export function leimgewehr(l: Stufen): { svg: string; mx: number } {
  const k = kleberfarbe(l), w = l.A >= 3 ? 1 : l.B >= 3 ? 2 : l.C >= 3 ? 3 : 0, st = [0, l.A, l.B, l.C][w];
  const f = w === 1 ? ["#5B7A3A", "#3F5A3A", "#24302B"][st - 3] : w === 2 ? ["#59627F", "#3A3340", "#33283F"][st - 3] : w === 3 ? ["#6A3BA8", "#4B2A80", "#F2ECFF"][st - 3] : "#6F8A2E", ring = w === 1 && st >= 5 ? k : w === 2 ? (st >= 5 ? GOLD : "#FF9B1E") : w === 3 ? "#FF9BF6" : "#4F6420";
  const dick = w === 2 ? 1.22 + (st - 3) * 0.1 : w ? 1.1 + (st - 3) * 0.08 : l.B >= 1 ? 1.08 : 1, mx = w === 2 ? 108 : 102;
  let s = teil(`M-58-14H26C44-22 70-26 ${mx - 10}-24V24C70 26 44 22 26 14H-58C-68 8-68-8-58-14Z`, f, { ...kalt, s: 8, h: 4, innen: strich("M24-26V26M-20-20V20", 8, ring) }) + teil(`M${mx - 14}-29H${mx}C${mx + 7}-14 ${mx + 7} 14 ${mx} 29H${mx - 14}C${mx - 20} 14 ${mx - 20}-14 ${mx - 14}-29Z`, ring, { ...kalt, s: 5, h: 3 }) + teil(kreis(mx - 2, 0, 7, 20), dunkler(k, 0.15), { ...kalt, s: 0, h: 0, k: 4.5 });
  // Ampulle oder Kessel auf dem Lauf
  if (w === 1) s += [0, 1].slice(0, st >= 5 ? 1 : 2).map((i) => g(`translate(${-34 + i * 34} -30)`, teil(platte(-13, st >= 5 ? -26 : -20, st >= 5 ? 56 : 26, st >= 5 ? 42 : 34, 12), "#E9FFD8", { ...kalt, s: 0, h: 0, innen: `<path d="M-30-6Q0-14 60-6V30H-30Z" fill="${k}"/><circle cx="4" cy="4" r="3.5" fill="#fff" opacity=".8"/>` + glanz(-4, -10, 4, 9, 10, 0.8) }))).join("");
  else s += teil(platte(-22, -32, 34, 20, 8), DUNKEL, { ...kalt, s: 4, h: 3 }) + `<circle cx="-5" cy="-22" r="6" fill="${k}" stroke="${KONTUR_KALT}" stroke-width="4"/>`;
  if (w === 3 && st >= 4) s += teil("M36-22L46-50L58-24ZM60-24L72-46L80-24Z", ring, { ...kalt, s: 3, h: 3, k: 5 });
  return { svg: g(`scale(${dick})`, s + teil(platte(-32, 10, 20, 32, 7), DUNKEL, { ...kalt, s: 4, h: 3 })), mx: mx * dick };
}
/** Tank auf dem Rücken, Mitte bei (0,0). */
const tank = (farbe: string, kappe: string, k = 1): string => g(`scale(${k})`, teil("M-26-34C-26-52 26-52 26-34V34C26 50-26 50-26 34Z", farbe, { ...kalt, s: 9, h: 5, innen: glanz(12, -14, 5, 16, 4, 0.75) + strich("M-32 20H32", 7, dunkler(farbe, 0.4)) }) + teil("M-28-34C-26-58 26-58 28-34Q0-24-28-34Z", kappe, { ...kalt, s: 5, h: 4 }) + teil(platte(-9, -64, 18, 14, 4), STAHL, { ...kalt, s: 3, h: 2, k: 5 }));

export function klebstoffschuetze(l: Stufen): Figur {
  const { A, B, C } = l, w = A >= 3 ? 1 : B >= 3 ? 2 : C >= 3 ? 3 : 0, st = [0, A, B, C][w], k = kleberfarbe(l);
  const anzug = w === 1 ? ["#7FA84A", "#4E7A3C", "#2B3530"][st - 3] : w === 2 ? ["#F28A22", "#FFC21E", "#3A2F4C"][st - 3] : w === 3 ? ["#8E4FD0", "#5B2F9A", "#F4F0FF"][st - 3] : undefined;
  const brille = (C === 1 || C === 2) && w !== 3 ? stirnbrille(C === 2 ? "#D99BFF" : "#7FD6F5") : "", leder = "#4A5268";
  const maske = (glas: string, rahmen: string): Partial<KopfOpt> => ({ augen: teil(kreis(-22, -6, 34), rahmen, { ...kalt, s: 5, h: 3 }) + teil(kreis(46, -8, 32), rahmen, { ...kalt, s: 5, h: 3 }) + teil(kreis(-22, -6, 21), glas, { ...kalt, s: 6, h: 0, k: 5, innen: glanz(-14, -14, 7, 5) }) + teil(kreis(46, -8, 20), glas, { ...kalt, s: 6, h: 0, k: 5, innen: glanz(53, -16, 6, 5) }), mund: false,
    vorn: teil("M-14 32C0 24 32 24 46 32C52 48 48 66 34 74C22 78 8 78-2 74C-16 66-20 48-14 32Z", rahmen, { ...kalt, s: 6, h: 3, innen: strich("M2 40V68M16 38V70M30 40V68", 5, KONTUR_KALT) }) + teil(kreis(58, 56, 15), STAHL, { ...kalt, s: 4, h: 3, k: 5.5 }) });
  let kopfteil: KopfOpt = { fell: ROTFELL, miene: "keck", dreh: -4, vorn: brille };
  if (w === 1) kopfteil = { ...kopfteil, miene: "grimmig", ...(st >= 4 ? { ...maske(k, st >= 5 ? "#39443F" : leder), schopf: st < 5, ...(st >= 5 ? { ohren: false, haube: teil(HAUBE, "#2B3530", { ...kalt, s: 9, h: 5, innen: strich("M-64-50Q-6-96 68-46", 7, k) }) } : {}) } : { vorn: stirnbrille(k, "#4F6420") }) };
  if (w === 2) kopfteil = { ...kopfteil, miene: st >= 5 ? "zaehne" : "froh", schopf: false, haube: teil(HAUBE, anzug!, { s: 9, h: 5, innen: st === 4 ? strich("M-90 10L-50-90M-50 10L-10-96M10-60L30-96M50-50L70-90", 15, "#2B2430") : strich("M-64-50Q-6-96 68-46", 8, st >= 5 ? "#FF9B1E" : "#FFE27A") }), vorn: brille || stirnbrille(st >= 5 ? "#FF9B1E" : "#7FD6F5", st >= 5 ? GOLD : "#59627F", -66) };
  if (w === 3) kopfteil = { ...kopfteil, miene: st >= 4 ? "zaehne" : "keck", schopf: false, haube: teil(HAUBE, st >= 5 ? "#F4F0FF" : anzug!, { s: 9, h: 5, innen: st >= 5 ? strich("M-66-40C-40-96 50-100 80-34", 16, k) : "" }) + (st >= 4 ? [[-62, 26], [-36, 44], [-6, 34], [30, 46], [62, 28]].map(([x, h]) => teil(`M${x - 11}-${st >= 5 ? 62 : 58}V${-58 + h}a11 11 0 0 0 22 0V-60Z`, k, { s: 4, h: 3, k: 5 })).join("") + teil("M-84-34C-78-88-36-104-4-102C40-102 76-84 90-34C60-66 30-70 0-70C-34-70-60-62-84-34Z", k, { s: 7, h: 5, innen: glanz(34, -88, 14, 5, 14, 0.9) }) : ""), vorn: st >= 4 ? "" : brille || strich("M-70-42Q-4-84 74-40", 16) + strich("M-70-42Q-4-84 74-40", 7, "#FF9BF6") };
  const waffe = leimgewehr(l), tk = 0.94 + Math.max(0, st - 3) * 0.12, kappe = w === 1 ? "#39443F" : w === 2 && st >= 5 ? GOLD : w === 3 ? "#FF9BF6" : "#59627F";
  const teile = affe({ fell: ROTFELL, kopf: kopfteil, anzug, stiefel: w === 2 ? "#33283F" : w === 1 && st >= 4 ? "#24302B" : undefined, schwanz: null, schwanzFell: ROTFELL,
    ruecken: (w === 2 && st >= 4 ? g("translate(66 216) rotate(-16)", tank(k, kappe, tk)) : "") + g(`translate(${w === 2 && st >= 4 ? 100 : 92} 220) rotate(-10)`, tank(k, kappe, tk)),
    kleid: w === 1 ? (st >= 4 ? panzer(st >= 5 ? "#39443F" : "#6B8F4E", k) : weste("#5B7A3A") + guertel(leder, k)) : w === 2 ? guertel("#33283F", st >= 5 ? GOLD : STAHL) + strich("M122 194V276M182 194V276", 11, "#33283F") : w === 3 ? panzer(st >= 5 ? "#D9C9FF" : heller(anzug!, 0.12), k) : B >= 1 ? guertel("#4A5268") : "" });
  teile.push({ id: "schlauch", an: "koerper", svg: glied(`M96 ${262}C100 306 160 312 186 268`, w === 1 && st >= 5 ? k : w === 3 ? "#FF9BF6" : "#3FBF3A", 12, kalt) });
  teile.push(...zweihand(g("translate(208 236)", waffe.svg), haende({ farbe: anzug ?? ROTFELL, band: (B === 2 && w !== 2) || (A === 1 && !w) ? "#FFC21E" : undefined, hx: 178, hy: 266, vx: 236, vy: 254, handschuh: w === 2 || (w === 1 && st >= 4) ? "#33283F" : undefined })));
  teile.push({ id: "tropfen", an: "waffe", um: [204 + waffe.mx, 254], svg: teil(`M${206 + waffe.mx} 246c10 18 12 26 0 30c-12-4-10-12 0-30Z`, k, { s: 3, h: 3, k: 5 }) });
  if (st >= 5) teile.unshift({ id: "aura", svg: schein(155, 220, 150, k, 0.3) });
  return { teile, karte: w === 2 && st >= 4 ? "translate(10 22) scale(.9)" : "translate(-2 12) scale(.95)", muendung: [{ an: "waffe", x: 212 + waffe.mx, y: 236, blitz: "blasen", k: 0.8 }], bewegung: zielen({ rueck: B >= 3 ? 7 : 12, extra: (p) => { const q = (p.t * 0.7) % 1; return { tropfen: { y: q * 30, sy: 0.5 + klemm(q * 2, 0, 0.6), a: q < 0.9 ? 1 : 0 }, schlauch: { y: Math.sin(p.t * 3) * 1.5 } }; } }) };
}
