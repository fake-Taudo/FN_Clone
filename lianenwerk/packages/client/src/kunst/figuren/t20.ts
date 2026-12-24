// T20 Desperado: Hut, Augenmaske, rotes Halstuch. Ab Stufe 3: oben Revolver, Mitte Gewehr, unten Schrotflinte.
import { FELL, GOLD, HELL, KONTUR_KALT, STAHL, arm, dunkler, faust, g, glanz, heller, kalt, klemm, kreis, platte, ruhe, schein, stoss, strich, teil, type Bewegung, type Figur, type KopfOpt, type Stufen, type Teil } from "./bau";
import { affe, guertel, haende, halstuch, umhangform, vor, weste, zielen, zweihand } from "./affe";
import { flammenform, zacken } from "../symboleUpgrades";

/** Revolver entlang +x, Griff bei (0,0), Lauf etwa 70 lang. */
export function revolver(st: number, k = 1): string {
  const f = st >= 5 ? "#FF8A1E" : st >= 4 ? "#C5CFE2" : st >= 3 ? "#8B94A8" : "#6E7687", griff = st >= 5 ? "#5A1E12" : st >= 4 ? "#F2E2B0" : "#8A5630", lauf = st >= 3 ? 82 : 66;
  return g(`scale(${k})`, (st >= 5 ? schein(40, -16, 52, "#FF6A1E", 0.55) : "") + teil("M-14-10L12-8L4 26C2 34-20 34-22 26Z", griff, { s: 5, h: 3 }) + teil(`M-16-26H26V-24H${lauf}C${lauf + 5}-24 ${lauf + 5}-8 ${lauf}-8H30L24-2H-12C-20-6-22-20-16-26Z`, f, { ...kalt, s: 6, h: 4, innen: strich(`M30-16H${lauf}`, 3.5, dunkler(f, 0.4)) })
    + teil(platte(-2, -29, 27, 28, 7), st >= 5 ? "#FFD23C" : heller(f, 0.2), { ...kalt, s: 4, h: 3, k: 5, innen: strich("M6-30V0M15-30V0", 4, KONTUR_KALT) }) + teil(`M${lauf - 8}-24V-32H${lauf}V-24Z`, f, { ...kalt, s: 0, h: 0, k: 4.5 }) + strich("M-14-28L-24-36", 11, KONTUR_KALT) + strich("M-14-28L-24-36", 4, f) + strich("M4 0C6 12 18 12 20-2", 4.5, KONTUR_KALT)
    + (st >= 5 ? g(`translate(${lauf - 6}-36) scale(.36) rotate(12)`, flammenform()) + g("translate(42-34) scale(.28) rotate(8)", flammenform()) : ""));
}
/** Langes Gewehr entlang +x um (0,0), Mündung bei x ≈ 134. */
export function gewehr(st: number): string {
  const holz = st >= 5 ? "#F6F0E0" : st >= 4 ? "#6B3A20" : "#8A5630", lauf = st >= 5 ? GOLD : st >= 4 ? "#C5CFE2" : "#7D879B";
  return teil("M-10-9H132C137-9 137 3 132 3H-10Z", lauf, { ...kalt, s: 4, h: 3 }) + teil("M-74 26C-80 6-72-6-54-8L-8-12H70V8H18L-8 14L-40 20C-52 24-60 32-74 26Z", holz, { ...(st >= 5 ? kalt : {}), s: 7, h: 4, innen: st >= 5 ? strich("M-66 14C-50-2-20 0 60-2", 5, GOLD) : strich("M-60 6Q-30-2 60-2", 3.5, dunkler(holz, 0.4)) })
    + teil(platte(-18, -17, 40, 18, 5), lauf, { ...kalt, s: 4, h: 3, k: 5 }) + strich("M-2 10C0 24 18 24 20 10", 5, KONTUR_KALT) + teil("M118-9V-19H126V-9Z", lauf, { ...kalt, s: 0, h: 0, k: 4.5 }) + (st >= 4 ? teil(platte(-20, -38, 54, 15, 7), "#4A5268", { ...kalt, s: 4, h: 3, k: 5 }) + teil(kreis(34, -30, 10), "#7FE3FF", { ...kalt, s: 0, h: 0, k: 4.5 }) + strich("M-6-23V-16M20-23V-16", 7, KONTUR_KALT) : "");
}
/** Schrotflinte entlang +x um (0,0), Mündung bei x ≈ 104. */
export function flinte(st: number): string {
  const holz = st >= 5 ? "#2B2438" : st >= 4 ? "#4A2A22" : "#8A5630", lauf = st >= 5 ? "#8E6BE0" : st >= 4 ? "#59627F" : "#7D879B";
  return g(`scale(${1 + (st - 3) * 0.08})`, teil("M4-15H100C105-15 105-3 100-3H4Z", lauf, { ...kalt, s: 4, h: 3 }) + teil("M4-3H100C105-3 105 9 100 9H4Z", dunkler(lauf, 0.14), { ...kalt, s: 4, h: 2 }) + teil("M-70 28C-76 8-66-6-48-10L10-18V14L-8 16L-38 22C-50 26-58 34-70 28Z", holz, { ...(st >= 5 ? kalt : {}), s: 7, h: 4, innen: st >= 5 ? strich("M-60 14C-40-2-20-2 8-2", 5, "#C77BFF") : "" })
    + teil(platte(30, 2, 44, 17, 7), holz, { ...(st >= 5 ? kalt : {}), s: 5, h: 3, k: 5.5, innen: strich("M42 0V22M53 0V22M64 0V22", 3.5, dunkler(holz, 0.45)) }) + strich("M-6 12C-4 26 12 26 14 12", 5, KONTUR_KALT) + (st >= 4 ? teil(kreis(8, -8, 9), st >= 5 ? "#C77BFF" : "#E2322B", { ...kalt, s: 3, h: 0, k: 4.5, innen: glanz(11, -11, 3, 2) }) : ""));
}
/** Breitkrempiger Hut (Kopfkoordinaten). */
export function hut(farbe: string, band: string, o: { zier?: string; kaputt?: boolean } = {}): string {
  return teil(o.kaputt ? "M-132-34L-112-46C-70-62-50-62-2-62C52-62 92-66 122-52L134-30L112-36L104-22C60-30 30-32 0-32C-40-32-70-28-100-14L-108-28Z" : "M-134-38C-120-66-74-62-2-62C62-62 112-72 132-44C120-20 62-32 0-32C-52-32-116-12-134-38Z", farbe, { s: 8, h: 4 })
    + teil("M-66-56C-72-108-46-134-14-122C-2-116 10-116 22-122C54-134 76-106 68-56C30-46-30-44-66-56Z", farbe, { s: 10, h: 5, innen: strich("M-20-122Q2-96 26-122", 5, dunkler(farbe, 0.4)) }) + strich("M-69-66Q0-46 71-66", 21) + strich("M-69-66Q0-46 71-66", 12, band) + (o.zier ?? "");
}
const stern = (x: number, y: number, r: number, f = GOLD): string => teil(zacken(x, y, r, r * 0.45, 5), f, { s: r * 0.2, h: 3, k: 5 });
/** Augenmaske im Gesicht, hinter den Augen. */
const augenmaske = (f: string): string => teil("M-66-34C-40-58 0-54 14-34C28-56 66-56 80-28C86-8 82 12 72 20C54 30 30 26 14 16C-4 30-38 32-54 20C-66 8-72-14-66-34Z", f, { s: 0, h: 0, k: 4.5 });
const mundtuch = (f: string): string => teil("M-58 26C-30 36 48 36 76 22C78 48 60 78 14 88C-30 82-56 56-58 26Z", f, { s: 7, h: 3, innen: strich("M-40 44Q10 56 62 40", 4, dunkler(f, 0.4)) });

/** Patronengurt quer über die Brust; auf Stufe 2 zwei gekreuzte. */
const patronengurt = (n: number): string => ["M112 208L196 278", "M196 208L112 278"].slice(0, n).map((d) => strich(d, 17, "#4A2A1C") + strich(d, 9, "#FFC531").replace("/>", ` stroke-dasharray="7 7"/>`)).join("");

export function desperado(l: Stufen): Figur {
  const { A, B, C } = l, w = A >= 3 ? 1 : B >= 3 ? 2 : C >= 3 ? 3 : 0, st = [0, A, B, C][w];
  const hutfarbe = w === 1 ? ["#4A3A34", "#2E2B36", "#E2701E"][st - 3] : w === 2 ? ["#6E7A4A", "#C9A36A", "#FBF6EA"][st - 3] : w === 3 ? ["#9A5A32", "#2B2430", "#3A2A5C"][st - 3] : "#7A4A2C";
  const band = w === 1 ? ["#C5CFE2", "#C5CFE2", "#FFE27A"][st - 3] : w === 2 ? ["#3A3F2A", "#6B3A20", GOLD][st - 3] : w === 3 ? ["#FFC21E", "#E2322B", "#C77BFF"][st - 3] : C === 2 ? "#8E5FD8" : C === 1 ? "#4F9BFF" : "#3A2015";
  const tuch = w === 1 && st >= 5 ? "#FFB52E" : w === 2 ? ["#3F7A4A", "#8E2A2A", GOLD][st - 3] : w === 3 && st >= 5 ? "#6A3BC4" : "#D9302B";
  const geist = w === 3 && st >= 5, kopfteil: KopfOpt = { miene: "grimmig", dreh: -4, schopf: false, ...(geist ? { fell: "#33284A", hell: "#4A3A6E", braue: null, augen: [[-22, -4], [44, -5]].map(([x, y]) => schein(x, y, 30, "#C77BFF", 0.8) + teil(`M${x - 24} ${y - 12}Q${x} ${y + (x < 0 ? -4 : -22)} ${x + 24} ${y + (x < 0 ? -2 : -14)}Q${x + 14} ${y + 16} ${x - 6} ${y + 14}Q${x - 20} ${y + 8} ${x - 24} ${y - 12}Z`, "#F2D9FF", { ...kalt, s: 0, h: 0, k: 4 })).join("") } : { gesicht: augenmaske(w === 2 && st >= 5 ? "#C98A14" : "#2E2B36") }),
    vorn: (w === 3 && st >= 4 ? mundtuch(tuch) : "") + hut(hutfarbe, band, { kaputt: w === 3 && st >= 4, zier: w === 1 && st >= 5 ? g("translate(-38 -118) rotate(-20) scale(.8)", flammenform()) + g("translate(40 -122) rotate(16) scale(.9)", flammenform()) + g("translate(0 -128) scale(1.05)", flammenform()) : w === 2 && st >= 4 ? stern(0, -80, 22, st >= 5 ? GOLD : "#E6ECF8") : B === 2 ? stern(0, -58, 15) : B === 1 ? teil("M44-66C60-96 72-120 96-134C98-108 88-82 60-58Z", "#E6ECF8", { s: 5, h: 3, k: 5 }) : A === 2 ? [0, 1, 2].map((i) => teil(kreis(-34 + i * 34, -56 + (i === 1 ? 4 : 0), 7), GOLD, { s: 2, h: 2, k: 4 })).join("") : "" }) };
  const mantel = w === 1 ? ["#5A4438", "#3A3644", "#A83218"][st - 3] : w === 2 ? ["#5B6B3E", "#8A5A34", "#F2E8D0"][st - 3] : w === 3 ? ["#B5562E", "#33283A", "#33284A"][st - 3] : undefined, fell = geist ? "#33284A" : FELL, hell = geist ? "#6A55A0" : HELL, poncho = w === 3 && st <= 4;
  let teile = affe({ fell, hell, kopf: kopfteil, ky: 118, schwanz: null, anzug: w === 1 && st >= 4 ? "#4A4658" : undefined, stiefel: w ? (w === 2 && st >= 5 ? "#C9A36A" : "#4A2A1C") : undefined, umhang: w && !poncho ? umhangform(mantel!, geist ? "" : "") : undefined,
    kleid: (w && !poncho ? weste(mantel!) : "") + (w === 0 && A >= 1 ? patronengurt(A) : "") + guertel("#4A2A1C", w === 2 && st >= 5 ? GOLD : w ? STAHL : GOLD, 280),
    davor: poncho ? teil("M106 204C84 226 72 252 70 274L92 268L104 282L122 270L140 286L158 272L176 286L192 270L208 280L232 270C228 246 216 222 196 204Q150 226 106 204Z", mantel!, { s: 9, h: 4, innen: strich("M78 250Q150 272 226 248", 9, st >= 4 ? "#E2322B" : "#FFD23C") + strich("M88 232Q150 252 216 230", 4, "#F6EFD8") }) + halstuch(tuch) : halstuch(tuch) + (w === 2 && st >= 4 ? stern(184, 252, 15, st >= 5 ? GOLD : "#E6ECF8") : "") });
  const aermel = w ? (poncho ? fell : mantel!) : fell, zwei = w === 1 && st >= 4;
  if (w === 2 || w === 3) {
    teile.push(...zweihand(g(w === 2 ? "translate(196 232)" : "translate(204 236)", w === 2 ? gewehr(st) : flinte(st)), haende({ farbe: aermel, hell, hx: 176, hy: 252, vx: w === 2 ? 244 : 254, vy: 248 })));
    if (geist || (w === 2 && st >= 5)) teile.unshift({ id: "aura", svg: schein(155, 200, 155, geist ? "#8E4BFF" : "#FFD75A", 0.35) });
    return { teile, karte: "translate(2 38) scale(.88)", bewegung: zielen({ rueck: w === 3 ? 20 : 16, dauer: 0.28 }), muendung: [{ an: "waffe", x: w === 2 ? 336 : 310 + (st - 3) * 9, y: w === 2 ? 229 : 232, blitz: geist ? "plasma" : "feuer", farbe: geist ? "#C77BFF" : undefined, k: w === 3 ? 0.95 : 0.7 }] };
  }
  // Revolver: vorderer Arm zielt, der hintere hält die Hutkrempe oder den zweiten Revolver
  const rk = st >= 3 ? 1.2 : 1.12;
  const waffe: Teil[] = [{ id: "waffe", an: "koerper", um: [180, 224], svg: arm("M180 224C200 232 218 230 236 226", aermel) }, { id: "colt", an: "waffe", um: [250, 220], svg: g("translate(250 222)", revolver(st, rk)) }, { id: "hand", an: "waffe", svg: faust(248, 226, 4, hell) }];
  const zweiter: Teil[] = zwei ? [{ id: "waffe2", an: "koerper", um: [126, 230], svg: arm("M124 226C120 258 160 272 200 264", aermel) }, { id: "colt2", an: "waffe2", um: [214, 260], svg: g("translate(214 262)", revolver(st, rk)) }, { id: "hand2", an: "waffe2", svg: faust(212, 266, 4, hell) }] : [];
  teile = zwei ? [...teile, ...waffe, ...zweiter] : [...vor(teile, "rumpf", { id: "armH", an: "koerper", um: [122, 222], svg: arm("M122 224C100 236 88 252 96 268C100 276 108 278 116 276", aermel) + faust(118, 274, 60, hell) }), ...waffe];
  if (st >= 5) teile.unshift({ id: "aura", svg: schein(155, 190, 160, "#FF8A1E", 0.4) });
  const bewegung: Bewegung = (p) => {
    const q = ruhe(p), z = klemm(p.ziel, -66, 66) * p.wach + (1 - p.wach) * 34, eins = !zwei || p.nr % 2 === 1, r = stoss(p.alter, 0.16), r1 = eins ? r : 0, r2 = eins ? 0 : r, a = (z * Math.PI) / 180;
    // Kunststück nach dem Kampf: der Revolver dreht sich um den Finger
    const dreh = p.wach > 0 && p.wach < 1 && p.alter > 0.9 ? (1 - p.wach) * -720 : 0;
    return { ...q, waffe: { r: z - r1 * 16, x: -Math.cos(a) * r1 * 8, y: -Math.sin(a) * r1 * 8 }, colt: { r: dreh }, waffe2: { r: z * 0.9 - r2 * 16, x: -Math.cos(a) * r2 * 8 }, colt2: { r: dreh }, koerper: { ...q.koerper, r: -r * 3 }, kopf: { r: (q.kopf.r ?? 0) + z * 0.12 - r * 3, y: q.kopf.y }, umhang: { r: Math.sin(p.t * 2.6) * 3 - r * 8 }, schwanz: { r: (q.schwanz.r ?? 0) + r * 8 }, aura: { a: 0.7 + 0.3 * Math.sin(p.t * 5) } };
  };
  const mx = 250 + (st >= 3 ? 86 : 70) * rk;
  return { teile, karte: st >= 5 ? "translate(2 56) scale(.82)" : "translate(0 40) scale(.86)", bewegung, muendung: [{ an: "waffe", x: mx, y: 205, blitz: "feuer", k: 0.6 }, ...(zwei ? [{ an: "waffe2", x: mx - 36, y: 245, blitz: "feuer" as const, k: 0.6 }] : [])] };
}
