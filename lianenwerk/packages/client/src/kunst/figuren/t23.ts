// T23 Meeraffe: türkise Haut, rosa Hörner, Fischschwanz auf einem Felsen, Muschel-Dreizack. Ab Stufe 3: oben der Bewohner des
// Abgrunds auf seinem Tentakelwesen, Mitte Eisritter bis Popseidon, unten Sängerin mit Muschel und Noten.
import { GOLD, KONTUR_KALT, arm, band, dunkler, faust, funkel, g, glanz, glied, heller, kalt, klemm, kreis, platte, ruhe, rumpf, schein, stoss, strich, teil, weich, zahnkranz, type Figur, type KopfOpt, type Lage, type Stufen, type Teil } from "./bau";
import { schulter, vor } from "./affe";
import { kopf } from "./bau";
import { glutaugen, schaedel } from "./zauberei";
import { kristall } from "./t15";

const HAUT = "#45D0DA", BAUCH = "#A6F2EE";
/** Dreizack um (0,0), Spitze rechts, etwa 190 lang. */
export function dreizack(l: Stufen, k = 1): string {
  const { A, B, C } = l, eis = B >= 2, stiel = A >= 4 ? "#2B2F3D" : A >= 3 ? "#5B3A8E" : B >= 5 ? "#C98A14" : B >= 3 ? "#5F9FC9" : C >= 3 ? "#E9DFFF" : "#A3683A";
  const farbe = A >= 5 ? GOLD : A >= 4 ? "#7BE3D0" : A >= 3 ? "#D9CFF5" : B >= 5 ? "#FFE27A" : eis ? "#A8E8FF" : B >= 1 ? "#FFE3A0" : "#F2DDB4", knauf = A >= 3 ? "#C77BFF" : B >= 5 ? "#3F8CFF" : eis ? "#5FC8F5" : C >= 2 ? "#6BFF9A" : "#FF9BD0";
  const gross = B >= 5 || A >= 5 ? 1.24 : B >= 3 || A >= 3 ? 1.12 : 1;
  return g(`scale(${k})`, glied("M-104 0H34", stiel, 11, { ...kalt }) + g(`translate(44 0) scale(${gross})`, (eis ? schein(20, 0, 60, "#8FE3FF", 0.5) : A >= 3 ? schein(20, 0, 56, "#C77BFF", 0.35) : "")
    + (A >= 1 && A < 3 ? "" : "") + [-1, 1].map((s) => g(`scale(1 ${s})`, teil("M-8 6C-6 26 14 36 34 32L56 26L36 20C22 20 14 14 12 4Z", farbe, { ...kalt, s: 5, h: 3, k: 5.5 }))).join("")
    + teil("M-4-13C16-16 40-12 84 0C40 12 16 16-4 13Z", farbe, { ...kalt, s: 6, h: 3, k: 5.5, innen: B >= 3 ? strich("M10-4L60 0", 4, "#fff", 0.8) : strich("M14-18Q24 0 14 18M32-16Q42 0 32 16M50-12Q58 0 50 12", 4, dunkler(farbe, 0.35)) })
    + teil(kreis(0, 0, 15), knauf, { ...kalt, s: 5, h: 4, k: 5.5, innen: glanz(4, -5, 4.5, 3) }) + (A >= 2 && A < 3 ? strich("M-26-26Q-6-34 12-30M-26 26Q-6 34 12 30", 5, "#fff", 0.9) : "")));
}
const horn = (farbe: string, k = 1): string => [[-52, -84, -30, 1], [50, -86, 24, 0.86]].map(([x, y, d, s]) => g(`translate(${x} ${y}) rotate(${d}) scale(${s * k})`, teil("M-22 26C-34 0-28-34-4-46C16-50 30-34 26-12C24 6 18 20 12 30Z", farbe, { s: 8, h: 5, innen: `<ellipse cx="-2" cy="-16" rx="10" ry="16" fill="${heller(farbe, 0.4)}"/>` }))).join("");
const kamm = (farbe: string): string => teil("M-28-76C-40-98-36-122-18-138C-14-124-6-116 2-114C6-128 18-138 34-140C28-126 32-116 40-108C34-98 32-86 30-74Z", farbe, { s: 7, h: 4, innen: strich("M-12-80L-16-116M8-78L14-118", 4, dunkler(farbe, 0.4)) });
const flosse = (farbe: string): string => ([[-94, 14, 1], [94, 12, 0.84]] as const).map(([x, y, k], i) => g(`translate(${x} ${y}) scale(${i ? k : -k} ${k})`, teil("M-14-26C6-34 26-42 40-40C34-28 36-20 42-10C34-4 34 6 40 16C24 16 6 22-14 26Z", farbe, { s: 5, h: 3, k: 5.5, innen: strich("M-10-10L30-26M-10 2H30M-10 12L26 10", 3.5, dunkler(farbe, 0.4)) }))).join("");
const notenzeichen = (farbe: string, k = 1): string => g(`scale(${k})`, strich("M-4 18V-26L22-32V10", 14, KONTUR_KALT) + strich("M-4-16L22-22", 16, KONTUR_KALT) + strich("M-4 18V-26L22-32V10", 5, farbe) + strich("M-4-18L22-24", 8, farbe) + teil(kreis(-12, 20, 11, 9), farbe, { ...kalt, s: 3, h: 2, k: 5 }) + teil(kreis(14, 13, 11, 9), farbe, { ...kalt, s: 3, h: 2, k: 5 }));
export { notenzeichen };
const muschel = (farbe: string, k = 1): string => g(`scale(${k})`, teil("M0 40C-34 34-50 4-42-24C-30-20-28-34-22-40C-12-36-8-46 0-48C8-46 12-36 22-40C28-34 30-20 42-24C50 4 34 34 0 40Z", farbe, { s: 8, h: 5, k: 6 / k, innen: strich("M0 38V-42M-4 36L-26-32M4 36L26-32M-8 34L-42-12M8 34L42-12", 4, dunkler(farbe, 0.35)) }));

function kopfVon(l: Stufen): KopfOpt {
  const { A, B, C } = l, b: KopfOpt = { fell: HAUT, hell: BAUCH, pupille: "#16455E", braue: "#6B3E8E", schopf: false, ohren: false, dreh: -4, miene: "wach" };
  if (A >= 3) { const f = A >= 5 ? "#1B2A44" : A >= 4 ? "#24405E" : "#2FA8B4", n = A >= 5 ? GOLD : A >= 4 ? "#4B3A8E" : "#5B3FB0"; return { ...b, fell: f, hell: A >= 5 ? "#3FB8A8" : A >= 4 ? "#6FD9CE" : "#8FEBE0", miene: A >= 4 ? "zaehne" : "keck", hinten: flosse(A >= 5 ? "#4B3A8E" : "#3FC8B8") + (A >= 5 ? "" : horn(n, 0.9)), augen: A >= 4 ? glutaugen(A >= 5 ? "#FFE23C" : "#7BFFE0") : undefined,
    haube: teil("M-92 4C-96-52-56-92-2-90C50-92 90-58 92-10C80-22 66-30 58-50C40-40 24-42 8-56C-4-30-30-10-44 14C-50 36-56 46-66 52C-82 40-92 22-92 4Z", A >= 5 ? "#2B1B4A" : "#5B3FB0", { ...kalt, s: 9, h: 5 }), vorn: A >= 5 ? teil("M-62-60L-74-116L-38-88L-6-132L24-92L62-118L58-64Q0-90-62-60Z", GOLD, { ...kalt, s: 8, h: 5, innen: `<circle cx="-4" cy="-86" r="10" fill="#7BFFE0" stroke="#1B2036" stroke-width="4"/>` }) : A >= 4 ? g("translate(4 -74)", teil(kreis(0, 0, 13), "#7BFFE0", { ...kalt, s: 4, h: 3, k: 5 })) : "" }; }
  if (B >= 5) return { ...b, miene: "streng", hinten: flosse("#7FE3F0"), haube: "", braue: "#F1FBFF", vorn: teil("M-70-46L-92-118L-46-86L-4-140L38-90L84-122L74-48Q2-84-70-46Z", GOLD, { s: 9, h: 6, innen: [-46, 2, 48].map((x) => `<circle cx="${x}" cy="-70" r="9" fill="#3F8CFF" stroke="#2C1407" stroke-width="4"/>`).join("") })
    + teil("M-60 22C-52 42-24 42-2 38Q16 30 34 38C54 42 72 36 80 18C88 52 72 70 62 84C64 96 54 104 46 102C42 118 26 122 18 114C6 126-14 120-18 106C-32 110-44 98-40 88C-58 74-72 52-60 22Z", "#F1FBFF", { s: 9, h: 4, innen: strich("M-30 58Q-18 70-16 92M8 58Q2 80 8 100M46 56Q38 72 44 88", 4, "#9FD3E8") }) + strich("M2 48Q16 54 32 47", 5, "#4A1F2B") };
  if (B >= 3) return { ...b, miene: "grimmig", hinten: flosse("#7FE3F0") + (B >= 4 ? [-1, 1].map((s) => g(`scale(${s} 1) translate(58 -62) rotate(34)`, kristall(66, 17, "#BFF0FF"))).join("") : horn("#8FB8F5", 0.86)), haube: teil("M-92 0C-92-54-54-90-4-90C48-90 88-54 92-6L78-26L58-36Q0-62-56-34L-74-22Z", B >= 4 ? "#DFF6FF" : "#5F9FC9", { ...kalt, s: 9, h: 5, innen: strich("M-6-90V-50", 9, B >= 4 ? "#5FC8F5" : "#DFF6FF") }), vorn: B >= 4 ? g("translate(-4 -76)", kristall(44, 14, "#8FDDF7")) : g("translate(-2 -58)", teil(kreis(0, 0, 13), "#BFF0FF", { ...kalt, s: 4, h: 3, k: 5 })) };
  if (C >= 3) { const f = C >= 5 ? "#FFD75A" : C >= 4 ? "#B04BE0" : "#FF7AC0"; return { ...b, miene: "ruf", braue: "#8E2F7A", hinten: teil("M-60-70C-108-60-130-14-122 34C-118 66-134 84-150 88C-128 106-92 98-78 72C-84 30-74-10-40-40Z", f, { s: 9, h: 5 }) + horn("#FF9BD0", 0.86) + flosse("#7FE9EC"), haube: teil("M-92 8C-98-52-56-92-2-90C52-92 92-56 92-6C78-22 60-32 50-48C30-34 0-34-18-46C-34-20-56-8-64 20C-70 34-78 40-84 38C-90 28-92 18-92 8Z", f, { s: 9, h: 5 }),
    vorn: C >= 5 ? teil("M-56-62L-60-106L-28-84L0-120L28-86L58-108L56-64Q0-86-56-62Z", "#FFF3C0", { s: 7, h: 5, innen: `<circle cx="0" cy="-84" r="9" fill="#FF7AC0" stroke="#2C1407" stroke-width="4"/>` }) : g("translate(-50 -58) rotate(-24)", muschel(C >= 4 ? "#FFE27A" : "#FFF3E0", 0.52)) }; }
  return { ...b, miene: B >= 1 ? "grimmig" : "wach", pupille: C >= 1 ? "#1E8A4A" : "#16455E", hinten: horn(C >= 2 ? "#6BE39A" : "#F08BD8") + flosse("#8FF0F2") + kamm(A >= 1 ? "#5B3FB0" : "#8E4FC4"), vorn: C >= 2 ? `<circle cx="-2" cy="-62" r="10" fill="none" stroke="#1B2036" stroke-width="12"/><circle cx="-2" cy="-62" r="10" fill="none" stroke="#6BFF9A" stroke-width="5"/>` : "" };
}

/** Fischschwanz, der nach rechts über den Felsen hängt. */
const fischschwanz = (farbe: string, f: string): Teil[] => [
  { id: "flosse", an: "koerper", um: [222, 292], svg: teil("M212 284C226 270 246 256 268 254C262 270 266 280 280 288C262 294 256 302 262 320C240 318 222 306 212 294Z", f, { s: 7, h: 4, innen: strich("M222 288L262 264M224 290L262 290M224 294L252 310", 4, dunkler(f, 0.35)) }) },
  { id: "beine", an: "koerper", svg: teil("M112 256C104 280 116 302 146 306C176 310 200 304 222 294L216 276C200 282 196 270 194 252Z", farbe, { s: 9, h: 4, innen: strich("M120 270q10 10 20 0q10 10 20 0q10 10 20 0M126 288q10 9 20 0q10 9 20 0q10 9 20 0", 4, dunkler(farbe, 0.35)) }) },
];
const tentakel = (d: string, farbe: string, w = 20): string => glied(d, farbe, w, { ...kalt });

export function meeraffe(l: Stufen): Figur {
  const { A, B, C } = l, tief = A >= 3;
  const haut = tief ? (A >= 5 ? "#1B2A44" : A >= 4 ? "#24405E" : "#2FA8B4") : HAUT, bauch = tief ? (A >= 5 ? "#3FB8A8" : A >= 4 ? "#6FD9CE" : "#8FEBE0") : BAUCH;
  const schwanzf = B >= 5 ? "#2F5FC9" : B >= 3 ? "#4F8FC9" : C >= 5 ? "#FF9B4A" : C >= 3 ? "#C04BC0" : "#5B6FC9", flf = B >= 5 ? GOLD : B >= 3 ? "#BFF0FF" : C >= 5 ? "#FFE27A" : C >= 3 ? "#FF9BD0" : "#E08BE0";
  const kleid = A >= 4 || B >= 3 ? `<path d="M90 190H214V256Q152 276 90 256Z" fill="${A >= 5 ? "#3A2468" : A >= 4 ? "#1F3348" : B >= 5 ? GOLD : B >= 4 ? "#DFF6FF" : "#5F9FC9"}"/>` + strich("M96 254Q152 274 208 254M152 204V262", 5, A >= 4 ? "#7BFFE0" : B >= 5 ? "#B8791A" : "#3E6EA8") + `<circle cx="152" cy="232" r="11" fill="${A >= 4 ? "#7BFFE0" : B >= 5 ? "#3F8CFF" : "#8FE3FF"}" stroke="#1B2036" stroke-width="5"/>` : C >= 3 ? `<path d="M124 236Q138 220 152 236Q166 220 182 236Q180 256 166 254Q152 250 152 240Q150 252 136 254Q122 252 124 236Z" fill="${C >= 5 ? "#FFE27A" : "#FFE3F6"}" stroke="#2C1407" stroke-width="4"/>` : "";
  // Sitz: Felsen oder Tentakelwesen, bei Popseidon eine Welle
  const wf = A >= 5 ? "#24123E" : A >= 4 ? "#2A2140" : "#3A2B66", sitz: Teil[] = tief ? [
    { id: "t1", um: [96, 300], svg: tentakel("M104 300C72 296 40 300 30 270C24 248 40 236 52 246", A >= 5 ? "#5B2BA8" : "#5B4A9E") + (A >= 4 ? [[62, 297], [40, 286]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#7BFFE0"/>`).join("") : "") },
    { id: "t2", um: [214, 300], svg: tentakel("M204 300C238 298 268 300 278 272C284 252 270 240 258 250", A >= 5 ? "#5B2BA8" : "#5B4A9E") + (A >= 4 ? [[248, 297], [270, 286]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#7BFFE0"/>`).join("") : "") },
    { id: "t3", um: [120, 312], svg: tentakel("M124 310C104 322 80 330 62 318", A >= 5 ? "#4B2394" : "#4B3D8A", 17) + tentakel("M188 310C208 322 232 330 250 318", A >= 5 ? "#4B2394" : "#4B3D8A", 17) },
    { id: "sitz", svg: teil("M78 304C76 270 108 252 154 252C202 252 232 270 230 304C228 326 196 332 154 332C112 332 80 326 78 304Z", wf, { ...kalt, s: 11, h: 5 }) + schein(154, 298, 54, A >= 5 ? "#FFE23C" : "#7BFFE0", 0.4) + teil("M116 296Q132 284 144 300Q130 310 116 296Z", "#FFFFFF", { ...kalt, s: 0, h: 0, k: 4.5 }) + teil("M192 296Q176 284 164 300Q178 310 192 296Z", "#FFFFFF", { ...kalt, s: 0, h: 0, k: 4.5 }) + (A >= 4 ? [100, 126, 182, 208].map((x) => g(`translate(${x} ${x < 110 || x > 200 ? 276 : 262})`, teil("M-8 4L0-18L8 4Z", A >= 5 ? GOLD : "#7BFFE0", { ...kalt, s: 3, h: 2, k: 4.5 }))).join("") : "") },
  ] : [{ id: "sitz", svg: B >= 5 ? teil("M54 326C40 306 62 288 84 296C96 276 126 276 138 290C160 274 194 276 204 294C228 284 252 300 246 326Z", "#3FA8F0", { ...kalt, s: 10, h: 6, innen: strich("M62 312Q80 296 96 312T130 312T166 312T202 312T240 312", 6, "#fff", 0.9) }) + funkel(70, 286, 9) + funkel(232, 284, 8)
    : teil("M76 326C62 306 84 284 112 284C130 274 178 274 196 286C222 288 236 308 226 326Z", B >= 3 ? "#BFE9FA" : "#5B6785", { ...kalt, s: 11, h: 6, innen: B >= 3 ? strich("M100 320L118 296L130 312M176 322L190 298L206 316", 4, "#fff", 0.9) : strich("M96 316Q112 304 128 316M170 318Q186 306 202 318", 5, "#7FBF6A") }) + (B >= 3 ? [[82, 320, -24], [224, 320, 22]].map(([x, y, d]) => g(`translate(${x} ${y}) rotate(${d})`, kristall(B >= 4 ? 48 : 34, 11, "#8FDDF7"))).join("") : "") }];
  const teile: Teil[] = [...sitz, ...(tief ? [] : fischschwanz(schwanzf, flf)), { id: "koerper", um: [152, 300], svg: "" },
    { id: "rumpf", an: "koerper", svg: g("translate(0 -8)", rumpf({ fell: haut, hell: bauch, kleid })) },
    ...(tief ? [{ id: "beine", an: "koerper", svg: arm("M126 262C108 272 106 288 118 292", haut, 20) + arm("M180 262C200 272 202 288 190 292", haut, 20) }] : []),
    { id: "kopf", an: "koerper", um: [156, 190], svg: g(`translate(157 ${B >= 5 || A >= 5 ? 122 : 116}) scale(${B >= 5 || A >= 5 ? 0.88 : 0.9})`, kopf(kopfVon(l))) }];
  // Dreizack in beiden Händen, Drehpunkt an der Brust
  const mitArm = vor(teile, "kopf", ...(B >= 4 || A >= 4 ? [{ id: "platten", an: "koerper", svg: schulter(112, 208, B >= 5 ? GOLD : B >= 4 ? "#DFF6FF" : "#4B3A8E", -24) }] : []));
  mitArm.push({ id: "waffe", an: "koerper", um: [164, 240], svg: g("translate(208 240)", dreizack(l, 0.96)) },
    { id: "haende", an: "waffe", svg: arm("M118 220C116 246 124 254 136 250", haut, 18) + (C >= 3 ? band(122, 244, 30, GOLD, 13) : "") + faust(142, 244, -8, bauch) + arm("M184 218C198 226 206 234 206 240", haut, 18) + faust(206, 243, -8, bauch) });
  const noten: Teil[] = C >= 3 ? [0, 1, 2, ...(C >= 5 ? [3] : [])].map((i) => ({ id: "n" + i, an: "koerper", um: [0, 0] as [number, number], svg: notenzeichen(C >= 5 ? GOLD : i % 2 ? "#FFE27A" : "#FF9BE8", 0.82) })) : [];
  const harfe: Teil[] = C >= 4 ? [{ id: "horn", um: [70, 300], svg: g("translate(66 286) rotate(-16)", schein(0, 0, 60, C >= 5 ? GOLD : "#FF9BE8", 0.4) + muschel(C >= 5 ? "#FFE9A8" : "#FFB0DE", C >= 5 ? 1 : 0.86)) }] : [];
  const flott = [...harfe, ...mitArm, ...noten];
  return { teile: flott, karte: tief || B >= 5 || C >= 5 ? "translate(2 36) scale(.86)" : "translate(-8 26) scale(.9)", muendung: [{ an: "waffe", x: 322, y: 240, blitz: B >= 2 ? "plasma" : "blasen", farbe: "#8FE3FF", k: 0.75 }], bewegung: (p) => {
    const q = ruhe(p), z = klemm(p.ziel, -62, 62) * p.wach + (1 - p.wach) * -38 - (p.alter < 0.6 ? 0 : 0), r = stoss(p.alter, 0.26), holt = p.wach * weich(klemm(p.alter / Math.max(0.2, p.takt * 0.8), 0, 1)) * 10, a = (z * Math.PI) / 180, v = r * 34 - holt;
    const aus: Record<string, Lage> = { ...q, waffe: { r: z, x: Math.cos(a) * v, y: Math.sin(a) * v }, koerper: { ...q.koerper, r: r * 6 - holt * 0.25, y: Math.sin(p.t * 2) * (tief ? 3 : 1) }, kopf: { r: (q.kopf.r ?? 0) + z * 0.1 + r * 4, y: q.kopf.y }, flosse: { r: Math.sin(p.t * 3) * 12 - r * 10 }, t1: { r: Math.sin(p.t * 2) * 7 + r * 8 }, t2: { r: Math.sin(p.t * 2 + 1.6) * 7 - r * 8 }, t3: { r: Math.sin(p.t * 1.7 + 0.8) * 2 }, horn: { sx: 1 + Math.sin(p.t * 4) * 0.04, sy: 1 + Math.sin(p.t * 4) * 0.04 } };
    noten.forEach((n, i) => { const w = (p.t * 0.28 + i / noten.length) % 1; aus[n.id] = { x: 196 + Math.sin(w * 7 + i) * 26 + w * 86 - (i % 2) * 190, y: 150 - w * 130 + (i % 2) * 40, r: Math.sin(w * 9) * 14, a: Math.min(1, w * 5, (1 - w) * 4) }; });
    return aus;
  } };
}
export { schaedel, zahnkranz, platte };
