// T28 Bananenplantage: Palme im Holzkasten, später im Steinbeet. Ab Stufe 3: oben Palmenhain, Forschungszentrum und Zentrale
// mit Kesseln, Mitte Affenbank, Kreditbüro und Goldhalle, unten Marktstand, Markthalle und Börse.
import { DUNKEL, GOLD, KONTUR_KALT, dunkler, g, glanz, glied, heller, kalt, klemm, kreis, platte, schein, stoss, strich, teil, type Figur, type Lage, type Stufen, type Teil } from "./bau";
import { banane, bretter, erde, kiste, mauer, muenze, palme, sack, staude, steine } from "./hof";

const GRUEN = "#4FB52C", TAUGRUEN = "#8FD13C";
/** Holzkasten der ersten Stufe: hintere und vordere Bretter. */
const kasten = { hinten: teil("M44 246L268 246L280 262H32Z", "#A2662F", { s: 6, h: 3 }), vorn: bretter(28, 286, 256, 40, "#C98A45", { quer: true, n: 2 }) + teil(platte(24, 274, 24, 56, 5), "#DFA45C", { s: 6, h: 3 }) + teil(platte(264, 274, 24, 56, 5), "#DFA45C", { s: 6, h: 3 }) };
/** Rot-weiße Markise, linke obere Ecke (x,y), Breite b. */
export function markise(x: number, y: number, b: number, h: number, a = "#E2413F", w = "#FFF4E0"): string {
  const n = Math.max(4, Math.round(b / 32)), s = b / n, bogen = Array.from({ length: n }, (_, i) => `a${s / 2} ${s / 2} 0 0 1 ${-s} 0`).join("");
  return teil(`M${x + 12} ${y}H${x + b - 12}L${x + b} ${y + h}${bogen}Z`, w, { s: 0, h: 0, innen: Array.from({ length: n }, (_, i) => (i % 2 ? "" : `<path d="M${x + 12 + (i * (b - 24)) / n} ${y - 4}H${x + 12 + ((i + 1) * (b - 24)) / n}L${x + (i + 1) * s} ${y + h + s}H${x + i * s}Z" fill="${a}"/>`)).join("") + `<path d="M${x} ${y + h}h${b}" stroke="#000" stroke-opacity=".2" stroke-width="8"/><path d="M${x} ${y + 5}h${b}" stroke="#fff" stroke-opacity=".45" stroke-width="6"/>` });
}
/** Edelstahlkessel mit Bananen und Sichtglas. */
const kessel = (x: number, y: number, k: number, licht: string): string => g(`translate(${x} ${y}) scale(${k})`, banane(-20, -92, 0.9, -14) + banane(16, -94, 0.9, 16) + banane(0, -102, 0.9, 0)
  + teil("M-46-84C-46-98 46-98 46-84V-6C46 12-46 12-46-6Z", "#B9C6DA", { ...kalt, s: 15, h: 6, k: 6 / k, innen: strich("M-50-62Q0-46 50-62M-50-14Q0 2 50-14", 5, "#7C8AA6") }) + teil("M-46-84C-46-98 46-98 46-84C46-70-46-70-46-84Z", "#E8EEF8", { ...kalt, s: 0, h: 0, k: 6 / k }) + `<path d="M-34-84C-34-92 34-92 34-84C34-76-34-76-34-84Z" fill="#FFD23C"/>` + banane(-10, -86, 0.6, 0) + banane(14, -84, 0.6, 20)
  + teil(kreis(2, -38, 19), licht, { ...kalt, s: 5, h: 0, k: 5.5 / k, innen: glanz(8, -46, 6, 4, 20, 0.9) }));
const globus = (x: number, y: number, r: number): string => g(`translate(${x} ${y})`, teil(kreis(0, 0, r), "#4FB4F0", { ...kalt, s: r * 0.2, h: r * 0.12, innen: strich(`M${-r} 0H${r}M0 ${-r}V${r}M${-r * 0.86} ${-r * 0.5}H${r * 0.86}M${-r * 0.86} ${r * 0.5}H${r * 0.86}`, 4.5, "#EAF7FF") + `<ellipse rx="${r * 0.5}" ry="${r}" fill="none" stroke="#EAF7FF" stroke-width="4.5"/>` }));
/** Rosa Sparschwein, Blick nach rechts, Fuß bei (0,0). */
export const sparschwein = (k = 1, f = "#F28AA0"): string => g(`scale(${k})`, [[-26, 0], [22, 0]].map(([x]) => teil(`M${x - 9}-20H${x + 9}V-2Q${x} 4 ${x - 9}-2Z`, dunkler(f, 0.2), { s: 3, h: 0, k: 5.5 / k })).join("")
  + strich("M-52-46q-16-6-10 8", 12 / k) + strich("M-52-46q-16-6-10 8", 5, f) + teil("M-4-84C34-84 56-64 56-42C56-20 34-8 0-8C-36-8-56-24-56-46C-56-70-34-84-4-84Z", f, { s: 13, h: 6, k: 6 / k }) + teil("M8-80C4-98 14-104 26-96C32-92 34-84 32-76Z", heller(f, 0.15), { s: 4, h: 3, k: 5.5 / k }) + teil(kreis(56, -44, 13, 17), heller(f, 0.2), { s: 4, h: 3, k: 5.5 / k, innen: `<circle cx="53" cy="-44" r="3" fill="#8A3048"/><circle cx="61" cy="-44" r="3" fill="#8A3048"/>` }) + `<circle cx="32" cy="-58" r="5.500" fill="#2C1407"/>` + strich("M-24-80Q-8-86 8-82", 6, "#8A3048"));
const saeule = (x: number, y: number, h: number, f: string): string => teil(platte(x - 10, y - h, 20, h, 3), f, { s: 6, h: 3, k: 5.5, innen: strich(`M${x - 2} ${y - h}V${y}M${x + 5} ${y - h}V${y}`, 3, dunkler(f, 0.25)) });
const lampe = (x: number, y: number, f = "#FFF0A8") => schein(x, y, 26, f, 0.5) + teil(kreis(x, y, 8), f, { s: 0, h: 0, k: 4.5 });

export function bananenplantage(l: Stufen): Figur {
  const { A, B, C } = l, w = A >= 3 ? 1 : B >= 3 ? 2 : C >= 3 ? 3 : 0, st = [0, A, B, C][w];
  const beet = A >= 1 ? steine({ gold: w === 1 && st >= 5 }) : kasten, frucht = B >= 2 ? "#C6E94A" : B === 1 ? "#B7DF45" : "#FFD23C", laub = B >= 1 && B < 3 ? TAUGRUEN : A === 1 ? "#5BC234" : GRUEN;
  const boden: Teil[] = [{ id: "beetH", svg: beet.hinten }, { id: "erde", svg: erde() }], vorn: Teil[] = [{ id: "beetV", svg: beet.vorn }];
  const korb = (x: number) => g(`translate(${x} 318)`, banane(-10, -28, 0.7, -10) + banane(10, -30, 0.7, 14) + teil("M-30-24H30L24 4H-24Z", "#D9A765", { s: 6, h: 3, k: 5.5, innen: strich("M-30-10H30M-14-24V6M0-24V6M14-24V6", 3.5, "#8A5630") }));
  const zubehoer = (C >= 1 && w !== 3 ? korb(C >= 2 ? 232 : 236) : "") + (C === 2 && w !== 3 ? g("translate(76 306)", teil(platte(-28, -26, 56, 30, 6), "#4FA62E", { s: 6, h: 3, innen: strich("M-10-20L0-4L10-20M-14-8H14", 0, "#fff") + `<path d="M-13-6A13 13 0 0 1 11-16L15-20L16-6L3-9L7-12A8 8 0 0 0-7-6Z" fill="#fff"/>` })) : "") + (B === 2 && !w ? muenze(66, 268, 17) : "") + (B === 2 && w ? muenze(58, 306, 16) : "");
  let teile: Teil[], extra: (p: { t: number; alter: number; ruhig: boolean }) => Record<string, Lage> = () => ({}), karte = "translate(6 30) scale(.94)";
  const wipp: [string, number][] = [];
  const pal = (id: string, x: number, y: number, h: number, k: number, o: Parameters<typeof palme>[5] = {}) => { wipp.push([id, x]); return palme(id, x, y, h, k, { blatt: laub, farbe: frucht, ...o }); };
  if (!w) {
    teile = [...boden, ...pal("p", 156, 286, A >= 2 ? 158 : 138, A >= 2 ? 1.22 : 1.12, { bananen: A >= 2 ? 3 : A >= 1 ? 2 : 1 }), ...vorn, { id: "zubehoer", svg: zubehoer }];
  } else if (w === 1 && st === 3) {
    teile = [...boden, ...pal("p2", 78, 262, 106, 0.8, { bananen: 1, neig: -8 }), ...pal("p3", 236, 264, 112, 0.82, { bananen: 1, neig: 8 }), ...pal("p", 156, 292, 170, 1.16, { bananen: 3 }), { id: "haufen", svg: g("translate(92 300)", banane(-14, 0, 0.8, -6) + banane(14, 2, 0.8, 12) + banane(0, -12, 0.8, 4)) + g("translate(222 300)", banane(-12, 0, 0.8, 10) + banane(12, -2, 0.8, -8)) }, ...vorn, { id: "zubehoer", svg: zubehoer }];
  } else if (w === 1 && st === 4) {
    // Glaskuppel mit Palme, daneben Labor und Kisten
    const glas = "M66 250C66 130 246 130 246 250Z";
    teile = [...boden, ...pal("p", 156, 254, 92, 0.72, { bananen: 3 }), { id: "kuppel", svg: `<path d="${glas}" fill="#BFF0FF" opacity=".34"/>` + strich("M156 160V250M108 172Q92 206 92 250M204 172Q220 206 220 250M74 212H238", 5, "#F4FBFF") + strich(glas, 7, KONTUR_KALT) + glanz(212, 188, 7, 24, -24, 0.7) + teil(platte(54, 246, 204, 34, 8), "#EEF3FB", { ...kalt, s: 8, h: 4, innen: strich("M54 262H258", 6, "#4FB52C") }) },
      { id: "schuessel", um: [62, 214], svg: strich("M62 246V214", 13) + strich("M62 246V214", 5, "#B9C6DA") + teil("M36 190C32 214 54 230 78 222Z", "#EEF3FB", { ...kalt, s: 5, h: 3 }) + strich("M58 208L44 184", 8) + strich("M58 208L44 184", 3, GOLD) },
      { id: "kisten", svg: kiste(214, 300, 0.86) + kiste(104, 302, 0.86) }, ...vorn, { id: "obenauf", svg: kiste(160, 312, 0.74) + (C >= 1 ? "" : "") }];
    extra = (p) => ({ schuessel: { r: Math.sin(p.t * 0.8) * 14 } });
  } else if (w === 1) {
    teile = [{ id: "schein", svg: schein(156, 210, 150, "#FFD75A", 0.35) }, ...boden, ...pal("p", 156, 262, 150, 0.86, { bananen: 3, blatt: "#7ED13C" }), { id: "kesselL", um: [84, 300], svg: kessel(84, 300, 1, "#8BFF6B") }, { id: "kesselR", um: [230, 300], svg: kessel(230, 300, 1, "#8BFF6B") },
      { id: "kesselM", um: [157, 318], svg: kessel(157, 320, 1.1, "#FFC531") }, { id: "rohr", svg: glied("M98 300Q124 318 142 312M216 300Q192 318 174 312", "#8B94A8", 9, { ...kalt, k: 5 }) }, ...vorn, { id: "dampf", um: [157, 190], svg: "" }];
    extra = (p) => { const s = (i: number) => (p.ruhig ? 0 : Math.sin(p.t * 7 + i * 2) * 0.012 + stoss(p.alter - i * 0.05, 0.3) * 0.08); return { kesselL: { sy: 1 + s(0), sx: 1 - s(0) }, kesselR: { sy: 1 + s(1), sx: 1 - s(1) }, kesselM: { sy: 1 + s(2), sx: 1 - s(2) } }; };
    karte = "translate(2 16) scale(.97)";
  } else if (w === 2 && st === 3) {
    // Affenbank: Ziegelhaus mit Tresortür, oben ein Sparschwein
    teile = [...boden.slice(1), ...pal("p", 252, 288, 150, 0.7, { bananen: 2, neig: 14 }),
      { id: "haus", svg: mauer("M52 176H218V312H52Z", "#D9714A", [[64, 196, 26], [184, 206, 24], [60, 262, 22], [190, 268, 20], [70, 290, 28]]) + teil("M40 150H230L220 182H50Z", "#F6E3C0", { s: 8, h: 4 }) + teil(kreis(135, 250, 44), "#A9B6CB", { ...kalt, s: 12, h: 5 }) + teil(kreis(135, 250, 30), "#7C8AA6", { ...kalt, s: 6, h: 3 }) },
      { id: "rad", um: [135, 250], svg: strich("M135 226V274M114 238L156 262M114 262L156 238", 12, KONTUR_KALT) + strich("M135 226V274M114 238L156 262M114 262L156 238", 5, GOLD) + teil(kreis(135, 250, 11), GOLD, { s: 4, h: 3, k: 5.5 }) },
      { id: "schwein", um: [134, 152], svg: g("translate(134 154)", sparschwein(0.92)) }, { id: "muenze", um: [140, 60], svg: muenze(140, 52, 22) }, { id: "zubehoer", svg: sack(228, 322, 0.62) + muenze(196, 318, 14) + zubehoer }];
  } else if (w === 2 && st === 4) {
    teile = [...boden.slice(1), ...pal("p", 258, 292, 152, 0.66, { bananen: 2, neig: 12 }),
      { id: "haus", svg: teil(platte(48, 178, 184, 136, 8), "#EAF1FB", { ...kalt, s: 14, h: 5, innen: strich("M48 300H232", 12, "#3D8BE0") }) + [82, 140, 198].map((x) => teil(platte(x - 17, 204, 34, 74, 6), "#8FD8FF", { ...kalt, s: 6, h: 0, k: 5.5, innen: glanz(x + 7, 226, 4, 14, 14, 0.7) })).join("") + teil("M34 156L140 122L246 156V182H34Z", "#3D8BE0", { ...kalt, s: 9, h: 5 }) },
      { id: "globus", um: [140, 96], svg: globus(140, 96, 42) }, { id: "muenze", um: [140, 40], svg: muenze(140, 34, 23) }, { id: "zubehoer", svg: sack(62, 324, 0.6) + sack(228, 324, 0.72) + (C >= 1 || B >= 2 ? "" : "") }];
    extra = (p) => ({ globus: { sx: 1 + Math.sin(p.t * 1.4) * 0.02 } });
  } else if (w === 2) {
    const haende = (s: number) => g(`translate(156 214) scale(${s} 1)`, teil("M-14 4C-24-26-56-46-84-46C-94-46-94-32-84-30L-72-26C-92-26-104-16-98-6C-104 6-94 14-84 14C-78 34-44 40-14 32Z", "#D08A45", { s: 9, h: 5 }));
    teile = [{ id: "schein", um: [156, 150], svg: schein(156, 150, 170, "#FFD75A", 0.5) }, ...boden.slice(1),
      { id: "halle", svg: teil(platte(34, 292, 244, 30, 6), "#F0C050", { s: 8, h: 4 }) + teil(platte(52, 224, 208, 72, 4), "#8A4A1E", { s: 0, h: 0 }) + [70, 112, 200, 242].map((x) => saeule(x, 294, 70, "#FFDF7A")).join("") + teil("M26 226L156 176L286 226Z", "#FFC531", { s: 11, h: 5, innen: strich("M62 218L156 184L250 218Z", 5, "#B5761A") }) + teil(platte(134, 244, 44, 50, 6), "#5A2E10", { s: 0, h: 0, k: 5.5 }) },
      { id: "haende", svg: haende(1) + haende(-1) }, { id: "muenze", um: [156, 116], svg: muenze(156, 110, 60) }, { id: "zubehoer", svg: sack(44, 326, 0.7) + sack(272, 326, 0.7) + muenze(96, 318, 14) + muenze(120, 322, 12) + muenze(214, 320, 14) }];
  } else if (st === 3) {
    teile = [...boden.slice(1), ...pal("p", 230, 280, 166, 0.78, { bananen: 2, neig: 14 }), ...pal("p2", 74, 268, 128, 0.62, { bananen: 1, neig: -12 }),
      { id: "stand", svg: glied("M58 196V312M246 196V312", "#B5773A", 12) + teil(platte(62, 206, 180, 60, 3), "#6E3B1C", { s: 0, h: 0 }) + [92, 130, 168, 208].map((x, i) => g(`translate(${x} 216)`, staude(0.86))).join("") + bretter(46, 262, 214, 56, "#C98A45", { quer: true, n: 2 }) + g("translate(152 258)", banane(-60, -2, 0.9, 0) + banane(-22, -4, 0.9, 10) + banane(18, -2, 0.9, -8) + banane(58, -4, 0.9, 6)) + muenze(152, 292, 20) },
      { id: "markise", um: [152, 160], svg: markise(36, 150, 232, 50) }, { id: "zubehoer", svg: zubehoer }];
  } else if (st === 4) {
    teile = [...boden.slice(1), ...pal("p", 262, 280, 164, 0.62, { bananen: 1, neig: 8 }),
      { id: "stand", svg: bretter(42, 150, 218, 164, "#B5773A") + teil("M22 158L152 96L282 158V176H22Z", "#4A7FD0", { s: 11, h: 5, innen: strich("M52 156L152 108L252 156", 5, "#2C4F94") }) + muenze(152, 140, 22) + teil(platte(72, 206, 160, 108, 5), "#5A2E10", { s: 0, h: 0 }) + kiste(112, 292, 0.94) + kiste(192, 292, 0.94) + kiste(152, 246, 0.84) },
      { id: "markise", um: [152, 176], svg: markise(52, 176, 200, 36, "#F2A81E") }, { id: "zubehoer", svg: sack(48, 324, 0.72) + sack(256, 326, 0.8) + muenze(86, 320, 13) + muenze(218, 322, 13) }];
    karte = "translate(4 10) scale(.97)";
  } else {
    const turm = (x: number, y: number, h: number, b: number) => teil(platte(x - b, y - h, b * 2, h, 3), "#8E97AB", { ...kalt, s: 8, h: 4, innen: Array.from({ length: Math.floor(h / 26) }, (_, i) => `<rect x="${x - b * 0.42}" y="${y - h + 14 + i * 26}" width="${b * 0.84}" height="13" rx="3" fill="#FFE27A"/>`).join("") }) + teil(`M${x - b - 5} ${y - h}L${x} ${y - h - 40}L${x + b + 5} ${y - h}Z`, "#4A5268", { ...kalt, s: 6, h: 4 }) + lampe(x, y - h - 42);
    teile = [{ id: "schein", um: [156, 160], svg: schein(156, 160, 160, "#FFD75A", 0.32) }, ...boden.slice(1),
      { id: "halle", svg: turm(60, 300, 156, 20) + turm(252, 300, 156, 20) + turm(156, 240, 158, 27) + teil(platte(26, 292, 260, 30, 5), "#C5CDDC", { ...kalt, s: 8, h: 4 }) + teil(platte(76, 214, 160, 80, 3), "#3A4258", { ...kalt, s: 0, h: 0 }) + [92, 130, 182, 220].map((x) => saeule(x, 294, 80, "#E4EAF5")).join("") + teil("M62 216L156 166L250 216Z", "#C5CDDC", { ...kalt, s: 9, h: 5 }) },
      { id: "muenze", um: [156, 198], svg: muenze(156, 200, 21) }, { id: "zubehoer", svg: kiste(56, 316, 0.6) + sack(262, 326, 0.7) + sack(226, 328, 0.5) }];
    karte = "translate(4 16) scale(.96)";
  }
  if (w >= 2 && st < 5 && A) teile.push({ id: "steine", svg: [[30, 318], [280, 320], [148, 326]].map(([x, y]) => teil(kreis(x, y, 14, 11), "#A9AFBA", { s: 5, h: 3, k: 5.5 })).join("") });
  void DUNKEL;
  return { teile, karte, bewegung: (p) => {
    const q: Record<string, Lage> = {}, k = p.ruhig ? 0 : 1, ruck = stoss(p.alter, 0.5) * Math.sin(p.alter * 32) * k;
    for (const [id, x] of wipp) {
      const w1 = Math.sin(p.t * 1.5 + x * 0.05) * 2.4 * k + ruck * 5, w2 = Math.sin(p.t * 1.5 + x * 0.05 - 0.6) * 3 * k - ruck * 7;
      q[`${id}hinten`] = { r: w2 * 0.8 }; q[`${id}krone`] = { r: w1, sy: 1 + Math.abs(ruck) * 0.06 }; q[`${id}bananen`] = { r: w2 * 1.4, y: Math.abs(ruck) * 6 };
    }
    const hopp = klemm(Math.sin(p.t * 2.2), 0, 1) * 7 * k + stoss(p.alter, 0.4) * 12;
    q.muenze = { y: -hopp, sx: k ? Math.cos(p.t * 1.6) * 0.12 + 0.88 : 1 }; q.schwein = { sy: 1 + stoss(p.alter, 0.35) * 0.14 - Math.sin(p.t * 2.2) * 0.012 * k, sx: 1 - stoss(p.alter, 0.35) * 0.08 };
    q.rad = { r: p.t * 26 * k }; q.markise = { sy: 1 + Math.sin(p.t * 2) * 0.02 * k + stoss(p.alter, 0.3) * 0.08 }; q.schein = { a: 0.8 + Math.sin(p.t * 2.4) * 0.2 * k };
    return { ...q, ...extra(p) };
  } };
}
