// T04 Biestzähmer: dunkler Lockenkopf mit Halstuch und Hakenstab, wirft Knochen. Ab Stufe 3 trägt er die Farben seiner
// Tiere: oben Haihaube, Orcakapuze und Megalodonkiefer, Mitte Federkamm und Echsenschädel, unten Falkner und Federumhang.
import { DUNKEL, GOLD, KONTUR_KALT, arm, band, dunkler, faust, g, glanz, glied, heller, kalt, klemm, kreis, schein, strich, teil, type Figur, type KopfOpt, type Stufen, type Teil } from "./bau";
import { affe, guertel, vor, werferarme, weste } from "./affe";
import { wurf } from "./t01";

const NACHT = "#4A2A1C", GESICHT = "#B97B4A", BEIN = "#F6EBD2";
/** Lockenschopf hinter und über dem Kopf (Kopfkoordinaten). */
const locken = (f = "#2F1A14"): string => [[-62, -84, 32], [-22, -112, 36], [28, -112, 36], [66, -82, 30], [-88, -48, 24], [88, -46, 22], [4, -84, 44]].map(([x, y, r]) => teil(kreis(x, y, r), f, { s: 8, h: 4, k: 6, innen: strich(`M${x - r * 0.5} ${y + r * 0.1}A${r * 0.5} ${r * 0.5} 0 1 1 ${x + r * 0.2} ${y + r * 0.46}`, 5, heller(f, 0.16)) })).join("");
/** Halstuch, das Mund und Kinn bedeckt. */
const tuch = (f: string): string => teil("M-72 26C-40 38 46 36 88 18C96 44 88 78 62 92C24 108-30 106-58 88C-80 74-82 44-72 26Z", f, { s: 9, h: 5, innen: strich("M-70 50Q8 72 90 44M-62 72Q8 94 78 68", 5, dunkler(f, 0.4)) });
export const zahn = (x: number, y: number, k = 1, dreh = 0, f = BEIN): string => g(`translate(${x} ${y}) rotate(${dreh}) scale(${k})`, teil("M-9-10H9C9 4 5 14 0 22C-5 14-9 4-9-10Z", f, { s: 3, h: 2, k: 5 / k }));
export const feder = (x: number, y: number, k: number, dreh: number, f: string, spitze = dunkler(f, 0.5)): string => g(`translate(${x} ${y}) rotate(${dreh}) scale(${k})`, teil("M0 6C-20-14-20-54 0-84C20-54 20-14 0 6Z", f, { s: 6, h: 4, k: 6 / k, innen: `<path d="M-24-56L0-46L24-56V-90H-24Z" fill="${spitze}"/>` + strich("M0 4V-70", 4, dunkler(f, 0.45)) }));
/** Zahnkette mit Kragen (Figurkoordinaten). */
const kette = (f: string, zaehne = BEIN, n = 6): string => teil("M104 204C124 222 180 222 200 202L206 218C182 240 124 240 98 220Z", f, { s: 5, h: 3 }) + Array.from({ length: n }, (_, i) => { const q = i / (n - 1); return zahn(106 + q * 92, 224 + Math.sin(q * Math.PI) * 14, 0.72, (0.5 - q) * 26, zaehne); }).join("");
/** Knochen um (0,0), etwa 80 lang. */
export const knochen = (k = 1, f = BEIN): string => g(`scale(${k})`, teil("M-24-7C-26-22-44-20-42-6C-54-2-50 16-38 14C-36 26-20 22-22 8H22C20 24 38 24 38 12C52 14 52-2 42-6C44-20 26-22 24-7Z", f, { s: 5, h: 3, k: 6 / k }));
/** Hakenstab, Griff bei (0,0). */
const stab = (holz: string, haken: string, zier = ""): string => glied("M0 92L6-104", holz, 11) + strich("M-4 40l14 4M-3 20l14 4M-2-60l14 4M-1-76l14 4", 6, dunkler(holz, 0.5)) + glied("M6-104C4-150 58-152 54-112C52-98 40-94 32-100", haken, 11) + zier;
/** Kapuze aus einem Tierkopf: offenes Maul über dem Gesicht. */
function maul(f: string, o: { bauch?: string; zahn?: number; flosse?: boolean; auge?: string; fleck?: string; kamm?: string; nr?: number } = {}): { hinten: string; vorn: string } {
  const z = o.zahn ?? 1, reihe = Array.from({ length: 8 }, (_, i) => { const q = i / 7; return zahn(-74 + q * 154, -42 - Math.sin(q * Math.PI) * 26, 0.92 * z, (0.5 - q) * 44); }).join("");
  return {
    hinten: (o.flosse ? teil("M-10-120C-22-160-6-186 24-194C18-170 34-142 58-124Z", f, { ...kalt, s: 8, h: 4 }) : "") + (o.kamm ?? "") + teil("M-100 30C-126 40-128 70-104 88C-84 82-72 66-72 46Z", f, { ...kalt, s: 6, h: 3 }),
    vorn: teil("M-94 40C-120-46-84-134 4-136C86-136 128-74 122-32C104-54 74-72 30-74C-30-76-70-52-76-10C-78 14-72 30-64 44C-76 56-90 52-94 40Z", f, { ...kalt, s: 12, h: 6, innen: (o.fleck ?? "") + (o.bauch ? `<path d="M-100 44C-94-40-50-84 24-82C78-80 110-58 124-28L128-6L-60 60Z" fill="${o.bauch}"/>` : "") }) + reihe
      + [-1, 1].map((s) => teil(kreis(s * 52 + 10, -94, 12), o.auge ?? "#FFFFFF", { ...kalt, s: 3, h: 0, k: 5, innen: `<ellipse cx="${s * 52 + 13}" cy="-92" rx="4.500" ry="7" fill="#1B2036"/>` }) + strich(`M${s * 52 + 10 - s * 20} -106L${s * 52 + 10 + s * 14} -112`, 6, KONTUR_KALT)).join(""),
  };
}

export function biestzaehmer(l: Stufen): Figur {
  const { A, B, C } = l, w = A >= 3 ? 1 : B >= 3 ? 2 : C >= 3 ? 3 : 0, st = [0, A, B, C][w];
  const tf = w === 1 ? ["#3D8BB8", "#1F2A3C", "#2C5F7E"][st - 3] : w === 2 ? ["#7A4FB0", "#7A3E1E", "#C2302C"][st - 3] : w === 3 ? ["#B5673A", "#2B2F3D", "#C2571E"][st - 3] : A ? "#2F9CA8" : B ? "#5FA62C" : C ? "#C98A45" : "#2E8E9A";
  let kopf: KopfOpt = { fell: NACHT, hell: GESICHT, miene: "grimmig", dreh: -4, schopf: false, mund: false, braue: "#1E0E0A", hinten: locken(), vorn: tuch(tf) + (C >= 1 && !w ? feder(70, -70, 0.9, 38, "#F6EFD8", "#4A5268") : "") + (B >= 1 && !w ? feder(-78, -62, 0.86, -44, "#6CBF2E", "#2E7D2A") : "") };
  let ky = 120, kk = 0.94, karte = "translate(42 34) scale(.86)";
  if (w === 1) { const m = maul(["#8FA6BE", "#232A3A", "#5A7E94"][st - 3], { bauch: ["#EAF1F8", "#F4F8FF", "#E2D6C0"][st - 3], flosse: true, zahn: st >= 5 ? 1.4 : 1.05, auge: st >= 5 ? "#FFC531" : "#fff", fleck: st === 4 ? `<ellipse cx="66" cy="-112" rx="26" ry="12" fill="#F4F8FF" transform="rotate(24 66 -112)"/><ellipse cx="-50" cy="-112" rx="24" ry="11" fill="#F4F8FF" transform="rotate(-24 -50 -112)"/>` : st >= 5 ? strich("M-70-100L-50-120M-88-70L-66-84M84-96L64-118", 7, "#2F4A5A") : "" }); kopf = { ...kopf, hinten: m.hinten, vorn: tuch(tf) + m.vorn }; ky = 138; kk = st >= 5 ? 0.92 : 0.88; karte = "translate(44 48) scale(.8)"; }
  if (w === 2 && st === 3) kopf = { ...kopf, hinten: [-64, -40, -16, 8, 32, 56].map((d, i) => feder(-24 + i * 10, -84, 1.06, d, i % 2 ? "#8E5FD0" : "#4FC3E8", "#2B1B4C")).join("") + locken(), vorn: tuch(tf) };
  if (w === 2 && st >= 4) {
    // Schädelhelm einer Echse
    const f = st >= 5 ? "#FFE6B0" : BEIN, zf = "#FFFFFF";
    kopf = { ...kopf, hinten: (st >= 5 ? [-70, -44, -18, 8, 34].map((d, i) => g(`translate(${-46 + i * 26} -98) rotate(${d + 18})`, teil("M-15 10L0-62L15 10Z", i % 2 ? "#FF7A1E" : "#C2302C", { s: 5, h: 4 }))).join("") : [-56, -28, 0].map((d, i) => g(`translate(${-50 + i * 26} -98) rotate(${d})`, teil("M-12 10L0-44L12 10Z", "#7A3E1E", { s: 5, h: 4 }))).join("")) + teil("M-94-8C-124 6-126 50-102 72C-84 62-78 40-80 14Z", NACHT, { s: 6, h: 3 }),
      vorn: tuch(tf) + teil("M-96 36C-112-54-76-128 6-130C74-132 142-112 150-62C152-46 144-34 130-32C94-52 50-62 14-58C-34-54-66-34-72 4C-74 22-70 32-66 42C-78 50-92 48-96 36Z", f, { s: 13, h: 6, innen: strich("M-80-40Q-60-80-26-92M96-104L108-88", 6, dunkler(f, 0.3)) }) + teil("M-22-108C-6-118 18-114 26-100C20-86-8-80-22-90Z", st >= 5 ? "#C2302C" : "#3A1E14", { s: 0, h: 0, k: 5.5, innen: st >= 5 ? glanz(4, -98, 8, 6, 0, 0.8) : "" }) + `<ellipse cx="122" cy="-86" rx="7" ry="5" fill="#3A1E14"/>` + [-52, -24, 6, 38, 70, 100, 126].map((x, i) => zahn(x, -44 + Math.abs(x - 40) * 0.12 - (i > 3 ? 8 : 0), st >= 5 ? 1.2 : 1, (40 - x) * 0.12, zf)).join("") };
    ky = 134; karte = "translate(36 48) scale(.8)";
  }
  if (w === 3 && st === 3) kopf = { ...kopf, vorn: tuch(tf) + teil("M-96-30C-92-92-46-124 6-122C62-120 98-84 98-34C60-60-50-62-96-30Z", "#8A5630", { s: 10, h: 6 }) + teil("M-112-18C-70-62 70-64 122-26C98-20 80-24 58-32C20-42-40-40-82-20C-96-14-106-12-112-18Z", "#A8703E", { s: 5, h: 4 }) + feder(64, -78, 1.15, 34, "#F2C66A", "#7A3E1E") + feder(44, -84, 0.95, 14, "#FFF1D6", "#B5673A") };
  if (w === 3 && st === 4) kopf = { ...kopf, hinten: [-100, -76, -52, -28, 28, 52, 76, 100].map((d) => feder(0, 40, 1.3, d, "#2B2F3D", "#12151C")).join("") + locken("#1E1412"), vorn: tuch(tf) + teil("M-84-28C-50-60 50-64 92-34L88-16C50-40-46-38-82-10Z", "#C2302C", { s: 5, h: 4 }) + feder(-58, -52, 0.8, -26, "#F4F8FF", "#4A5268") + Array.from({ length: 8 }, (_, i) => { const q = i / 7; return teil(kreis(-74 + q * 158, 72 + Math.sin(q * Math.PI) * 32, 21), "#F4F8FF", { s: 6, h: 3, k: 5.5 }); }).join("") };
  if (w === 3 && st >= 5) kopf = { ...kopf, hinten: [-104, -80, -56, -32, -8].map((d, i) => feder(0, -30, 2, d, i % 2 ? "#FFB52E" : "#C2571E", "#7A1E1A")).join(""), vorn: tuch(tf) + teil("M-94 26C-116-54-72-126 6-128C70-128 110-88 116-44C146-40 158-16 146 14C132-6 114-14 96-16C76-44 44-60 8-60C-34-60-62-38-68-2C-70 18-68 28-64 38C-76 46-90 42-94 26Z", "#D9692A", { s: 13, h: 6, innen: strich("M-70-80L-52-62M-40-104L-28-82M0-114V-90", 6, "#7A1E1A") }) + teil("M112-46C146-42 160-16 146 16C134-6 116-14 96-16Z", GOLD, { s: 6, h: 4 }) + teil(kreis(62, -76, 13), "#FFF4D6", { s: 3, h: 0, k: 5, innen: `<ellipse cx="65" cy="-75" rx="5" ry="8" fill="#2C1407"/>` }) };
  if (w === 3) { ky = st >= 5 ? 142 : 128; kk = st >= 5 ? 0.86 : 0.92; karte = st >= 5 ? "translate(50 66) scale(.76)" : st === 4 ? "translate(44 46) scale(.82)" : "translate(42 40) scale(.84)"; }
  const holz = w === 1 ? "#5A7E94" : w === 2 ? "#6E4420" : "#8A5630", haken = w === 1 ? (st >= 5 ? GOLD : "#C5CFE2") : w === 2 ? BEIN : w === 3 && st >= 5 ? GOLD : "#A9B6CB";
  const zier = (A >= 2 || w === 1 ? zahn(6, -84, 1.1, 14) + zahn(-8, -80, 0.9, -8) : "") + (w === 3 || C >= 2 ? feder(4, -70, 0.7, 160, w === 3 && st >= 5 ? "#FFB52E" : "#F6EFD8") : "") + (w === 2 && st >= 4 ? teil("M-12-60L-28-76L-10-78Z", "#C2302C", { s: 3, h: 2, k: 5 }) : "");
  const wurfgut = g("translate(38 132) rotate(-34)", knochen(B >= 2 || w ? 1.1 : 0.96, w === 2 && st >= 5 ? "#FFE27A" : BEIN));
  const a = werferarme(wurfgut, { farbe: NACHT, hell: GESICHT, band: w ? tf : B >= 2 ? BEIN : undefined });
  const stabteil: Teil = { id: "stab", an: "koerper", um: [178, 222], svg: g("translate(246 226) rotate(7)", stab(holz, haken, zier)) + arm("M178 222C204 236 224 236 238 224", NACHT) + (w ? band(212, 234, 78, tf, 13) : "") + faust(246, 224, -6, GESICHT) };
  const umh = w === 1 ? umhang(["#6E8AA6", "#1B2232", "#3D6478"][st - 3], ["#EAF1F8", "#F4F8FF", "#E2D6C0"][st - 3]) : w === 2 ? umhang(["#5E3C94", "#6E3B1C", "#8E1F22"][st - 3], ["#4FC3E8", "#E0B070", "#FF9A2E"][st - 3], true) : w === 3 ? [250, 232, 214, 196, 178].map((d, i) => feder(112 + i * 11, 212, (st >= 5 ? 1.36 : 1.2) - i * 0.04, d, st >= 5 ? (i % 2 ? "#FFB52E" : "#C2571E") : st === 4 ? "#2B2F3D" : "#8A5630", st === 4 ? "#F4F8FF" : "#3A1E14")).join("") : undefined;
  let teile = affe({ fell: NACHT, hell: GESICHT, kopf, ky, kk, schwanz: null, schwanzFell: NACHT, umhang: umh,
    kleid: w ? weste(dunkler(tf, 0.12)) + guertel("#5A3418", w === 1 ? "#C5CFE2" : w === 2 ? BEIN : GOLD) : guertel("#5A3418", BEIN),
    davor: kette(tf, BEIN, w ? 7 : 5) });
  teile = vor(teile, "rumpf", stabteil);
  teile.push(...a.vorn);
  if (st >= 5) teile.unshift({ id: "aura", svg: schein(150, 190, 160, w === 1 ? "#5FD3FF" : w === 2 ? "#FF7A2A" : "#FFC76B", 0.34) });
  void DUNKEL;
  const W = wurf(0.5);
  return { teile, karte, bewegung: (p) => { const q = W(p); return { ...q, stab: { r: Math.sin(p.t * 1.6) * 3 - p.aktiv * 10, y: klemm(p.aktiv, 0, 1) * -16 }, umhang: { r: Math.sin(p.t * 2.2) * 3 }, aura: { a: 0.75 + Math.sin(p.t * 2.6) * 0.25 } }; }, muendung: [{ an: "rumpf", x: 232, y: 214 }] };
}
const umhang = (f: string, saum: string, zacken = false): string => teil(zacken ? "M114 204C84 236 60 276 56 308L78 298L88 314L104 300L120 314L140 300L164 306L178 208Z" : "M114 204C84 236 62 278 62 312C84 300 104 302 112 314C126 300 150 298 164 306L178 208Z", f, { s: 10, h: 4, innen: strich(zacken ? "M54 296L78 284L88 300L104 286L120 300L140 286L166 292" : "M58 300C84 286 104 288 112 300C126 286 150 284 168 292", 9, saum) + strich("M112 236Q94 266 90 292M138 240Q128 268 126 292", 4, dunkler(f, 0.4)) });
