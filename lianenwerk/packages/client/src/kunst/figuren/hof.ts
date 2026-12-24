// Bausteine für Plantage und Dorf: Palmen, Bananenstauden, Kisten, Münzen, Fahnen, Dächer.
import { GOLD, HOLZ, KONTUR_KALT, dunkler, g, glanz, glied, heller, kreis, platte, strich, teil, type Teil } from "./bau";

const BLATT = "M0-8C20-42 66-52 102-34C108-24 108-8 104 6L86 0L88 24L64 12L60 34L38 16L26 28Q14 12 0 8Z";
/** Palmwedel vom Ansatz (0,0) nach rechts, etwa 108 lang. */
export const wedel = (dreh: number, k: number, farbe: string, spiegel = false): string =>
  g(`rotate(${dreh}) scale(${k} ${spiegel ? -k : k})`, teil(BLATT, farbe, { s: 8, h: 4, k: 6 / k, dunkel: dunkler(farbe, 0.34), innen: strich("M0 0C26-24 64-28 100-18", 4.5, heller(farbe, 0.45)) + strich("M34-15L42 14M58-18L70 10M80-16L94 2", 3.5, dunkler(farbe, 0.4)) }));
/** Bananenstaude, hängt an (0,0). */
export function staude(k = 1, farbe = "#FFD23C"): string {
  const b = (x: number, y: number, r: number) => g(`translate(${x} ${y}) rotate(${r})`, teil("M-7-14C-2-18 5-17 7-12C16 6 12 26-4 34C-9 35-12 31-9 27C-2 14-4 2-7-14Z", farbe, { s: 5, h: 3, k: 5 / k }));
  return g(`scale(${k})`, teil("M-6-10H6L5 6H-5Z", "#7A5A2A", { s: 2, h: 0, k: 5 / k }) + b(16, 14, -34) + b(-18, 14, 40) + b(9, 20, -14) + b(-9, 20, 18) + b(0, 24, 2));
}
/** Liegende Banane um (0,0), etwa 50 breit. */
export const banane = (x: number, y: number, k: number, dreh = 0, farbe = "#FFD23C"): string => g(`translate(${x} ${y}) rotate(${dreh}) scale(${k})`, teil("M-22-12C-18 10 2 24 24 16C28 14 28 8 24 7C10 7-4-2-10-17C-14-22-23-20-22-12Z", farbe, { s: 5, h: 3, k: 5 / k }));
/** Palme mit Fuß bei (x,y): Stamm und wiegende Krone als eigene Teile. `h` Stammhöhe, `k` Kronengröße. */
export function palme(id: string, x: number, y: number, h: number, k: number, o: { blatt?: string; bananen?: number; farbe?: string; an?: string; neig?: number; glanz?: string } = {}): Teil[] {
  const f = o.blatt ?? "#4FB52C", n = o.neig ?? 0, tx = x + n, ty = y - h, d = dunkler(f, 0.22);
  const nr = Math.max(2, Math.round(h / 17)), ringe = Array.from({ length: nr }, (_, i) => { const q = (i + 0.6) / nr, b = 13 * k * (1 - q * 0.3) + 3; return strich(`M${x + n * q * q - b} ${y - h * q + 3}Q${x + n * q * q} ${y - h * q + 9} ${x + n * q * q + b} ${y - h * q + 3}`, 4, "#6E4420"); }).join("");
  const stamm = teil(`M${x - 16 * k} ${y}C${x - 10 * k} ${y - h * 0.4} ${tx - 12 * k} ${y - h * 0.7} ${tx - 9 * k} ${ty}H${tx + 9 * k}C${tx + 12 * k} ${y - h * 0.7} ${x + 11 * k} ${y - h * 0.4} ${x + 17 * k} ${y}Q${x} ${y + 9 * k} ${x - 16 * k} ${y}Z`, "#B07A3E", { s: 9, h: 4, innen: ringe });
  const W = (r: number, kk: number, farbe: string, sp = false) => wedel(r, k * kk, farbe, sp);
  const st = o.bananen ?? 1, B = [[-26, 8, 1], [28, 6, 1], [2, 16, 1.1], [-46, 0, 0.8], [46, -2, 0.8]].slice(0, st >= 3 ? 5 : st === 2 ? 3 : st ? 2 : 0);
  return [
    { id: `${id}hinten`, an: o.an ?? id, um: [tx, ty], svg: g(`translate(${tx} ${ty})`, W(-128, 0.82, d, true) + W(-58, 0.84, d) + W(-92, 0.74, d)) },
    { id: `${id}stamm`, ...(o.an ? { an: o.an } : {}), um: [x, y], svg: stamm },
    { id: `${id}bananen`, an: o.an ?? id, um: [tx, ty], svg: g(`translate(${tx} ${ty}) scale(${k})`, B.map(([bx, by, bk]) => g(`translate(${bx} ${by})`, staude(bk, o.farbe))).join("")) },
    { id: `${id}krone`, an: o.an ?? id, um: [tx, ty], svg: g(`translate(${tx} ${ty})`, W(168, 1, f, true) + W(12, 1, f) + W(-154, 0.96, heller(f, 0.1), true) + W(-26, 0.96, heller(f, 0.1)) + W(148, 0.62, d, true) + W(32, 0.62, d) + (o.glanz ? `<circle r="${17 * k}" fill="${o.glanz}" opacity=".9"/>` : teil(kreis(0, 0, 13 * k), "#3E8E22", { s: 4, h: 3, k: 5 }))) },
  ].map((t) => ({ ...t, an: t.an === id ? undefined : t.an }) as Teil);
}
/** Holzkiste, Mitte der Vorderseite bei (x,y), oben Bananen. */
export function kiste(x: number, y: number, k = 1, o: { voll?: boolean; holz?: string } = {}): string {
  const f = o.holz ?? "#C98A45";
  return g(`translate(${x} ${y}) scale(${k})`, (o.voll === false ? teil("M-36-22L-24-38H36L36-22Z", dunkler(f, 0.35), { s: 0, h: 0, k: 6 / k }) : banane(-16, -26, 0.95, -20) + banane(14, -28, 0.95, 12) + banane(0, -36, 0.9, -4))
    + teil(platte(-36, -22, 72, 46, 4), f, { s: 8, h: 4, k: 6 / k, innen: strich("M-40 1H40", 4, dunkler(f, 0.45)) }) + teil(platte(-37, -23, 13, 48, 3), heller(f, 0.12), { s: 3, h: 2, k: 5 / k }) + teil(platte(24, -23, 13, 48, 3), heller(f, 0.12), { s: 3, h: 2, k: 5 / k }));
}
/** Münze mit Bananenprägung. */
export const muenze = (x: number, y: number, r: number, farbe = GOLD): string => g(`translate(${x} ${y})`, teil(kreis(0, 0, r), farbe, { s: r * 0.22, h: r * 0.12, k: 5.5, innen: `<circle r="${r * 0.72}" fill="none" stroke="${dunkler(farbe, 0.3)}" stroke-width="${r * 0.13}"/>` + g(`scale(${r / 34})`, `<path d="M-20-12C-16 10 2 22 22 14C26 12 26 7 22 6C10 6-4-2-9-16C-13-21-21-19-20-12Z" fill="${dunkler(farbe, 0.42)}"/>`) }) + glanz(r * 0.35, -r * 0.45, r * 0.22, r * 0.12, 30));
/** Geldsack, Fuß bei (x,y). */
export const sack = (x: number, y: number, k = 1, farbe = "#D9A765"): string => g(`translate(${x} ${y}) scale(${k})`, teil("M-13-62C-24-72-18-80-10-76C-4-82 6-82 11-76C20-80 24-70 13-62C36-46 42-6 26 0C10 6-12 6-26 0C-42-6-36-46-13-62Z", farbe, { s: 9, h: 5, k: 6 / k }) + strich("M-15-61H15", 7, "#8A5630") + banane(0, -26, 0.72));
/** Fahne am Mast: Mastfuß (x,y), Tuch weht nach links. */
export const mast = (x: number, y: number, h: number): string => glied(`M${x} ${y}V${y - h}`, "#C98A45", 7, { k: 5 }) + teil(kreis(x, y - h, 7), GOLD, { s: 2, h: 2, k: 4.5 });
export const tuch = (x: number, y: number, farbe: string, k = 1, zeichen = ""): string => g(`translate(${x} ${y}) scale(${k})`, teil("M0 0C-16-10-30 6-54-4L-46 16L-56 36C-34 44-18 26 0 36Z", farbe, { s: 6, h: 4, k: 6 / k, innen: zeichen }));
/** Strohdach als Kegel: Spitze bei (0,0), unten 2·b breit, h hoch, mit gezacktem Saum. */
export function strohdach(b: number, h: number, farbe = "#D9A13E", bund = "#4FA62E", o: { glanz?: boolean } = {}): string {
  const n = 9, rund = (x: number) => (1 - (x / b) ** 2) * 14, z = (v: number) => v.toFixed(1);
  const saum = Array.from({ length: n }, (_, i) => { const x = -b + ((i + 0.5) * 2 * b) / n, x2 = -b + ((i + 1) * 2 * b) / n; return `L${z(x)} ${z(h + 14 + rund(x))}L${z(x2)} ${z(h + rund(x2))}`; }).join("");
  const halme = Array.from({ length: 11 }, (_, i) => { const q = (i / 10 - 0.5) * 2; return `M${z(q * 9)} 6Q${z(q * b * 0.42)} ${z(h * 0.5)} ${z(q * b * 0.92)} ${z(h + (1 - q * q) * 16)}`; }).join("");
  return teil(`M-10 0C${z(-b * 0.4)} ${z(h * 0.36)} ${z(-b * 0.72)} ${z(h * 0.62)} ${-b} ${h}${saum}C${z(b * 0.72)} ${z(h * 0.62)} ${z(b * 0.4)} ${z(h * 0.36)} 10 0Z`, farbe, { s: 14, h: 5, innen: strich(halme, 3.5, dunkler(farbe, 0.3)) + (o.glanz ? strich(`M14 14Q${z(b * 0.36)} ${z(h * 0.44)} ${z(b * 0.74)} ${z(h * 0.8)}`, 7, "#FFF3C0", 0.7) : "") })
    + teil("M-15-2C-26-22-22-34-14-44L-8-30L-1-50L6-31L15-42C22-32 24-20 15-2Z", farbe, { s: 6, h: 4 }) + teil(platte(-17, -8, 34, 14, 6), bund, { s: 4, h: 3, k: 5.5 });
}
/** Bretterwand mit Fugen. */
export const bretter = (x: number, y: number, w: number, h: number, farbe = HOLZ, o: { quer?: boolean; n?: number } = {}): string => {
  const n = o.n ?? Math.round((o.quer ? h : w) / 20), f = Array.from({ length: n - 1 }, (_, i) => (o.quer ? `M${x} ${y + ((i + 1) * h) / n}h${w}` : `M${x + ((i + 1) * w) / n} ${y}v${h}`)).join("");
  return teil(platte(x, y, w, h, 4), farbe, { s: 12, h: 4, innen: strich(f, 4, dunkler(farbe, 0.42)) });
};
/** Mauerwerk: ein paar angedeutete Steine. */
export const mauer = (d: string, farbe: string, steine: [number, number, number][], o: { kalt?: boolean } = {}): string =>
  teil(d, farbe, { s: 13, h: 5, ...(o.kalt ? { kontur: KONTUR_KALT } : {}), innen: steine.map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="13" rx="4" fill="${dunkler(farbe, 0.16)}"/>`).join("") });
/** Beet aus runden Steinen: vordere Reihe um die Erde. */
export function steine(o: { gold?: boolean } = {}): { hinten: string; vorn: string } {
  const f = o.gold ? "#E9B84A" : "#A9AFBA", st = (x: number, y: number, r: number, i: number) => teil(kreis(x, y, r, r * 0.8), i % 3 ? f : heller(f, 0.2), { s: 5, h: 3, k: 5.5 });
  const hin = [[44, 258, 15], [70, 243, 14], [98, 235, 15], [128, 231, 14], [158, 230, 15], [188, 231, 14], [218, 236, 15], [246, 244, 14], [270, 259, 15]], vo = [[34, 281, 17], [46, 303, 18], [74, 316, 17], [105, 322, 18], [138, 325, 17], [170, 325, 18], [203, 322, 17], [235, 315, 18], [264, 303, 17], [278, 281, 18]];
  return { hinten: hin.map(([x, y, r], i) => st(x, y, r, i)).join(""), vorn: vo.map(([x, y, r], i) => st(x, y, r, i + 1)).join("") };
}
export const erde = (farbe = "#7A4722"): string => teil("M38 278C40 246 96 230 156 230C216 230 270 246 274 278C272 308 216 322 156 322C96 322 40 308 38 278Z", farbe, { s: 0, h: 0, innen: `<path d="M60 268q14-8 26 0M196 296q16-9 28 0M96 300q12-7 22 0M214 262q12-7 24 1M120 256q10-6 18 0" fill="none" stroke="${dunkler(farbe, 0.4)}" stroke-width="5"/><ellipse cx="156" cy="246" rx="96" ry="12" fill="#000" opacity=".18"/>` });
