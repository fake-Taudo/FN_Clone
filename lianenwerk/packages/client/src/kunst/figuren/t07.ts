// T07 Himmelswächter: heller Affe mit Zopf, Lendentuch und großem Bogen. Ab Stufe 3: oben Windweber (Türkis und Federn),
// Mitte Donnerbogen (Gold und Blitze), unten Eisschütze bis zum Hüter des Winters.
import { GOLD, HOLZ, arm, dunkler, faust, funkel, g, glanz, glied, handOffen, heller, kalt, klemm, kreis, ruhe, schein, strich, teil, weich, type Figur, type KopfOpt, type Lage, type Stufen, type Teil } from "./bau";
import { affe, schulter, vor } from "./affe";
import { glutaugen, splitter } from "./zauberei";
import { kristall } from "./t15";
import { wirbel } from "./t22";

const FELLH = "#CDBBA2", HAUT = "#B98A5E";
/** Feder um (0,0), Spitze oben. */
export const feder = (farbe: string, k = 1): string => g(`scale(${k})`, teil("M0 24C-14 10-16-14-4-42C12-28 16-2 6 24Z", farbe, { s: 5, h: 3, k: 5.5 / k, innen: strich("M1 30L-2-30M0 6L-10-4M1 8L10-4M-1-8L-9-16M0-6L8-16", 3, dunkler(farbe, 0.35)) }));
/** Pfeil um (0,0), Spitze rechts, etwa 120 lang. */
export function windpfeil(l: Stufen, k = 1): string {
  const { A, B, C } = l, s = C >= 3 ? "#BFF0FF" : B >= 3 ? "#FFE23C" : A >= 3 ? "#7FF0DC" : C >= 1 ? "#DFF6FF" : "#C5CFE2", f = C >= 3 ? "#5FC8F5" : B >= 3 ? "#FF9B1E" : A >= 3 ? "#2FB8A8" : B >= 1 ? "#FFC531" : "#F6EFD8";
  return g(`scale(${k})`, (A >= 3 || B >= 2 || C >= 2 ? schein(34, 0, 40, s, 0.55) : "") + glied("M-54 0H34", C >= 3 ? "#8FDDF7" : B >= 3 ? "#8A4A22" : HOLZ, 7, C >= 3 ? kalt : {}) + [-1, 1].map((v) => g(`scale(1 ${v})`, teil("M-60 2L-70-15L-48-14L-34 0Z", f, { s: 3, h: 2, k: 5 }))).join("")
    + (C >= 3 ? g("translate(30 0) rotate(90)", kristall(46, 14, s)) : teil(B >= 3 ? "M24-6L40-20L42-8L66 0L42 8L40 20L24 6Z" : "M26-15L64 0L26 15L33 0Z", s, { ...kalt, s: 4, h: 3, k: 5.5 })));
}
/** Bogen um (0,0): Griff in der Mitte, Sehne bei x = -26. */
export function wurfbogen(l: Stufen): string {
  const { A, B, C } = l, st = Math.max(A, B, C), holz = C >= 5 ? "#DFF6FF" : C >= 3 ? "#8FDDF7" : B >= 5 ? GOLD : B >= 3 ? "#C9622A" : A >= 5 ? "#F1ECFF" : A >= 3 ? "#2FB8A8" : "#8A5630", zier = C >= 3 ? "#5FC8F5" : B >= 3 ? "#FFE23C" : A >= 3 ? "#DFFFF6" : "#5B3418";
  const arm1 = (s: number) => g(`scale(1 ${s})`, teil("M-7-10C14-18 26-50 14-84C6-104-16-114-34-110C-26-104-18-98-14-88C-6-60-8-38-14-14Z", holz, { ...(st >= 3 ? kalt : {}), s: 6, h: 4, innen: strich("M-14-30L18-40M-10-54L22-62M-16-84L8-92", 6, zier) })
    + (st >= 4 ? g("translate(16-58) rotate(64)", B >= 4 ? teil("M-9 6L0-26L9 6Z", "#FFE23C", { ...kalt, s: 3, h: 2, k: 5 }) : C >= 4 ? kristall(32, 9, "#BFF0FF") : feder("#DFFFF6", 0.7)) : "") + teil(kreis(-32, -108, 7), zier, { ...kalt, s: 2, h: 2, k: 4.5 }));
  return (st >= 4 ? schein(4, 0, 110, C >= 4 ? "#8FE3FF" : B >= 4 ? "#FFE23C" : "#7FF0DC", 0.3) : "") + arm1(1) + arm1(-1) + teil("M-12-20H8C14-8 14 8 8 20H-12C-6 8-6-8-12-20Z", st >= 3 ? "#3A3F52" : "#5B3418", { ...kalt, s: 4, h: 3, k: 5.5 });
}
const zopf = (farbe: string, bandf: string): string => teil("M-30-74C-54-96-86-94-100-118C-74-116-66-128-72-146C-46-138-34-146-26-162C-8-148 14-142 22-122C28-104 14-86 6-74Z", farbe, { s: 8, h: 4, innen: strich("M-18-80Q-34-106-56-116M-8-80Q-14-112-24-132", 4, dunkler(farbe, 0.35)) }) + teil("M-40-84C-30-94 4-96 14-86L16-68H-38Z", bandf, { s: 4, h: 3, k: 5.5 });

function kopfVon(l: Stufen): KopfOpt {
  const { A, B, C } = l, b: KopfOpt = { fell: FELLH, hell: HAUT, braue: "#5B4632", schopf: false, dreh: -4, miene: "grimmig" };
  const reif = (f: string, st: string) => strich("M-92-18Q-70-54-4-58T92-20", 21, "#1B2036") + strich("M-92-18Q-70-54-4-58T92-20", 11, f) + teil("M-16-58L2-80L20-58L2-38Z", st, { ...kalt, s: 4, h: 4, k: 5.5, innen: glanz(6, -64, 4, 5) });
  if (A >= 5) return { ...b, miene: "streng", fell: "#EDE6F5", hinten: zopf("#F6F2FF", "#2FB8A8") + [-1, 1].map((s) => g(`scale(${s} 1)`, [[74, -58, 40], [92, -36, 62]].map(([x, y, d]) => g(`translate(${x} ${y}) rotate(${d})`, feder("#DFFFF6", 1.3))).join(""))).join(""), augen: glutaugen("#5FF0D8"), vorn: reif("#2FB8A8", "#DFFFF6") };
  if (A >= 3) return { ...b, hinten: zopf(A >= 4 ? "#F1ECFF" : "#E9DCC4", "#2FB8A8") + g("translate(-78 -58) rotate(-44)", feder("#7FF0DC", 1.1)) + (A >= 4 ? g("translate(-96 -30) rotate(-68)", feder("#DFFFF6", 1.05)) : ""), pupille: "#1E8A7A", vorn: reif("#2FB8A8", "#DFFFF6") };
  if (B >= 5) return { ...b, miene: "zaehne", hinten: zopf("#FFE23C", "#C9281E") + [-1, 1].map((s) => g(`scale(${s} 1)`, teil("M62-62L104-104L94-72L134-84L92-34Z", "#FFE23C", { ...kalt, s: 5, h: 4 }))).join(""), augen: glutaugen("#FFE23C"), vorn: reif(GOLD, "#FF5B2A") + strich("M-56 26L-40 34L-44 48L-28 56M76 18L62 28L68 40L54 50", 5, "#FFE23C") };
  if (B >= 3) return { ...b, hinten: zopf(B >= 4 ? "#FFD23C" : "#E9C88A", "#C9622A"), pupille: "#C97A00", vorn: reif("#FF9B1E", "#FFE23C") + (B >= 4 ? strich("M-60 30L-44 36L-48 48", 5, "#FFE23C") + strich("M76 20L64 30L68 42", 5, "#FFE23C") : "") };
  if (C >= 5) return { ...b, miene: "streng", fell: "#DFF0FA", hell: "#8FB8D8", hinten: zopf("#F4FCFF", "#5FC8F5"), augen: glutaugen("#8FE3FF"), braue: "#5F9FC9", vorn: [[-66, -46, -38, 48], [-38, -64, -20, 62], [0, -72, 0, 78], [38, -66, 18, 60], [68, -48, 36, 46]].map(([x, y, d, h]) => g(`translate(${x} ${y}) rotate(${d})`, kristall(h, 15, "#BFF0FF"))).join("") + strich("M-84-22Q-66-52-4-58T86-24", 19, "#1B2036") + strich("M-84-22Q-66-52-4-58T86-24", 10, "#5FC8F5") };
  if (C >= 3) return { ...b, hinten: zopf(C >= 4 ? "#F4FCFF" : "#E3EEF5", "#5FC8F5"), pupille: "#2F7FC9", vorn: reif("#5FC8F5", "#DFF6FF") + (C >= 4 ? [[-52, -54, -28], [54, -56, 26]].map(([x, y, d]) => g(`translate(${x} ${y}) rotate(${d})`, kristall(44, 12, "#BFF0FF"))).join("") : "") };
  return { ...b, miene: "grimmig", hinten: zopf("#E9DCC4", B >= 1 ? "#FFC531" : C >= 1 ? "#8FDDF7" : A >= 1 ? "#2FB8A8" : "#6B8FB8"), vorn: strich("M-90-14Q-70-46-8-52T90-18", 14) + strich("M-90-14Q-70-46-8-52T90-18", 5, B >= 2 ? "#FFC531" : C >= 2 ? "#8FDDF7" : A >= 2 ? "#2FB8A8" : "#8A9FB8") };
}

export function himmelswaechter(l: Stufen): Figur {
  const { A, B, C } = l, st = Math.max(A, B, C);
  const tuch = A >= 3 ? "#DFFFF6" : B >= 3 ? "#FFE9A8" : C >= 3 ? "#DFF6FF" : "#F6EFE0", leit = A >= 3 ? "#2FB8A8" : B >= 3 ? "#D9622A" : C >= 3 ? "#5FA8D8" : "#6B8FB8";
  const fell = A >= 5 ? "#EDE6F5" : C >= 5 ? "#DFF0FA" : FELLH, haut = C >= 5 ? "#8FB8D8" : HAUT;
  const lenden = g("translate(151 280)", teil("M-46-14C-20-4 24-4 46-14L42 10L24 34L8 14L-6 38L-20 14L-38 26Z", tuch, { s: 7, h: 3, innen: strich("M-48-8Q0 6 48-8", 9, leit) }));
  const fluegel = (s: number) => g(`translate(${s < 0 ? 180 : 124} 214) scale(${s} 1)`, B >= 5 ? teil("M0 0L-50-52L-44-30L-96-66L-78-32L-126-34L-84-6L-116 12L-66 18L-84 40L-30 30L0 22Z", "#FFE23C", { ...kalt, s: 9, h: 5, innen: strich("M-6 10L-60-20L-96-46", 6, "#FFF9D0") })
    : [[-96, -58, -60, 1.7], [-104, -22, -80, 1.6], [-92, 12, -98, 1.4], [-60, -62, -40, 1.5]].map(([x, y, d, k]) => g(`translate(${x * 0.72} ${y * 0.72}) rotate(${d})`, feder(A >= 5 ? "#DFFFF6" : "#BFF0FF", k))).join(""));
  const cape = A >= 4 || C >= 4 ? teil("M118 204C78 230 44 262 28 300C48 294 62 300 74 314C92 302 110 304 124 316C142 304 162 304 176 310L184 208Z", A >= 4 ? (A >= 5 ? "#8E7BE0" : "#2FA89A") : C >= 5 ? "#F4FCFF" : "#5F9FC9", { s: 11, h: 4, innen: strich("M112 226Q76 258 64 298M136 238Q118 272 116 304", 4, "#1B2036", 0.35) + strich("M34 296Q58 284 76 306Q98 290 124 308", 8, A >= 4 ? "#DFFFF6" : "#BFE9FA") }) : undefined;
  let teile: Teil[] = affe({ kopf: kopfVon(l), kk: st >= 5 ? 0.86 : 0.9, ky: 128, fell, hell: haut, schwanz: null, umhang: cape, kleid: (st >= 3 ? strich("M106 206L200 272", 13, leit) : strich("M112 208L190 262", 9, "#8A5630")) + (st >= 4 ? `<circle cx="152" cy="238" r="14" fill="${heller(leit, 0.5)}" stroke="#1B2036" stroke-width="5"/>` : ""), davor: lenden });
  // Köcher mit Pfeilen auf dem Rücken
  teile = vor(teile, "beine", { id: "koecher", an: "koerper", svg: g("translate(104 214) rotate(-28)", [-12, 0, 12].map((x) => g(`translate(${x} -46) rotate(-90) scale(.6)`, strich("M-30 0H20", 12) + strich("M-30 0H20", 5, HOLZ) + teil("M10-12L30-12L22 0L30 12L10 12Z", leit, { s: 2, h: 2, k: 5 }))).join("") + teil("M-22-30H22L16 40H-16Z", st >= 3 ? dunkler(leit, 0.2) : "#8A5630", { s: 7, h: 4, innen: strich("M-24-14H24M-22 26H22", 7, st >= 3 ? heller(leit, 0.4) : "#C98A4A") })) });
  if (B >= 5 || A >= 5) teile = [{ id: "fluegelH", an: "koerper", um: [124, 214], svg: fluegel(1) }, { id: "fluegelV", an: "koerper", um: [180, 214], svg: fluegel(-1) }, ...teile];
  if (st >= 4) teile = vor(teile, "kopf", { id: "platten", an: "koerper", svg: schulter(112, 210, A >= 4 ? "#7FF0DC" : B >= 4 ? GOLD : "#BFF0FF", -24) });
  // Bogen: Drehpunkt an der Schulter, Zughand mit Pfeil und Sehne
  teile.push({ id: "bogen", an: "koerper", um: [160, 226], svg: arm("M182 222C202 230 222 230 240 226", fell, 19) + (st >= 3 ? strich("M214 218L212 240", 22) + strich("M214 218L212 240", 11, leit) : "") + g("translate(262 226)", wurfbogen(l)) + faust(258, 226, -6, haut) },
    { id: "sehneR", an: "bogen", svg: strich("M228 118L230 334", 4, "#F6EFD8") }, { id: "sehneZ", an: "bogen", um: [230, 226], svg: strich("M228 118L176 226L230 334", 7) + strich("M228 118L176 226L230 334", 3.4, B >= 3 ? "#FFE23C" : C >= 3 ? "#DFF6FF" : "#F6EFD8") },
    { id: "pfeil", an: "bogen", svg: g("translate(240 226)", windpfeil(l)) }, { id: "zug", an: "bogen", um: [160, 226], svg: arm("M122 222C118 246 142 244 164 234", fell, 19) + faust(174, 227, 6, haut) });
  const flug: Teil[] = st >= 4 ? [0, 1, 2].map((i) => ({ id: "f" + i, an: "koerper", um: [0, 0] as [number, number], svg: A >= 4 ? (i ? feder("#DFFFF6", 0.8) : wirbel(0.5, "#DFFFF6", "#2FB8A8")) : B >= 4 ? strich("M-18-16L2-6L-8 6L16 18", 13, "#1B2036") + strich("M-18-16L2-6L-8 6L16 18", 6, "#FFE23C") : i ? splitter("#BFF0FF", 0.7) : funkel(0, 0, 14) })) : [];
  teile = [...flug.slice(0, 1), ...teile, ...flug.slice(1)];
  return { teile, karte: st >= 4 ? "translate(8 34) scale(.86)" : "translate(-10 22) scale(.92)", muendung: [{ an: "bogen", x: 300, y: 226, ...(B >= 2 ? { blitz: "funken", farbe: "#FFE23C", k: 0.8 } as const : C >= 2 ? { blitz: "plasma", farbe: "#8FE3FF", k: 0.6 } as const : A >= 2 ? { blitz: "staub", k: 0.6 } as const : {}) }], bewegung: (p) => {
    const q = ruhe(p), z = klemm(p.ziel, -62, 62) * p.wach + (1 - p.wach) * 24, d = klemm(p.takt * 0.8, 0.12, 0.7), k = klemm(p.alter / d, 0, 1), los = k < 0.35 ? 1 - k / 0.35 : 0, zug = p.wach * weich((k - 0.35) / 0.65), nachgeben = p.alter < 0.12 ? Math.sin(p.alter * 90) * (1 - p.alter / 0.12) * 5 : 0;
    const aus: Record<string, Lage> = { ...q, bogen: { r: z - los * 5 }, sehneR: { x: nachgeben, a: zug > 0.03 ? 0 : 1 }, sehneZ: { sx: Math.max(0.05, zug), a: zug > 0.03 ? 1 : 0 }, pfeil: { a: k < 0.4 ? 0 : 1, x: (1 - zug) * 54 }, zug: { x: (1 - zug) * 44 * (k < 0.35 ? k / 0.35 : 1) - (k < 0.35 ? (1 - k / 0.35) * 16 : 0) },
      koerper: { ...q.koerper, r: los * 4 - zug * 3 }, kopf: { r: (q.kopf.r ?? 0) + z * 0.14, y: q.kopf.y }, umhang: { r: Math.sin(p.t * 2.4) * 3 + los * 8 }, fluegelH: { r: Math.sin(p.t * 2.6) * 7 }, fluegelV: { r: -Math.sin(p.t * 2.6) * 7 } };
    flug.forEach((f, i) => { const w = p.t * 1.3 + i * 2.1; aus[f.id] = { x: 150 + Math.cos(w) * 140, y: 200 + Math.sin(w * 1.2) * 84, r: Math.sin(w * 2) * 30 }; });
    return aus;
  } };
}
export { handOffen };
