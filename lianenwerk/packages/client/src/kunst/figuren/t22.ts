// T22 Druide: hellblondes Fell, Blatt im Haar, grüner Umhang mit Goldspange; wirft Dornen aus der offenen Hand.
// Ab Stufe 3: oben Sturmdruide, Mitte Dschungeldruide bis Waldgeist, unten Zorndruide bis Zornavatar.
import { GOLD, arm, dunkler, g, glanz, glied, handOffen, heller, kalt, kreis, schein, strich, teil, type Figur, type KopfOpt, type Lage, type Stufen, type Teil } from "./bau";
import { affe, guertel, schulter, vor } from "./affe";
import { blattform, flammenform } from "../symboleUpgrades";
import { funkeln, glutaugen, zaubern } from "./zauberei";

const BLOND = "#EFDCA0", HAUT = "#D08A45";
/** Dorn um (0,0), Spitze rechts. */
export const dorn = (farbe = "#7A4320", k = 1): string => g(`scale(${k})`, teil("M-34 0C-30-14-14-18 0-14L40 0L0 14C-14 18-30 14-34 0Z", farbe, { s: 7, h: 4, k: 5.5 / k, innen: strich("M-22-4Q0-10 22-2", 3.5, heller(farbe, 0.4)) }));
/** Kugelblitz um (0,0). */
export const blitzball = (r: number, farbe = "#E84BD8"): string => schein(0, 0, r * 2, farbe, 0.6) + teil(kreis(0, 0, r), farbe, { ...kalt, s: r * 0.2, h: 4, innen: `<circle r="${r * 0.62}" fill="#fff"/>` + strich(`M${-r} ${-r * 0.2}L${-r * 0.5} ${r * 0.1}L${-r * 0.6} ${r * 0.5}L${-r * 0.2} ${r}M${r * 0.2} ${-r}L${r * 0.1} ${-r * 0.55}L${r * 0.55} ${-r * 0.35}L${r} ${-r * 0.5}M${r * 0.9} ${r * 0.4}L${r * 0.45} ${r * 0.45}L${r * 0.3} ${r}`, 4, "#fff") });
/** Wirbelsturm um (0,0), Spitze unten, etwa 90 hoch. */
export const wirbel = (k: number, farbe = "#D9CFF5", rand = "#8E7BC9"): string => g(`scale(${k})`, teil("M-46-38C-46-52 46-52 46-38C46-26 34-20 28-14C32-8 24 0 18 4C20 12 12 18 8 24C10 32 2 42-6 46C-4 36-10 32-8 24C-16 18-16 10-14 4C-24-2-28-8-26-14C-38-20-46-28-46-38Z", farbe, { ...kalt, s: 8, h: 4, k: 5.5 / k, innen: strich("M-44-30Q0-14 44-30M-28-10Q2 2 30-12M-16 8Q2 16 20 6M-10 26Q0 32 10 24", 4, rand) }) + `<ellipse cy="-39" rx="36" ry="7" fill="${dunkler(rand, 0.2)}"/>`);
/** Dornenranke entlang eines Pfads. */
export const ranke = (d: string, w = 11, farbe = "#5B7A2A", blaetter: [number, number, number, number][] = []): string => glied(d, farbe, w) + blaetter.map(([x, y, r, k]) => g(`translate(${x} ${y}) rotate(${r}) scale(${k})`, blattform("#6CBF2E"))).join("");
const haar = (farbe: string): string => teil("M-34-74C-54-84-66-104-60-126C-48-114-36-112-28-114C-34-132-24-150-6-156C-6-142 2-132 12-128C22-140 38-144 52-138C44-128 44-118 50-110C38-104 40-88 32-74Z", farbe, { s: 8, h: 4 });

/** Weiter Umhang, der nach links ausschwingt. */
export const weitcape = (farbe: string, zier = ""): string => teil("M118 204C78 230 40 262 22 302C44 294 60 300 72 314C90 302 110 304 124 318C142 306 162 304 176 310L184 208Z", farbe, { s: 11, h: 4, innen: strich("M112 226Q74 258 62 298M136 238Q118 272 116 306", 4, dunkler(farbe, 0.42)) + zier });

function kopfVon(l: Stufen): KopfOpt {
  const { A, B, C } = l, b: KopfOpt = { fell: BLOND, hell: HAUT, braue: "#7A4320", schopf: false, dreh: -4, miene: "keck" };
  const blatt = (x: number, y: number, d: number, k = 0.62, f = "#4FA82E") => g(`translate(${x} ${y}) rotate(${d}) scale(${k})`, blattform(f)), zweig = strich("M-88-10C-96-34-84-52-66-62M-90-30L-108-42", 13) + strich("M-88-10C-96-34-84-52-66-62M-90-30L-108-42", 5, "#8A4A22");
  const bart = teil("M62 30C78 24 88 10 94 2C98 20 92 40 80 52C74 60 66 62 60 62Z", BLOND, { s: 5, h: 3, k: 5 }) + teil("M-62 26C-66 44-58 60-44 72C-56 70-74 60-78 44Z", BLOND, { s: 4, h: 3, k: 5 });
  const juwel = (f: string) => teil("M-14-62L4-86L22-62L4-40Z", f, { ...kalt, s: 5, h: 4, k: 5.5, innen: glanz(8, -70, 5, 6) });
  if (A >= 5) return { ...b, miene: "streng", hinten: teil("M-60-52C-100-70-116-104-104-140C-88-120-70-116-56-118C-60-140-40-160-14-164C-20-146-8-134 4-130C16-148 42-156 66-146C52-136 52-122 60-112C78-122 100-118 114-102C96-98 88-84 84-66Z", "#F1ECFF", { ...kalt, s: 9, h: 5 }), augen: glutaugen("#C77BFF"), vorn: bart + teil("M-94-22C-84-52-46-58-2-58C46-58 82-48 93-24L91-8C78-34 44-42-2-42C-46-42-80-32-94-6Z", "#8E5BE0", { ...kalt, s: 4, h: 3, k: 5.5 }) + juwel("#FF9BF6") };
  if (A >= 4) return { ...b, miene: "ruf", hinten: haar("#F6E9FF"), pupille: "#C02BB0", vorn: bart + strich("M-92-18Q-70-52-4-56T92-20", 15, "#1B2036") + strich("M-92-18Q-70-52-4-56T92-20", 6, "#E84BD8") + g("translate(0 -56)", blitzball(17)) };
  if (A >= 3) return { ...b, miene: "grimmig", hinten: g("rotate(-16)", haar("#E9E2F5")), pupille: "#5B3AA8", vorn: bart + strich("M-92-18Q-70-52-4-56T92-20", 15, "#1B2036") + strich("M-92-18Q-70-52-4-56T92-20", 6, "#B79BE8") + g("translate(2 -58) scale(.36)", wirbel(1)) };
  if (B >= 5) return { ...b, fell: "#6E8A3A", hell: "#7A5A2E", ohren: false, mund: false, hinten: [-1, 1].map((s) => g(`scale(${s} 1)`, glied("M50-66C68-92 76-116 74-148M66-98C86-104 98-116 104-134", "#7A4A22", 12))).join("") + blatt(-100, -8, -80, 0.9) + blatt(102, -10, 80, 0.8), haube: [[-70, -34, -64, 0.8], [-48, -62, -38, 0.9], [-16, -78, -14, 1], [20, -78, 12, 1], [52, -62, 36, 0.9], [76, -36, 62, 0.8]].map(([x, y, d, k], i) => blatt(x, y, d, k, i % 2 ? "#4FA82E" : "#3E8A2A")).join(""), augen: glutaugen("#8CF03C"), vorn: strich("M-22 50L-6 44L10 54L26 44L46 50", 6, "#8CF03C") + strich("M-60 26Q-40 60-6 70M80 14Q72 46 46 64", 6, "#5B3E1E") };
  if (B >= 4) return { ...b, miene: "froh", hinten: haar(BLOND), vorn: bart + strich("M-92-18Q-70-52-4-56T92-20", 16) + strich("M-92-18Q-70-52-4-56T92-20", 7, "#8A4A22") + [[-64, -50, -50], [-30, -62, -20], [36, -62, 16], [70, -46, 46]].map(([x, y, d]) => blatt(x, y, d, 0.52)).join("") + teil(kreis(4, -66, 16), "#FFC531", { s: 5, h: 4, k: 5, innen: glanz(9, -72, 5, 3.5) }) + teil(kreis(-48, -70, 11), "#E5312B", { s: 3, h: 3, k: 5 }) };
  if (B >= 3) return { ...b, miene: "grimmig", hinten: haar(BLOND), vorn: bart + strich("M-92-18Q-70-54-4-58T92-20", 20) + strich("M-92-18Q-70-54-4-58T92-20", 9, "#5B7A2A") + [[-76, -44, -60], [-44, -60, -30], [2, -70, 0], [44, -64, 24], [78, -44, 54]].map(([x, y, d]) => blatt(x, y, d, 0.56)).join("") };
  if (C >= 5) return { ...b, fell: "#2B1B22", hell: "#C9281E", miene: "zaehne", braue: null, hinten: teil("M-70 60C-120 50-138 4-128-30C-142-50-138-84-122-104C-114-88-104-82-92-84C-92-114-70-138-44-146C-42-126-30-114-16-114C-6-132 18-146 44-144C36-126 42-112 54-106C74-118 102-116 122-98C106-90 102-74 110-60C130-44 134 0 112 36C104 54 90 62 74 64Z", "#241620", { ...kalt, s: 10, h: 5 }) + g("translate(-54 -110) rotate(-24) scale(.7)", flammenform()) + g("translate(50 -112) rotate(18) scale(.8)", flammenform()), augen: glutaugen("#FFE23C"), vorn: strich("M-54-34L-2-14M76-40L26-16", 14, "#241620") + juwel("#FF3A2A") };
  if (C >= 4) return { ...b, miene: "zaehne", pupille: "#C9281E", hinten: teil("M-78 40C-112 24-122-16-110-46C-124-64-122-96-104-112C-98-94-86-84-74-84C-66-108-40-120-14-116C-6-104 14-104 24-114C48-118 68-104 76-84C90-86 102-96 106-112C124-94 124-62 108-46C120-14 110 24 82 42Z", "#2E2A36", { ...kalt, s: 10, h: 5 }), haube: teil("M-92-8C-92-56-54-90-4-90C48-90 90-56 92-8L72-30L58-54L40-34L20-60L4-36L-14-60L-34-34L-54-52L-70-26Z", "#2E2A36", { ...kalt, s: 7, h: 4 }), vorn: juwel("#FF3A2A") };
  if (C >= 3) return { ...b, miene: "ruf", hinten: haar(BLOND), vorn: bart + strich("M-92-18Q-70-52-4-56T92-20", 17) + strich("M-92-18Q-70-52-4-56T92-20", 8, "#8E949F") + juwel("#E5312B") };
  return { ...b, miene: C >= 2 ? "grimmig" : A >= 2 ? "streng" : "keck", hinten: haar(BLOND) + zweig + blatt(-112, -52, -58, B >= 1 ? 0.8 : 0.62), vorn: bart + (C >= 2 ? juwel("#E5312B") : "") + (B >= 2 ? blatt(-58, -66, -34, 0.5) + blatt(-34, -76, -10, 0.5) : "") };
}

export function druide(l: Stufen): Figur {
  const { A, B, C } = l;
  const cape = A >= 5 ? "#5B3AA8" : A >= 4 ? "#A83AA0" : A >= 3 ? "#6B6F9E" : B >= 5 ? "#2E5E1E" : B >= 4 ? "#5FA62C" : B >= 3 ? "#2E6B2A" : C >= 5 ? "#8E1414" : C >= 4 ? "#2E2A36" : C >= 3 ? "#B8342A" : "#3E8E2A";
  const fell = B >= 5 ? "#6E8A3A" : C >= 5 ? "#2B1B22" : BLOND, hell = B >= 5 ? "#A5CF5A" : C >= 5 ? "#C9281E" : HAUT;
  const spange = A >= 4 ? "#FF9BF6" : A >= 3 ? "#C5CFE2" : C >= 3 ? "#E5312B" : GOLD;
  const kragen = teil("M102 214C100 196 112 184 124 180C140 190 172 190 186 178C200 184 210 198 206 216C176 234 130 234 102 214Z", cape, { s: 7, h: 4, innen: strich("M118 222Q152 234 190 222", 4, dunkler(cape, 0.45)) }) + teil(kreis(160, 214, 12, 10), spange, { s: 4, h: 3, k: 5, innen: glanz(163, 210, 3.5, 2.5) });
  const hand = A >= 4 ? blitzball(A >= 5 ? 30 : 24) : A >= 3 ? wirbel(0.72) : B >= 5 ? schein(0, 0, 58, "#8CF03C", 0.6) + g("rotate(20) scale(.9)", blattform("#8CF03C")) : B >= 3 ? ranke("M-16 22C-26 4-10-14 6-8C22-2 18 16 6 14", 8, "#5B7A2A", [[-20, -8, -60, 0.4], [20, -14, 40, 0.44]]) : C >= 4 ? g("translate(0 -6) scale(.84)", flammenform("#FF3A1E", "#FFD23C")) : C >= 3 ? g("translate(0-4) scale(.6)", flammenform("#FF5A1E", "#FFE27A"))
    : [[-6, -16, -24, 0.52], [10, 2, 4, 0.56], [-4, 18, 26, 0.5], ...(B >= 1 ? [[-26, -2, -6, 0.44], [22, -24, -20, 0.42]] : [])].map(([x, y, d, k]) => g(`translate(${x} ${y}) rotate(${d})`, dorn(A >= 1 ? "#4A2A1A" : "#8A4A22", k * (A >= 1 ? 1.18 : 1)))).join("") + (A >= 2 ? strich("M-30-24L-14-8L-24 2L-6 18", 5, "#F08BFF") : "");
  let teile: Teil[] = affe({ kopf: kopfVon(l), kk: 0.92, ky: 126, fell, hell, schwanz: null, umhang: weitcape(cape, B >= 3 ? strich("M60 296Q86 262 100 226", 6, "#8CC63F") + g("translate(64 288) rotate(30) scale(.36)", blattform("#8CC63F")) : C >= 5 ? strich("M40 298L58 284L72 306L92 288L112 308", 7, "#FF7A1E") : A >= 5 ? strich("M36 300Q58 284 76 306Q98 288 122 308", 6, "#FF9BF6") : ""),
    kleid: B >= 3 ? guertel("#5B3E1E", "#6CBF2E", 280) : C >= 3 ? guertel("#3A2430", "#E5312B", 280) : A >= 3 ? guertel("#3A3560", "#C9B8FF", 280) : "",
    ruecken: C >= 5 ? schein(150, 200, 130, "#FF3A1E", 0.4) : A >= 5 ? schein(150, 200, 130, "#C77BFF", 0.36) : undefined });
  teile = vor(teile, "rumpf", { id: "armH", an: "koerper", um: [120, 222], svg: arm("M120 222C104 238 94 254 92 272", fell, 19) + handOffen(92, 284, 78, hell) });
  teile = vor(teile, "kopf", { id: "kragen", an: "koerper", svg: kragen + (A >= 5 || C >= 5 ? schulter(110, 208, A >= 5 ? "#C5CFE2" : "#3A2430", -24) : B >= 4 ? g("translate(108 202) rotate(-50) scale(.8)", blattform("#6CBF2E")) + g("translate(200 200) rotate(44) scale(.74)", blattform("#6CBF2E")) : "") });
  teile.push({ id: "haende", an: "koerper", um: [180, 226], svg: arm("M182 226C204 240 226 240 246 232", fell, 20) + (C >= 4 || A >= 5 ? strich("M214 226L210 250", 22) + strich("M214 226L210 250", 11, C >= 4 ? "#E5312B" : "#8E5BE0") : "") }, { id: "kugel", an: "haende", um: [280, 210], svg: g("translate(280 208)", hand) }, { id: "hand", an: "haende", svg: handOffen(258, 228, -14, hell) });
  // Umherwirbelndes: Blätter, Wolken, Glut
  const flug: Teil[] = (B >= 4 || A >= 5 || C >= 5 ? [0, 1, 2] : []).map((i) => ({ id: "f" + i, an: "koerper", um: [0, 0] as [number, number], svg: B >= 4 ? g("scale(.5)", blattform(i % 2 ? "#8CC63F" : "#4FA82E")) : A >= 5 ? g("scale(.7)", strich("M-22-14L0-4L-8 8L18 18", 12, "#1B2036") + strich("M-22-14L0-4L-8 8L18 18", 5, "#F3D8FF")) : g("scale(.5)", flammenform("#FF3A1E")) }));
  teile = [...flug.slice(0, 1), ...teile, ...flug.slice(1)];
  const wolke = A >= 5;
  if (wolke) teile = [{ id: "wolke", um: [152, 312], svg: teil("M70 322C46 322 40 298 62 292C66 272 96 268 108 282C124 264 164 264 176 282C194 268 226 276 228 294C252 298 250 322 226 322Z", "#D9CFF5", { ...kalt, s: 9, h: 6 }) }, ...teile.filter((t) => t.id !== "beine")];
  return { teile, schwebt: wolke, karte: A >= 5 || C >= 5 || B >= 5 ? "translate(20 46) scale(.84)" : "translate(12 32) scale(.9)", muendung: [{ an: "haende", x: 288, y: 212, ...(A >= 3 ? { blitz: "plasma", farbe: "#F08BFF", k: 0.7 } as const : C >= 3 ? { blitz: "feuer", k: 0.6 } as const : { blitz: "staub", k: 0.35 } as const) }],
    bewegung: zaubern({ stoss: C >= 3 ? 30 : 22, schwebt: wolke ? 6 : 0, extra: (p, r) => {
      const aus: Record<string, Lage> = { armH: { r: Math.sin(p.t * 2.2) * 5 + r * 20 }, wolke: { x: Math.sin(p.t * 1.6) * 4, sx: 1 + Math.sin(p.t * 2.2) * 0.03 } };
      flug.forEach((f, i) => { const w = p.t * 1.5 + i * 2.1; aus[f.id] = { x: 154 + Math.cos(w) * 138, y: 190 + Math.sin(w * 1.3) * 76, r: w * 60 }; });
      return aus;
    } }) };
}
export { funkeln };
