// T14 Zaubereraffe: schwarzer Spitzhut mit Mond und Sternen, Energiekugel zwischen den Händen.
// Ab Stufe 3: oben Arkanmeister mit Zauberbuch, Mitte Drachen- und Phönixmagier, unten Geisterbeschwörer unter der Kapuze.
import { GOLD, HELL, arm, band, dunkler, faust, funkel, g, glanz, handOffen, heller, kalt, kreis, platte, schein, strich, teil, type Figur, type KopfOpt, type Lage, type Stufen, type Teil } from "./bau";
import { affe, schulter, umhangform, vor } from "./affe";
import { BRUST, feuerball, flammenfluegel, funkeln, glutaugen, kapuze, kugel, mond, robe, schaedel, schatten, splitter, zaubern } from "./zauberei";
import { flammenform } from "../symboleUpgrades";

/** Spitzhut in Kopfkoordinaten: Krempe über der Stirn, Spitze nach hinten geknickt. */
function hut(farbe: string, zier: string, o: { gross?: boolean; band?: string; krempe?: string; schmuck?: string } = {}): string {
  const k = o.gross ? 1.14 : 1;
  return g(`translate(-12 -52) rotate(-9) scale(${k})`, teil("M-104 6C-78-20-40-26 0-26C44-26 82-18 106 6C70 24 36 27 0 27C-40 27-76 24-104 6Z", o.krempe ?? dunkler(farbe, 0.08), { ...kalt, s: 7, h: 4 })
    + teil("M-64-2C-54-46-40-88-46-112C-70-124-92-118-104-104C-98-136-60-150-28-136C10-116 46-52 62-2C24 12-30 12-64-2Z", farbe, { ...kalt, s: 10, h: 5, innen: strich("M-50-104Q-34-112-18-122", 4, dunkler(farbe, 0.5)) })
    + teil("M-66-6C-26 8 24 8 64-6L58-28C22-16-24-16-58-28Z", o.band ?? zier, { ...kalt, s: 4, h: 3, k: 5 }) + g("translate(-2-54) rotate(-8)", mond(zier, 0.98)) + funkel(-34, -78, 11, zier) + funkel(26, -36, 8, zier) + (o.schmuck ?? ""));
}
const kragen = (farbe: string): string => teil("M104 214C98 196 106 176 118 166C124 188 180 190 192 168C204 178 210 198 202 214C176 226 128 226 104 214Z", farbe, { ...kalt, s: 7, h: 4 });
/** Zauberbuch, aufgeschlagen, um (0,0). */
export const buch = (deckel: string, licht: string, k = 1): string => g(`scale(${k})`, schein(0, -20, 60, licht, 0.5) + teil("M-54-12C-34-24-14-20 0-8C14-20 34-24 54-12V28C34 18 14 20 0 32C-14 20-34 18-54 28Z", deckel, { ...kalt, s: 5, h: 3, k: 6 / k })
  + teil("M-46-16C-30-25-12-21 0-10C12-21 30-25 46-16V18C30 11 12 14 0 25C-12 14-30 11-46 18Z", "#FFF4D8", { s: 5, h: 0, k: 4.5 / k, innen: strich("M0-10V26", 4, "#C9A56A") + strich("M-37-7Q-24-13-10-6M-37 4Q-24-2-10 5M37-7Q24-13 10-6M37 4Q24-2 10 5", 3.5, "#B49A70") }));

function kopfVon(l: Stufen): { k: KopfOpt; kk: number; ky: number; kx?: number } {
  const { A, B, C } = l, lila = "#C23BE0";
  if (A >= 5) return { kk: 0.86, ky: 134, k: { miene: "streng", dreh: -4, pupille: lila, braue: "#F4EEFF", schopf: false, haube: "", vorn: hut("#6A2BD9", GOLD, { gross: true, band: "#FFE27A", schmuck: g("translate(0-14)", teil("M0-15L13 0L0 15L-13 0Z", "#5FE3FF", { ...kalt, s: 4, h: 3, k: 5, innen: glanz(3, -5, 4, 3) })) })
    + teil("M-58 24C-50 44-22 42-2 38Q16 30 34 38C54 42 72 36 80 20C84 56 62 78 42 92C36 108 22 124 6 134C0 116-20 108-28 94C-50 80-66 56-58 24Z", "#F4EEFF", { s: 9, h: 4, innen: strich("M-30 58Q-14 76-6 100M20 56Q18 84 8 112M52 54Q46 72 34 84", 4, "#B9A8E0") }) + strich("M2 48Q16 54 32 47", 5, "#4A1F2B") } };
  if (A >= 4) return { kk: 0.88, ky: 130, k: { miene: "grimmig", dreh: -5, pupille: lila, schopf: false, vorn: hut("#3B2A9E", "#7FE3FF", { band: "#B79BFF" }) + [[-86, -66, -30], [66, -88, 18]].map(([x, y, d]) => g(`translate(${x} ${y}) rotate(${d})`, splitter("#9FE8FF", 0.72))).join("") } };
  if (A >= 3) return { kk: 0.88, ky: 130, k: { miene: "keck", dreh: -5, pupille: lila, schopf: false, vorn: hut("#7A3BC9", GOLD) } };
  if (B >= 5) return { kk: 0.9, ky: 126, k: { miene: "zaehne", dreh: -4, schopf: false, hinten: [[-40, -70, -34, 1.1], [0, -86, -6, 1.35], [44, -72, 26, 1.1]].map(([x, y, d, k]) => g(`translate(${x} ${y}) rotate(${d}) scale(${k})`, flammenform("#FF4A1E", "#FFE27A"))).join(""), haube: kapuze("#C9281E", GOLD, strich("M-6-92V-46", 12, GOLD)), augen: glutaugen("#FFB52E"),
    vorn: teil("M-22-62L4-92L30-62L6-40Z", "#FFF3C0", { s: 6, h: 4, k: 6, innen: `<path d="M-6-62L4-76L16-62L5-52Z" fill="#FF6A1E"/>` }) } };
  if (B >= 4) return { kk: 0.92, ky: 124, k: { miene: "grimmig", dreh: -4, schopf: false, hinten: [[-30, -76, -26, 1], [14, -88, 8, 1.2]].map(([x, y, d, k]) => g(`translate(${x} ${y}) rotate(${d}) scale(${k})`, flammenform())).join(""), haube: kapuze("#E5532B", "#FFC531"), pupille: "#C9281E" } };
  if (B >= 3) return { kk: 0.93, ky: 122, k: { miene: "grimmig", dreh: -4, schopf: false, // Drachenhaube
    hinten: [-1, 1].map((s) => g(`scale(${s} 1)`, teil("M50-72C66-96 92-108 122-104C108-90 100-70 88-46Z", "#FFE9B8", { s: 6, h: 4 }))).join(""), haube: kapuze("#D9402B", "#FFB52E", strich("M-70-54L-54-60M-46-76L-32-80M-16-90V-78", 8, "#FFB52E")),
    vorn: ([[-34, -72], [40, -74]] as const).map(([x, y]) => teil(kreis(x, y, 12, 14), "#FFE27A", { s: 3, h: 0, k: 5, innen: `<ellipse cx="${x + 2}" cy="${y}" rx="3" ry="11" fill="#2C1407"/>` })).join("") } };
  if (C >= 5) return { kk: 0.92, ky: 126, k: { dreh: -4, schopf: false, ohren: false, mund: false, hinten: [-1, 1].map((s) => g(`scale(${s} 1)`, teil("M44-74C70-92 86-118 82-150C108-126 112-78 86-44Z", "#2B1B4A", { ...kalt, s: 7, h: 4, innen: strich("M62-68L88-86M74-84L94-106", 6, "#B04BFF") }))).join(""),
    haube: kapuze("#2B1B4A", "#8E3BE0", g("translate(4 -72) scale(.42)", schaedel(1, "#E9DFFF", "#D05BFF"))), gesicht: schatten("#170C2C"), augen: glutaugen("#D05BFF"), vorn: strich("M-16 52L0 44L16 54L32 44L48 50", 5, "#D05BFF") } };
  if (C >= 4) return { kk: 0.93, ky: 122, k: { dreh: -4, schopf: false, ohren: false, mund: false, haube: kapuze("#26352E", "#6BD13A"), gesicht: schatten("#101A16"), augen: glutaugen("#8CF03C"), vorn: g("translate(4 -72)", schaedel(0.8)) + strich("M-10 52Q14 60 40 48", 5, "#8CF03C") } };
  if (C >= 3) return { kk: 0.93, ky: 122, k: { miene: "streng", dreh: -4, schopf: false, pupille: "#C02BD0", haube: kapuze("#3A2F6B", "#C9B8FF", funkel(-40, -66, 9, "#C9B8FF") + funkel(-70, -30, 7, "#C9B8FF") + funkel(30, -78, 8, "#C9B8FF")), vorn: teil("M-12-64L4-84L20-64L5-46Z", "#FF7AF0", { ...kalt, s: 4, h: 3, k: 5, innen: glanz(7, -70, 4, 5) }) } };
  return { kk: 0.88, ky: 130, k: { miene: l.A >= 2 ? "grimmig" : "wach", dreh: -5, pupille: l.C >= 1 ? "#FF2BC0" : "#A02BD0", schopf: false, vorn: hut(l.B >= 2 ? "#5B1F2A" : "#2E2A3C", l.B >= 1 ? "#FF9B2A" : GOLD, { band: l.B >= 1 ? "#E5532B" : l.C >= 2 ? "#C23BE0" : undefined }) } };
}

/** Zwei Hände, die etwas zwischen sich halten (Mitte bei 236,236). */
export function zauberhaende(farbe: string, saum: string, ding: string, o: { hand?: string; wach?: boolean } = {}): Teil[] {
  const hand = o.hand ?? HELL;
  return [
    { id: "haende", an: "koerper", um: BRUST, svg: arm("M120 226C126 256 150 276 184 272", farbe, 22) + band(180, 272, 82, saum, 15) + handOffen(204, 268, -28, hand) },
    { id: "kugel", an: "haende", um: [238, 232], svg: g("translate(238 232)", ding) },
    { id: "handV", an: "haende", svg: arm("M184 224C208 220 228 210 240 200", farbe, 21) + band(238, 202, 50, saum, 14) + g("translate(255 191) scale(1 -1)", handOffen(0, 0, -34, hand)) },
  ];
}

export function zaubereraffe(l: Stufen): Figur {
  const { A, B, C } = l, { k, kk, ky, kx } = kopfVon(l), lang = A >= 4 || C >= 4 || B >= 5;
  const stoff = A >= 5 ? "#5B25C4" : A >= 4 ? "#33278C" : A >= 3 ? "#6B32B8" : B >= 5 ? "#A81E1A" : B >= 4 ? "#D9452B" : B >= 3 ? "#B8342A" : C >= 5 ? "#231640" : C >= 4 ? "#1F2B26" : C >= 3 ? "#33295E" : "#2B2738";
  const saum = A >= 4 && A < 5 ? "#7FE3FF" : B >= 3 ? (B >= 4 ? GOLD : "#FFB52E") : C >= 5 ? "#8E3BE0" : C >= 4 ? "#6BD13A" : C >= 3 ? "#C9B8FF" : B >= 1 ? "#FF9B2A" : GOLD;
  const r = 19 + Math.min(2, A) * 2.5 + (C >= 1 ? 2.5 : 0);
  const ding = B >= 5 ? feuerball(0.98, "#FF3A1E", "#FFF3C0") : B >= 3 ? feuerball(0.84) : A >= 5 ? kugel(30, "#9A4BFF", { zacken: 12 }) : A >= 4 ? kugel(24, "#4FB8FF") + g("rotate(24)", splitter("#C9F2FF", 0.8)) : A >= 3 ? kugel(25, "#C23BFF", { zacken: 10 })
    : C >= 5 ? kugel(28, "#A02BFF", { kern: "#F3D8FF" }) : C >= 4 ? kugel(24, "#7BE33A", { kern: "#F3FFD8" }) + g("scale(.5)", schaedel(1)) : C >= 3 ? kugel(22, "#FFFFFF", { zacken: 4, hof: 0.8, kern: "#FFE3FF" }) + funkeln([[0, 0, 34]], "#fff")
    : B >= 1 ? g("translate(0 -4)", feuerball(0.52 + B * 0.1)) + kugel(9, "#FF9B2A") : kugel(r, C >= 2 ? "#8E3BFF" : C >= 1 ? "#F02BB8" : "#E03BF0", { zacken: A >= 1 ? 10 : 8 });
  let teile = affe({ kopf: k, kk, ky, kx, schwanz: C >= 4 ? null : undefined, schwanzFell: C >= 4 ? "#2A2330" : undefined, anzug: B >= 5 || A >= 5 ? undefined : undefined,
    umhang: A >= 5 ? umhangform("#3A1791", strich("M76 300Q92 292 110 304M118 304Q144 292 166 298", 7, GOLD)) : C >= 5 ? g("translate(-14 -10) scale(1.08)", umhangform("#4A1F8E", strich("M108 236Q94 268 94 300M136 240Q126 272 126 300", 5, "#D05BFF"))) : C >= 4 ? umhangform("#26352E") : B >= 4 ? umhangform("#8E1F1A") : undefined,
    ruecken: B >= 5 ? g("translate(128 214)", flammenfluegel(0.98, "#FF3A1E", "#FF9B1E", "#FFF3A0")) + g("translate(182 214) scale(-1 1)", flammenfluegel(0.98, "#FF3A1E", "#FF9B1E", "#FFF3A0")) : B >= 4 ? g("translate(128 220)", flammenfluegel(0.7)) + g("translate(180 220) scale(-1 1)", flammenfluegel(0.7)) : undefined });
  teile = vor(teile, "kopf", { id: "robe", an: "koerper", svg: robe(stoff, saum, { lang, kalt: true, mitte: A >= 3 ? "#F2E3FF" : B >= 4 ? "#FFE9A8" : C >= 4 ? undefined : undefined, zier: B >= 3 ? [104, 200].map((x) => g(`translate(${x} 286) scale(.4)`, flammenform("#FFB52E", "#FFF3C0"))).join("") : A >= 3 ? funkel(104, 270, 10, saum) + funkel(202, 262, 9, saum) : "" })
    + (C >= 3 || B >= 3 ? kragen(C >= 5 ? "#3A2468" : C >= 4 ? "#33473D" : C >= 3 ? "#4A3C86" : B >= 5 ? GOLD : "#FFB52E") : "") + (C >= 4 ? g("translate(153 250)", schaedel(C >= 5 ? 0.62 : 0.5, C >= 5 ? "#E9DFFF" : "#F1ECD8", C >= 5 ? "#D05BFF" : "#8CF03C")) : "")
    + (A >= 5 ? schulter(108, 212, GOLD, -24) + g("translate(198 212) scale(-1 1)", schulter(0, 0, GOLD, -24)) : "") });
  teile.push(...zauberhaende(stoff, saum, ding, { hand: C >= 5 ? "#B79BE8" : C >= 4 ? "#A9D98A" : undefined }));
  // Schwebendes: Buch, Kristalle, Geister
  const kreisel: Teil[] = A >= 4 ? [0, 1, 2, 3].map((i) => ({ id: "s" + i, an: "koerper", svg: splitter(A >= 5 ? "#FFE27A" : "#9FE8FF", A >= 5 ? 0.95 : 0.86), um: [0, 0] as [number, number] })) : [];
  if (A >= 3) teile.push({ id: "buch", an: "koerper", um: [72, 236], svg: g("translate(70 238) rotate(-10)", buch(A >= 5 ? "#B8791A" : A >= 4 ? "#2B5FB8" : "#5B25A8", A >= 4 ? "#7FE3FF" : "#E08BFF", 0.86)) });
  const geister: Teil[] = C >= 4 ? [[62, 170, 0.62], [44, 250, 0.5], ...(C >= 5 ? [[268, 120, 0.56]] : [])].map(([x, y, s], i) => ({ id: "g" + i, an: "koerper", um: [x, y] as [number, number], svg: g(`translate(${x} ${y}) scale(${s})`, geist(C >= 5 ? "#C77BFF" : "#A6F06A")) })) : [];
  teile = [...kreisel.slice(0, 2), ...teile, ...kreisel.slice(2), ...geister];
  const schwebt = A >= 5 || C >= 5 || B >= 5 ? 7 : 0;
  if (schwebt) teile = teile.filter((t) => t.id !== "beine");
  return { teile, karte: C >= 5 || A >= 5 ? "translate(24 34) scale(.88)" : A >= 3 || B >= 4 ? "translate(20 30) scale(.9)" : "translate(-2 16) scale(.95)", schwebt: !!schwebt, muendung: [{ an: "haende", x: 246, y: 230, blitz: B >= 3 ? "feuer" : "plasma", farbe: C >= 5 ? "#C46BFF" : C >= 4 ? "#A6F06A" : A >= 4 && A < 5 ? "#7FE3FF" : "#F08BFF", k: 0.8 }],
    bewegung: zaubern({ schwebt, dreht: B >= 1 || C >= 4 ? 0 : 50, extra: (p, r) => {
      const aus: Record<string, Lage> = { buch: { y: Math.sin(p.t * 2) * 6, r: Math.sin(p.t * 1.5) * 4 - r * 12 }, umhang: { r: Math.sin(p.t * 2.4) * 3 + r * 9 } };
      kreisel.forEach((s, i) => { const w = p.t * 1.1 + (i * Math.PI) / 2 + 0.5; aus[s.id] = { x: 158 + Math.cos(w) * 134, y: 212 + Math.sin(w) * 62, r: Math.cos(w) * 26 + 10 }; });
      geister.forEach((s, i) => { aus[s.id] = { x: Math.sin(p.t * 1.4 + i * 2) * 8, y: Math.cos(p.t * 1.9 + i * 2) * 9, r: Math.sin(p.t * 1.7 + i) * 8 }; });
      return aus;
    } }) };
}
/** Kleiner Ballongeist: Form eines Ballons mit Augen und wehendem Ende. */
export const geist = (farbe: string): string => schein(0, 0, 62, farbe, 0.45) + `<g opacity=".94">` + teil("M0-46C28-46 42-26 40-4C38 18 24 28 18 38C30 44 26 56 14 56C10 50 4 52 0 60C-6 52-10 50-16 54C-28 52-28 42-18 36C-28 26-38 16-40-4C-42-26-28-46 0-46Z", farbe, { ...kalt, s: 9, h: 5, innen: glanz(18, -24, 6, 9, 24) }) + `<ellipse cx="-11" cy="-6" rx="9" ry="12" fill="#1B2036"/><ellipse cx="15" cy="-7" rx="9" ry="12" fill="#1B2036"/><circle cx="-8" cy="-10" r="3.5" fill="#fff"/><circle cx="18" cy="-11" r="3.5" fill="#fff"/><ellipse cx="3" cy="16" rx="6" ry="7" fill="#1B2036"/></g>`;

/** Phönix aus Flammen (Begleiter): schwebt, Flügel schlagen. */
export function phoenix(lava: boolean): Figur {
  const a = lava ? "#C9281E" : "#FF6A1E", b = lava ? "#FF7A1E" : "#FFB52E", c = lava ? "#FFE27A" : "#FFF3A0";
  const fl = (s: number) => g(`translate(${s < 0 ? 146 : 172} 196) scale(${s} 1)`, flammenfluegel(1.05, a, b, c));
  return { schwebt: true, teile: [
    { id: "schweif", um: [128, 226], svg: schein(110, 240, 90, a, 0.4) + teil("M150 208C120 216 80 236 40 226C54 240 50 252 24 262C56 270 74 262 88 262C80 278 62 290 48 292C92 300 146 278 172 238Z", a, { s: 9, h: 4 }) + `<path d="M150 222C118 236 92 246 66 244C84 250 86 256 74 264C110 264 140 254 160 236Z" fill="${b}"/>` },
    { id: "fluegelH", um: [146, 206], svg: fl(1) }, { id: "fluegelV", um: [172, 206], svg: fl(-1) },
    { id: "rumpf", um: [160, 220], svg: g("translate(-26 6) scale(1.12)", teil("M112 218C116 192 144 180 170 186C186 182 192 166 196 146C202 122 226 114 244 126C258 136 256 156 244 164C240 176 238 190 232 202C222 232 194 254 164 252C134 250 110 240 112 218Z", a, { s: 11, h: 5, innen: `<path d="M138 256C176 250 212 222 220 176L262 190L220 262Z" fill="${b}"/>` + strich("M140 214Q160 226 184 214M150 232Q168 240 188 228", 5, b) })
      + teil("M246 130L290 146L246 160C240 152 240 138 246 130Z", c, { s: 4, h: 3 }) + [[204, 118, -36, 0.62], [220, 104, -12, 0.8], [240, 110, 12, 0.56]].map(([x, y, d, k]) => g(`translate(${x} ${y}) rotate(${d}) scale(${k})`, flammenform(b, c))).join("") + teil("M212 142L240 134Q243 152 228 156Q214 156 212 142Z", "#FFFFFF", { s: 2, h: 0, k: 5, innen: `<circle cx="231" cy="146" r="5" fill="#2C1407"/>` })) },
  ], muendung: [{ an: "rumpf", x: 298, y: 170, blitz: "feuer", k: 0.7 }], bewegung: (p) => { const w = Math.sin(p.t * 9), y = Math.sin(p.t * 9 - 1) * 5; return { rumpf: { y, r: klein(p.ziel) }, schweif: { y, r: Math.sin(p.t * 5) * 5 }, fluegelH: { y, r: w * 16, sy: 1 + w * 0.12 }, fluegelV: { y, r: -w * 16, sy: 1 + w * 0.12 } }; } };
}
const klein = (z: number) => Math.max(-14, Math.min(14, z * 0.25));
export { dunkler, faust, heller, platte };
