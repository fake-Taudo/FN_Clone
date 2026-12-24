// T13 Mörseraffe: Der Affe hält sich die Ohren zu, neben ihm steht das Rohr. Ab Stufe 3: oben das riesige gelbe Rohr,
// Mitte das Geschütz mit drei Läufen, unten Leucht- und Brandgranaten.
import { DUNKEL, FELL, GOLD, KONTUR_KALT, STAHL, arm, dunkler, faust, funkel, g, glanz, heller, kalt, klemm, kreis, platte, ruhe, schein, stoss, strich, teil, type Figur, type KopfOpt, type Muendung, type Stufen, type Teil } from "./bau";
import { affe, guertel, panzer, weste } from "./affe";
import { flammenform, zacken } from "../symboleUpgrades";

/** Mörsergranate um (0,0), Spitze nach rechts, etwa 96 lang. */
export function granate(farbe: string, band: string, o: { flosse?: string; streif?: number } = {}): string {
  return teil("M-24-10L-52-26L-44 0L-52 26L-24 10Z", o.flosse ?? dunkler(farbe, 0.2), { ...kalt, s: 4, h: 3, innen: strich("M-50 0H-24", 4, KONTUR_KALT) }) + teil("M-34-14C-18-25 14-26 38-10C46-4 46 4 38 10C14 26-18 25-34 14Z", farbe, { ...kalt, s: 7, h: 4, innen: Array.from({ length: o.streif ?? 1 }, (_, i) => strich(`M${8 - i * 16}-28V28`, 8, band)).join("") }) + teil(kreis(42, 0, 6, 8), STAHL, { ...kalt, s: 2, h: 2, k: 4.5 });
}
/** Rohr um den Fuß (0,0), steht senkrecht nach oben, Mündung bei y = −h. */
function moerserrohr(h: number, b: number, farbe: string, ring: string, o: { ringe?: number; glut?: string } = {}): string {
  return teil(`M${-b * 0.82} 0L${-b} ${-h}H${b}L${b * 0.82} 0Q0 ${b * 0.5} ${-b * 0.82} 0Z`, farbe, { ...kalt, s: b * 0.42, h: b * 0.18, innen: Array.from({ length: o.ringe ?? 1 }, (_, i) => strich(`M${-b * 1.1} ${-h * (0.34 + i * 0.17)}Q0 ${-h * (0.34 + i * 0.17) + b * 0.36} ${b * 1.1} ${-h * (0.34 + i * 0.17)}`, Math.min(12, b * 0.26), ring)).join("") })
    + teil(kreis(0, -h, b * 1.14, b * 0.42), heller(farbe, 0.2), { ...kalt, s: b * 0.12, h: b * 0.08 }) + `<ellipse cx="0" cy="${-h}" rx="${b * 0.82}" ry="${b * 0.27}" fill="#1B1620"/>` + (o.glut ? `<ellipse cx="0" cy="${-h + b * 0.08}" rx="${b * 0.62}" ry="${b * 0.17}" fill="${o.glut}"/>` : "");
}
/** Flacher Helm mit breiter Krempe (Kopfkoordinaten). */
const tellerhelm = (farbe: string, zier = ""): string => teil("M-116-30C-96-50-76-54-70-60C-64-112-30-130 4-130C44-130 76-108 80-60C86-52 108-46 122-28C80-40 40-46 0-46C-42-46-78-42-116-30Z", farbe, { s: 10, h: 5, innen: strich("M-78-58Q0-78 86-58", 5, dunkler(farbe, 0.35)) + zier });
const winkel = strich("M-16-84L6-102L28-84", 15, KONTUR_KALT) + strich("M-16-84L6-102L28-84", 8, GOLD);
/** Zugekniffene Augen beim Knall. */
const kneif = strich("M-44-16L-14-2L-44 12M66-16L36-2L66 12", 9);
const gasmaske = (glas: string, farbe: string): string => teil("M-66-30C-30-46 60-46 88-26C92 20 74 60 48 76C30 92-6 92-24 78C-56 58-72 20-66-30Z", farbe, { ...kalt, s: 9, h: 4 }) + [[-24, -4, 27], [44, -5, 25]].map(([x, y, r]) => teil(kreis(x, y, r), dunkler(farbe, 0.25), { ...kalt, s: 4, h: 3 }) + teil(kreis(x, y, r - 8), glas, { ...kalt, s: 4, h: 0, k: 4.5, innen: glanz(x + 6, y - 7, 6, 4) })).join("") + teil(kreis(12, 58, 19), DUNKEL, { ...kalt, s: 4, h: 3, innen: strich("M2 52H22M2 60H22", 4, KONTUR_KALT) });

export function moerseraffe(l: Stufen): Figur {
  const { A, B, C } = l, w = A >= 3 ? 1 : B >= 3 ? 2 : C >= 3 ? 3 : 0, st = [0, A, B, C][w];
  const helmfarbe = w === 1 ? ["#C7A21E", "#3A3F2A", "#26222E"][st - 3] : w === 2 ? ["#59627F", "#33394A", "#7A1F2B"][st - 3] : w === 3 ? ["#3F7A4A", "#5B6670", "#8E2A14"][st - 3] : A >= 1 ? "#7FBF2E" : C >= 1 ? "#5F9E3A" : "#6FB52E";
  const zier = w === 0 ? winkel + (B >= 1 ? strich("M-16-66L6-84L28-66", 15, KONTUR_KALT) + strich("M-16-66L6-84L28-66", 8, GOLD) : "") : w === 1 ? strich("M-60-70Q0-92 70-70", 11, st >= 5 ? "#FF7A1E" : "#8CF03C") : w === 2 ? strich("M-60-70Q0-92 70-70", 11, st >= 5 ? GOLD : "#FFC531") : `<path d="${zacken(4, -92, 26, 11, 8)}" fill="${st >= 5 ? "#FFD23C" : "#FFF3C0"}" stroke="#2C1407" stroke-width="5"/>`;
  const maske = w === 1 && st >= 4 ? gasmaske(st >= 5 ? "#FF9B3C" : "#B7F23C", st >= 5 ? "#3A3340" : "#4A5036") : w === 3 && st >= 4 ? gasmaske(st >= 5 ? "#FFB52E" : "#7FE3FF", st >= 5 ? "#4A2018" : "#4A5268") : w === 2 && st >= 5 ? teil("M-66-26C-30-40 58-40 90-22L84 12C40 22-30 22-62 12Z", "#FFC531", { ...kalt, s: 6, h: 0, innen: strich("M-40-12L-22 8M-20-20L4 6", 6, "#fff", 0.8) }) : "";
  const kopfan: KopfOpt = { miene: "zaehne", dreh: 3, schopf: false, vorn: tellerhelm(helmfarbe, zier) + maske, ...(maske ? { augen: "", braue: null, mund: maske.length > 1200 ? false : undefined } : {}) };
  const jacke = w ? helmfarbe : undefined;
  // Affe steht rechts hinten, das Rohr links vorn
  const ax = w === 1 && st >= 4 ? 62 : 46, ak = w === 1 && st >= 4 ? 0.8 : 0.86;
  const koerper = affe({ kopf: kopfan, ky: 124, kk: 0.92, schwanz: null, schwanzFell: FELL, anzug: st >= 5 ? jacke : undefined, bauch: st < 5, stiefel: w ? "#33394A" : undefined, kleid: (st >= 4 ? panzer(jacke!) : jacke ? weste(jacke) : "") + guertel("#3A2A1C", STAHL, 280) });
  koerper.push({ id: "armL", an: "koerper", um: [122, 224], svg: arm("M120 226C88 224 66 190 66 156", jacke && st >= 4 ? jacke : FELL, 19) + faust(70, 140, -70) }, { id: "armR", an: "koerper", um: [182, 224], svg: arm("M184 226C228 226 258 194 260 162", jacke && st >= 4 ? jacke : FELL, 19) + faust(257, 146, 250) });
  const setz = (t: Teil): Teil => ({ ...t, an: t.an ?? "affe" });
  let rohre: Teil[], muendung: Muendung[], fx = 96, fy = 300;
  if (w === 2 && st >= 4) { // drei Läufe auf der Lafette
    const f = st >= 5 ? "#B4442A" : "#F6C82E", r = st >= 5 ? GOLD : "#59627F", h = 118;
    fx = 96; fy = 286;
    const lauf = (id: string, x: number, y: number): Teil => ({ id, an: "rohr", um: [fx + x, fy + y], svg: g(`translate(${fx + x} ${fy + y})`, moerserrohr(h, 25, f, r, { ringe: 2, glut: st >= 5 ? "#FF7A1E" : undefined })) });
    rohre = [{ id: "rohr", um: [fx, fy], svg: "" }, lauf("l2", 34, -8), lauf("l1", -30, -4), lauf("l3", 2, 4), { id: "platte", svg: teil("M22 316L40 268H156L176 316C130 328 66 328 22 316Z", DUNKEL, { ...kalt, s: 10, h: 5, innen: strich("M32 306H170", 7, r).replace("/>", ` stroke-dasharray="15 11"/>`) }) + teil(kreis(48, 300, 20), STAHL, { ...kalt, s: 5, h: 4 }) + teil(kreis(150, 300, 20), STAHL, { ...kalt, s: 5, h: 4 }) }];
    muendung = [[-30, -4], [2, 4], [34, -8]].map(([x, y], i) => ({ an: "l" + [1, 3, 2][i], x: fx + x, y: fy + y - h - 4, blitz: "feuer", k: 0.95 }));
  } else {
    const h = w === 1 ? [142, 178, 196][st - 3] : 134 + (A >= 1 ? 6 : 0), b = w === 1 ? [48, 66, 76][st - 3] : A >= 2 ? 44 : A >= 1 ? 41 : 37;
    const f = w === 1 ? ["#F6C82E", "#F6C82E", "#3A3340"][st - 3] : w === 2 ? "#7B8496" : w === 3 ? ["#59A85A", "#7B8A96", "#A8331C"][st - 3] : "#79C02E", r = w === 1 ? (st >= 5 ? "#FF7A1E" : "#59B02E") : w === 2 ? "#FFC531" : w === 3 ? ["#FFF3C0", "#FF7A35", "#FFC531"][st - 3] : B >= 2 ? "#FFC531" : B >= 1 ? "#F2D23C" : "#A8DC4A";
    fx = w === 1 && st >= 4 ? 106 : 92; fy = 296;
    rohre = [{ id: "rohr", um: [fx, fy], svg: g(`translate(${fx} ${fy})`, moerserrohr(h, b, f, r, { ringe: w === 1 ? 3 : B >= 1 ? 2 : 1, glut: w === 3 && st >= 4 ? "#FF7A1E" : C === 2 ? "#FF9B3C" : w === 1 && st >= 5 ? "#FF7A1E" : undefined }) + (w === 3 && st >= 5 ? g("translate(-20 -62) scale(.7)", flammenform()) + g("translate(20 -40) scale(.6)", flammenform()) : w === 1 && st >= 5 ? `<path d="${zacken(0, -46, 30, 13, 8)}" fill="#FFC531" stroke="${KONTUR_KALT}" stroke-width="5"/>` : C === 1 && w === 0 ? teil(kreis(b * 0.9, -h * 0.72, 15), DUNKEL, { ...kalt, s: 3, h: 3, k: 5 }) + teil(kreis(b * 0.9, -h * 0.72, 7), "#FF3B3B", { ...kalt, s: 0, h: 0, k: 3.5 }) : "")) },
      { id: "platte", svg: teil(`M${fx - b - 34} 306L${fx - b - 14} 282H${fx + b + 14}L${fx + b + 34} 306V318C${fx + 20} 328 ${fx - 20} 328 ${fx - b - 34} 318Z`, w === 1 ? dunkler(f, st >= 5 ? 0 : 0.12) : dunkler(f, 0.22), { ...kalt, s: 8, h: 4, innen: strich(`M${fx - b - 40} 306H${fx + b + 40}`, 5, KONTUR_KALT) }) + [-1, 1].map((s) => teil(kreis(fx + s * (b + 12), 296, 7), GOLD, { ...kalt, s: 2, h: 2, k: 4.5 })).join("") }];
    muendung = [{ an: "rohr", x: fx, y: fy - h - 6, blitz: "feuer", k: w === 1 ? 1.5 + (st - 3) * 0.3 : 1.1 }];
  }
  const neig = w === 2 && st >= 4 ? -8 : -13;
  const teile: Teil[] = [...(st >= 5 ? [{ id: "aura", svg: schein(150, 200, 165, w === 2 ? "#FFD75A" : "#FF8A1E", 0.36) }] : []), { id: "affe", um: [155, 326], svg: "" }, ...koerper.map(setz), ...rohre,
    ...(st >= 5 ? [{ id: "glitzer", svg: funkel(290, 60, 12, "#FFE27A") + funkel(34, 250, 10, "#FFE27A") }] : [])];
  return { teile, karte: w === 1 && st >= 4 ? "translate(16 28) scale(.9)" : "translate(-12 12) scale(.98)", muendung, bewegung: (p) => {
    const q = ruhe(p), r = stoss(p.alter, 0.42), schreck = stoss(p.alter, 0.7), hub = r * 16, lauf = p.nr % 3;
    // Kurz vor dem nächsten Schuss duckt sich der Affe
    const vorher = p.wach * klemm((p.alter - p.takt * 0.72) / Math.max(0.05, p.takt * 0.2), 0, 1);
    return { ...q, affe: { x: ax, y: schreck * 5, sx: ak, sy: ak * (1 - 0.05 * vorher) }, koerper: { r: 0, sy: 1 - schreck * 0.06 }, kopf: { r: (q.kopf.r ?? 0) + schreck * 6, y: (q.kopf.y ?? 0) + schreck * 6 + vorher * 5 }, armL: { r: 2 + vorher * 5 }, armR: { r: -2 - vorher * 5 },
      rohr: { r: neig + (w === 2 && st >= 4 ? 0 : Math.sin(p.alter * 30) * r * 3), y: w === 2 && st >= 4 ? 0 : hub, sx: 1 + r * 0.06, sy: 1 - r * 0.13 }, l1: { y: lauf === 1 ? hub * 1.3 : 0 }, l3: { y: lauf === 2 ? hub * 1.3 : 0 }, l2: { y: lauf === 0 ? hub * 1.3 : 0 }, aura: { a: 0.7 + 0.3 * Math.sin(p.t * 4) }, glitzer: { a: 0.4 + 0.6 * Math.abs(Math.sin(p.t * 2)) } };
  } };
}
