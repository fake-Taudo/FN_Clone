// T05 Affenpionier: gelber Schutzhelm und Nagelpistole. Ab Stufe 3: oben Zahnräder, Kanone auf der Schulter und
// Champion-Rüstung, Mitte Schaumspritze und Riesenschlüssel, unten zwei Pistolen und die Fallen.
import { DUNKEL, FELL, GOLD, HELL, KONTUR_KALT, STAHL, arm, band, dunkler, faust, g, glanz, glied, heller, kalt, klemm, kreis, platte, schein, stirnbrille, stoss, strich, teil, zahnkranz, type Figur, type KopfOpt, type Stufen, type Teil } from "./bau";
import { affe, guertel, haende, panzer, schulter, weste, zielen, zweihand } from "./affe";

/** Schutzhelm auf dem Kopf (Kopfkoordinaten). */
export function helm(farbe: string, o: { lampe?: string; streif?: string } = {}): string {
  return teil("M-98-22C-104-78-58-118 0-118C58-118 100-82 98-24C70-40 36-46 0-46C-36-46-70-38-98-22Z", farbe, { s: 11, h: 6, innen: (o.streif ? strich("M0-122V-44", 20, o.streif) : strich("M-26-116Q-34-80-32-44M22-116Q32-82 30-44", 5, dunkler(farbe, 0.32))) + glanz(48, -90, 16, 8, 34, 0.7) })
    + teil("M-108-14C-84-42-40-54 6-54C56-54 100-38 124-10C128 0 118 4 108-2C78-22 42-32 4-32C-36-32-70-22-94 0C-106 6-114-4-108-14Z", farbe, { s: 6, h: 4 }) + (o.lampe ? teil(kreis(8, -74, 20), DUNKEL, { ...kalt, s: 4, h: 3 }) + teil(kreis(8, -74, 12), o.lampe, { ...kalt, s: 3, h: 0, k: 4.5, innen: glanz(12, -79, 4, 3) }) : "");
}
/** Nagelpistole entlang +x, Griff bei (0,0). Mündung bei x ≈ 84·k. */
export function nagelpistole(farbe: string, o: { k?: number; nagel?: string; lauf?: string; ring?: string } = {}): string {
  const n = o.nagel ?? "#DCE4F2";
  return g(`scale(${o.k ?? 1})`, glied("M66-20H94", n, 5, { ...kalt, k: 4.5 }) + teil("M92-26L106-20L92-14Z", n, { ...kalt, s: 2, h: 2, k: 4.5 }) + teil(platte(50, -34, 22, 28, 5), o.lauf ?? DUNKEL, { ...kalt, s: 5, h: 3 }) + teil("M-34-42H44C52-42 56-36 56-28V-10C56-4 52 0 44 0H-26C-38 0-46-8-46-20C-46-34-42-42-34-42Z", farbe, { s: 9, h: 5, innen: `<path d="M0-46H16L2 4H-14Z" fill="#2B2F45"/>` + (o.ring ? strich("M36-46V4", 9, o.ring) : "") + strich("M-30-34H42", 4, "#fff", 0.45) })
    + teil("M-20-4H8L2 34C0 42-22 42-22 32Z", DUNKEL, { ...kalt, s: 5, h: 3 }) + teil("M24-4H46L54 30L34 36Z", STAHL, { ...kalt, s: 5, h: 3, k: 5.5, innen: strich("M28 8H54M32 20H58", 3, KONTUR_KALT) }) + strich("M10 0Q22 12 14 20", 5));
}
/** Maulschlüssel, Mitte (0,0), Maul oben. */
export const schluessel = (k = 1, farbe = STAHL): string => g(`scale(${k})`, teil("M-9-26C-30-34-34-62-18-78L-14-54L0-46L14-54L18-78C34-62 30-34 9-26V44C24 50 26 78 0 80C-26 78-24 50-9 44Z", farbe, { ...kalt, s: 7, h: 4, k: 6 / k }) + `<circle cy="62" r="8" fill="${KONTUR_KALT}"/>`);
const rad = (x: number, y: number, r: number, f: string) => teil(zahnkranz(x, y, r, r * 0.76, 9), f, { ...kalt, s: r * 0.18, h: 4, k: 5.5 }) + teil(kreis(x, y, r * 0.32), dunkler(f, 0.45), { ...kalt, s: 0, h: 0, k: 5 });
/** Wachkanone auf Dreibein, Fuß bei (0,0), Lauf nach rechts (Teile: Beine und drehbarer Kopf). */
export function wachkopf(farbe: string, art: number): string {
  const st = STAHL, lauf = art === 9 ? teil(platte(34, -15, 46, 30, 5), st, { ...kalt, s: 7, h: 4, innen: strich("M52-20V20M66-20V20", 5, "#6C7893") }) + teil(platte(74, -19, 13, 38, 4), DUNKEL, { ...kalt, s: 4, h: 3 })
    : art === 10 ? teil("M34-20H62L80-28V28L62 20H34Z", st, { ...kalt, s: 7, h: 4 }) + teil(platte(74, -30, 13, 60, 5), "#7A1E1A", { ...kalt, s: 4, h: 3 })
    : art === 11 ? teil("M34-14H66L82-22V22L66 14H34Z", "#EAF6FF", { ...kalt, s: 6, h: 4 }) + teil(kreis(84, 0, 9, 21), "#5FD3FF", { ...kalt, s: 0, h: 0, k: 5.5 })
    : art === 12 ? [40, 56, 72].map((x) => teil(platte(x - 6, -21, 12, 42, 4), "#FF5AD2", { ...kalt, s: 4, h: 3, k: 5 })).join("") + teil(kreis(88, 0, 13), "#FFE46B", { ...kalt, s: 3, h: 0, k: 5.5 })
    : art === 13 ? [40, 58, 76].map((x) => teil(platte(x - 6, -24, 13, 48, 5), "#7CFF6B", { ...kalt, s: 4, h: 3, k: 5 })).join("") + teil(kreis(96, 0, 17), "#D8FFCF", { ...kalt, s: 4, h: 0, k: 6 })
    : teil(platte(34, -11, 48, 22, 5), st, { ...kalt, s: 6, h: 4 }) + teil(platte(74, -15, 13, 30, 4), DUNKEL, { ...kalt, s: 4, h: 3 });
  return lauf + teil(platte(-40, -30, 80, 60, 12), farbe, { ...kalt, s: 12, h: 6, innen: strich("M-12-34V34M18-34V34", 6, dunkler(farbe, 0.35)) + strich("M-32-20H32", 5, "#fff", 0.4) }) + teil(platte(-56, -14, 20, 28, 6), DUNKEL, { ...kalt, s: 5, h: 3 }) + (art === 13 ? teil(kreis(-2, 0, 16), "#7CFF6B", { ...kalt, s: 4, h: 0, k: 5.5, innen: glanz(4, -6, 5, 4) }) : `<circle cx="2" cy="0" r="8" fill="${heller(farbe, 0.55)}" stroke="${KONTUR_KALT}" stroke-width="5"/>`);
}
export const WACHFARBE: Record<number, string> = { 8: "#4FB52C", 9: "#4A5268", 10: "#E2413F", 11: "#8FD0F5", 12: "#F2C12E", 13: "#6A3BA8" };
/** Kleine Wachkanone als Ganzes (Karten, Rücken). */
export const wachkanone = (art: number, k = 1, dreh = -8): string => g(`scale(${k})`, strich("M-4-34L-34 0M4-34L34 0M0-34V6", 15, KONTUR_KALT) + strich("M-4-34L-34 0M4-34L34 0M0-34V6", 6, DUNKEL) + g(`translate(0 -56) rotate(${dreh})`, wachkopf(WACHFARBE[art] ?? "#4FB52C", art)));

export function affenpionier(l: Stufen): Figur {
  const { A, B, C } = l, w = A >= 3 ? 1 : B >= 3 ? 2 : C >= 3 ? 3 : 0, st = [0, A, B, C][w], NAGEL = C >= 2 ? "#FF6A4A" : "#DCE4F2";
  const gelb = "#FFC21E", hf = w === 1 ? [gelb, "#3FA33A", "#5B2F9A"][st - 3] : w === 2 ? ["#F4F8FF", "#E2413F", "#FFF4D6"][st - 3] : w === 3 ? ["#FF8A1E", "#2F6FD0", "#C2302C"][st - 3] : gelb;
  const brille = (y = -48, glas = "#7FD6F5") => stirnbrille(glas, "#4A5268", y);
  let kopf: KopfOpt = { miene: "keck", dreh: -4, schopf: false, vorn: helm(hf, { streif: B === 2 && !w ? "#3D8BE0" : undefined, lampe: B === 1 && !w ? "#FFF0A8" : undefined }) };
  if (w === 1) kopf = st === 3 ? { ...kopf, miene: "froh", vorn: helm(hf) + brille(-52, "#FFB43C") }
    : { ...kopf, miene: st >= 5 ? "zaehne" : "ruf", vorn: teil("M-100-10C-110-82-58-124 0-124C60-124 106-84 100-8C96 10 84 20 72 18L70-8C40 8-20 8-62-6L-66 24C-84 24-98 10-100-10Z", hf, { ...kalt, s: 12, h: 6, innen: strich("M-40-120Q-46-80-44-20M36-118Q46-80 42-16", 6, dunkler(hf, 0.35)) }) + teil("M-70-46C-40-66 50-68 84-46C92-34 90-14 78-6C44 8-28 8-62-4C-76-14-78-34-70-46Z", st >= 5 ? "#FFC531" : "#6BE04A", { ...kalt, s: 8, h: 4, innen: glanz(48, -42, 20, 6, 8, 0.75) + strich("M-60-14Q10 6 78-14", 5, "#1E4A1C", 0.5) }) + teil(kreis(78, -76, 15), "#FF3A3A", { ...kalt, s: 4, h: 0, innen: glanz(82, -81, 5, 4) }), augen: "", braue: null };
  if (w === 2 && st === 3) kopf = { ...kopf, miene: "froh", vorn: helm(hf, { streif: "#5FC8F5" }) + brille(-52) };
  if (w === 2 && st >= 4) kopf = { ...kopf, miene: st >= 5 ? "froh" : "zaehne", vorn: helm(hf, { streif: st >= 5 ? "#5FD3FF" : GOLD, lampe: st >= 5 ? "#5FD3FF" : "#FFE46B" }) + (st >= 5 ? g("translate(4 -138) scale(.7)", teil("M10-44L-22 6H-2L-12 44L24-10H4Z", "#5FD3FF", { ...kalt, s: 5, h: 4, k: 8 })) : "") };
  if (w === 3) kopf = { ...kopf, miene: st >= 4 ? "grimmig" : "keck", vorn: helm(hf, { lampe: st >= 5 ? "#7CFF6B" : "#FFF0A8", streif: undefined }) + (st >= 4 ? [-1, 1].map((s) => g(`translate(${s * 96} -30) scale(${s} 1)`, teil(platte(-8, -26, 24, 48, 8), STAHL, { ...kalt, s: 5, h: 3 }) + `<circle cx="6" cy="-2" r="6" fill="${st >= 5 ? "#7CFF6B" : "#FFC531"}"/>`)).join("") : "") };
  const anzug = w === 1 && st >= 4 ? ["#4A5268", "#3A2A5E"][st - 4] : w === 2 ? ["#E9F0FA", "#C2302C", "#FFF4D6"][st - 3] : w === 3 && st >= 4 ? ["#3B5C9A", "#59627F"][st - 4] : undefined, handschuh = w === 1 && st >= 4 ? "#8E6BD0" : w === 2 ? ["#5FC8F5", "#2B2F45", "#5FD3FF"][st - 3] : w === 3 && st >= 4 ? DUNKEL : undefined;
  const ruecken = w === 1 ? (st >= 4 ? g("translate(78 196) rotate(-28)", teil(platte(-26, -62, 52, 118, 16), st >= 5 ? "#6A3BA8" : "#4FB52C", { ...kalt, s: 11, h: 5, innen: strich("M-30-30H30M-30 24H30", 6, dunkler(hf, 0.4)) }) + teil(platte(-32, -84, 64, 28, 8), st >= 5 ? GOLD : "#3A7E2A", { ...kalt, s: 6, h: 4 }) + teil(kreis(0, -84, 22, 8), "#16301A", { ...kalt, s: 0, h: 0, k: 5 })) + (st >= 5 ? g("translate(64 246) scale(.9)", wachkanone(13, 0.8, -150)) : "") : rad(86, 208, 46, "#FF9A2E") + rad(54, 262, 30, "#5FC8F5"))
    : w === 2 && st === 3 ? g("translate(88 226)", teil(platte(-32, -58, 64, 104, 26), "#5FC8F5", { ...kalt, s: 11, h: 6, innen: glanz(14, -24, 6, 20, 0, 0.7) + strich("M-36 12H36", 8, "#fff") }) + teil(platte(-10, -78, 20, 22, 5), STAHL, { ...kalt, s: 4, h: 3 }))
    : w === 2 && st >= 5 ? g("translate(84 216)", schein(0, 0, 66, "#5FD3FF", 0.5) + [-46, -20, 6, 32].map((y) => teil(platte(-30, y, 60, 17, 8), y % 4 ? GOLD : "#5FD3FF", { ...kalt, s: 4, h: 3 })).join("") + teil(kreis(0, -58, 17), "#BFF0FF", { ...kalt, s: 4, h: 0 }))
    : w === 3 && st >= 4 ? g(`translate(84 218) rotate(-12) scale(${st >= 5 ? 1.24 : 1})`, falle(st >= 5)) : A >= 1 ? g("translate(80 296) scale(.62)", wachkanone(8, 1, -164)) : undefined;
  const teile: Teil[] = affe({ kopf, ky: 122, kk: 0.95, anzug, schwanz: null, stiefel: "#8A5630", ruecken,
    kleid: w === 1 && st >= 4 ? panzer(st >= 5 ? "#6A3BA8" : "#3FA33A", st >= 5 ? GOLD : "#FF3A3A") : w === 2 && st >= 4 ? panzer(st >= 5 ? GOLD : "#8E1F22", st >= 5 ? "#5FD3FF" : "#FFE46B") : w === 3 && st >= 4 ? panzer(st >= 5 ? "#C2302C" : "#2F6FD0", st >= 5 ? "#7CFF6B" : GOLD) : w === 2 ? guertel("#5FC8F5", STAHL) : (w ? weste(w === 1 ? "#3D8BE0" : "#C2302C") : "") + guertel("#8A5630", STAHL),
    davor: (!w || st === 3) && w !== 2 ? g("translate(192 282) rotate(14) scale(.42)", schluessel(1, A >= 2 ? GOLD : STAHL)) + (C >= 1 && !w ? g("translate(112 284)", teil(platte(-14, -12, 28, 28, 5), "#8A5630", { s: 5, h: 3, k: 5.5 }) + strich("M-6-12V-26M3-12V-30", 6) + strich("M-6-12V-26M3-12V-30", 2.5, NAGEL)) : "") : "" });
  const farbe = anzug ?? FELL, hand = handschuh ?? HELL, huefte: Teil = { id: "huefte", an: "koerper", um: [118, 222], svg: arm("M120 224C92 232 78 254 92 268C100 276 112 276 120 272", farbe) + faust(122, 270, -10, hand, 0.9) };
  const pf = w === 3 ? ["#FF8A1E", "#2F6FD0", "#C2302C"][st - 3] : gelb, auf = (p: { t: number }) => ({ glut: { a: 0.7 + Math.sin(p.t * 3) * 0.3 } });
  if (w === 1 && st >= 4) {
    // Kanone auf der Schulter
    const kan = g("translate(206 206)", teil("M-70-22H42L62-32V32L42 22H-70C-82 14-82-14-70-22Z", st >= 5 ? "#6A3BA8" : "#4FB52C", { ...kalt, s: 11, h: 5, innen: strich("M-34-26V26M4-26V26", 8, st >= 5 ? GOLD : "#2E7D2A") }) + teil(platte(56, -36, 17, 72, 6), st >= 5 ? GOLD : STAHL, { ...kalt, s: 5, h: 3 }) + teil(kreis(72, 0, 9, 26), "#16301A", { ...kalt, s: 0, h: 0, k: 5 }) + teil(platte(-26, -42, 40, 20, 6), DUNKEL, { ...kalt, s: 4, h: 3 }));
    teile.push(huefte, ...zweihand(kan, arm("M184 226C194 246 210 252 224 238", farbe) + faust(228, 236, -8, hand)));
    if (st >= 5) teile.push({ id: "platteR", an: "koerper", svg: schulter(114, 216, GOLD, -16) });
    if (st >= 5) teile.unshift({ id: "glut", svg: schein(156, 200, 150, "#C77BFF", 0.35) });
    return { teile, karte: "translate(4 26) scale(.92)", muendung: [{ an: "waffe", x: 282, y: 206, blitz: "feuer", k: 0.9 }], bewegung: zielen({ rueck: 14, extra: auf }) };
  }
  if (w === 2 && st === 3) {
    const spritze = g("translate(208 238)", glied("M-40 20C-90 60-130 30-120-10", "#E9F0FA", 11, kalt) + teil(platte(-34, -16, 80, 32, 10), "#5FC8F5", { ...kalt, s: 8, h: 5, innen: strich("M-10-20V20", 8, "#fff") }) + teil("M44-14H60L82-26V26L60 14H44Z", "#F4F8FF", { ...kalt, s: 6, h: 4 }) + g("translate(92 0)", teil("M-6-20C4-32 20-26 20-14C32-12 32 6 20 10C18 24 2 26-6 18C-14 8-14-10-6-20Z", "#FFFFFF", { ...kalt, s: 5, h: 0, dunkel: "#CFE6F5" })) + teil(platte(-20, 10, 18, 32, 6), DUNKEL, { ...kalt, s: 4, h: 3 }));
    teile.push(...zweihand(spritze, haende({ farbe, hx: 186, hy: 262, vx: 236, vy: 254, handschuh: hand })));
    return { teile, karte: "translate(4 26) scale(.92)", muendung: [{ an: "waffe", x: 306, y: 238, blitz: "blasen", k: 1 }], bewegung: zielen({ rueck: 6 }) };
  }
  const pistole = g("translate(226 238) rotate(-4)", nagelpistole(w === 2 ? (st >= 5 ? "#FFF4D6" : "#E2413F") : pf, { k: C >= 1 ? 1.12 : 1, nagel: w === 3 && st >= 5 ? "#7CFF6B" : w === 2 && st >= 5 ? "#5FD3FF" : NAGEL, lauf: w === 2 && st >= 5 ? GOLD : undefined, ring: A >= 2 ? "#5FC8F5" : undefined }));
  const schussarm = arm("M182 222C196 238 206 250 218 248", farbe) + (w >= 2 && st >= 4 ? band(200, 242, 40, w === 3 ? STAHL : GOLD, 13) : "") + faust(222, 250, -6, hand);
  if (w === 3) {
    // Zwei Pistolen: die zweite im hinteren Arm, eigener Rückstoß
    const zwei: Teil = { id: "waffe2", an: "koerper", um: [124, 232], svg: arm("M120 224C104 246 112 272 142 284", farbe) + g("translate(156 284) rotate(-2)", nagelpistole(st === 3 ? "#E2413F" : pf, { k: 1.02, nagel: st >= 5 ? "#7CFF6B" : NAGEL })) + faust(150, 294, -6, hand, 0.96) };
    teile.push(...zweihand(pistole, schussarm), zwei);
    if (st >= 4) teile.push({ id: "platteR", an: "koerper", svg: schulter(186, 214, st >= 5 ? "#C2302C" : "#2F6FD0", 14) + schulter(116, 214, st >= 5 ? "#C2302C" : "#2F6FD0", -16) });
    const z = zielen({ rueck: 9 });
    return { teile, karte: "translate(4 26) scale(.92)", muendung: [{ an: "waffe2", x: 262, y: 262, blitz: "funken", farbe: "#FFE46B", k: 0.6 }, { an: "waffe", x: 326, y: 214, blitz: "funken", farbe: "#FFE46B", k: 0.6 }],
      bewegung: (p) => { const q = z(p), r = q.waffe.r ?? 0, k = p.nr % 2 ? stoss(p.alter, 0.16) : 0; return { ...q, ...(p.nr % 2 ? { waffe: { r: klemm(p.ziel, -62, 62) * p.wach + (1 - p.wach) * 14 } } : {}), waffe2: { r: r * 0.92 - k * 8, x: -k * 9 } }; } };
  }
  if (w === 2) {
    const sl = g("translate(74 158) rotate(-18)", (st >= 5 ? schein(0, -40, 60, "#5FD3FF", 0.6) : schein(0, -40, 50, "#FFE46B", 0.45)) + schluessel(1.24, st >= 5 ? "#5FD3FF" : STAHL) + strich("M-34-104L-22-90L-34-82M36-100L22-88L34-78", 5, st >= 5 ? "#EAFBFF" : "#FFE46B"));
    teile.push({ id: "schluessel", an: "koerper", um: [118, 222], svg: arm("M118 224C92 226 72 208 74 180", farbe) + sl + faust(74, 178, -30, hand) }, ...zweihand(pistole, schussarm));
    const z = zielen({ rueck: 9 });
    return { teile, karte: "translate(20 40) scale(.86)", muendung: [{ an: "waffe", x: 322, y: 214, blitz: "funken", farbe: st >= 5 ? "#9BE6FF" : "#FFE46B", k: 0.65 }], bewegung: (p) => ({ ...z(p), schluessel: { r: Math.sin(p.t * 1.7) * 5 - p.aktiv * 14 } }) };
  }
  teile.push(huefte, ...zweihand(pistole, schussarm));
  const z = zielen({ rueck: 9, dauer: 0.16 });
  return { teile, karte: "translate(4 26) scale(.92)", muendung: [{ an: "waffe", x: 322, y: 214, blitz: "funken", farbe: "#FFE46B", k: 0.6 }], bewegung: (p) => ({ ...z(p), huefte: { r: Math.sin(p.t * 1.3) * 2 } }) };
}
/** Bodenfalle: Metallrahmen mit gespannter Klappe, Mitte (0,0). */
export const falle = (gross: boolean): string => teil(platte(-40, -42, 80, 88, 12), gross ? "#C2302C" : "#2F6FD0", { ...kalt, s: 11, h: 5, innen: strich("M-44-18H44M-44 22H44", 7, gross ? "#7CFF6B" : "#5FD3FF") }) + teil("M-34-42L-24-62L-14-44L-4-64L6-44L16-62L26-44L36-60L40-42Z", STAHL, { ...kalt, s: 4, h: 3, k: 5.5 }) + teil(kreis(0, 2, 17), gross ? "#7CFF6B" : "#FF5A3C", { ...kalt, s: 5, h: 0, innen: glanz(5, -5, 5, 4) });
