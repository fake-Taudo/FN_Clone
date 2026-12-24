// T17 Alchemist: wilde rote Haare, Schutzbrille, violetter Mantel, wirft Kolben. Ab Stufe 3: oben Braumeister mit Fass und
// Korb, Mitte instabile Gebräue bis zur eigenen Verwandlung, unten Goldmacher. Dazu das Monster, in das sich Affen verwandeln.
import { DUNKEL, GOLD, arm, dunkler, faust, funkel, g, glanz, glied, handOffen, heller, kalt, klemm, kreis, platte, ruhe, schein, stirnbrille, stoss, strich, teil, type Figur, type KopfOpt, type Stufen, type Teil } from "./bau";
import { affe, guertel, schulter, vor, werferarme } from "./affe";
import { wurf } from "./t01";
import { glutaugen } from "./zauberei";

/** Kolben um (0,0), Hals oben, etwa 60 breit. */
export function kolben(saft: string, o: { k?: number; schein?: string; form?: "rund" | "spitz" | "holz"; kork?: string } = {}): string {
  const k = o.k ?? 1, d = o.form === "spitz" ? "M-10-44H10V-20L32 22C35 30 30 36 22 36H-22C-30 36-35 30-32 22L-10-20Z" : "M-10-44H10V-24C26-18 34-6 34 8C34 26 20 38 0 38C-20 38-34 26-34 8C-34-6-26-18-10-24Z";
  if (o.form === "holz") return g(`scale(${k})`, (o.schein ? schein(0, 0, 60, o.schein, 0.5) : "") + teil(d, "#7A4320", { s: 9, h: 5, k: 6 / k, innen: `<path d="M12-10A16 16 0 1 0 14 22A22 22 0 1 1 12-10Z" fill="${saft}"/>` }) + teil(platte(-13, -54, 26, 15, 5), o.kork ?? "#D9A866", { s: 4, h: 3, k: 5 / k }));
  return g(`scale(${k})`, (o.schein ? schein(0, 0, 62, o.schein, 0.5) : "") + teil(d, "#E6F2FF", { s: 0, h: 0, k: 6 / k, innen: `<path d="M-44 2Q-22-6 0 2T44 0V50H-44Z" fill="${saft}"/><path d="M-44 2Q-22-6 0 2T44 0V8Q22 4 0 10T-44 10Z" fill="${heller(saft, 0.45)}"/><path d="M-40 26Q0 44 40 18V50H-40Z" fill="${dunkler(saft, 0.28)}"/><circle cx="-8" cy="18" r="4" fill="${heller(saft, 0.6)}"/><circle cx="9" cy="24" r="3" fill="${heller(saft, 0.6)}"/>` + strich("M-24 8Q-22-6-12-14", 5, "#fff", 0.9) }) + teil(platte(-13, -54, 26, 15, 5), o.kork ?? "#D9A866", { s: 4, h: 3, k: 5 / k }));
}
/** Abstehende Haare hinter und auf dem Kopf. */
const haare = (farbe: string, k = 1): { hinten: string; haube: string } => ({
  hinten: g(`scale(${k})`, teil("M-88-6C-112-14-126-28-134-46C-116-42-104-46-98-52C-112-66-116-86-112-104C-100-90-86-84-76-84C-80-104-72-124-58-136C-54-118-44-106-34-102C-30-122-14-138 4-142C2-124 10-110 20-104C32-118 50-126 66-124C56-112 54-98 60-88C74-94 90-94 104-86C90-78 86-66 88-54Z", farbe, { s: 9, h: 5 })),
  haube: teil("M-90-6C-92-54-56-88-4-88C48-88 88-58 91-18C80-30 72-34 62-34L56-52L38-36L22-56L8-34L-10-56L-24-34L-44-52L-54-28L-74-34Z", farbe, { s: 8, h: 4 }),
});
const mantel = (farbe: string, saum: string, hemd: string): string => `<rect x="90" y="190" width="130" height="110" fill="${hemd}"/><path d="M90 186H140C128 220 124 262 128 306H90ZM216 186H170C184 220 190 262 188 306H216Z" fill="${farbe}"/>` + strich("M140 188C128 220 124 262 128 306M170 188C184 220 190 262 188 306", 9, saum);
const schoesse = (farbe: string, saum: string): string => teil("M110 262C98 284 90 302 88 316L128 312L134 270Z", farbe, { s: 6, h: 3, innen: strich("M84 312L132 308", 9, saum) }) + teil("M192 262C204 282 212 300 214 314L178 312L174 270Z", farbe, { s: 6, h: 3, innen: strich("M218 312L174 308", 9, saum) });
const fass = (): string => teil("M-34-40C-20-46 20-46 34-40C44-18 44 18 34 40C20 46-20 46-34 40C-44 18-44-18-34-40Z", "#A3653A", { s: 9, h: 5, innen: strich("M-14-46C-20-16-20 16-14 46M14-46C20-16 20 16 14 46", 4, "#6B3E20") + strich("M-44-20Q0-10 44-20M-44 20Q0 30 44 20", 8, "#8B94A8") });
const kessel = (saft: string): string => schein(0, -20, 60, saft, 0.5) + teil("M-44-18C-52 24-28 44 0 44C28 44 52 24 44-18Z", "#4A5268", { ...kalt, s: 10, h: 6 }) + teil(kreis(0, -20, 46, 13), saft, { ...kalt, s: 0, h: 3 }) + [[-20, -34, 10], [8, -44, 13], [26, -30, 8]].map(([x, y, r]) => teil(kreis(x, y, r), saft, { ...kalt, s: r * 0.3, h: 3, k: 4.5 })).join("");

export function alchemist(l: Stufen): Figur {
  const { A, B, C } = l;
  const haar = A >= 5 ? "#E8A81C" : A >= 3 ? "#B23A1E" : B >= 5 ? "#7A2BC9" : B >= 4 ? "#A83AC0" : B >= 3 ? "#2F6FD0" : C >= 5 ? "#F6E7C0" : C >= 3 ? "#8A2A1E" : "#C23A1E";
  const stoff = A >= 5 ? "#3E7A2E" : A >= 4 ? "#6B2A1E" : A >= 3 ? "#E07A1C" : B >= 5 ? "#3A2458" : B >= 4 ? "#5B2A8E" : B >= 3 ? "#2A4C9E" : C >= 5 ? "#A81E2A" : C >= 4 ? "#C98A14" : C >= 3 ? "#F2EAD8" : "#6B2FB8";
  const saum = A >= 5 ? GOLD : A >= 4 ? "#FF8A1E" : A >= 3 ? "#7A3B12" : B >= 4 ? "#FF6AD0" : B >= 3 ? "#7FE3FF" : C >= 5 ? GOLD : C >= 4 ? "#FFF3C0" : GOLD, hemd = A >= 3 ? "#8A4A22" : C >= 4 ? "#7A3B12" : "#D08A45";
  const glas = A >= 3 ? "#FF9B2A" : B >= 4 ? "#FF6AD0" : B >= 3 ? "#7FE3FF" : C >= 3 ? "#FFE27A" : B >= 1 ? "#8E4BFF" : "#E02B9E";
  const saft = A >= 5 ? "#8CF03C" : A >= 3 ? "#FF7A1E" : B >= 4 ? "#FF4FC0" : B >= 3 ? "#7A5BFF" : B === 2 ? "#5FC8F5" : B === 1 ? "#A03BE0" : C >= 5 ? "#E5312B" : C >= 3 ? "#FFC531" : "#E5312B";
  const h = haare(haar, A >= 1 && A < 3 ? 1.03 : 1), mutant = B >= 4, haut = mutant ? (B >= 5 ? "#9A5BE0" : "#4FC0B0") : undefined;
  const brille = stirnbrille(glas, "#6B4326", -66);
  const kopf: KopfOpt = { miene: A >= 4 || mutant ? "zaehne" : A >= 3 ? "wach" : "grimmig", dreh: -5, schopf: false, hinten: h.hinten + (B >= 5 ? [-1, 1].map((s) => g(`scale(${s} 1)`, teil("M66-56C92-70 108-94 106-120C130-96 130-58 100-34Z", "#FFE9B8", { s: 6, h: 4 }))).join("") : ""), haube: h.haube,
    vorn: brille + (C >= 5 ? teil("M-14 38Q16 26 52 34C46 48 32 48 18 44C6 52-8 52-14 38Z", haar, { s: 4, h: 3, k: 5 }) : "") + (A >= 5 ? funkel(76, -86, 12, "#D8FF9B") : ""), augen: mutant && B >= 5 ? glutaugen("#FF4FC0") : undefined, pupille: A >= 4 ? "#C9281E" : B >= 4 ? "#FF2BA0" : undefined, ...(B >= 5 ? { fell: "#6B3AA8", hell: haut } : {}) };
  const flasche = A >= 3 ? kolben(saft, { form: "holz", k: A >= 5 ? 1.12 : 1, schein: A >= 4 ? saft : undefined, kork: A >= 5 ? GOLD : undefined }) : kolben(saft, { form: B >= 3 || C >= 3 ? "spitz" : "rund", k: A >= 1 ? 1.08 : 0.92, schein: B >= 3 || C >= 3 ? saft : undefined, kork: C >= 3 ? GOLD : undefined });
  const arme = werferarme(g("translate(34 116) rotate(-14)", flasche), { farbe: B >= 5 ? "#6B3AA8" : stoff, hell: haut, band: B >= 5 ? undefined : saum });
  if (mutant) { // Der vordere Arm ist schon verwandelt: riesige Pranke
    const f = B >= 5 ? "#6B3AA8" : "#3E9E92", p = haut!;
    arme.hinten[0].svg = glied("M178 226C206 246 226 240 244 224", f, 32) + g("translate(258 208) rotate(-24)", teil("M-28-18C-20-34 14-34 26-20C36-8 34 18 20 26C4 34-22 30-28 14Z", p, { s: 8, h: 4 }) + [[22, -22, -30], [34, -4, 0], [30, 14, 24]].map(([x, y, d]) => g(`translate(${x} ${y}) rotate(${d})`, teil("M-4-7L18 0L-4 8Z", "#FFF3D8", { s: 2, h: 0, k: 4.5 }))).join(""));
  }
  let teile: Teil[] = affe({ kopf, kk: 0.92, ky: 122, fell: B >= 5 ? "#6B3AA8" : undefined, hell: haut && B >= 5 ? haut : undefined, kleid: mantel(stoff, saum, hemd) + (A >= 3 ? strich("M112 200L196 280", 12, "#6B3E20") : "") + guertel(A >= 3 ? "#5B3418" : dunkler(stoff, 0.3), GOLD, 268), schwanz: null, schwanzFell: B >= 5 ? "#6B3AA8" : undefined,
    ruecken: A >= 5 ? g("translate(78 226) scale(.92)", kessel("#8CF03C")) : A >= 3 ? g("translate(94 196) rotate(-12) scale(.84)", fass()) + g("translate(72 250)", teil("M-36-20H36L28 26H-28Z", "#C98A4A", { s: 8, h: 4, innen: strich("M-40-4H40M-40 12H40M-14-24L-10 30M14-24L10 30", 4, "#8A5A2A") }) + teil(kreis(0, -20, 36, 10), A >= 4 ? "#FF7A1E" : "#7BE33A", { s: 0, h: 3 })) : C >= 5 ? g("translate(86 226)", teil(kreis(0, 0, 40), GOLD, { s: 10, h: 6 }) + teil(kreis(0, 0, 24), "#E5312B", { s: 6, h: 4, k: 5, innen: glanz(8, -9, 7, 5) })) : undefined,
    davor: "" });
  teile = vor(teile, "rumpf", { id: "schoesse", an: "koerper", svg: schoesse(stoff, saum) }, ...arme.hinten);
  // Kleine Fläschchen am Gürtel, je Ausbau mehr
  const guertelflaschen = (A >= 2 || C >= 1 || B >= 2 ? [[126, 272, C >= 1 && C < 3 ? "#E5312B" : saft]] : []).concat(A >= 4 || C >= 4 || B >= 3 ? [[182, 272, "#5FE36A"]] : []) as [number, number, string][];
  teile = vor(teile, "kopf", { id: "gurt", an: "koerper", svg: guertelflaschen.map(([x, y, f]) => g(`translate(${x} ${y})`, kolben(f, { k: 0.42 }))).join("") });
  teile.push(...arme.vorn);
  if (C >= 5 || A >= 5) teile.push({ id: "platte", an: "wurfarm", svg: schulter(114, 214, GOLD, -20) });
  return { teile, karte: A >= 3 || mutant || C >= 5 ? "translate(44 36) scale(.87)" : "translate(42 26) scale(.9)", bewegung: wurf(0.8), muendung: [{ an: "rumpf", x: 232, y: 210 }] };
}

/** Das Monster aus dem Transformierenden Tonikum: riesige Fäuste, Hörner, leuchtender Schlund. */
export function monster(): Figur {
  const f = "#6B3AA8", h = "#4FC0B0", kralle = (x: number, y: number, d: number, k = 1) => g(`translate(${x} ${y}) rotate(${d}) scale(${k})`, teil("M-6-8L22 0L-6 9Z", "#FFF3D8", { s: 3, h: 0, k: 5 }));
  const pranke = (x: number, y: number) => teil(`M${x - 36} ${y - 24}C${x - 22} ${y - 44} ${x + 20} ${y - 42} ${x + 32} ${y - 22}C${x + 42} ${y} ${x + 32} ${y + 26} ${x + 12} ${y + 32}C${x - 14} ${y + 36} ${x - 38} ${y + 20} ${x - 36} ${y - 24}Z`, h, { s: 10, h: 5, innen: strich(`M${x - 4} ${y - 34}V${y - 14}M${x + 14} ${y - 32}V${y - 12}`, 4, dunkler(h, 0.5)) }) + kralle(x + 28, y - 18, -24) + kralle(x + 36, y + 2, 4) + kralle(x + 26, y + 20, 30);
  const kopfsvg = [-1, 1].map((s) => g(`scale(${s} 1)`, teil("M58-58C88-70 108-96 106-128C134-100 134-54 98-28Z", "#FFE9B8", { s: 7, h: 5 }))).join("") + teil("M-6-80C54-86 92-50 92 0C96 48 62 82 6 84C-54 84-96 52-92 2C-92-44-58-76-6-80Z", f, { s: 12, h: 5 })
    + teil("M-40-86L-30-118L-14-90L0-128L14-90L32-116L38-82Z", "#FF6AD0", { s: 6, h: 4 }) + `<path d="M-66-20C-50-54 0-52 14-30C30-54 70-46 82-18C88 30 66 70 10 72C-46 72-76 34-66-20Z" fill="${h}"/>` + glutaugen("#FFE23C") + strich("M-56-34L-6-14M76-38L30-16", 14, dunkler(f, 0.4))
    + teil("M-42 34Q12 18 70 30Q74 70 14 74Q-42 70-42 34Z", "#5B1030", { s: 0, h: 0, k: 6, innen: `<path d="M-34 74Q14 44 64 70V84H-34Z" fill="#FF6AA0"/>` + [[-30, 26, 1], [-8, 24, 1], [16, 22, 1], [40, 24, 1], [-18, 74, -1], [8, 78, -1], [34, 76, -1]].map(([x, y, s]) => `<path d="M${x - 9} ${y}L${x} ${y + 24 * s}L${x + 10} ${y}Z" fill="#fff"/>`).join("") });
  const teile: Teil[] = [
    { id: "schwanz", an: "koerper", um: [112, 280], svg: glied("M112 280C70 300 28 284 20 246", f, 20) + kralle(20, 238, -100, 1.3) },
    { id: "beine", svg: glied("M122 276C112 292 104 300 102 306", f, 34) + glied("M186 276C198 292 204 300 206 306", f, 34) + [100, 206].map((x) => teil(`M${x - 30} 326C${x - 34} 304 ${x + 34} 298 ${x + 42} 326Z`, h, { s: 5, h: 3 }) + kralle(x + 36, 320, 10, 0.7)).join("") },
    { id: "koerper", um: [152, 306], svg: "" },
    { id: "armV", an: "koerper", um: [196, 206], svg: glied("M196 208C226 212 246 220 262 232", f, 38) + pranke(280, 240) },
    { id: "rumpf", an: "koerper", svg: teil("M92 196C112 172 196 170 218 196C234 226 226 276 204 294C178 306 126 306 104 294C82 274 76 226 92 196Z", f, { s: 12, h: 5, innen: `<ellipse cx="160" cy="250" rx="42" ry="42" fill="${h}"/>` + strich("M124 236H196M122 254H198M126 272H192", 4, dunkler(h, 0.4)) }) },
    { id: "kopf", an: "koerper", um: [158, 190], svg: g("translate(158 118) scale(.96)", kopfsvg) },
    { id: "armH", an: "koerper", um: [106, 210], svg: glied("M108 210C76 218 58 232 52 250", f, 40) + pranke(46, 256) },
    { id: "glut", an: "kopf", svg: "" },
  ];
  return { teile, muendung: [{ an: "kopf", x: 206, y: 164, blitz: "plasma", farbe: "#FF6AD0", k: 1.1 }], bewegung: (p) => {
    const q = ruhe(p), z = klemm(p.ziel, -50, 50) * p.wach, r = stoss(p.alter, 0.16), stampf = Math.sin(p.t * 5);
    return { ...q, kopf: { r: z * 0.35 - r * 8, x: r * 6, y: stampf * 2 }, koerper: { ...q.koerper, r: r * 6 + stampf * 1.4 }, armV: { r: z * 0.5 - 14 + stampf * 5 - r * 16 }, armH: { r: stampf * -7 + r * 12 } };
  } };
}
export { DUNKEL, arm, faust, handOffen };
