// T11 Pfeilschussschütze: grüner Stahlhelm und mehrläufiges Maschinengewehr. Ab Stufe 3: oben Laser und Plasma, Mitte
// Raketenwerfer, unten Schrotkanone und ab Stufe 4 ein Geschützturm mit eigenem Schützenplatz.
import { DUNKEL, FELL, GOLD, HELL, KONTUR_KALT, STAHL, arm, dunkler, faust, funkel, g, glanz, heller, kalt, klemm, kopf, kreis, platte, ruhe, schein, stoss, strich, teil, type Figur, type KopfOpt, type Muendung, type Stufen, type Teil } from "./bau";
import { affe, guertel, haende, panzer, weste, zielen, zweihand } from "./affe";
import { stahlhelm } from "./t19";
import { zacken } from "../symboleUpgrades";

/** Patronengurt, der unter der Waffe durchhängt. */
const PATRONEN = strich("M-10 32C-6 62 34 68 58 46", 7, "#3A4152") + [[-10, 42, 78], [0, 55, 58], [15, 62, 30], [31, 62, 4], [46, 56, -26]].map(([x, y, r]) => g(`translate(${x} ${y}) rotate(${r})`, teil("M-5.5-9H5.5V8L0 17L-5.5 8Z", GOLD, { ...kalt, s: 3, h: 2, k: 4.5, innen: strich("M-8-4H8", 3, "#B07818") }))).join("");
const punkt = (a: string, b: string): string => teil(kreis(18, -90, 25), a, { s: 0, h: 0, k: 5.5 }) + `<path d="M-6-92A24 24 0 0 0 42-88Q18-80-6-92Z" fill="${b}"/>` + `<circle cx="18" cy="-90" r="25" fill="none" stroke="#2C1407" stroke-width="5.5"/>`;

/** Bündel aus Läufen um (0,0) entlang +x; `n` sichtbare Läufe. */
function laeufe(x0: number, x1: number, n: number, farbe: string, loch = "#14121C", r = 12): string {
  const ys = n >= 3 ? [-16, 16, 0] : n === 2 ? [-12, 12] : [0];
  return ys.map((y) => teil(platte(x0, y - r, x1 - x0, r * 2, 5), farbe, { ...kalt, s: r * 0.5, h: 3 }) + teil(kreis(x1, y, r * 0.55, r * 1.02), farbe, { ...kalt, s: 0, h: 0, k: 5 }) + `<ellipse cx="${x1 + 1}" cy="${y}" rx="${r * 0.28}" ry="${r * 0.6}" fill="${loch}"/>`).join("");
}
/** Waffe um (0,0) entlang +x; x = Mündung. `trommel` dreht sich beim Feuern. */
function waffe(l: Stufen): { fest: string; trommel: string; x: number; k: number } {
  const { A, B, C } = l;
  if (A >= 3) {
    const f = A >= 5 ? "#3A2030" : A >= 4 ? "#E8892A" : "#3E4759", r = A >= 5 ? "#FFC531" : A >= 4 ? "#59627F" : "#FF3B3B", licht = A >= 5 ? "#FFD23C" : A >= 4 ? "#FF4A3C" : "#FF3B3B", k = 1 + (A - 3) * 0.16;
    return { x: 132 * k, k, trommel: "", fest: g(`scale(${k})`, schein(112, 0, 54, licht, 0.55) + teil("M-60-22C-72-10-72 14-60 24L-6 30H70L86 20V-20L70-30H-6Z", f, { ...kalt, s: 10, h: 5, innen: strich("M-28-40V40M0-40V40", 8, r) + strich("M18-10H66M18 6H66", 6, licht) })
      + (A >= 4 ? teil("M78-34L122-42L132-20H92ZM78 34L122 42L132 20H92Z", r, { ...kalt, s: 5, h: 4 }) + teil(kreis(104, 0, 19), licht, { ...kalt, s: 4, h: 0, k: 5, innen: `<circle cx="106" cy="-2" r="10" fill="#fff" opacity=".9"/>` }) + strich("M96-24l8 10l-6 8M114 24l-8-10l6-8", 4, "#FFE9A0") : teil(platte(82, -17, 40, 34, 7), STAHL, { ...kalt, s: 6, h: 4, innen: strich("M92-20V20M104-20V20", 5, licht) }) + teil(kreis(122, 0, 8, 14), licht, { ...kalt, s: 0, h: 0, k: 5, innen: `<ellipse cx="124" cy="-2" rx="3" ry="7" fill="#fff"/>` }))
      + teil(platte(-20, -50, 46, 20, 7), dunkler(f, 0.2), { ...kalt, s: 4, h: 3, k: 5 }) + teil(kreis(26, -40, 8), licht, { ...kalt, s: 0, h: 0, k: 4.5 })) };
  }
  if (B >= 3) {
    const f = B >= 5 ? "#4B2A6E" : B >= 4 ? "#3E4759" : "#5FA62C", r = B >= 5 ? "#8CF03C" : B >= 4 ? "#B46BFF" : "#2E5E16", spitze = B >= 5 ? "#8CF03C" : B >= 4 ? "#C98BFF" : "#B7F06A", k = B >= 5 ? 1.22 : B >= 4 ? 1.1 : 1;
    const rohre = B >= 5 ? [[0, 0, 24]] : [[-17, -16, 12], [17, -16, 12], [-17, 16, 12], [17, 16, 12]];
    return { x: 122 * k, k, trommel: "", fest: g(`scale(${k})`, teil("M-58-20C-70-8-70 12-58 22L-10 30H12V-32H-10Z", dunkler(f, 0.15), { ...kalt, s: 8, h: 4 }) + rohre.filter((_, i) => B >= 5 || i % 2 === 1).map(([, y, r2]) => g(`translate(96 ${y})`, teil(B >= 5 ? "M-20-24C16-24 44-10 56 0C44 10 16 24-20 24Z" : "M-14-12C10-12 26-6 34 0C26 6 10 12-14 12Z", spitze, { ...kalt, s: 5, h: 4 }) + (B >= 5 ? strich("M4-24V24", 7, "#E2413F") : "") + (r2 ? "" : ""))).join("") + teil(platte(-6, -42, 100, 84, 12), f, { ...kalt, s: 11, h: 6, innen: strich("M14-46V46M74-46V46", 9, r) + strich("M-6 0H96", 5, dunkler(f, 0.4)) })
      + teil(platte(6, -62, 44, 22, 7), DUNKEL, { ...kalt, s: 4, h: 3, k: 5 }) + teil(kreis(50, -51, 10), "#7FE3FF", { ...kalt, s: 0, h: 0, k: 4.5 })) };
  }
  if (C >= 3) return { x: 120, k: 1, trommel: "", fest: teil("M-58-20C-70-8-70 12-58 22L-6 30H52V-30H-6Z", "#3E6EA8", { ...kalt, s: 9, h: 5, innen: strich("M-22-40V40", 8, "#F2C230") + strich("M4 0H48", 5, "#284B78") }) + teil("M44-34L104-46C116-40 118 40 104 46L44 34Z", STAHL, { ...kalt, s: 10, h: 5, innen: strich("M70-50V50", 7, "#59627F") }) + teil(kreis(108, 0, 13, 42), "#14121C", { ...kalt, s: 0, h: 0, k: 5.5 }) + [[-18, 104], [2, 112], [20, 104]].map(([y, x]) => teil(kreis(x, y, 8), "#8E99A8", { ...kalt, s: 3, h: 2, k: 4 })).join("") };
  const f = A >= 1 ? "#E8B23A" : B >= 1 ? "#8E6BE0" : C >= 1 ? "#3E8ED0" : "#6FB52E", l2 = A >= 2 ? "#D98A8A" : STAHL;
  return { x: 128, k: 1, trommel: laeufe(40, 122, 3, B >= 2 ? "#C5CFE2" : l2, A >= 2 ? "#FF3B3B" : "#14121C") + teil(platte(76, -32, 26, 64, 9), f, { ...kalt, s: 7, h: 4, innen: strich("M88-34V34", 5, dunkler(f, 0.35)) }), fest: teil("M-56-20C-68-8-68 12-56 22L-6 30H40V-30H-6Z", dunkler(f, 0.12), { ...kalt, s: 9, h: 5, innen: strich("M-24-40V40", 7, heller(f, 0.4)) }) + teil(platte(26, -36, 26, 72, 10), f, { ...kalt, s: 8, h: 4 }) + strich("M-20-28C-20-48 18-48 18-30", 13) + strich("M-20-28C-20-48 18-48 18-30", 5, DUNKEL) + (C >= 2 ? PATRONEN : "") + (A >= 2 ? strich("M50-20l8 10l-6 6l10 12", 4, "#FF6A5A") : "") };
}

/** Geschützturm der unteren Stufen 4 und 5: gepanzerter Kasten mit Schützen dahinter. */
function turm(l: Stufen): Figur {
  const st = l.C, gross = st >= 5, f = gross ? "#EEF2FB" : "#3E6EA8", f2 = gross ? "#3E6EA8" : "#EEF2FB", gelb = "#FFC531", n = gross ? 3 : 2, py = 190;
  const kopfan = kopf({ miene: "zaehne", dreh: -2, schopf: false, vorn: stahlhelm(f, strich("M0-134V-44", 14, f2) + strich("M0-134V-44", 5, gelb)) + teil("M-68-26C-30-40 58-40 90-22L84 10C40 20-30 20-62 10Z", gelb, { ...kalt, s: 6, h: 0, innen: strich("M-44-12H70", 5, "#fff", 0.8) }), augen: "", braue: null });
  const L = gross ? 126 : 112, r = gross ? 13 : 12, ys = gross ? [-34, 0, 34] : [-19, 19];
  const teile: Teil[] = [
    ...(gross ? [{ id: "aura", svg: schein(155, 200, 165, "#8EC1FF", 0.4) }] : []),
    { id: "affe", um: [138, 230], svg: g("translate(136 108) scale(.74)", kopfan) },
    { id: "sockel", svg: teil("M62 318L84 262H226L250 318C200 330 110 330 62 318Z", DUNKEL, { ...kalt, s: 10, h: 5, innen: strich("M78 304H238", 7, gelb).replace("/>", ` stroke-dasharray="16 12"/>`) }) + teil(platte(100, 232, 110, 40, 12), STAHL, { ...kalt, s: 7, h: 4, innen: strich("M100 250H210", 5, "#59627F") }) },
    { id: "geschuetz", um: [152, py + 14], svg: "" },
    { id: "laeufe", an: "geschuetz", um: [200, py], svg: ys.map((y) => teil(platte(196, py + y - r, L, r * 2, 6), STAHL, { ...kalt, s: r * 0.5, h: 3 }) + teil(platte(196 + L - 22, py + y - r - 4, 24, r * 2 + 8, 5), gross ? gelb : f2, { ...kalt, s: 5, h: 3 }) + `<ellipse cx="${196 + L + 1}" cy="${py + y}" rx="4" ry="${r * 0.7}" fill="#14121C"/>`).join("") },
    { id: "panzer", an: "geschuetz", svg: teil(`M66 ${py - 24}C70 ${py - 52} 110 ${py - 56} 150 ${py - 54}H204L230 ${py - 34}V${py + 40}L204 ${py + 58}H108C78 ${py + 56} 62 ${py + 30} 66 ${py - 24}Z`, f, { ...kalt, s: 14, h: 7, innen: strich(`M72 ${py + 6}H232`, 20, f2) + strich(`M72 ${py + 6}H232`, 6, gelb) + strich(`M176 ${py - 60}V${py + 60}`, 5, dunkler(f, 0.3)) }) + teil(platte(108, py - 34, 50, 26, 6), "#7FE3FF", { ...kalt, s: 5, h: 0, k: 5, innen: strich(`M120 ${py - 14}l12-16`, 6, "#fff", 0.9) }) + [[90, py + 36], [214, py - 24], [214, py + 34]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${KONTUR_KALT}"/>`).join("") },
    ...(gross ? [{ id: "radar", an: "geschuetz", um: [92, 132] as [number, number], svg: strich("M92 142V112", 9, KONTUR_KALT) + teil("M66 84C64 112 86 126 114 118C102 104 86 94 66 84Z", "#EEF2FB", { ...kalt, s: 5, h: 3 }) + teil(kreis(110, 88, 7), "#FF5B4A", { s: 0, h: 0, k: 4 }) }] : []),
  ];
  const muendung: Muendung[] = ys.map((y) => ({ an: "geschuetz", x: 196 + L + 8, y: py + y, blitz: "feuer", k: 0.7 }));
  return { teile, karte: "translate(-8 2) scale(.96)", muendung, bewegung: (p) => {
    const z = klemm(p.ziel, -46, 40) * p.wach, a = (z * Math.PI) / 180, k = stoss(p.alter, 0.1), q = ruhe(p);
    return { geschuetz: { r: z, x: -Math.cos(a) * k * 5, y: -Math.sin(a) * k * 5 }, laeufe: { x: -k * 12 }, affe: { y: (q.kopf.y ?? 0) + k * 2, r: z * 0.1 }, radar: { sx: Math.cos(p.t * 2.6) }, aura: { a: 0.7 + 0.3 * Math.sin(p.t * 4) } };
  } };
}

export function pfeilschuetze(l: Stufen): Figur {
  const { A, B, C } = l, w = A >= 3 ? 1 : B >= 3 ? 2 : C >= 3 ? 3 : 0, st = [0, A, B, C][w];
  if (w === 3 && st >= 4) return turm(l);
  const helm = w === 1 ? ["#7A2B2E", "#C9661E", "#2E1A28"][st - 3] : w === 2 ? ["#4E8A2A", "#33394A", "#3A2158"][st - 3] : w === 3 ? "#3E6EA8" : "#5FA62C";
  const zier = w === 1 ? (st >= 5 ? `<path d="${zacken(16, -88, 34, 14, 8)}" fill="#FFC531" stroke="#2C1407" stroke-width="6"/>` : strich("M-104-40C-50-76 50-76 104-40", 12, st >= 4 ? "#FFD23C" : "#FF3B3B")) : w === 2 ? (st >= 4 ? strich("M-60-122L-50-46M60-122L50-46", 10, st >= 5 ? "#8CF03C" : "#B46BFF") : punkt("#fff", "#E2413F")) : w === 3 ? punkt("#EEF2FB", "#FFC531") : A >= 1 ? punkt("#fff", "#E2322B") : B >= 1 ? punkt("#fff", "#8E6BE0") : C >= 1 ? punkt("#fff", "#3E8ED0") : punkt("#fff", "#F2C230");
  const visier = st >= 4 || B === 2 ? teil("M-68-28C-30-42 58-42 90-24L84 12C40 22-30 22-62 12Z", w === 1 ? "#FF7A3C" : w === 2 ? (st >= 5 ? "#8CF03C" : "#C98BFF") : "#B7F06A", { ...kalt, s: 6, h: 0, innen: strich("M-40-12L-22 8M-20-20L4 6", 6, "#fff", 0.75) }) : "";
  const kopfteil: KopfOpt = { miene: st >= 4 ? "zaehne" : w ? "grimmig" : "froh", dreh: -3, schopf: false, vorn: stahlhelm(helm, zier) + visier, ...(visier ? { augen: "", braue: null } : {}) };
  const jacke = w ? helm : undefined;
  const teile = affe({ kopf: kopfteil, ky: 120, kk: 0.93, schwanz: null, schwanzFell: FELL, bauch: !w || st < 5, anzug: st >= 5 ? jacke : undefined, stiefel: w ? "#33394A" : undefined, kleid: (st >= 4 ? panzer(jacke!, w === 1 ? "#FFC531" : "#8CF03C") : jacke ? weste(jacke) : "") + guertel("#3A2A1C", STAHL, 280) });
  const b = waffe(l), gx = 186, gy = 246, trag = zweihand(g(`translate(${gx} ${gy})`, b.fest), "");
  teile.push(...(b.trommel ? [{ id: "trommel", an: "waffe", um: [gx, gy] as [number, number], svg: g(`translate(${gx} ${gy})`, b.trommel) }] : []), trag[0], { id: "haende", an: "waffe", svg: haende({ farbe: jacke ?? FELL, hx: 156, hy: 252, vx: 200, vy: 210 * 1.02, handschuh: st >= 5 ? "#33394A" : undefined }) });
  // Die Trommel liegt hinter dem Gehäuse, hängt aber an der Waffe
  if (st >= 5) { teile.unshift({ id: "aura", svg: schein(155, 200, 160, w === 1 ? "#FF7A3C" : "#8CF03C", 0.38) }); teile.push({ id: "glitzer", svg: funkel(56, 74, 12, w === 1 ? "#FFE27A" : "#C8FF8A") + funkel(268, 100, 10, w === 1 ? "#FFE27A" : "#C8FF8A") }); }
  const muendung: Muendung[] = b.trommel ? [-16, 16, 0].map((y) => ({ an: "waffe", x: gx + b.x, y: gy + y, blitz: A >= 2 ? "strahl" as const : "feuer" as const, farbe: A >= 2 ? "#FF6A5A" : undefined, k: 0.5 }))
    : [{ an: "waffe", x: gx + b.x, y: gy + (w === 2 && st < 5 ? -16 * b.k : 0), blitz: w === 1 ? "strahl" : "feuer", farbe: w === 1 ? (st >= 5 ? "#FFD23C" : "#FF5B4A") : undefined, k: w === 1 && st >= 4 ? 1.2 : 0.8 }, ...(w === 2 && st < 5 ? [{ an: "waffe", x: gx + b.x, y: gy + 16 * b.k, blitz: "feuer" as const, k: 0.8 }] : [])];
  return { teile, karte: "translate(-14 34) scale(.9)", muendung, bewegung: zielen({ rueck: w === 2 ? 14 : 5, dauer: w === 2 ? 0.2 : 0.09, ruhe: 18, extra: (p) => ({ trommel: { sy: 1 - (p.alter < 0.3 ? 0.2 * Math.abs(Math.sin(p.t * 40)) : 0) }, aura: { a: 0.7 + 0.3 * Math.sin(p.t * 5) }, glitzer: { a: 0.4 + 0.6 * Math.abs(Math.sin(p.t * 2)) } }) }) };
}
