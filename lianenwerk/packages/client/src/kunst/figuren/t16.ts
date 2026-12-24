// T16 Ninja-Affe: roter Anzug mit Augenschlitz, wirft Wurfsterne. Ab Stufe 3: oben Meister der Sterne, Mitte Shinobi mit
// Schriftrolle, unten Bombenleger mit Klebebombe.
import { GOLD, HELL, dunkler, funkel, g, glanz, glied, heller, kalt, kreis, platte, schein, strich, teil, type Figur, type KopfOpt, type Stufen, type Teil } from "./bau";
import { affe, guertel, panzer, schulter, vor, werferarme } from "./affe";
import { wurf } from "./t01";

/** Wurfstern um (0,0), etwa 80 breit. */
export function wurfstern(farbe = "#4A5268", o: { k?: number; kern?: string; schein?: string; lang?: boolean } = {}): string {
  const d = o.lang ? "M0-50C5-22 22-5 50 0C22 5 5 22 0 50C-5 22-22 5-50 0C-22-5-5-22 0-50Z" : "M0-44C2-24 10-14 14-14C16-10 24-2 44 0C24 2 14 10 14 14C10 16 2 24 0 44C-2 24-10 14-14 14C-16 10-24 2-44 0C-24-2-14-10-14-14C-10-16-2-24 0-44Z";
  return g(`scale(${o.k ?? 1})`, (o.schein ? schein(0, 0, 62, o.schein, 0.5) : "") + teil(d, farbe, { ...kalt, s: 6, h: 4, k: 5.5 / (o.k ?? 1), innen: strich("M0-38V38M-38 0H38", 2.5, heller(farbe, 0.4), 0.8) }) + teil(kreis(0, 0, 8), o.kern ?? "#1B2036", { ...kalt, s: 2, h: 0, k: 4 }));
}
/** Klebebombe: runde Haftladung mit Zünder. */
export const klebebombe = (k: number, farbe = "#3A4058", licht = "#FF4A3C", band = "#5FA62C"): string => g(`scale(${k})`, [-150, -90, -30, 30, 90, 150].map((d) => g(`rotate(${d}) translate(0 -30)`, teil("M-9 0C-10-14 10-14 9 0Z", band, { s: 3, h: 2, k: 5 / k }))).join("") + teil(kreis(0, 0, 30), farbe, { ...kalt, s: 8, h: 5, k: 6 / k, innen: strich("M-32 10Q0 24 32 10", 8, band) + glanz(10, -14, 8, 5, -30, 0.6) }) + teil(kreis(0, 0, 11), licht, { ...kalt, s: 3, h: 0, k: 5 / k, innen: glanz(3, -4, 3.5, 2.5) }));
export const blendgranate = (k: number): string => g(`scale(${k})`, teil(platte(-9, -38, 18, 14, 4), "#8B94A8", { ...kalt, s: 3, h: 2, k: 5 / k }) + strich("M10-34Q28-34 24-14", 5, "#1B2036") + teil(kreis(0, 0, 27), "#FF7A1E", { s: 8, h: 5, k: 6 / k, innen: strich("M-30 0H30", 7, "#FFE27A") + glanz(9, -13, 7, 5, -30) }));

/** Kopftuch, das nur die Augen freilässt. */
function maske(farbe: string, o: { stirn?: string; platte?: string; miene?: KopfOpt["miene"]; augen?: string; zier?: string; hinten?: string } = {}): KopfOpt {
  const tuch = "M-6-90C56-96 98-54 98 0C98 18 92 32 84 44C90 12 92-14 80-26C60-34-40-34-62-24C-74-4-66 16-56 24C-60 44-54 58-42 72C-78 62-98 34-98 2C-98-50-62-86-6-90Z";
  const oh = ([[-94, 16, 29], [95, 14, 24]] as const).map(([x, y, r]) => teil(kreis(x, y, r), farbe, { s: 5, h: 3 }) + `<circle cx="${x}" cy="${y + 2}" r="${r * 0.48}" fill="${dunkler(farbe, 0.32)}"/>`).join("");
  return { miene: o.miene ?? "grimmig", dreh: -4, schopf: false, ohren: false, mund: false, braue: null, augen: o.augen, hinten: (o.hinten ?? "") + oh,
    haube: teil(tuch, farbe, { s: 10, h: 5, innen: glanz(34, -66, 22, 8, 24, 0.28) }),
    vorn: teil("M-66 20C-30 30 44 28 86 10C94 40 66 82 10 86C-44 86-80 58-66 20Z", farbe, { s: 8, h: 0, innen: strich("M-58 34Q8 50 80 30", 4, dunkler(farbe, 0.4)) })
      + (o.stirn ? teil("M-94-22C-84-54-46-60-2-60C46-60 82-50 93-24L92-6C78-34 44-42-2-42C-46-42-80-32-94-4Z", o.stirn, { s: 4, h: 3, k: 5.5 }) : "") + (o.platte ? teil(platte(-26, -66, 64, 30, 8), o.platte, { ...kalt, s: 5, h: 4, k: 5.5, innen: strich("M-14-51L2-58L16-44L28-56", 4, dunkler(o.platte, 0.5)) }) : "") + (o.zier ?? "") };
}
/** Wehende Knotenenden links am Kopf. */
const knoten = (farbe: string, k = 1): string => g(`translate(-86 -20) scale(${k})`, teil("M4 0C-24-22-52-20-74-34C-70-14-84-6-98-4C-66 8-34 14 4 14Z", farbe, { s: 4, h: 3, k: 5.5 / k }) + teil("M4 8C-20 10-42 24-54 46C-62 42-72 48-80 58C-52 62-20 44 6 20Z", dunkler(farbe, 0.1), { s: 4, h: 3, k: 5.5 / k }));
const rolle = (k = 1): string => g(`scale(${k})`, teil(platte(-52, -15, 104, 30, 12), "#F6E7C0", { s: 6, h: 3, k: 6 / k, innen: strich("M-24-20V20M24-20V20", 9, "#C9302B") }) + teil(platte(-62, -11, 14, 22, 5), "#8A4A22", { s: 3, h: 2, k: 5 / k }) + teil(platte(48, -11, 14, 22, 5), "#8A4A22", { s: 3, h: 2, k: 5 / k }));

export function ninjaaffe(l: Stufen): Figur {
  const { A, B, C } = l;
  const f = A >= 5 ? "#8E1420" : A >= 4 ? "#262A3A" : A >= 3 ? "#C2222B" : B >= 5 ? "#1C1F2B" : B >= 4 ? "#3B2B5E" : B >= 3 ? "#35507E" : C >= 5 ? "#2B2F3D" : C >= 4 ? "#3F5E3A" : C >= 3 ? "#C9541E" : "#E0232B";
  const gurt = A >= 5 ? GOLD : A >= 4 ? "#E0232B" : A >= 3 ? "#2B2F3D" : B >= 5 ? "#FF3A3A" : B >= 4 ? "#C77BFF" : B >= 3 ? "#F6E7C0" : C >= 5 ? "#FF8A1E" : C >= 4 ? "#FFC531" : C >= 3 ? "#2B2F3D" : B >= 2 ? "#4FA82E" : "#F3EAE0";
  const kopf = A >= 5 ? maske(f, { stirn: GOLD, zier: teil("M-22-70L4-112L30-70L18-44L-10-44Z", "#FFE27A", { ...kalt, s: 5, h: 4, innen: `<circle cx="4" cy="-68" r="10" fill="#E0232B"/>` }) + strich("M-34-52L-54-76M42-52L64-74", 9, "#1B2036") + strich("M-34-52L-54-76M42-52L64-74", 4, GOLD), miene: "zaehne", hinten: knoten(GOLD, 1.15) })
    : A >= 4 ? maske(f, { stirn: "#E0232B", platte: "#DCE6F6", hinten: knoten("#E0232B", 1.1) }) : A >= 3 ? maske(f, { stirn: "#2B2F3D", platte: "#C5CFE2", hinten: knoten("#2B2F3D") })
    : B >= 5 ? maske(f, { augen: ([[-22, 1], [45, -1]] as const).map(([x, s]) => schein(x, 0, 38, "#FF3A3A", 0.5) + teil(`M${x - 26 * s} -20L${x + 26 * s} 0Q${x + 18 * s} 18 ${x - 6 * s} 18Q${x - 30 * s} 12 ${x - 26 * s} -20Z`, "#FF4A3C", { ...kalt, s: 3, h: 0, k: 5, innen: `<circle cx="${x}" cy="4" r="6" fill="#fff"/>` })).join(""), stirn: GOLD, hinten: knoten("#C9302B", 1.2) + [-1, 1].map((s) => g(`scale(${s} 1)`, teil("M56-70C74-86 92-106 92-130C112-108 112-70 90-46Z", GOLD, { ...kalt, s: 6, h: 4 }))).join("") })
    : B >= 4 ? maske(f, { stirn: "#C77BFF", platte: "#E9DFFF", hinten: knoten("#8E4FC4", 1.05) }) : B >= 3 ? maske(f, { stirn: "#F6E7C0", hinten: knoten("#F6E7C0"), zier: teil(kreis(2, -51, 13), "#C9302B", { s: 4, h: 3, k: 5 }) })
    : C >= 5 ? maske(f, { stirn: "#FF8A1E", platte: GOLD, hinten: knoten("#FF8A1E", 1.05) }) : C >= 4 ? maske(f, { stirn: "#FFC531", hinten: knoten("#FFC531"), zier: teil(kreis(-24, -52, 17), "#5FC8F5", { ...kalt, s: 4, h: 3, k: 5, innen: glanz(-18, -58, 5, 4) }) + teil(kreis(28, -53, 16), "#5FC8F5", { ...kalt, s: 4, h: 3, k: 5, innen: glanz(34, -59, 5, 4) }) })
    : C >= 3 ? maske(f, { stirn: "#2B2F3D", hinten: knoten("#2B2F3D") }) : maske(f, { stirn: A >= 1 ? "#F3EAE0" : undefined, hinten: B >= 1 || A >= 1 ? knoten(B >= 2 ? "#4FA82E" : B >= 1 ? "#7A1420" : "#F3EAE0", 0.86) : "" });
  const stahl = A >= 5 ? "#FFE27A" : A >= 2 ? "#C5CFE2" : B >= 5 ? "#C9302B" : C >= 1 && C < 3 ? "#3F8CFF" : "#4A5268";
  const stern = wurfstern(stahl, { k: A >= 5 ? 1.12 : 0.94, schein: A >= 5 ? "#FFB52E" : B >= 5 ? "#FF3A3A" : B >= 4 ? "#C77BFF" : undefined, lang: A >= 2, kern: A >= 5 ? "#E0232B" : undefined });
  const ding = C >= 4 ? g("translate(38 126)", klebebombe(C >= 5 ? 1.3 : 1.02, C >= 5 ? "#8E1F22" : "#3A4058", C >= 5 ? "#FFE27A" : "#FF4A3C", C >= 5 ? GOLD : "#5FA62C")) : C >= 3 ? g("translate(38 128)", blendgranate(1.05)) : g("translate(38 128) rotate(20)", stern);
  const zweiter = A >= 3 || (C >= 3) ? g("translate(268 210) rotate(38)", wurfstern(C >= 3 ? "#4A5268" : stahl, { k: A >= 5 ? 1 : 0.8, lang: A >= 3, kern: A >= 5 ? "#E0232B" : undefined })) : "";
  const arme = werferarme(ding, { farbe: f, band: A >= 3 || B >= 4 || C >= 4 ? gurt : undefined });
  const scherpe = `<path d="M90 262Q152 282 214 262V280Q152 300 90 280Z" fill="${gurt}"/>` + strich("M90 262Q152 282 214 262M90 281Q152 301 214 281", 4, dunkler(gurt, 0.45));
  let teile: Teil[] = affe({ kopf, anzug: f, bauch: false, schwanzFell: f, schwanz: null,
    ruecken: B >= 3 ? g("translate(120 196) rotate(-38)", rolle(B >= 5 ? 1.1 : 1)) : A >= 4 ? [-52, -26].map((d, i) => g(`translate(${112 + i * 10} 214) rotate(${d})`, glied("M0 0V-74", "#2B2F3D", 9, { ...kalt }) + teil(platte(-15, -40, 30, 9, 4), GOLD, { s: 2, h: 2, k: 5 }))).join("") : C >= 4 ? g("translate(96 226)", klebebombe(0.86, "#3A4058", "#FF4A3C", "#5FA62C") + (C >= 5 ? g("translate(-14 -44)", klebebombe(0.72, "#8E1F22", "#FFE27A", GOLD)) : "")) : undefined,
    kleid: (A >= 4 || B >= 5 || C >= 5 ? panzer(A >= 5 ? GOLD : A >= 4 ? "#59627F" : B >= 5 ? "#3A3F52" : "#59627F", A >= 5 ? "#E0232B" : B >= 5 ? "#FF3A3A" : C >= 5 ? "#FF8A1E" : "#5FC8F5") : `<path d="M124 190L154 232L182 190Z" fill="${dunkler(f, 0.35)}"/>` + strich("M122 190L154 234M184 190L148 240", 6, dunkler(f, 0.5))) + (C >= 3 ? strich("M104 204L204 270", 13, "#2B2F3D") : "") + scherpe,
    davor: g("translate(150 286)", teil("M-14-8H10L14 34L0 28L-12 36Z", gurt, { s: 4, h: 3, k: 5.5 })) + (C >= 3 ? [[130, 222], [156, 240], [182, 256]].map(([x, y]) => g(`translate(${x} ${y})`, blendgranate(0.42))).join("") : "") });
  teile = vor(teile, "rumpf", ...arme.hinten.map((t) => ({ ...t, svg: zweiter + t.svg })));
  teile.push(...arme.vorn);
  if (A >= 4 || B >= 5 || C >= 5) teile.push({ id: "platte", an: "wurfarm", svg: schulter(114, 214, A >= 5 ? GOLD : B >= 5 ? "#3A3F52" : "#8B94A8", -20) });
  if (A >= 2 && A < 4) teile.push({ id: "funkel", an: "wurfarm", svg: funkel(84, 92, 11) + funkel(-2, 96, 8) });
  return { teile, karte: C >= 5 || A >= 5 ? "translate(38 40) scale(.86)" : "translate(40 26) scale(.9)", bewegung: wurf(0.5), muendung: [{ an: "rumpf", x: 232, y: 214 }] };
}
export { HELL };
