// T03 Bumerangaffe: gelber Anzug mit rotem Winkel. Ab Stufe 3: oben Gleven, Mitte Roboterarm, unten schwere Kylies.
import { GOLD, HAUBE, STAHL, dunkler, funkel, g, glanz, glied, heller, kalt, kreis, platte, schein, stirnbrille, strich, teil, type Figur, type KopfOpt, type Stufen } from "./bau";
import { affe, guertel, panzer, schulter, umhangform, vor, werferarme } from "./affe";
import { flammenform } from "../symboleUpgrades";
import { wurf } from "./t01";

/** Bumerang um (0,0), Knick links, etwa 80 hoch. */
export function bumerang(farbe = "#A65A24", o: { streifen?: string; k?: number; glut?: boolean; kalt?: boolean; kante?: string } = {}): string {
  const d = "M-26 0C-24-16-2-36 26-43C40-46 46-30 34-23C16-14 8-7 6 0C8 7 16 14 34 23C46 30 40 46 26 43C-2 36-24 16-26 0Z", st = o.streifen;
  return g(`scale(${o.k ?? 1})`, (o.glut ? schein(0, 0, 54, "#FF7A1E", 0.6) + g("translate(26-38) rotate(40) scale(.32)", flammenform()) + g("translate(-26 2) rotate(-90) scale(.34)", flammenform()) + g("translate(24 40) rotate(150) scale(.3)", flammenform()) : "")
    + teil(d, o.glut ? "#FF6A1E" : farbe, { ...(o.kalt ? kalt : {}), s: 6, h: 4, k: 6, innen: (st ? strich("M14-48L24-20M4-40L14-14M14 48L24 20M4 40L14 14", 6, st) : strich("M20-46L30-24M20 46L30 24", 7, dunkler(farbe, 0.42))) + (o.kante ? strich("M-24 0C-22-14 0-34 26-41C38-42 42-32 34-25", 4, o.kante) : glanz(-10, -14, 9, 3.5, -45, 0.55)) }));
}
/** Gleve: Wurfstern mit geschwungenen Klingen und leuchtendem Kern. */
export function gleve(st: number, k = 1): string {
  const f = st >= 5 ? "#FFE27A" : st >= 4 ? "#FFF3C8" : "#F0B23A", kern = st >= 5 ? "#FF5B4A" : "#2FD6D0", n = st >= 4 ? 5 : 4;
  return g(`scale(${k})`, (st >= 5 ? schein(0, 0, 56, "#FFC531", 0.55) : "") + Array.from({ length: n }, (_, i) => g(`rotate(${(i / n) * 360})`, teil("M-13-10C-20-30-4-50 28-50C14-40 10-26 15-8Z", f, { ...kalt, s: 6, h: 4, k: 5.5, innen: strich("M-6-16C-8-30 4-42 16-46", 3.5, "#fff", 0.85) }))).join("")
    + teil(kreis(0, 0, 19), st >= 4 ? "#3B5BB8" : "#C9822A", { ...kalt, s: 5, h: 3, k: 5.5 }) + teil(kreis(0, 0, 10), kern, { ...kalt, s: 3, h: 0, k: 4.5, innen: glanz(3, -3, 3.5, 2.5) }));
}
const winkel = (farbe: string): string => strich("M-66-64C-40-40-20-34-4-46C6-62 18-78 22-92", 17, farbe);
const kapuze = (farbe: string, zier: string): string => teil(HAUBE, farbe, { s: 9, h: 5, innen: zier });
const ohren = (farbe: string): string => [[-94, 14, 30], [94, 12, 25]].map(([x, y, r]) => teil(kreis(x, y, r), farbe, { s: 5, h: 3 }) + `<circle cx="${x}" cy="${y + 2}" r="${r * 0.5}" fill="${dunkler(farbe, 0.35)}"/>`).join("");

function kopfVon(l: Stufen): KopfOpt {
  const brille = l.B === 2 ? stirnbrille("#7FD6F5", "#C9262B", -66) : "", basis: KopfOpt = { miene: "grimmig", dreh: -4, schopf: false, ohren: false };
  if (l.A >= 5) return { ...basis, miene: "streng", hinten: ohren("#C98A14") + [-1, 1].map((s) => g(`scale(${s} 1)`, teil("M56-70C76-96 104-116 138-120C130-92 118-66 90-40Z", "#FFE27A", { ...kalt, s: 6, h: 4, innen: strich("M74-62L118-104", 4, "#fff", 0.8) }))).join(""),
    haube: teil(HAUBE, GOLD, { s: 9, h: 5, innen: strich("M-78-8Q-60-72-6-76T84-10", 6, "#B8791A") }), vorn: teil("M-20-92L4-128L28-90L16-58L-6-58Z", "#2FD6D0", { ...kalt, s: 5, h: 4, innen: glanz(6, -98, 5, 10) }) + brille };
  if (l.A >= 4) return { ...basis, hinten: ohren("#2A4CA8"), haube: kapuze("#3566D6", winkel(GOLD)), vorn: g("translate(4 -74) scale(.42)", gleve(4)) + brille };
  if (l.A >= 3) return { ...basis, hinten: ohren("#E07A1C"), haube: kapuze("#F28A22", winkel("#2FD6D0")), vorn: brille };
  if (l.B >= 5) return { ...basis, hinten: ohren("#1F2A33"), haube: teil(HAUBE, "#2C3B46", { ...kalt, s: 9, h: 5, innen: strich("M-66-50Q-6-96 68-46M-6-92V-44", 7, "#6BFF5A") }), augen: visier("#6BFF5A", "#2C3B46") };
  if (l.B >= 4) return { ...basis, hinten: ohren("#5B6B4A"), haube: kapuze("#7C8F5E", winkel("#6BFF5A")), vorn: teil(kreis(45, -6, 33), "#4A5268", { ...kalt, s: 5, h: 3 }) + teil(kreis(45, -6, 20), "#6BFF5A", { ...kalt, s: 5, h: 0, k: 5, innen: glanz(51, -13, 6, 4) }) };
  if (l.B >= 3) return { ...basis, hinten: ohren("#E2B414"), haube: kapuze("#F7C61C", winkel("#4A5268")), vorn: strich("M-92-16Q-70-46-30-58L58-58Q80-44 92-16", 15, "#1B2036") + strich("M-92-16Q-70-46-30-58L58-58Q80-44 92-16", 6, "#6BFF5A") };
  if (l.C >= 5) return { ...basis, miene: "zaehne", hinten: ohren("#24222E") + [-1, 1].map((s) => g(`scale(${s} 1)`, teil("M52-76C78-88 94-112 84-144C114-124 122-82 90-48Z", "#C5CFE2", { ...kalt, s: 7, h: 4, innen: strich("M60-60L92-92", 8, "#FF8A1E") }))).join(""), haube: teil(HAUBE, "#34313F", { ...kalt, s: 9, h: 5, innen: strich("M-72-44Q-6-98 74-42", 9, "#FF8A1E") + strich("M-6-92V-44", 11, GOLD) }) };
  if (l.C >= 4) return { ...basis, hinten: ohren("#8E1F22"), haube: teil(HAUBE, "#C9302B", { s: 9, h: 5, innen: strich("M-10-94L-10-42", 26, "#8B94A8") + strich("M-10-94L-10-42", 13, GOLD) }) + strich("M-64-30Q-50-52-22-48M16-34Q46-62 80-24", 7, "#8B94A8") };
  // Kylie: brauner Hut mit hochgeklappter Krempe
  if (l.C >= 3) return { ...basis, ohren: true, vorn: teil("M-134-30C-110-58-64-64 0-64C50-64 84-76 104-108C124-92 126-58 104-38C66-28 24-34-14-32C-58-32-108-14-134-30Z", "#9A6232", { s: 8, h: 4 }) + teil("M-66-56C-72-104-46-132-12-122C2-116 14-118 28-122C54-126 72-100 68-60C28-48-26-46-66-56Z", "#B5773A", { s: 9, h: 5 }) + strich("M-68-62Q0-40 70-66", 15, "#C9302B") + [0, 1, 2].map((i) => teil(`M${-36 + i * 26}-60l8 20l8-18Z`, "#fff", { s: 2, h: 0, k: 4 })).join("") + brille };
  return { ...basis, hinten: ohren("#E2B414"), haube: kapuze("#F7C61C", winkel("#E2322B")), vorn: brille };
}
const visier = (licht: string, rahmen: string): string => teil("M-72-26C-40-46 60-46 92-24C98-8 94 8 86 20C44 30-30 30-64 20C-74 8-76-10-72-26Z", rahmen, { ...kalt, s: 6, h: 4 }) + teil("M-56-16C-30-28 50-30 78-14C80-4 78 6 74 10C40 18-28 18-52 10C-58 2-58-8-56-16Z", licht, { ...kalt, s: 5, h: 0, k: 5, innen: `<path d="M-40-20L-20-20L-44 20H-64Z" fill="#fff" opacity=".7"/>` });

/** Roboterarm für den Wurf. */
function roboarm(st: number): string {
  const f = st >= 5 ? "#3A4B58" : st >= 4 ? "#7C8F5E" : STAHL, licht = "#6BFF5A";
  return glied("M116 222L80 214", "#4A5268", 16, kalt) + teil(kreis(120, 220, 23), f, { ...kalt, s: 6, h: 4 }) + teil(kreis(120, 220, 9), licht, { ...kalt, s: 2, h: 0, k: 4 })
    + teil("M86 236C68 232 40 206 34 176L62 160C68 184 82 198 98 206C104 218 98 236 86 236Z", f, { ...kalt, s: 7, h: 4, innen: strich("M50 178Q58 202 82 218", st >= 4 ? 10 : 7, licht) }) + teil(kreis(82, 218, 11), "#4A5268", { ...kalt, s: 3, h: 2, k: 5 }) + (st >= 5 ? schein(60, 196, 44, licht, 0.35) : "");
}

export function bumerangaffe(l: Stufen): Figur {
  const { A, B, C } = l, hoch = Math.max(A, B, C) >= 3;
  const anzug = A >= 5 ? "#E8A81C" : A >= 4 ? "#3566D6" : A >= 3 ? "#F28A22" : B >= 5 ? "#2C3B46" : B >= 4 ? "#7C8F5E" : C >= 5 ? "#34313F" : C >= 4 ? "#C9302B" : C >= 3 ? "#D9552B" : "#F7C61C";
  const zier = A >= 5 ? "#2FD6D0" : A >= 4 ? GOLD : A >= 3 ? "#2FD6D0" : B >= 4 ? "#6BFF5A" : B >= 3 ? "#4A5268" : C >= 4 ? GOLD : C >= 3 ? "#FFE27A" : "#E2322B";
  const ding = A >= 2 && !(B >= 3 || C >= 3) ? gleve(Math.max(3, A), A >= 5 ? 1.18 : A >= 4 ? 1.06 : 0.92)
    : C >= 3 ? bumerang(C >= 5 ? "#3A3340" : C >= 4 ? "#8B94A8" : "#D9302B", { streifen: C >= 5 ? "#FF8A1E" : "#FFD23C", k: C >= 5 ? 1.55 : C >= 4 ? 1.38 : 1.2, kalt: C >= 4, kante: C >= 5 ? "#FFE27A" : undefined })
    : B >= 3 ? bumerang(B >= 5 ? "#2C3B46" : "#59627F", { streifen: "#6BFF5A", k: 1.12, kalt: true }) : bumerang("#A65A24", { k: C >= 1 ? 1.22 : 1.04, glut: C >= 2 });
  // In der Hand: Bumerange am Ende eines Flügels, Gleven an der Nabe
  const bk = C >= 5 ? 1.42 : C >= 4 ? 1.32 : C >= 3 ? 1.2 : B >= 3 ? 1.12 : C >= 1 ? 1.22 : 1.04, istGleve = A >= 2 && !(B >= 3 || C >= 3);
  const griff = istGleve ? g("translate(20 124) rotate(18)", ding) : g(`translate(42 152) rotate(30) translate(${-32 * bk} ${-36 * bk})`, ding);
  const metall = B >= 3 && !(A >= 3 || C >= 3), arme = werferarme(griff + (A >= 1 && !hoch ? funkel(80, 92, 12) + funkel(18, 92, 8) : ""), { farbe: anzug, band: B >= 1 && !metall ? (B >= 2 ? "#FF8A1E" : "#2F7FE0") : undefined, ...(metall ? { arm: roboarm(B), hand: g("translate(43 154) rotate(-34)", teil(platte(-18, -16, 36, 32, 10), B >= 5 ? "#59627F" : "#8B94A8", { ...kalt, s: 5, h: 3 }) + strich("M0-6h14M0 5h14", 4, "#1B2036")) } : {}) });
  let teile = affe({ kopf: kopfVon(l), anzug, schwanz: null, umhang: A >= 5 ? umhangform("#2F8F8A") : C >= 5 ? umhangform("#8E1F22") : undefined,
    kleid: (C >= 4 || B >= 4 || A >= 5 ? panzer(A >= 5 ? GOLD : C >= 5 ? "#4A4658" : C >= 4 ? "#8B94A8" : B >= 5 ? "#3A4B58" : "#5B6B4A", zier) : `<path d="M126 190L152 226L178 190V304H150V240Z" fill="${zier}" opacity="0"/>` + strich("M130 194L156 236L142 300", 15, zier)) + (C === 3 ? guertel("#6B4326") : "") });
  teile = vor(teile, "rumpf", ...arme.hinten);
  teile.push(...arme.vorn);
  if (C >= 4 || A >= 5) teile.push({ id: "platte", an: "wurfarm", svg: schulter(114, 214, A >= 5 ? GOLD : C >= 5 ? "#4A4658" : "#8B94A8", -20) });
  return { teile, karte: istGleve ? (A >= 4 ? "translate(40 32) scale(.88)" : "translate(24 14) scale(.94)") : C >= 4 ? "translate(58 40) scale(.85)" : "translate(46 24) scale(.9)", bewegung: wurf(C >= 3 ? 1.6 : 0.6), muendung: [{ an: "rumpf", x: 232, y: 214, ...(B >= 4 ? { blitz: "plasma", farbe: "#6BFF5A", k: 0.6 } as const : {}) }] };
}
export const bumerangfarbe = (l: Stufen): string => (l.C >= 5 ? "#FF9B3C" : l.C >= 2 ? "#FFB46A" : l.B >= 3 ? "#9DFF8E" : heller("#A65A24"));
