// T19 Scharfschützenaffe: Tarn-Barett und langes Gewehr. Ab Stufe 3: oben Panzerbüchse, Mitte Funker mit Nachschub,
// unten Sturmgewehr bis zur Mehrlaufwaffe.
import { DUNKEL, FELL, GOLD, KONTUR_KALT, STAHL, dunkler, funkel, g, glanz, heller, kalt, kreis, platte, schein, strich, teil, type Figur, type KopfOpt, type Muendung, type Stufen, type Teil } from "./bau";
import { affe, guertel, haende, halstuch, panzer, vor, weste, zielen, zweihand } from "./affe";
import { zacken } from "../symboleUpgrades";

const flecken = (f: string, h: string): string => `<path d="M-84-84C-60-104-40-92-44-78C-52-66-80-62-84-84ZM-18-118C6-126 26-116 20-102C10-92-16-98-18-118ZM44-96C64-104 84-88 78-74C64-66 42-78 44-96ZM-30-70C-14-78 8-74 6-62C-4-54-28-56-30-70Z" fill="${f}"/><path d="M-60-112C-44-122-30-116-34-106C-44-98-58-102-60-112ZM52-120C70-120 78-108 70-102C60-98 48-108 52-120ZM14-84C26-90 40-84 36-74C28-68 14-72 14-84Z" fill="${h}"/>`;
/** Barett (Kopfkoordinaten): weiche Haube, die nach links überhängt, mit Abzeichen. */
export function barett(farbe: string, o: { tarn?: boolean; rand?: string; punkt?: string; zeichen?: string } = {}): string {
  return teil("M-96-30C-126-70-104-122-40-132C28-142 96-122 104-74C108-52 100-36 88-30C40-54-40-54-96-30Z", farbe, { s: 11, h: 5, innen: o.tarn ? flecken(dunkler(farbe, 0.28), heller(farbe, 0.28)) : strich("M-70-116Q-92-88-86-54", 5, dunkler(farbe, 0.35)) })
    + teil("M-97-32C-50-56 44-58 92-32L90-14C46-38-44-38-94-12Z", o.rand ?? "#26301E", { s: 4, h: 3 }) + (o.zeichen ?? teil(kreis(22, -84, 22), o.punkt ?? "#F2C230", { s: 4, h: 3, k: 5.5, innen: glanz(28, -92, 6, 4) }));
}
/** Runder Stahlhelm mit Kinnriemen (Kopfkoordinaten). */
export function stahlhelm(farbe: string, innen = ""): string {
  return strich("M-86-10C-92 30-70 74-34 82M90-12C94 30 78 66 48 80", 13) + strich("M-86-10C-92 30-70 74-34 82M90-12C94 30 78 66 48 80", 5, "#3A4152")
    + teil("M-108-12C-118-84-62-136 0-136C64-136 118-86 108-14C108-6 100-4 94-8C52-40-46-40-92-8C-100-4-108-4-108-12Z", farbe, { s: 12, h: 6, innen: strich("M-100-20C-50-54 50-54 102-22", 5, dunkler(farbe, 0.35)) + innen });
}
/** Zielfernrohr auf der Waffe. */
const fernrohr = (x: number, y: number, glas: string, farbe = DUNKEL, k = 1): string => g(`translate(${x} ${y}) scale(${k})`, strich("M-14 6V18M16 6V18", 8, KONTUR_KALT) + teil("M-34-9H20L32-13V13L20 9H-34Z", farbe, { ...kalt, s: 4, h: 3, k: 5 }) + teil(kreis(33, 0, 5, 13), glas, { ...kalt, s: 0, h: 0, k: 4.5, innen: glanz(34, -5, 2, 4) }));

/** Langes Gewehr um (0,0) entlang +x. Gibt die Mündung mit zurück. */
export function buechse(l: Stufen): { svg: string; x: number; y: number } {
  const { A, B, C } = l, w = A >= 3 ? 1 : B >= 3 ? 2 : C >= 3 ? 3 : 0;
  const glas = B >= 1 ? "#7CF05A" : A >= 3 ? "#FF5B4A" : "#7FE3FF";
  if (w === 1) { // Panzerbüchse
    const f = A >= 5 ? "#26304F" : A >= 4 ? "#4A5268" : "#6B7A4A", r = A >= 5 ? "#FFC531" : A >= 4 ? "#E2413F" : "#F2C230", d = 10 + (A - 3) * 3, L = 138;
    return { x: L + 22, y: -4, svg: (A >= 5 ? schein(L - 10, -4, 60, "#7FB6FF", 0.5) : "")
      + teil(`M-20 ${-4 - d}H${L}V${-4 + d}H-20Z`, heller(f, 0.12), { ...kalt, s: 6, h: 4, innen: strich(`M58 -40V30M84-40V30`, 7, r) }) + teil(`M${L - 8} ${-10 - d}H${L + 20}V${2 + d}H${L - 8}Z`, r, { ...kalt, s: 5, h: 4, innen: strich(`M${L + 1}-40V30M${L + 11}-40V30`, 4, KONTUR_KALT) })
      + teil("M-84 28C-92 4-82-12-60-14L-12-24H48V14H12L-10 18L-46 22C-60 28-70 38-84 28Z", f, { ...kalt, s: 8, h: 4, innen: strich("M-74 6H-30", 6, r) }) + teil(platte(6, 10, 24, 34, 5), dunkler(f, 0.25), { ...kalt, s: 4, h: 3, k: 5.5 }) + strich("M-22 16C-18 32-2 32 2 16", 5, KONTUR_KALT) + fernrohr(2, -44, glas, dunkler(f, 0.2), 1.12 + (A - 3) * 0.08)
      + (A >= 5 ? strich(`M66-22l10-9l5 9l11-12M100-22l8-8l6 8l9-10`, 4, "#BFE0FF") : "") };
  }
  if (w === 3) { // Sturmgewehr, Maschinengewehr, Mehrlaufwaffe
    const f = C >= 5 ? "#2C3B66" : C >= 4 ? "#4E5C38" : "#4A5268", r = C >= 5 ? "#FF5B4A" : C >= 4 ? "#F2C230" : "#8FB83E", L = C >= 5 ? 128 : C >= 4 ? 134 : 128;
    const lauf = C >= 5 ? [-15, -3, 9].map((y) => teil(platte(40, y - 5, L - 40, 11, 4), STAHL, { ...kalt, s: 3, h: 2, k: 5 })).join("") + teil(platte(92, -24, 14, 42, 5), r, { ...kalt, s: 4, h: 3, k: 5 }) + teil(platte(L - 8, -23, 13, 40, 5), DUNKEL, { ...kalt, s: 4, h: 3, k: 5 })
      : teil(`M20-12H${L}V4H20Z`, STAHL, { ...kalt, s: 4, h: 3 }) + (C >= 4 ? teil(platte(52, -18, 52, 28, 8), f, { ...kalt, s: 5, h: 3, k: 5.5, innen: [62, 76, 90].map((x) => `<ellipse cx="${x}" cy="-4" rx="4" ry="8" fill="${KONTUR_KALT}"/>`).join("") }) : teil(platte(48, -15, 42, 22, 6), f, { ...kalt, s: 4, h: 3, k: 5.5 })) + teil(platte(L - 14, -16, 18, 24, 4), DUNKEL, { ...kalt, s: 4, h: 3, k: 5 });
    const magazin = C === 3 ? g("translate(20 8) rotate(10)", teil(platte(-11, 0, 23, 46, 5), "#8FB83E", { ...kalt, s: 5, h: 3, innen: strich("M-11 14H12M-11 26H12", 3.5, "#5E7E22") })) : teil(platte(-6, 8, 44, 36, 7), C >= 5 ? "#26304F" : "#5F7A2E", { ...kalt, s: 6, h: 4, innen: strich("M-6 20H40", 4, r) });
    return { x: L + 6, y: -4, svg: lauf + teil("M-78 24C-84 2-74-10-54-12L-8-22H52V12H-6L-14 16L-44 20C-54 24-64 32-78 24Z", f, { ...kalt, s: 7, h: 4, innen: strich("M-66 6H-26", 5, r) }) + magazin + strich("M-26 14C-22 28-8 28-6 14", 5, KONTUR_KALT) + fernrohr(4, -38, C >= 5 ? "#FF5B4A" : glas, dunkler(f, 0.2)) };
  }
  // Einzelschuss; Mitte ab Stufe 3 verziert
  const holz = B >= 5 ? "#F6F0E0" : B >= 4 ? "#4E5C38" : B >= 3 ? "#8E2F2A" : "#3E4351", met = B >= 5 ? GOLD : "#8D97AC", dick = A >= 1 ? 2 : 0, L = 136;
  return { x: L + 12, y: -5, svg: teil(`M-10 ${-12 - dick}H${L}V${2 + dick}H-10Z`, met, { ...kalt, s: 4, h: 3 }) + (A >= 2 ? teil(platte(L - 12, -20, 24, 30, 4), DUNKEL, { ...kalt, s: 4, h: 3, k: 5, innen: strich(`M${L}-24V14`, 4, "#F2C230") }) : teil(platte(L - 6, -15 - dick, 12, 20 + dick * 2, 3), DUNKEL, { ...kalt, s: 3, h: 2, k: 4.5 }))
    + teil("M-80 28C-88 6-78-8-58-10L-10-18H64V8H10L-10 14L-44 20C-56 24-66 36-80 28Z", holz, { ...kalt, s: 7, h: 4, innen: B >= 5 ? strich("M-72 14C-50 0-20-2 56-4", 5, GOLD) : strich("M-66 6Q-30-4 56-4", 4, heller(holz, 0.25)) }) + strich("M-6 12C-4 28 12 28 14 12", 5, KONTUR_KALT)
    + (C >= 1 ? teil(platte(18, 4, 18, C >= 2 ? 34 : 24, 4), "#8FB83E", { ...kalt, s: 4, h: 2, k: 5 }) : "") + fernrohr(2, -34, glas, B >= 5 ? "#C98A14" : DUNKEL) };
}
/** Nachtsichtgerät: zwei grüne Röhren vor den Augen (oder auf der Stirn). */
export const nachtsicht = (oben: boolean): string => g(oben ? "translate(12 -54) scale(.84)" : "translate(12 -4)", strich("M-104-6H92", 15) + strich("M-104-6H92", 7, "#3A4152") + [-36, 34].map((x) => teil(kreis(x, 0, 31), "#3A4152", { ...kalt, s: 6, h: 4 }) + teil(kreis(x + 2, 1, 20), "#6BE03C", { ...kalt, s: 5, h: 0, k: 5, innen: glanz(x + 8, -7, 6, 4) })).join(""));

const haube = (l: Stufen): Partial<KopfOpt> => {
  const { A, B, C } = l;
  if (A >= 5) return { schopf: false, vorn: stahlhelm("#26304F", strich("M0-132V-44", 9, GOLD)) + teil("M-70-30C-30-46 60-46 92-26L86 16C60 26 36 14 14 14C-10 14-40 28-66 14Z", "#7FB6FF", { ...kalt, s: 8, h: 0, innen: strich("M-40-14L-20 6M-20-22L6 4", 6, "#fff", 0.8) }), augen: "", braue: null };
  if (A >= 4) return { schopf: false, vorn: stahlhelm("#4A5268", strich("M-66-120L-58-46M66-122L58-46", 9, "#E2413F")) + teil(kreis(0, -86, 18), "#E2413F", { ...kalt, s: 4, h: 3, k: 5 }) };
  if (A >= 3) return { schopf: false, vorn: stahlhelm("#6B7A4A", flecken("#4E5C34", "#8C9C5E")) + [-60, 0, 58].map((x, i) => g(`translate(${x} ${-104 - (i === 1 ? 26 : 0)}) rotate(${(i - 1) * 24})`, teil("M0 18C-16 0-12-26 4-38C16-20 16 2 0 18Z", "#7FA83C", { s: 4, h: 3, k: 5 }))).join("") };
  if (C >= 5) return { schopf: false, vorn: stahlhelm("#2C3B66", strich("M-34-128L-28-48M34-128L28-48", 8, "#FF5B4A")) + g("translate(0 0)", teil("M-68-26C-30-40 58-40 90-22L84 12C40 22-30 22-62 12Z", "#FF5B4A", { ...kalt, s: 7, h: 0, innen: strich("M-44-10H70", 5, "#FFD3CC", 0.9) })), augen: "", braue: null };
  if (C >= 4) return { schopf: false, vorn: stahlhelm("#5F7A2E", strich("M-104-40C-50-76 50-76 104-40", 15, "#3E4A26") + strich("M-90-52C-50-80 50-80 90-52", 8, "#F2C230").replace("/>", ` stroke-dasharray="9 8"/>`)) };
  if (C >= 3) return { schopf: false, vorn: barett("#2F3440", { rand: "#1E222C", punkt: "#8FB83E" }) };
  if (B >= 5) return { schopf: false, vorn: barett("#F2C230", { rand: "#8E1F2B", zeichen: `<path d="${zacken(20, -84, 30, 13, 5)}" fill="#fff" stroke="#8E1F2B" stroke-width="6"/>` }) + teil("M-60-22H82L76 12C64 26 38 24 30 8L22-4H10L2 8C-8 26-38 26-50 10Z", "#1E222C", { ...kalt, s: 5, h: 0, innen: strich("M-40-10L-26 8M46-10L60 8", 6, "#fff", 0.75) }) };
  if (B >= 4) return { schopf: false, vorn: barett("#4E5C38", { rand: "#26301E", punkt: "#E8A33C" }) + strich("M-92 6C-100-60-60-104-20-112", 0) + teil(kreis(-92, 14, 25), "#3A4152", { ...kalt, s: 6, h: 4 }) + strich("M-88 34Q-66 70-24 64", 5, KONTUR_KALT) + teil(kreis(-20, 62, 8), "#E2413F", { s: 2, h: 2, k: 4 }) };
  if (B >= 3) return { schopf: false, vorn: barett("#B4322C", { rand: "#5A1B1B", punkt: "#F2C230" }) };
  return { schopf: false, vorn: barett(C >= 2 ? "#3F7A3A" : "#5E8A32", { tarn: true, punkt: A >= 2 ? "#FF7A2A" : A >= 1 ? "#E6ECF8" : "#F2C230" }) + (B >= 1 ? "" : "") };
};

export function scharfschuetze(l: Stufen): Figur {
  const { A, B, C } = l, w = A >= 3 ? 1 : B >= 3 ? 2 : C >= 3 ? 3 : 0, st = [0, A, B, C][w];
  const jacke = w === 1 ? ["#6B7A4A", "#3E4759", "#26304F"][st - 3] : w === 2 ? ["#7A2E2A", "#5B6B3E", "#FBF6EA"][st - 3] : w === 3 ? ["#4A5268", "#4E5C38", "#2C3B66"][st - 3] : undefined;
  const nacht = B >= 1 && B < 3;
  const kopf: KopfOpt = { miene: w === 3 && st >= 4 ? "zaehne" : "grimmig", dreh: -4, ...haube(l) };
  if (nacht) kopf.vorn += nachtsicht(B === 1 && w !== 0 ? true : B < 2);
  const panzert = (w === 1 && st >= 4) || (w === 3 && st >= 5);
  let teile = affe({ kopf, ky: 122, kk: 0.94, schwanz: null, schwanzFell: FELL, anzug: w && (panzert || st >= 5) ? jacke : undefined, bauch: !w, stiefel: w ? (w === 2 && st >= 5 ? "#C98A14" : "#33394A") : undefined,
    kleid: (panzert ? panzer(jacke!, st >= 5 ? (w === 1 ? "#7FB6FF" : "#FF5B4A") : "#E2413F") : w ? weste(jacke!) : "") + guertel("#3A2A1C", w === 2 && st >= 5 ? GOLD : STAHL, 280) + (C >= 1 && !w ? strich("M112 208L196 278", 15, "#3E4A26") + strich("M112 208L196 278", 8, "#F2C230").replace("/>", ` stroke-dasharray="7 7"/>`) : "") + (w === 3 && st === 4 ? ["M112 208L196 278", "M196 208L112 278"].map((d) => strich(d, 17, "#3E4A26") + strich(d, 9, "#F2C230").replace("/>", ` stroke-dasharray="7 7"/>`)).join("") : ""),
    davor: w === 1 && st === 3 ? halstuch("#4E5C34") : w === 2 && st >= 5 ? halstuch("#8E1F2B") : w === 0 && A >= 1 ? halstuch(A >= 2 ? "#C9722E" : "#6E8A3A") : "" });
  if (w === 2 && st >= 4) teile = vor(teile, "rumpf", { id: "funk", an: "koerper", um: [112, 250], svg: strich("M84 206L66 96", 12, KONTUR_KALT) + strich("M84 206L66 96", 5, STAHL) + teil(kreis(66, 94, 8), "#FF5B4A", { s: 2, h: 2, k: 4.5 }) + teil(platte(66, 200, 56, 78, 10), st >= 5 ? "#C98A14" : "#59662E", { ...kalt, s: 7, h: 4, innen: strich("M76 220H112M76 232H100", 5, "#26301E") }) + teil(kreis(82, 258, 8), "#7CF05A", { ...kalt, s: 0, h: 0, k: 4.5 }) });
  const b = buechse(l), gx = 198, gy = 236;
  teile.push(...zweihand(g(`translate(${gx} ${gy})`, b.svg), haende({ farbe: jacke && w ? jacke : FELL, hx: 180, hy: 254, vx: 250, vy: 250, handschuh: w === 3 && st >= 4 ? "#33394A" : undefined })));
  if (st >= 5) teile.unshift({ id: "aura", svg: schein(155, 195, 160, w === 1 ? "#7FB6FF" : w === 2 ? "#FFD75A" : "#FF6A5A", 0.35) });
  if (w === 2 && st >= 5) teile.push({ id: "glitzer", svg: funkel(60, 70, 12, "#FFE27A") + funkel(272, 96, 10, "#FFE27A") } as Teil);
  const blitz: Muendung = { an: "waffe", x: gx + b.x, y: gy + b.y, blitz: w === 1 && st >= 5 ? "plasma" : "feuer", farbe: w === 1 && st >= 5 ? "#BFE0FF" : undefined, k: w === 1 ? 0.95 : 0.65 };
  return { teile, karte: "translate(-10 40) scale(.86)", muendung: [blitz], bewegung: zielen({ rueck: w === 1 ? 24 : w === 3 && st >= 4 ? 7 : 16, dauer: w === 1 ? 0.42 : w === 3 ? 0.1 : 0.32, extra: (p) => ({ aura: { a: 0.7 + 0.3 * Math.sin(p.t * 4) }, funk: { r: Math.sin(p.t * 2.2) * 1.4 }, glitzer: { a: 0.4 + 0.6 * Math.abs(Math.sin(p.t * 2)) } }) }) };
}
