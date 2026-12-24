// T06 Superaffe. Grundform schwebt und wirft mit beiden Armen; oben Laseraugen → Sonnengott, Mitte Maschine mit zwei
// Handkanonen, unten dunkler Ritter mit Umhang und Klingen.
import { glanz } from "../stil";
import { zacken } from "../symboleUpgrades";
import {
  DUNKEL, GOLD, HAUBE, HELL, KONTUR, KONTUR_KALT, STAHL, band, dunkler, faust, g, glied, heller, kalt, klemm, kopf, kreis, platte, ruhe, rumpf, schein, schuh, stoss, strich, teil, wurfpfeil,
  type Bewegung, type Figur, type KopfOpt, type Stufen, type Teil,
} from "./bau";

const kopfan = (x: number, y: number, k: number, o: KopfOpt) => g(`translate(${x} ${y}) scale(${k})`, kopf(o));
/** Leuchtaugen: weißer Kern mit farbigem Hof. */
const leuchtaugen = (farbe: string, kern = "#FFFFFF", bose = true) => [[-22, -5, 27, 32], [45, -6, 25, 31]].map(([x, y, rx, ry], i) => teil(bose ? (i ? `M${x - rx} ${y + ry * 0.2}Q${x - rx * 0.6} ${y - ry * 0.3} ${x + rx} ${y - ry}Q${x + rx * 1.1} ${y + ry * 0.5} ${x} ${y + ry}Q${x - rx} ${y + ry * 0.8} ${x - rx} ${y + ry * 0.2}Z` : `M${x + rx} ${y + ry * 0.2}Q${x + rx * 0.6} ${y - ry * 0.3} ${x - rx} ${y - ry}Q${x - rx * 1.1} ${y + ry * 0.5} ${x} ${y + ry}Q${x + rx} ${y + ry * 0.8} ${x + rx} ${y + ry * 0.2}Z`) : kreis(x, y, rx, ry), farbe, { s: 5, h: 0, k: 5.5, innen: `<ellipse cx="${x + 5}" cy="${y + 4}" rx="${rx * 0.5}" ry="${ry * 0.46}" fill="${kern}"/>` })).join("");
/** Wappen: Herzblatt im Kreis. */
const wappen = (x: number, y: number, grund: string, blatt: string, k = 1) => g(`translate(${x} ${y}) scale(${k})`, teil(kreis(0, 0, 17), grund, { s: 4, h: 3, k: 5 }) + `<path d="M0 10C-13 1-10-9-4-9C-1-9 0-6 0-4C0-6 1-9 4-9C10-9 13 1 0 10Z" fill="${blatt}"/><path d="M0 8V-3" stroke="${dunkler(blatt)}" stroke-width="2.500"/>`);

interface Anzug { haut: string; hose: string; stiefel: string; umhang: string; saum: string; guertel: string; fell?: string; hell?: string }
/** Umhang: hängt an den Schultern, weht nach links. */
const umhang = (f: string, saum: string, gross = 0) => teil(`M112 206C84 226 ${50 - gross} 252 ${26 - gross} ${290 + gross * 0.4}C48 288 62 294 72 308C90 296 108 298 120 312C138 300 168 296 190 304C196 276 194 236 184 206Z`, f, { s: 10, h: 5, innen: strich("M104 230Q74 260 58 292M122 240Q104 272 98 304M150 244Q148 276 150 304", 4, dunkler(f, 0.4)) }) + strich(`M${30 - gross} ${287 + gross * 0.4}C50 287 62 293 72 305C90 293 108 295 120 308C138 297 166 293 187 300`, 4, saum, 0.85);
/** Beine im Flug: ein Knie angezogen, ein Fuß nach hinten. */
const flugbeine = (a: Anzug) => glied("M134 280C120 290 106 292 92 288", a.hose, 24) + g("translate(82 288) rotate(38) scale(.94)", schuh(0, 0, a.stiefel)) + glied("M168 280C180 292 178 300 172 308", a.hose, 24) + g("translate(172 314)", schuh(0, 0, a.stiefel));
const anzugrumpf = (a: Anzug, extra = "") => rumpf({ fell: a.haut, bauch: false, kleid: `<path d="M90 262H214V300H90Z" fill="${a.hose}"/><path d="M90 252H214V266H90Z" fill="${a.guertel}"/>${strich("M90 252H214M90 266H214", 4)}` + extra });

const haubenkopf = (f: string, o: KopfOpt, zier = ""): KopfOpt => ({ schopf: false, ...o, haube: teil(HAUBE, f, { s: 10, h: 5, innen: strich("M-62-54Q-6-98 64-52", 7, heller(f, 0.3), 0.8) + zier }) });

// ---------- Grundform und Strahlenaugen (Stufen bis 2, oben 1 und 2) ----------

const HELD: Anzug = { haut: "#2E7BE8", hose: "#D8322F", stiefel: "#D8322F", umhang: "#D8322F", saum: "#FFC531", guertel: "#FFC531" };
function flieger(l: Stufen): Figur {
  const a = HELD, laser = l.A >= 1, plasma = l.A >= 2;
  const augen = plasma ? { augen: schein(12, -6, 78, "#E67BFF", 0.4) + leuchtaugen("#D95CFF"), miene: "grimmig" as const } : laser ? { augen: schein(12, -6, 74, "#FF5A3C", 0.35) + leuchtaugen("#FF4632"), miene: "grimmig" as const } : { miene: "froh" as const };
  // Unten Stufe 1: dicke Handschuhe, Stufe 2: Sichtband; Mitte: Sendehörnchen am Helm und Schulterklappen
  const sicht = l.C >= 2 ? teil("M-88-22C-50-44 60-44 92-22L90 12C60 26-50 26-84 14Z", "#5FCB54", { s: 6, h: 4, k: 6, innen: strich("M-60-14Q0-30 60-16", 6, "#E6FFD9", 0.8) }) + (laser ? leuchtaugen(plasma ? "#D95CFF" : "#FF4632") : "") : "";
  const horn = l.B >= 1 ? strich("M-8-90V-116", 12) + strich("M-8-90V-116", 4, STAHL) + teil(kreis(-8, -122, 10), l.B >= 2 ? "#5FD3FF" : "#FFC531", { s: 3, h: 2, k: 5 }) + (l.B >= 2 ? strich("M-30-136a30 30 0 0 1 44 0", 5, "#5FD3FF") : "") : "";
  const hand = (x: number, y: number, d: number) => (l.C >= 1 ? faust(x, y, d, "#D8322F", 1.3) : faust(x, y, d, HELL, 1.08));
  const pfeil = laser ? "" : g("translate(276 212) rotate(-6)", wurfpfeil({ k: 0.72, flosse: "#E0352F" }));
  const teile: Teil[] = [
    { id: "umhang", an: "koerper", um: [150, 208], svg: umhang(a.umhang, a.saum) },
    { id: "schwanz", an: "koerper", um: [126, 278], svg: glied("M126 278C96 300 62 300 52 276", a.haut, 13) },
    { id: "koerper", um: [152, 300], svg: "" },
    { id: "armH", an: "koerper", um: [178, 220], svg: glied("M178 220C202 230 220 226 240 218", a.haut, 20) + (l.B >= 2 ? teil(kreis(182, 218, 15), "#5FD3FF", { s: 4, h: 3, k: 5 }) : "") },
    { id: "pfeilH", an: "armH", svg: pfeil }, { id: "faustH", an: "armH", svg: hand(250, 214, -10) },
    { id: "beine", an: "koerper", um: [152, 278], svg: flugbeine(a) },
    { id: "rumpf", an: "koerper", svg: anzugrumpf(a) + wappen(158, 232, "#FFC531", "#E0352F") },
    { id: "kopf", an: "koerper", um: [156, 196], svg: kopfan(158, 121, 0.94, haubenkopf(a.haut, { dreh: -3, ...augen, vorn: sicht + horn, ohren: true })) },
    { id: "armV", an: "koerper", um: [122, 222], svg: glied("M122 222C104 240 116 258 140 252", a.haut, 20) + (l.B >= 2 ? teil(kreis(120, 220, 15), "#5FD3FF", { s: 4, h: 3, k: 5 }) : "") },
    { id: "faustV", an: "armV", svg: hand(150, 250, -4) },
  ];
  return { teile, schwebt: true, bewegung: laser ? strahlaugen : boxen, muendung: laser
    ? [{ an: "kopf", x: 206, y: 110, blitz: "strahl", farbe: plasma ? "#E67BFF" : "#FF5A3C", k: 0.8 }]
    : [{ an: "koerper", x: 262, y: 212 }, { an: "koerper", x: 240, y: 236 }] };
}
/** Schweben, dazu weht der Umhang. */
const flug = (p: Parameters<Bewegung>[0]) => {
  const r = ruhe(p);
  return { ...r, koerper: { y: -14 + Math.sin(p.t * 2.6) * 5, r: p.wach * klemm(p.ziel, -60, 60) * 0.1 }, umhang: { r: Math.sin(p.t * 4.2) * 5, sx: 1 + Math.sin(p.t * 5.1) * 0.05 }, beine: { r: Math.sin(p.t * 2.6 + 1) * 4 }, kopf: { r: (r.kopf.r ?? 0) + p.wach * klemm(p.ziel, -60, 60) * 0.14 } };
};
/** Beide Arme stoßen abwechselnd zum Ziel vor. */
const boxen: Bewegung = (p) => {
  const f = flug(p), z = klemm(p.ziel, -75, 75) * p.wach, k = stoss(p.alter, 0.13), h = p.nr % 2 ? k : 0, v = p.nr % 2 ? 0 : k, a = (z * Math.PI) / 180;
  const vor = (q: number) => q * 34;
  return { ...f, armH: { r: z + (1 - p.wach) * 24, x: Math.cos(a) * (vor(h) - 8 * p.wach), y: Math.sin(a) * vor(h) }, armV: { r: z + v * -18, x: Math.cos(a) * vor(v), y: Math.sin(a) * vor(v) - v * 10 }, pfeilH: { a: h > 0.15 ? 0 : 1 } };
};
/** Strahlen aus den Augen: Der Kopf richtet sich aus und zuckt leicht zurück. */
const strahlaugen: Bewegung = (p) => {
  const f = flug(p), z = klemm(p.ziel, -60, 60) * p.wach, k = stoss(p.alter, 0.1);
  return { ...f, kopf: { r: z * 0.42 - k * 2, x: -k * 5, y: Math.sin(p.t * 1.8) * 1.4 }, armH: { r: 26 + Math.sin(p.t * 2.6) * 3 }, armV: { r: 8 + Math.sin(p.t * 2.6 + 1) * 3 }, pfeilH: { a: 0 } };
};

// ---------- oben: Sonnenlinie ----------

const sonnenrad = (x: number, y: number, r: number, f = "#FFC531", n = 14) => teil(zacken(x, y, r, r * 0.76, n), f, { s: 9, h: 6, k: 6 }) + teil(kreis(x, y, r * 0.66), "#FFE27A", { s: 0, h: 0, k: 5 });
function sonne(l: Stufen): Figur {
  const st = l.A;
  if (st === 3) {
    const a: Anzug = { haut: "#F7A81B", hose: "#E8861A", stiefel: "#C95A17", umhang: "#FFD75A", saum: "#FFF6C8", guertel: "#FFF0A8" };
    const teile: Teil[] = [
      { id: "rad", an: "koerper", um: [156, 126], svg: schein(156, 126, 168, "#FFE46B", 0.35) + sonnenrad(156, 126, 142) },
      { id: "umhang", an: "koerper", um: [150, 208], svg: umhang(a.umhang, a.saum) },
      { id: "koerper", um: [152, 300], svg: "" },
      { id: "armH", an: "koerper", um: [178, 220], svg: glied("M178 220C202 236 222 226 238 206", a.haut, 20) + faust(244, 198, -40, "#FFD75A", 1.1) },
      { id: "beine", an: "koerper", um: [152, 278], svg: flugbeine(a) },
      { id: "rumpf", an: "koerper", svg: anzugrumpf(a) + wappen(158, 232, "#FFFFFF", "#F7A81B") },
      { id: "kopf", an: "koerper", um: [156, 196], svg: kopfan(158, 121, 0.94, haubenkopf("#F7A81B", { fell: "#E8941C", hell: "#FFD06B", dreh: -3, miene: "grimmig", braue: null, augen: leuchtaugen("#FFF3A0") }, strich("M-6-94V-52", 9, "#FFF0A8"))) },
      { id: "armV", an: "koerper", um: [122, 222], svg: glied("M122 222C100 234 92 218 92 200", a.haut, 20) + faust(92, 192, -80, "#FFD75A", 1.1) },
    ];
    return { teile, karte: "translate(15 31) scale(.91)", schwebt: true, bewegung: (p) => ({ ...strahlaugen(p), rad: { r: p.t * 14 }, armH: { r: Math.sin(p.t * 2.2) * 5 - stoss(p.alter, 0.1) * 8 }, armV: { r: Math.sin(p.t * 2.2 + 1) * 5 + stoss(p.alter, 0.1) * 8 } }), muendung: [{ an: "kopf", x: 206, y: 112, blitz: "strahl", farbe: "#FFE46B", k: 1.1 }] };
  }
  // Tempel: eine goldene Statue auf Stufen; der Sonnengott steigt daraus empor
  const gott = st >= 5, stein = gott ? "#5B3A78" : "#E9A625", kante = gott ? "#FFC531" : "#FFE9A0", dkl = dunkler(stein, 0.35);
  const block = (x: number, y: number, b: number, h: number) => teil(platte(x, y, b, h, 5), stein, { s: 8, h: 5, innen: strich(`M${x} ${y + h - 9}H${x + b}`, 4, dkl) });
  const auge = (x: number, y: number) => teil(kreis(x, y, 11), "#FFF7C2", { s: 0, h: 0, k: 5 }) + schein(x, y, 20, "#FFE46B", 0.5);
  const teile: Teil[] = [
    { id: "rad", an: "statue", um: [155, 112], svg: schein(155, 112, 172, gott ? "#FF9B3C" : "#FFE46B", 0.35) + sonnenrad(155, 112, gott ? 152 : 140, gott ? "#FF8A1E" : "#FFC531", gott ? 18 : 14) },
    { id: "ring", an: "statue", um: [155, 112], svg: gott ? `<circle cx="155" cy="112" r="116" fill="none" stroke="${KONTUR}" stroke-width="13"/><circle cx="155" cy="112" r="116" fill="none" stroke="#FFE9A0" stroke-width="5" stroke-dasharray="26 14"/>` : "" },
    { id: "sockel", svg: block(28, 288, 254, 34) + block(56, 256, 198, 36) + strich("M128 322V256M182 322V256", 5, dkl) + teil("M130 322V262H180V322Z", dkl, { s: 0, h: 0, k: 5, innen: strich("M130 276H180M130 291H180M130 306H180", 4, kante) }) + auge(44, 304) + auge(266, 304) },
    { id: "statue", um: [155, 256], svg: "" },
    { id: "schultern", an: "statue", svg: teil("M78 262C74 222 96 196 128 192H186C216 196 238 222 232 262Z", stein, { s: 10, h: 5, innen: strich("M112 262V226M198 262V226", 5, dkl) + strich("M96 212Q155 236 214 212", 7, kante) }) + wappen(155, 238, gott ? "#FF8A1E" : "#FFF0A8", gott ? "#FFF3C0" : "#E8861A", 1.15) },
    { id: "kopf", an: "statue", um: [155, 190], svg: kopfan(155, 112, 0.94, { schopf: false, fell: gott ? "#4A2E63" : "#E9A625", hell: gott ? "#F2B63A" : "#FFD98A", miene: "streng", braue: null, augen: schein(12, -6, 80, "#FFE46B", 0.35) + leuchtaugen(gott ? "#FFB13C" : "#FFF3A0"), haube: teil(HAUBE, stein, { s: 10, h: 5, innen: strich("M-62-54Q-6-98 64-52", 8, kante) }), vorn: teil("M-52-74L-60-112L-28-92L-6-124L16-92L48-112L42-74Q-6-92-52-74Z", GOLD, { s: 5, h: 5 }) + teil(kreis(-5, -90, 9), gott ? "#FF5B4A" : "#5FD3FF", { s: 3, h: 0, k: 4.5 }) }) },
    { id: "handL", um: [58, 226], svg: schein(58, 176, 34, gott ? "#FF9B3C" : "#FFE46B", 0.6) + faust(58, 214, -90, gott ? "#F2B63A" : "#FFD98A", 1.35) + teil(kreis(58, 176, 13), "#FFF7C2", { s: 0, h: 0, k: 4.5 }) },
    { id: "handR", um: [252, 226], svg: schein(252, 176, 34, gott ? "#FF9B3C" : "#FFE46B", 0.6) + faust(252, 214, -90, gott ? "#F2B63A" : "#FFD98A", 1.35) + teil(kreis(252, 176, 13), "#FFF7C2", { s: 0, h: 0, k: 4.5 }) },
  ];
  return { teile, karte: gott ? "translate(25 50) scale(.85)" : "translate(20 37) scale(.89)", bewegung: (p) => {
    const k = stoss(p.alter, 0.1), s = Math.sin(p.t * 1.8);
    return { rad: { r: p.t * (gott ? 22 : 12) }, ring: { r: -p.t * 30 }, statue: { y: gott ? -12 + s * 5 : s * 1.5 }, kopf: { r: klemm(p.ziel, -60, 60) * 0.12 * p.wach, y: k * 3 }, handL: { y: Math.sin(p.t * 2.3) * 7, r: k * 6 }, handR: { y: Math.sin(p.t * 2.3 + 1.6) * 7, r: -k * 6 } };
  }, muendung: [{ an: "kopf", x: 200, y: 108, blitz: "strahl", farbe: gott ? "#FF9B3C" : "#FFE46B", k: 1.4 }] };
}

// ---------- Mitte: Maschine mit Handkanonen ----------

/** Handkanone entlang +x um (0,0); die Mündung liegt bei x = 74. */
export function kanone(st: number): string {
  const mantel = st >= 5 ? "#C7332E" : "#7B45C9", licht = st >= 5 ? "#FF6A4A" : "#8EF23C", dick = st >= 4 ? 1.2 : 1;
  return g(`scale(${dick})`, teil("M-34-15H8V15H-34C-42 13-42-13-34-15Z", DUNKEL, { ...kalt, s: 6, h: 3 }) + teil(platte(-20, -19, 34, 38, 7), st >= 4 ? licht : "#5B6480", { ...kalt, s: 5, h: 3, k: 5.5, innen: strich("M-9-22V22M3-22V22", 5, KONTUR_KALT) })
    + teil("M10-23H56L64-27V27L56 23H10C5 23 5-23 10-23Z", mantel, { ...kalt, s: 8, h: 5, innen: strich("M20-14H52", 6, heller(mantel, 0.5), 0.7) }) + teil(kreis(62, 0, 10, 26), dunkler(mantel, 0.45), { ...kalt, s: 0, h: 0, k: 6 }) + `<ellipse cx="63" cy="0" rx="6" ry="18" fill="${st >= 4 ? licht : "#2A2140"}"/>` + (st >= 4 ? `<ellipse cx="64" cy="0" rx="3.500" ry="10" fill="#FFFFFF"/>` + schein(66, 0, 30, licht, 0.45) : ""));
}
function maschine(l: Stufen): Figur {
  const st = l.B, voll = st >= 4, anti = st >= 5;
  const metall = anti ? "#2B2A3C" : "#4C5470", linie = anti ? "#FF5B3C" : "#8EF23C";
  const a: Anzug = voll ? { haut: metall, hose: dunkler(metall, 0.12), stiefel: "#8B94A8", umhang: "", saum: "", guertel: linie } : { ...HELD, guertel: "#8B94A8" };
  const kante = strich("M-62-54Q-6-98 64-52", 7, "#9AA7C0");
  const halb = teil("M14-88C64-90 98-50 98 0C98 40 76 70 40 82C52 66 66 48 70 26C82 14 86-8 78-28C66-56 28-56 14-34Z", "#8B94A8", { ...kalt, s: 8, h: 4, innen: strich("M40-78L52-60M86-20H98M80 22H96", 5, KONTUR_KALT) });
  const roboauge = teil(kreis(46, -6, 28, 31), "#3A2F55", { ...kalt, s: 0, h: 3, k: 6 }) + teil(kreis(46, -6, 17), "#C46BFF", { s: 4, h: 0, k: 0, innen: glanz(52, -13, 6, 4) });
  const zaehne = teil("M-24 40C-8 32 30 32 48 38L44 66C24 74-4 74-20 66Z", "#F4F7FF", { ...kalt, s: 4, h: 0, k: 5.5, innen: strich("M-6 30V76M12 30V76M30 30V76M-30 53H54", 3.5, KONTUR_KALT) });
  const kopfteil: KopfOpt = voll
    ? { schopf: false, fell: metall, hell: "#6B7490", miene: "zaehne", mund: false, braue: null, augen: (anti ? schein(12, -4, 80, "#FF3C2A", 0.4) : "") + leuchtaugen(anti ? "#FF3C2A" : "#F0302A", anti ? "#FFF0A0" : "#FF8A7A"), haube: teil(HAUBE, metall, { ...kalt, s: 10, h: 5, innen: kante + strich("M-6-92V-40", 5, linie) }), vorn: zaehne + (anti ? teil("M-66-66L-92-116L-30-88ZM62-68L94-114L26-90Z", "#C7332E", { ...kalt, s: 5, h: 4 }) : teil(kreis(-92, 16, 15), "#8B94A8", { ...kalt, s: 4, h: 3 }) + teil(kreis(92, 14, 14), "#8B94A8", { ...kalt, s: 4, h: 3 })) }
    : haubenkopf("#2E7BE8", { dreh: -2, miene: "grimmig", vorn: halb + roboauge });
  const schlauch = (d: string) => glied(d, voll ? "#8C9A2E" : "#6B7490", 13, kalt) + `<path d="${d}" fill="none" stroke="${KONTUR_KALT}" stroke-width="13" stroke-dasharray="3 8" stroke-linecap="butt"/>`;
  const groesse = anti ? 1.04 : 1;
  const teile: Teil[] = [
    { id: "schlauch", an: "koerper", um: [152, 220], svg: schlauch("M118 214C70 176 66 218 84 238") + schlauch("M184 214C232 172 250 196 236 222") },
    { id: "schwanz", an: "koerper", um: [126, 278], svg: glied("M126 278C96 300 62 300 52 276", voll ? metall : HELD.haut, 13) },
    { id: "beine", svg: glied("M130 280C122 296 116 302 112 306", a.hose, 25, voll ? kalt : {}) + g("translate(106 314)", schuh(0, 0, a.stiefel)) + glied("M172 280C180 296 186 302 190 306", a.hose, 25, voll ? kalt : {}) + g("translate(190 314)", schuh(0, 0, a.stiefel)) },
    { id: "koerper", um: [152, 306], svg: "" },
    { id: "kanoneH", an: "koerper", um: [196, 216], svg: g("translate(214 214)", g(`scale(${groesse})`, kanone(st))) },
    { id: "rumpf", an: "koerper", svg: anzugrumpf(a, voll ? strich("M128 200L140 250M176 200L166 250", 5, linie) + strich("M110 282H200", 4, linie) : `<path d="M154 190H214V256H154Z" fill="#8B94A8"/>${strich("M154 196V252", 5, KONTUR_KALT)}`) + (voll ? teil("M150 212L166 222L158 236H142L134 222Z", linie, { ...kalt, s: 3, h: 2, k: 5 }) : wappen(148, 230, "#FFC531", "#E0352F", 0.9)) },
    { id: "kopf", an: "koerper", um: [156, 196], svg: kopfan(156, 120, 0.94 * groesse, kopfteil) },
    { id: "kanoneV", an: "koerper", um: [112, 232], svg: g("translate(122 244)", g(`scale(${groesse * 1.05})`, kanone(st))) },
  ];
  const m = (st >= 4 ? 76 : 64) * groesse, farbe = anti ? "#FF6A4A" : voll ? "#A6FF5A" : "#C99BFF";
  return { teile, muendung: [{ an: "kanoneH", x: 214 + m, y: 214, blitz: "plasma", farbe, k: voll ? 1 : 0.75 }, { an: "kanoneV", x: 122 + m * 1.05, y: 244, blitz: "plasma", farbe, k: voll ? 1 : 0.75 }], bewegung: (p) => {
    const q = ruhe(p), z = klemm(p.ziel, -70, 70) * p.wach + (1 - p.wach) * 8, k = stoss(p.alter, 0.14), h = p.nr % 2 ? k : 0, v = p.nr % 2 ? 0 : k, a2 = (z * Math.PI) / 180;
    return { ...q, kanoneH: { r: z, x: -Math.cos(a2) * h * 15, y: -Math.sin(a2) * h * 15 }, kanoneV: { r: z, x: -Math.cos(a2) * v * 15, y: -Math.sin(a2) * v * 15 }, koerper: { ...q.koerper, r: -(h + v) * 1.6 }, kopf: { r: (q.kopf.r ?? 0) * 0.6 + z * 0.1, y: (q.kopf.y ?? 0) + (h + v) * 1.5 }, schlauch: { sy: 1 + (h + v) * 0.05 } };
  } };
}

// ---------- unten: dunkler Ritter ----------

/** Sichelklinge um (0,0), etwa 76 breit. */
export const klinge = (st: number, k = 1): string => g(`scale(${k})`, teil("M-38 4C-30-20-12-22 0-12C12-22 30-20 38 4C28-6 20-4 14 6L0 16L-14 6C-20-4-28-6-38 4Z", st >= 5 ? "#5B2BA8" : st >= 4 ? "#8A93AC" : "#3D4157", { ...kalt, s: 4, h: 3, k: 5 }) + teil(kreis(0, 0, 6), st >= 5 ? "#FF6BF2" : "#FFB81E", { s: 0, h: 0, k: 4 }));
function ritter(l: Stufen): Figur {
  const st = l.C, legende = st >= 5, champ = st >= 4;
  const f = legende ? "#2A1C4E" : champ ? "#23242F" : "#343C5C", saum = legende ? "#B14BFF" : champ ? "#C9D2E2" : "#6F7BA6";
  const a: Anzug = { haut: f, hose: dunkler(f, 0.25), stiefel: dunkler(f, 0.1), umhang: legende ? "#1B1138" : champ ? "#15161D" : "#262B42", saum, guertel: champ ? saum : "#FFB81E" };
  const hoerner = teil("M-74-48C-82-82-80-106-64-128C-54-104-40-92-24-86ZM60-62C74-86 80-104 80-126C96-108 102-76 92-36Z", f, { s: 5, h: 4 });
  const augen = legende ? { augen: schein(12, -6, 76, "#C96BFF", 0.45) + leuchtaugen("#D98BFF"), braue: null } : champ ? { augen: schein(12, -6, 60, "#FFFFFF", 0.25) + leuchtaugen("#EAF2FF"), braue: null } : {};
  const sterne = legende ? [[60, 280, 6], [92, 262, 4], [112, 292, 5], [150, 284, 4], [48, 262, 3], [172, 268, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r * 0.7}" fill="#F2D9FF"/>`).join("") : "";
  const teile: Teil[] = [
    ...(legende ? [{ id: "aura", an: "koerper", um: [152, 200] as [number, number], svg: schein(152, 196, 158, "#8A3CE0", 0.3) }] : []),
    { id: "umhang", an: "koerper", um: [150, 208], svg: umhang(a.umhang, a.saum, 14) + sterne },
    { id: "koerper", um: [152, 300], svg: "" },
    { id: "armH", an: "koerper", um: [178, 220], svg: glied("M178 220C202 234 222 228 240 216", a.haut, 20) + band(222, 226, 66, saum, 13) },
    { id: "klingeH", an: "armH", um: [262, 206], svg: g("translate(264 204) rotate(-28)", klinge(st, champ ? 1.12 : 1)) }, { id: "faustH", an: "armH", svg: faust(250, 211, -14, dunkler(f, 0.15), 1.05) },
    { id: "beine", an: "koerper", um: [152, 278], svg: flugbeine(a) },
    { id: "rumpf", an: "koerper", svg: anzugrumpf(a, strich("M108 212Q151 236 196 212", 5, saum)) + g("translate(156 236) scale(.42)", klinge(st)) },
    { id: "kopf", an: "koerper", um: [156, 196], svg: kopfan(158, 122, 0.94, { ...haubenkopf(f, { dreh: -2, miene: "grimmig", ohren: false, ...augen }), hinten: hoerner, vorn: teil("M-60-30C-30-52 0-46 14-26C30-48 62-48 82-28L84-8C66-26 34-26 14-6C-6-26-40-24-60-6Z", f, { s: 4, h: 3, k: 5 }) + (champ ? teil("M4-78L14-56L4-40L-6-56Z", saum, { ...kalt, s: 3, h: 2, k: 4.5 }) : "") }) },
    { id: "armV", an: "koerper", um: [122, 222], svg: glied("M122 222C96 232 82 214 78 194", a.haut, 20) + band(82, 210, -14, saum, 13) },
    { id: "klingeV", an: "armV", um: [70, 172], svg: g("translate(68 170) rotate(24)", klinge(st, champ ? 1.12 : 1)) }, { id: "faustV", an: "armV", svg: faust(76, 184, -70, dunkler(f, 0.15), 1.05) },
  ];
  return { teile, schwebt: true, muendung: [{ an: "koerper", x: 258, y: 208, ...(champ ? { blitz: "funken", farbe: legende ? "#D98BFF" : "#DCE6FF", k: 0.5 } as const : {}) }], bewegung: (p) => {
    const q = flug(p), z = klemm(p.ziel, -70, 70) * p.wach, k = stoss(p.alter, 0.16), h = p.nr % 2 ? k : 0, v = p.nr % 2 ? 0 : k;
    return { ...q, aura: { sx: 1 + Math.sin(p.t * 3) * 0.05, sy: 1 + Math.sin(p.t * 3) * 0.05 }, armH: { r: z - 40 * h + 10, x: h * 16 }, klingeH: { a: h > 0.25 ? 0 : 1, r: p.t * 40 }, armV: { r: v * 118 + z * 0.4 }, klingeV: { a: v > 0.25 ? 0 : 1 }, umhang: { r: Math.sin(p.t * 3.6) * 5 - k * 5, sx: 1 + Math.sin(p.t * 4.4) * 0.05 } };
  } };
}

export const superaffe = (l: Stufen): Figur => (l.A >= 3 ? sonne(l) : l.B >= 3 ? maschine(l) : l.C >= 3 ? ritter(l) : flieger(l));
