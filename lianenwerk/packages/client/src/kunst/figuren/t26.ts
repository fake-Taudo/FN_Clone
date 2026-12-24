// T26 Freibeuteraffe: Holzboot mit zwei Kanonen und Totenkopfhut. Ab Stufe 3: oben Zerstörer und Flugzeugträger, Mitte
// Kanonenschiff und Piratensegler, unten Handelsschiff bis zum Frachter.
import { DUNKEL, FELL, GOLD, HELL, KONTUR_KALT, STAHL, arm, dunkler, faust, funkel, g, glanz, handOffen, heller, kalt, klemm, kopf, kreis, platte, schein, stoss, strich, teil, type Figur, type KopfOpt, type Lage, type Muendung, type Stufen, type Teil } from "./bau";
import { bordkanone, dreht, pilotenhelm, propeller, wiegen } from "./luft";

const schaedel = (f: string, aug: string): string => teil("M-26-6C-30-30-14-40 0-40C14-40 30-30 26-6C24 0 18 4 14 6V16H-14V6C-18 4-24 0-26-6Z", f, { s: 0, h: 0, k: 4 }) + `<circle cx="-11" cy="-14" r="7.5" fill="${aug}"/><circle cx="11" cy="-14" r="7.5" fill="${aug}"/><path d="M0-6l4 8h-8Z" fill="${aug}"/>` + strich("M-5 8V16M5 8V16", 3.5, aug);
/** Dreispitz mit Totenkopf (Kopfkoordinaten). */
const dreispitz = (f: string, rand: string, zier = schaedel("#F6F2E6", "#1B2036")): string => teil("M-126-36C-116-60-92-74-78-90C-60-122-30-138 6-136C48-136 74-116 86-90C104-80 124-62 132-40C108-34 80-44 56-52C20-62-30-60-62-46C-86-36-106-26-126-36Z", f, { s: 11, h: 5 }) + strich("M-122-40C-104-34-86-44-64-54C-30-68 22-70 58-60C82-52 108-42 128-44", 8, rand) + g("translate(8 -86) rotate(4)", zier);
const kapitaensmuetze = (f: string, schirm: string, zier: string): string => teil("M-92-44C-112-78-78-118-4-120C70-122 112-86 96-46C62-68 32-74 0-74C-34-74-64-66-92-44Z", f, { s: 9, h: 4 }) + teil("M-90-46C-62-68-32-76 0-76C32-76 62-70 96-48L94-30C60-52 30-58 0-58C-34-58-60-50-88-28Z", schirm, { ...kalt, s: 4, h: 3 }) + teil("M6-60C48-62 92-50 108-32C84-26 40-38 4-46Z", dunkler(schirm, 0.2), { ...kalt, s: 4, h: 3 }) + zier;
/** Schiffskanone entlang +x um (0,0), Mündung bei x = l. */
const kanone = (f: string, ring: string, l: number, w: number): string => teil(`M-22 ${-w * 0.8}C-34 ${-w * 0.5} -34 ${w * 0.5} -22 ${w * 0.8}L${l - 12} ${w}V${-w}Z`, f, { ...kalt, s: w * 0.5, h: 4, innen: strich(`M4-40V40`, 7, ring) }) + teil(platte(l - 16, -w * 1.22, 18, w * 2.44, 6), ring, { ...kalt, s: 5, h: 3 }) + `<ellipse cx="${l + 2}" cy="0" rx="${w * 0.3}" ry="${w * 0.8}" fill="#14121C" stroke="${KONTUR_KALT}" stroke-width="4"/>` + teil(kreis(-32, 0, 7), f, { ...kalt, s: 2, h: 2, k: 4.5 });
/** Kleines Flugzeug auf dem Deck. */
export const deckflugzeug = (f: string, z: string, k = 1): string => g(`scale(${k})`, teil("M-46-6L-54-24H-42L-26-8Z", z, { ...kalt, s: 2, h: 2, k: 5 }) + teil("M-50-6C-20-14 24-14 48 0C30 10-20 12-50 6Z", f, { ...kalt, s: 5, h: 3, k: 5.5, innen: `<path d="M30-20H60V20H30Z" fill="${z}"/>` }) + teil("M-14 2H18L-2 24H-22Z", f, { ...kalt, s: 3, h: 2, k: 5 }) + teil("M4-12Q14-24 26-8Z", "#8FDDF7", { ...kalt, s: 0, h: 0, k: 4 }));
const wellen = `<path d="M8 300C34 288 56 304 82 298C110 290 128 306 156 300C186 292 202 308 230 300C258 292 278 304 312 292C318 306 300 322 252 330C190 340 108 340 64 330C32 324 8 314 8 300Z" fill="#5FC4EA" opacity=".55"/><path d="M8 300C34 288 56 304 82 298C110 290 128 306 156 300C186 292 202 308 230 300C258 292 278 304 312 292" fill="none" stroke="#fff" stroke-width="6" opacity=".9"/>`;
const muenzen = (x: number, y: number): string => [[-20, 6], [0, 8], [20, 6], [-10, -6], [10, -6], [0, -18]].map(([a, b]) => teil(kreis(x + a, y + b, 12, 9), GOLD, { s: 3, h: 3, k: 4.5 })).join("");
const segel = (f: string, streif: string | null, zier: string, o: { fetzen?: boolean } = {}): string => teil(o.fetzen ? "M-62-60C-30-50 34-50 66-60C80-20 78 30 64 60L44 50L30 66L10 52L-8 66L-26 52L-44 64L-62 54C-48 20-48-20-62-60Z" : "M-62-60C-30-50 34-50 66-60C80-20 78 26 64 58C34 48-30 48-62 56C-48 20-48-20-62-60Z", f, { s: 12, h: 5, innen: (streif ? strich("M-80-28Q0-14 90-30M-80 14Q0 26 90 12", 17, streif) : "") + zier });
const banane = `<path d="M-26-14C-22 14 4 28 30 18C34 16 34 10 30 8C12 8-6-2-14-20C-18-26-28-24-26-14Z" fill="${GOLD}" stroke="#2C1407" stroke-width="5"/>`;

/** Das kleine Trägerflugzeug: Begleiter der oberen Stufen 4 und 5. */
export function traegerflugzeug(gold: boolean): Figur {
  const f = gold ? "#26304F" : "#59627F", z = gold ? GOLD : "#E5312B";
  const teile: Teil[] = [{ id: "flieger", an: "rumpf", svg: teil("M40 172L20 118L56 116L104 166Z", z, { ...kalt, s: 6, h: 4 }) + teil("M150 172L186 100L226 98L214 172Z", dunkler(f, 0.15), { ...kalt, s: 6, h: 3 }) + teil("M24 168C80 146 180 142 236 160C276 172 300 190 306 204C286 224 230 236 176 236C110 236 54 214 24 196Z", f, { ...kalt, s: 13, h: 6, innen: `<path d="M262 130H320V250H262Q276 204 262 130Z" fill="${z}"/>` + strich("M60 206H250", 9, z) }) + teil("M150 162C156 126 210 120 240 164Z", "#8FDDF7", { ...kalt, s: 6, h: 0, innen: strich("M176 152L190 134", 7, "#fff", 0.85) }) + teil("M104 214H212L160 292H94Q82 290 88 278Z", f, { ...kalt, s: 8, h: 4, innen: strich("M96 280H172", 11, z) }) }, ...propeller("a", "rumpf", 306, 204, 58), { id: "rumpf", um: [165, 200], svg: "" }];
  return { teile, schwebt: true, ohneSchatten: true, muendung: [{ an: "rumpf", x: 220, y: 262, blitz: "feuer", k: 0.8 }], bewegung: (p) => ({ ...dreht(teile, p.t), rumpf: wiegen(p, 1.2, stoss(p.alter, 0.12)) }) };
}

export function freibeuter(l: Stufen): Figur {
  const { A, B, C } = l, w = A >= 3 ? 1 : B >= 3 ? 2 : C >= 3 ? 3 : 0, st = [0, A, B, C][w], traeger = w === 1 && st >= 4;
  // Kopfbedeckung und Jacke
  const hut = w === 1 ? (st >= 5 ? pilotenhelm("#EEF2FB", "#FFC531", strich("M0-128V-52", 12, "#26304F")) : kapitaensmuetze(st >= 4 ? "#26304F" : "#FBFBFF", st >= 4 ? "#1B2036" : "#33405C", strich("M-12-96L6-110L24-96", 8, GOLD)))
    : w === 2 ? dreispitz(st >= 5 ? "#1F5A3A" : st >= 4 ? "#1E2230" : "#5A2A2A", st >= 5 ? GOLD : st >= 4 ? "#E5312B" : "#F2C230", st >= 5 ? schaedel(GOLD, "#12301F") : undefined)
    : w === 3 ? (st >= 5 ? teil("M-66-56V-140C-40-152 46-152 72-140V-56C40-44-34-44-66-56Z", "#2B2430", { s: 10, h: 5, innen: strich("M-70-78Q0-62 76-78", 15, GOLD) }) + teil("M-108-44C-80-68 80-70 112-44C84-28-78-26-108-44Z", "#2B2430", { s: 6, h: 4 }) : kapitaensmuetze(st >= 4 ? "#3E8ED0" : "#F6EFD8", st >= 4 ? "#1F4F8C" : "#7A4A28", g("translate(4 -96) scale(.6)", banane)))
    : dreispitz(A >= 1 ? "#33405C" : B >= 1 ? "#5A2A3A" : "#2B2D35", A >= 1 ? "#8FB7FF" : B >= 1 ? "#E58AD0" : C >= 1 ? GOLD : "#4A5268");
  const jacke = w === 1 ? (st >= 4 ? "#26304F" : "#59627F") : w === 2 ? ["#8E2F2A", "#2E3040", "#1F5A3A"][st - 3] : w === 3 ? ["#C98A3A", "#3E8ED0", "#4A2A5C"][st - 3] : undefined;
  const kopfOpt: KopfOpt = { miene: w === 2 ? "zaehne" : w === 3 ? "froh" : w === 1 ? "grimmig" : "ruf", dreh: -3, schopf: false, vorn: hut + (w === 2 && st >= 4 ? teil("M22-24C30-36 62-36 70-22C72 0 60 12 46 12C30 12 20-4 22-24Z", "#1B2036", { ...kalt, s: 0, h: 0, k: 5 }) + strich("M24-22L-70-46M68-22L92-34", 6, "#1B2036") : ""), ...(w === 1 && st >= 5 ? { augen: "", braue: null } : {}) };
  const affe = (x: number, y: number, k: number): string => g(`translate(${x} ${y}) scale(${k})`, arm("M-44 96C-84 96-104 64-96 26", jacke ?? FELL, 26) + faust(-94, 14, -80, HELL, 1.3) + teil("M-52 170C-60 110-40 74 2 74C46 74 64 110 58 170Z", jacke ?? FELL, { s: 10, h: 4, innen: jacke ? strich("M2 78V170", 7, w === 1 || w === 2 ? GOLD : "#fff") : `<ellipse cx="8" cy="140" rx="26" ry="36" fill="${HELL}"/>` }) + kopf(kopfOpt) + arm("M46 98C74 108 98 98 116 82", jacke ?? FELL, 26) + g("translate(128 74) scale(1.3)", handOffen(0, 0, -16, HELL)));

  // Rumpf, Aufbauten und Waffen je Schiffstyp
  let rumpf: string, hinten = "", mast: Teil[] = [], deck = "", gx = 226, gy = 214, laenge = 74, dick = 17, kf = "#33394A", kr = B === 2 ? "#FF7A35" : "#4A5268", ax = 150, ay = 118, ak = 0.62, eisen = false;
  const holz = w === 2 ? ["#8A4B2C", "#4A3A3E", "#3A2A48"][st - 3] : w === 3 ? "#B5773A" : A >= 1 && !w ? "#A8622E" : "#9A5A2C";
  const planken = strich("M20 262Q160 300 306 256M34 284Q160 318 290 280", 4, dunkler(holz, 0.4));
  if (w === 1) {
    eisen = true;
    const f = st >= 5 ? "#33405F" : "#7B8AA0", z = st >= 5 ? GOLD : st >= 4 ? "#F6EFD8" : "#E5312B";
    if (traeger) {
      rumpf = teil("M6 208H318L296 262C278 296 236 312 176 312H104C62 312 28 280 6 208Z", f, { ...kalt, s: 15, h: 6, innen: `<path d="M0 284H330V330H0Z" fill="${dunkler(f, 0.3)}"/>` + strich("M0 240H330", 9, z) }) + teil("M-8 196L22 178H328L316 208Q312 214 304 214H4Q-8 212-8 196Z", "#4A5268", { ...kalt, s: 7, h: 4, innen: strich("M40 196H300", 6, "#fff").replace("/>", ` stroke-dasharray="22 14"/>`) + strich("M-10 208H330", 5, z) });
      hinten = teil("M64 182V112H136V182Z", f, { ...kalt, s: 9, h: 4, innen: strich("M60 136H140", 9, z) }) + teil(platte(74, 144, 52, 18, 4), "#8FDDF7", { ...kalt, s: 3, h: 0, k: 4.5 }) + strich("M84 112V74M116 112V86", 11, KONTUR_KALT) + strich("M84 112V74M116 112V86", 4.5, STAHL);
      deck = g("translate(228 176) scale(.74)", deckflugzeug(st >= 5 ? "#26304F" : "#59627F", st >= 5 ? GOLD : "#E5312B")) + (st >= 5 ? g("translate(300 178) scale(.56)", deckflugzeug("#26304F", GOLD)) : "");
      gx = 260; gy = 236; laenge = 52; dick = 11; kf = STAHL; kr = z; ax = 152; ay = 86; ak = 0.56;
    } else {
      rumpf = teil("M2 214H92L104 226H224L246 206H322L296 270C284 298 244 312 190 312H92C48 312 20 276 2 214Z", f, { ...kalt, s: 15, h: 6, innen: `<path d="M0 286H330V330H0Z" fill="#B4322C"/>` + strich("M0 246H330", 7, "#59627F") });
      hinten = teil("M42 218L54 140H146L156 218Z", heller(f, 0.15), { ...kalt, s: 9, h: 4, innen: strich("M40 188H160", 7, "#59627F") }) + teil(platte(66, 152, 70, 20, 5), "#8FDDF7", { ...kalt, s: 3, h: 0, k: 5 }) + teil("M56 140V104H92V140Z", "#59627F", { ...kalt, s: 5, h: 3, innen: strich("M50 116H100", 9, z) });
      gx = 214; gy = 204; laenge = 84; dick = 9; kf = STAHL; kr = "#E5312B"; ax = 166; ay = 104; ak = 0.6;
    }
  } else if (w === 3 && st >= 5) {
    eisen = true;
    rumpf = teil("M0 214H322L298 268C284 298 244 312 188 312H96C52 312 20 278 0 214Z", "#33405F", { ...kalt, s: 15, h: 6, innen: `<path d="M0 286H330V330H0Z" fill="#B4322C"/>` + strich("M0 240H330", 9, GOLD) });
    const box = (x: number, y: number, f: string) => teil(platte(x, y, 74, 40, 4), f, { ...kalt, s: 7, h: 4, innen: [14, 28, 42, 56].map((q) => strich(`M${x + q} ${y - 4}V${y + 44}`, 4, dunkler(f, 0.35))).join("") });
    hinten = box(12, 172, "#B4322C") + box(12, 130, "#3E8ED0") + box(90, 172, "#E8A33C") + box(12, 88, "#59A85A");
    deck = muenzen(204, 204) + muenzen(178, 206);
    gx = 254; gy = 204; laenge = 64; dick = 13; kf = "#26304F"; kr = GOLD; ax = 176; ay = 92; ak = 0.6;
  } else {
    const gross = w !== 0;
    rumpf = teil(gross ? "M-4 196C30 212 92 220 160 220C226 220 280 208 322 184C322 250 284 312 176 312C74 312 2 268-4 196Z" : "M22 224C70 236 250 236 304 214C304 270 262 314 170 314C84 314 26 278 22 224Z", holz, { s: 14, h: 6, innen: planken + (w === 2 && st >= 4 ? strich("M-6 226Q160 262 326 214", 13, st >= 5 ? GOLD : "#B4322C") : w === 3 ? strich("M-6 226Q160 262 326 214", 12, st >= 4 ? "#3E8ED0" : "#F6EFD8") : "") }) + (gross ? strich("M-6 200C30 216 92 224 160 224C226 224 280 212 324 188", 15) + strich("M-6 200C30 216 92 224 160 224C226 224 280 212 324 188", 6, heller(holz, 0.35)) : strich("M20 228C70 240 250 240 306 218", 14) + strich("M20 228C70 240 250 240 306 218", 6, heller(holz, 0.35)));
    const mx = 74;
    if (gross || C >= 2) mast.push({ id: "mast", an: "boot", svg: strich(`M${mx} 228V${gross ? 20 : 96}`, 19) + strich(`M${mx} 228V${gross ? 20 : 96}`, 9, "#8A5630") + (C >= 2 ? teil(gross ? "M46 38H102L96 6H52Z" : "M42 116H106L98 78H50Z", "#A8662E", { s: 7, h: 4, innen: strich("M40 24H110M40 96H110", 5, "#6B3A1C") }) : "") });
    if (w === 2 && st >= 4) mast.push({ id: "segel", an: "boot", um: [mx, 60], svg: g(`translate(${mx + 6} 116)`, segel(st >= 5 ? "#1F5A3A" : "#2B2D35", null, g("translate(2 10) scale(1.1)", schaedel(st >= 5 ? GOLD : "#F6F2E6", st >= 5 ? "#12301F" : "#1B2036")), { fetzen: true })) });
    if (w === 2 && st === 3) mast.push({ id: "segel", an: "boot", um: [mx, 60], svg: g(`translate(${mx + 4} 112) scale(.92)`, segel("#E8D6B0", "#C4442A", "")) });
    if (w === 3) mast.push({ id: "segel", an: "boot", um: [mx, 60], svg: g(`translate(${mx + 6} 112)`, segel("#FBF6EA", st >= 4 ? "#3E8ED0" : null, g("translate(0 6) scale(1.3)", banane))) });
    if (C >= 1 && C < 3 && !w) mast.push({ id: "fahne", an: "boot", um: [C >= 2 ? 74 : 60, C >= 2 ? 70 : 110], svg: C >= 2 ? strich("M74 82V48", 9) + teil("M74 48L30 58L74 74Z", GOLD, { s: 4, h: 3 }) : strich("M60 228V104", 12) + strich("M60 228V104", 4.5, "#E9D9A8") + teil("M58 104L12 120L58 138Z", GOLD, { s: 4, h: 3 }) });
    if (w === 3) deck = [[196, 200, 0.8], [232, 204, 0.66]].map(([x, y, k]) => g(`translate(${x} ${y}) scale(${k})`, teil(platte(-28, -26, 56, 46, 5), "#C98A4A", { s: 8, h: 4, innen: strich("M-28-10H28M-28 6H28", 4, "#6B4326") }) + g("translate(-1 -4) scale(.55)", banane))).join("") + (st >= 4 ? muenzen(262, 206) : "");
    gx = gross ? 242 : 234; gy = gross ? 216 : 216; ax = gross ? 158 : 146; ay = gross ? 118 : 118;
    if (w === 2) { laenge = [92, 92, 100][st - 3]; dick = [24, 23, 27][st - 3]; kf = st >= 5 ? "#26422F" : "#2B2D35"; kr = st >= 5 ? GOLD : st >= 4 ? "#B4322C" : "#8A8F9C"; gx = 222; gy = 206; }
    else { laenge = A >= 1 ? 80 : 72; dick = 16; }
  }
  const doppel = (A >= 2 && !w) || (w === 2 && st >= 4) || (w === 1 && !traeger);
  const rohr = (id: string, y: number): string => (w === 1 && !traeger ? bordkanone(-8, 0, laenge + 8, STAHL, 3, 8) + teil(platte(-14, -28, 30, 56, 8), "#59627F", { ...kalt, s: 6, h: 4 }) : g(`translate(0 ${y})`, kanone(kf, kr, laenge, dick)));
  const vorn = doppel && w !== 1 ? g("translate(-4 -14)", rohr("a", 0)) + g("translate(4 14)", rohr("b", 0)) : rohr("a", 0);
  const traube = B >= 1 && !w ? [[0, 0], [15, 4], [6, 14]].map(([x, y]) => teil(kreis(196 + x, 212 + y, 9), B >= 2 ? "#FF6A3A" : "#C23BB4", { ...kalt, s: 3, h: 2, k: 4 })).join("") : "";
  const teile: Teil[] = [
    ...(st >= 5 ? [{ id: "aura", svg: schein(160, 190, 165, w === 1 ? "#8EC1FF" : "#FFD75A", 0.34) }] : []),
    { id: "boot", um: [165, 296], svg: "" },
    { id: "hinten", an: "boot", svg: hinten }, ...mast,
    { id: "kanoneL", an: "boot", um: [74, 216], svg: g(`translate(${w || C >= 2 ? 44 : 84} ${gy + 4}) scale(-.8 .8)`, w === 1 ? "" : kanone(kf, kr, laenge, dick)) },
    { id: "kapitaen", an: "boot", um: [ax, 226], svg: affe(ax, ay, ak) },
    { id: "deck", an: "boot", svg: deck + traube },
    ...(eisen && !traeger ? [{ id: "bauch", an: "boot", svg: rumpf }, { id: "geschuetz", an: "boot", um: [gx, gy] as [number, number], svg: g(`translate(${gx} ${gy})`, vorn) }] : [{ id: "geschuetz", an: "boot", um: [gx, gy] as [number, number], svg: g(`translate(${gx} ${gy})`, vorn) }, { id: "bauch", an: "boot", svg: rumpf }]),
    ...(st >= 5 ? [{ id: "glitzer", svg: funkel(28, 60, 12, "#FFE27A") + funkel(296, 90, 11, "#FFE27A") }] : []),
    { id: "wasser", svg: wellen },
  ];
  const muendung: Muendung[] = doppel && w !== 1 ? [{ an: "geschuetz", x: gx + laenge, y: gy - 14, blitz: "feuer", k: 0.8 }, { an: "geschuetz", x: gx + laenge + 8, y: gy + 14, blitz: "feuer", k: 0.8 }] : [{ an: "geschuetz", x: gx + laenge + 6, y: gy, blitz: "feuer", farbe: undefined, k: w === 2 ? 1.05 : 0.8 }];
  return { teile, ohneSchatten: true, muendung, karte: traeger ? "translate(4 14) scale(.96)" : w ? "translate(2 12) scale(.96)" : "translate(-18 6) scale(1.02)", bewegung: (p) => {
    const wieg = Math.sin(p.t * 1.6), z = klemm(p.ziel, -52, 30) * p.wach, a = (z * Math.PI) / 180, k = stoss(p.alter, w === 1 ? 0.1 : 0.26), stark = w === 1 ? 6 : 13;
    const q: Record<string, Lage> = { boot: { y: wieg * 3.5, r: wieg * 1.9 - k * (w === 1 ? 0.8 : 2.6), x: -k * 3 }, geschuetz: { r: z - (w === 1 ? 0 : k * 5), x: -Math.cos(a) * k * stark, y: -Math.sin(a) * k * stark }, kanoneL: { r: -z * 0.4 + k * 4, x: k * stark },
      kapitaen: { y: Math.sin(p.t * 2.4 + 1) * 2, r: z * 0.05 - k * 3 }, segel: { sx: 1 + Math.sin(p.t * 2.1) * 0.04, r: Math.sin(p.t * 1.3) * 1.2 }, fahne: { r: Math.sin(p.t * 3) * 3 }, wasser: { x: Math.sin(p.t * 1.3) * 5 }, aura: { a: 0.7 + 0.3 * Math.sin(p.t * 4) }, glitzer: { a: 0.4 + 0.6 * Math.abs(Math.sin(p.t * 2)) } };
    return q;
  } };
}
