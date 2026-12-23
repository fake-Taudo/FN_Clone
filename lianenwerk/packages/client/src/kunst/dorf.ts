// Das Dorf im Hauptmenü: Ebenen und Gegenstände als eigene Bilder, damit sich Wolken, Mühlenflügel und Wasser günstig
// bewegen lassen. Maße in Dorf-Einheiten (Querformat 2000 × 1290, die Ebenen reichen links und rechts weiter).
import { bild, dunkler, funkel, glanz, glied, heller, kreis, mische, platte, teil, zahnkranz } from "./stil";

/** Weiche Kontur der Kulisse: dunkler Ton der Farbe statt Schwarz, damit die Bedienung davor klar bleibt. */
const weich = (f: string) => mische(f, "#3A1606", 0.62);
const ding = (d: string, f: string, o: Parameters<typeof teil>[2] = {}) => teil(d, f, { k: 5, s: 9, h: 5, kontur: weich(f), ...o });
const v = (t: string, s: string) => `<g transform="${t}">${s}</g>`;
/** Fester Zufall: gleiche Kulisse bei jedem Start. */
function wuerfel(n: number): () => number { let s = n; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

/** Palmwedel mit gezackter Unterseite. */
function wedel(l: number, dreh: number, f: string, hang = 0.5): string {
  const n = 8, oben = `M0 0Q${l * 0.45} ${-l * 0.34} ${l} ${l * hang * 0.6}`;
  let d = oben;
  for (let i = n; i > 0; i--) { const k = (i - 0.5) / n, x = l * k, y = -l * 0.34 * 2 * k * (1 - k) + l * hang * 0.6 * k * k; d += `L${(x - l * 0.05).toFixed(1)} ${(y + l * (0.13 + 0.12 * Math.sin(k * 3))).toFixed(1)}L${(l * (i - 1) / n).toFixed(1)} ${(-l * 0.34 * 2 * ((i - 1) / n) * (1 - (i - 1) / n) + l * hang * 0.6 * ((i - 1) / n) ** 2 + l * (i === 1 ? 0.02 : 0.105)).toFixed(1)}`; }
  return v(`rotate(${dreh})`, teil(d + "Z", f, { k: 3.5, s: 0, h: 0, kontur: weich(f), innen: `<path d="${oben}" stroke="${heller(f, 0.4)}" stroke-width="${l * 0.05}" fill="none" transform="translate(0 4)"/>` }));
}
export function palme(x: number, y: number, h: number, neig: number, f = "#8DC63F"): string {
  const kx = x + neig, ky = y - h, stamm = "#B9793F";
  const d = `M${x - 17} ${y}Q${x - 6 + neig * 0.1} ${y - h * 0.55} ${kx - 9} ${ky}L${kx + 9} ${ky}Q${x + 14 + neig * 0.2} ${y - h * 0.5} ${x + 20} ${y}Z`;
  let ringe = "";
  for (let i = 1; i < 9; i++) { const k = i / 9, yy = y - h * k, xx = x + neig * k * k; ringe += `<path d="M${xx - 20} ${yy}q20 9 42-2" stroke="${dunkler(stamm, 0.35)}" stroke-width="4" fill="none"/>`; }
  const l = h * 0.52, dk = mische(f, "#1E6A3A", 0.45);
  return ding(d, stamm, { s: 8, h: 4, innen: ringe }) + v(`translate(${kx} ${ky})`,
    v("scale(-1 1)", wedel(l, -4, dk) + wedel(l * 0.95, -44, dk, 0.35)) + wedel(l * 0.95, -6, dk) + wedel(l * 0.9, -48, dk, 0.35)
    + v("scale(-1 1)", wedel(l * 0.9, 34, f, 0.42) + wedel(l * 0.95, -22, f)) + wedel(l * 0.9, 36, f, 0.42) + wedel(l * 0.98, -24, f) + wedel(l * 0.7, 74, f, 0.2)
    + teil(kreis(-9, 10, 12), "#8A5328", { k: 3.5, s: 4, h: 2, kontur: weich("#8A5328") }) + teil(kreis(12, 14, 12), "#8A5328", { k: 3.5, s: 4, h: 2, kontur: weich("#8A5328") }));
}

/** Rundlicher Busch aus Blattballen. */
function busch(x: number, y: number, b: number, h: number, f: string, saat: number, k = 4): string {
  const w = wuerfel(saat), n = Math.max(4, Math.round(b / 72)), p: string[] = [];
  let ax = 0, ay = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n, bx = x - b / 2 + b * t, by = y - Math.sin(t * Math.PI) ** 0.7 * h * (0.8 + w() * 0.24), rr = Math.hypot(bx - ax, by - ay) * 0.56;
    p.push(i ? `A${rr.toFixed(0)} ${rr.toFixed(0)} 0 0 1 ${bx.toFixed(0)} ${by.toFixed(0)}` : `M${bx.toFixed(0)} ${(y + 8).toFixed(0)}L${bx.toFixed(0)} ${by.toFixed(0)}`);
    ax = bx; ay = by;
  }
  let blatt = "";
  for (let i = 0; i < n * 3; i++) { const bx = x - b / 2 + b * w(), by = y - h * w() * 0.95; blatt += `<path d="M${bx.toFixed(0)} ${by.toFixed(0)}q9-13 20-8q-4 13-20 8z" fill="${heller(f, 0.28)}" opacity=".7"/>`; }
  return teil(p.join("") + `L${x + b / 2} ${y + 8}Z`, f, { s: 12, h: 7, k, kontur: weich(f), innen: blatt });
}
function fels(x: number, y: number, b: number, h: number, f = "#8E9A9C"): string {
  return teil(`M${x - b / 2} ${y}C${x - b * 0.56} ${y - h * 0.6} ${x - b * 0.28} ${y - h} ${x - b * 0.04} ${y - h}C${x + b * 0.3} ${y - h * 1.02} ${x + b * 0.56} ${y - h * 0.5} ${x + b / 2} ${y}Q${x} ${y + h * 0.12} ${x - b / 2} ${y}Z`, f, { s: b * 0.09, h: b * 0.05, k: 4.5, kontur: weich(f), dunkel: "#4E6E7C", innen: `<path d="M${x - b * 0.6} ${y + 6}V${y - h * 0.28}Q${x} ${y - h * 0.12} ${x + b * 0.6} ${y - h * 0.34}V${y + 6}Z" fill="#3F6F7E" opacity=".55"/>` });
}
const halm = (x: number, y: number, k = 1, f = "#B7DB4E") => `<path d="M${x} ${y}q${-3 * k}${-16 * k} ${-12 * k}${-22 * k}M${x + 4 * k} ${y}q0${-18 * k} ${3 * k}${-28 * k}M${x + 8 * k} ${y}q${4 * k}${-14 * k} ${13 * k}${-19 * k}" stroke="${f}" stroke-width="${4.5 * k}" fill="none"/>`.replace(/(\d)-/g, "$1 -");
const bluemchen = (x: number, y: number, f = "#fff") => [0, 72, 144, 216, 288].map((a) => `<ellipse cx="${x}" cy="${y - 7}" rx="5" ry="6.500" fill="${f}" transform="rotate(${a} ${x} ${y})"/>`).join("") + `<circle cx="${x}" cy="${y}" r="4" fill="#FFC83A"/>`;

// ---------- Ebenen ----------

/** Horizont: Berge, Dschungel und die Schlote von Grauwerk, alles in Blau. Box -600 200 3200 640. */
export function fern(): string {
  const b1 = "#7FC7EE", b2 = "#56AEDD", b3 = "#3A8FC4", b4 = "#2A78A8";
  const berg = (x: number, y: number, b: number, h: number, f: string) => `<path d="M${x - b / 2} ${y}Q${x - b * 0.2} ${y - h * 0.8} ${x} ${y - h}Q${x + b * 0.18} ${y - h * 0.86} ${x + b / 2} ${y}Z" fill="${f}"/>`;
  const schlot = (x: number, h: number, b = 46) => `<path d="M${x} 720V${720 - h}h${b}V720Z" fill="${b3}"/><path d="M${x - 7} ${720 - h}h${b + 14}v20h${-b - 14}Z" fill="${b4}"/><path d="M${x + 6} ${740 - h}V720" stroke="${b2}" stroke-width="7"/>`;
  const fabrik = schlot(1180, 330) + schlot(1256, 270, 40) + schlot(1112, 220, 40)
    + `<path d="M1060 720V560l70-44v44l70-44v44l70-44v44l70-44V720Z" fill="${b3}"/>` + [1086, 1156, 1226, 1296].map((x) => `<path d="M${x} 604h34v34h-34z" fill="#A9E3FF" opacity=".75"/>`).join("")
    + `<path d="M1200 372q-34-26-10-52q-20-34 22-44q16-32 52-14q42-10 44 28q30 18 6 42q-52 34-114 40z" fill="${b1}" opacity=".85"/>`;
  const zep = v("translate(700 420)", `<path d="M-92 0C-70-46 60-50 96-6C104 2 104 8 96 12C60 50-70 46-92 0Z" fill="${b3}"/><path d="M-80-6L-122-36V40L-80 8Z" fill="${b4}"/><path d="M-26 42h64l-10 24h-44z" fill="${b4}"/><path d="M-60-14Q0-42 70-14" stroke="${b1}" stroke-width="7" fill="none"/>`);
  let w = "";
  const z = wuerfel(77);
  for (let x = -620; x < 2640; x += 92) { const h = 90 + z() * 130; w += `<path d="M${x} 860V${760 - h * 0.4}q18 ${-h * 0.5} 56 ${-h * 0.62}q46-6 62 ${h * 0.5}q34 10 34 60V860Z" fill="${z() > 0.5 ? b3 : b4}"/>`; }
  const pal = (x: number, h: number, f: string) => `<path d="M${x} 800q${h * 0.1}${-h * 0.5} ${h * 0.06}${-h}" stroke="${f}" stroke-width="16" fill="none"/>`.replace(/(\d)-/g, "$1 -") + v(`translate(${x + h * 0.06} ${800 - h})`, [-160, -120, -60, -20, 14, 166].map((a) => `<path d="M0 0Q${h * 0.22} ${-h * 0.12} ${h * 0.42} ${h * 0.06}Q${h * 0.2} ${h * 0.02} 0 0Z" fill="${f}" transform="rotate(${a})"/>`).join(""));
  return bild("-600 200 3200 640", berg(80, 860, 900, 560, b1) + berg(620, 860, 700, 380, b1) + berg(1760, 860, 1000, 600, b1) + berg(2400, 860, 800, 460, b1) + berg(-420, 860, 700, 430, b1) + fabrik + zep
    + berg(360, 880, 800, 330, b2) + berg(1500, 880, 760, 300, b2) + berg(2150, 880, 900, 350, b2) + berg(-300, 880, 800, 320, b2)
    + pal(210, 380, b3) + pal(520, 330, b3) + pal(1560, 360, b3) + pal(1900, 420, b3) + pal(2240, 340, b3) + pal(-180, 380, b3) + w);
}

/** Boden: zwei Wiesen, gepflasterter Platz, Strand und Meer. Box -600 640 3200 660. */
export function boden(): string {
  const gras = "#93C83D", sand = "#F7D48E", w = wuerfel(12);
  const wieseL = "M-620 742C-300 706 40 718 330 712C560 706 800 716 872 772C900 806 842 826 822 866C800 930 640 1010 420 1010C200 1012-200 990-620 960Z";
  const wieseR = "M2620 742C2300 706 1960 718 1670 712C1440 706 1200 716 1128 772C1100 806 1158 826 1178 866C1200 930 1360 1010 1580 1010C1800 1012 2200 990 2620 960Z";
  const halmeL = Array.from({ length: 34 }, () => halm(-560 + w() * 1360, 770 + w() * 190, 0.7 + w() * 0.5, w() > 0.5 ? "#B7DF55" : "#6FA52C")).join("");
  const wiese = (d: string) => `<path d="${d}" transform="translate(0 20)" fill="#5C8F2A"/>` + teil(d, gras, { s: 0, h: 0, k: 0, innen: `<path d="${d}" fill="none" stroke="#B4DE55" stroke-width="20"/>` }) + halmeL.replace(/^/, `<g${d === wieseR ? ' transform="translate(2000 0) scale(-1 1)"' : ""}>`) + "</g>";
  // Pflaster: Reihen flacher Steine, nach vorn größer
  let steine = "";
  for (let r = 0; r < 12; r++) { const k = r / 11, y = 742 + 262 * k ** 1.25, gr = 26 + 34 * k, halb = 150 + 300 * k + (r % 2) * 12; for (let x = -halb; x <= halb; x += gr * 1.9) { const t = w(), rx = gr * (0.72 + t * 0.2), ry = gr * (0.3 + t * 0.08), xx = 1000 + x + (w() - 0.5) * 12 + (r % 2) * gr * 0.6; steine += `<ellipse cx="${xx.toFixed(0)}" cy="${(y + 5).toFixed(0)}" rx="${rx.toFixed(0)}" ry="${ry.toFixed(0)}" fill="#8F8468"/><ellipse cx="${xx.toFixed(0)}" cy="${y.toFixed(0)}" rx="${rx.toFixed(0)}" ry="${ry.toFixed(0)}" fill="${t > 0.6 ? "#D6CBAE" : t > 0.3 ? "#C9BD9D" : "#BBAF90"}"/><path d="M${(xx - rx * 0.5).toFixed(0)} ${(y - ry * 0.45).toFixed(0)}q${(rx * 0.5).toFixed(0)}${(-ry * 0.4).toFixed(0)} ${rx.toFixed(0)} 0" stroke="#F1E8CF" stroke-width="3" fill="none"/>`.replace(/(\d)-/g, "$1 -"); } }
  const tupfen = Array.from({ length: 46 }, () => `<ellipse cx="${(-560 + w() * 3120).toFixed(0)}" cy="${(1010 + w() * 70).toFixed(0)}" rx="${(4 + w() * 9).toFixed(0)}" ry="3.500" fill="${w() > 0.4 ? "#E2B565" : "#FFF0C4"}"/>`).join("");
  const ufer = "M-620 1100C-300 1066-60 1120 240 1098C520 1078 760 1122 1010 1104C1280 1084 1500 1124 1790 1096C2080 1070 2340 1118 2620 1088V1320H-620Z";
  return bild("-600 640 3200 660", `<path d="M-620 780H2620V1130H-620Z" fill="${sand}"/><path d="M-620 1040C0 1000 600 1060 1000 1040C1500 1016 2000 1060 2620 1030V1130H-620Z" fill="#FBE0A6"/>`
    + `<path d="M860 730C800 820 700 900 520 1010Q1000 1070 1480 1010C1300 900 1200 820 1140 730Z" fill="#A89C7E"/><g>${steine}</g>` + wiese(wieseL) + wiese(wieseR) + tupfen
    + `<path d="${ufer}" fill="#E0B062" transform="translate(0 -16)"/><path d="${ufer}" fill="#FFFFFF" transform="translate(0 -7)"/><path d="${ufer}" fill="#7FE0DE" transform="translate(0 5)"/><path d="${ufer}" fill="#39C3D0" transform="translate(0 32)"/><path d="${ufer}" fill="#23A6C2" transform="translate(0 92)"/>`
    + Array.from({ length: 22 }, () => { const x = -560 + w() * 3100, y = 1168 + w() * 110; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)}q26-12 54 0t52 0" stroke="#BFF3F0" stroke-width="5" fill="none" opacity=".75"/>`; }).join("")
    + [[60, 930], [180, 850], [330, 960], [690, 780], [1320, 790], [1690, 960], [1840, 850], [1960, 930], [560, 940], [1450, 930]].map(([x, y], i) => bluemchen(x, y, i % 3 ? "#fff" : "#FFB5CF")).join(""));
}

/** Hecke und Palisade hinter den Häusern. Box -600 420 3200 380. */
export function hecke(): string {
  const w = wuerfel(5), pfahl = "#B9753A";
  const zaun = (x0: number, x1: number) => { let s = ""; for (let x = x0; x < x1; x += 30) { const h = 104 + w() * 34; s += ding(`M${x} 770V${770 - h}L${x + 14} ${748 - h}L${x + 28} ${770 - h}V770Z`, mische(pfahl, "#E8A050", w() * 0.4), { k: 4, s: 6, h: 3 }); } return s + ding(platte(x0 - 8, 700, x1 - x0 + 14, 15, 6), "#8E5528", { k: 4, s: 4, h: 0 }); };
  return bild("-600 420 3200 380", busch(-420, 800, 520, 250, "#2C7A6A", 3, 0) + busch(60, 800, 520, 230, "#2C7A6A", 4, 0) + busch(1960, 800, 520, 240, "#2C7A6A", 6, 0) + busch(2420, 800, 560, 260, "#2C7A6A", 8, 0) + busch(640, 800, 460, 180, "#358A70", 14, 0) + busch(1360, 800, 460, 180, "#358A70", 15, 0)
    + zaun(170, 560) + zaun(1450, 1840)
    + busch(-460, 800, 420, 150, "#4FA04A", 9, 0) + busch(-120, 800, 420, 180, "#5BAE45", 10, 0) + busch(2130, 800, 420, 180, "#5BAE45", 11, 0) + busch(2480, 800, 420, 150, "#4FA04A", 13, 0));
}

export const wolke = (n: number): string => bild("0 0 520 150", [
  `<path d="M20 126C-10 96 46 76 84 84C92 40 168 30 196 60C230 20 318 26 332 66C376 48 420 70 418 94C470 88 520 112 494 126Z" fill="#fff"/><path d="M20 126C60 104 130 116 180 108C250 122 360 104 494 126Z" fill="#CFEBFB"/>`,
  `<path d="M40 110C20 86 90 70 120 80C140 50 210 48 230 76C270 60 330 72 334 92C380 88 420 100 400 110Z" fill="#fff" opacity=".92"/><path d="M40 110Q200 92 400 110Z" fill="#D6EFFC"/>`,
][n % 2]);

// ---------- Gegenstände ----------

/** Blätterdach: drei Reihen großer Blätter, Spitze mit Band. */
function blattdach(x: number, y: number, b: number, h: number, f = "#F5922A"): string {
  let s = "";
  const reihe = (yy: number, bb: number, n: number, l: number, ff: string) => { for (const i of [...Array(n).keys()].sort((p, q) => Math.abs(q - (n - 1) / 2) - Math.abs(p - (n - 1) / 2))) { const t = n === 1 ? 0 : i / (n - 1) - 0.5, cx = x + t * bb, w = bb / n * 0.72; s += v(`translate(${cx.toFixed(0)} ${yy}) rotate(${(-t * 46).toFixed(0)})`, ding(`M${-w * 0.6} ${-l * 0.6}Q${-w} ${l * 0.3} 0 ${l * 0.62}Q${w} ${l * 0.3} ${w * 0.6} ${-l * 0.6}Z`, ff, { s: 7, h: 4, k: 4.5, innen: `<path d="M0 ${-l * 0.6}V${l * 0.44}" stroke="${dunkler(ff, 0.25)}" stroke-width="4"/>` })); } };
  s += `<path d="M${x - b * 0.4} ${y}L${x} ${y - h}L${x + b * 0.4} ${y}Z" fill="${dunkler(f, 0.4)}"/>`;
  reihe(y - h * 0.12, b * 0.92, 9, h * 0.44, f); reihe(y - h * 0.42, b * 0.6, 7, h * 0.42, heller(f, 0.12)); reihe(y - h * 0.7, b * 0.3, 5, h * 0.4, heller(f, 0.2));
  // Schopf über dem Band
  for (const [a, l] of [[-46, 0.34], [46, 0.34], [-22, 0.42], [22, 0.42], [0, 0.48]] as const) s += v(`translate(${x} ${y - h * 0.86}) rotate(${a})`, ding(`M-10 0Q${-b * 0.07} ${-h * l * 0.7} 0 ${-h * l}Q${b * 0.07} ${-h * l * 0.7} 10 0Z`, heller(f, 0.16), { s: 6, h: 4, k: 4.5 }));
  return s + ding(platte(x - b * 0.1, y - h * 0.94, b * 0.2, h * 0.13, 9), "#6DB33F", { k: 4.5, s: 5, h: 3 });
}
const bretter = (x: number, y: number, b: number, h: number, f: string, n: number) => Array.from({ length: n - 1 }, (_, i) => `<path d="M${x} ${y + (h * (i + 1)) / n}h${b}" stroke="${dunkler(f, 0.32)}" stroke-width="4"/>`).join("") + `<path d="M${x + b * 0.2} ${y + h * 0.3}h${b * 0.16}M${x + b * 0.62} ${y + h * 0.62}h${b * 0.2}" stroke="${heller(f, 0.3)}" stroke-width="4"/>`;

/** Werkstatt-Hütte mit Zahnrad-Schild und Dampfrohr. 460 × 520, Fuß bei y 500. */
export function werkstatt(): string {
  const h = "#E9A552", gr = "#7CC242";
  return bild("-30 -30 520 550",
    `<ellipse cx="230" cy="494" rx="200" ry="20" fill="#4E7A20" opacity=".5"/>`
    + ding("M338 196V120Q338 100 356 100H372V74H400V128H366V196Z", "#8FA1B8", { s: 6, h: 4 }) + ding(platte(366, 58, 42, 22, 7), "#D9822B", { s: 4, h: 3 })
    + ding("M84 484V262H376V484Z", h, { s: 16, h: 0, innen: bretter(84, 262, 292, 222, h, 7) + `<path d="M84 262H376V318Q230 290 84 318Z" fill="${dunkler(h, 0.42)}" opacity=".55"/>` })
    + ding(platte(74, 256, 24, 236, 6), "#B06A32", { s: 6, h: 3 }) + ding(platte(362, 256, 24, 236, 6), "#B06A32", { s: 6, h: 3 })
    + ding("M182 488V356Q230 316 278 356V488Z", gr, { s: 7, h: 4 }) + ding("M200 488V366Q230 342 260 366V488Z", "#5A2F14", { s: 0, h: 0, innen: `<path d="M200 488V420L260 488Z" fill="#7A4522"/>` })
    + ding("M160 500V486H300V500Z", "#C98743", { s: 4, h: 3 })
    + ding(platte(108, 352, 48, 50, 8), "#8A5328", { s: 0, h: 0, innen: `<path d="M116 360h32v34h-32z" fill="#FFE79A"/><path d="M132 356v42M112 377h40" stroke="#8A5328" stroke-width="5"/>` })
    + ding(platte(304, 352, 48, 50, 8), "#8A5328", { s: 0, h: 0, innen: `<path d="M312 360h32v34h-32z" fill="#FFE79A"/><path d="M328 356v42M308 377h40" stroke="#8A5328" stroke-width="5"/>` })
    + blattdach(230, 296, 440, 232)
    + v("translate(230 232)", ding(zahnkranz(0, 0, 62, 47, 10), "#FFCB45", { s: 9, h: 6, k: 5.5 }) + ding(kreis(0, 0, 33), "#FFF3D6", { s: 5, h: 0, dunkel: "#E5CFA2" }) + `<path d="M0 22C-26 0-16-20 0-26C16-20 26 0 0 22ZM0 20V-12" fill="#58B043" stroke="#24561C" stroke-width="5"/>`));
}

/** Mühlenturm ohne Flügel. 360 × 620, Fuß bei y 600, Nabe bei (180, 214). */
export function muehle(): string {
  const h = "#E39A48";
  return bild("-10 0 380 620", `<ellipse cx="180" cy="596" rx="150" ry="18" fill="#4E7A20" opacity=".5"/>`
    + ding("M82 596L104 520H256L278 596Z", "#98A6B4", { s: 12, h: 6, innen: `<path d="M90 562h180M140 522v40M210 522v40M112 562v34M176 562v34M244 562v34" stroke="#5F7486" stroke-width="5"/>` })
    + ding("M104 528L126 232H234L256 528Z", h, { s: 15, h: 7, innen: bretter(90, 232, 180, 296, h, 8) + `<path d="M100 232H260V292Q180 262 100 292Z" fill="${dunkler(h, 0.42)}" opacity=".55"/>` })
    + ding("M150 528V438Q180 408 210 438V528Z", "#7CC242", { s: 6, h: 4 }) + ding("M163 528V446Q180 428 197 446V528Z", "#5A2F14", { s: 0, h: 0 })
    + ding(kreis(180, 356, 24), "#8A5328", { s: 5, h: 3, innen: `<circle cx="180" cy="356" r="14" fill="#FFE79A"/><path d="M180 336v40M160 356h40" stroke="#8A5328" stroke-width="5"/>` })
    + blattdach(180, 262, 260, 190) + ding(kreis(180, 214, 17), "#8A5328", { s: 5, h: 3 }));
}
/** Vier Flügel, 520 × 520, Drehpunkt in der Mitte. */
export function fluegel(): string {
  const f = v("translate(260 260)", ding("M-7 0L-6-236H8L9 0Z", "#C98743", { s: 4, h: 2 }) + ding("M8-228H66Q60-140 44-62H8Z", "#FFF1D2", { s: 8, h: 0, dunkel: "#E6CB98", innen: `<path d="M0-184H70M0-142H66M0-100H60M36-236L28-50" stroke="#D2A563" stroke-width="5"/>` }) + ding("M4-236H72V-222H4Z", "#C98743", { s: 3, h: 2 }));
  return bild("0 0 520 520", [0, 90, 180, 270].map((a) => `<g transform="rotate(${a} 260 260)">${f}</g>`).join("") + ding(kreis(260, 260, 24), "#D9822B", { s: 6, h: 4 }) + `<circle cx="260" cy="260" r="8" fill="#5A2F14"/>`);
}

/** Der Herzbaum mit Quelle. 640 × 760, Fuß bei y 730. */
export function herzbaum(): string {
  const holz = "#A9683A", w = wuerfel(31);
  const krone = (x: number, y: number, r: number, f: string, saat: number) => { const z = wuerfel(saat), n = 11, p = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, b = a + Math.PI / n, rr = r * (0.93 + z() * 0.1); return `${i ? "" : `M${(x + Math.cos(a) * rr * 0.92).toFixed(0)} ${(y + Math.sin(a) * rr * 0.72).toFixed(0)}`}Q${(x + Math.cos(b) * rr * 1.2).toFixed(0)} ${(y + Math.sin(b) * rr * 0.96).toFixed(0)} ${(x + Math.cos(a + (Math.PI * 2) / n) * r * 0.92).toFixed(0)} ${(y + Math.sin(a + (Math.PI * 2) / n) * r * 0.72).toFixed(0)}`; }).join("") + "Z"; const bl = Array.from({ length: Math.round(r / 6) }, () => { const a = z() * 6.28, q = Math.sqrt(z()) * r * 0.82; return `<path d="M${(x + Math.cos(a) * q).toFixed(0)} ${(y + Math.sin(a) * q * 0.7).toFixed(0)}q12-17 27-10q-6 17-27 10z" fill="${heller(f, z() > 0.5 ? 0.34 : 0.16)}"/>`; }).join(""); return ding(p, f, { s: 20, h: 10, k: 6, innen: bl }); };
  const bluete = (x: number, y: number, k = 1) => v(`translate(${x} ${y}) scale(${k})`, [0, 72, 144, 216, 288].map((a) => `<ellipse cy="-13" rx="9" ry="11" fill="#FF9EC4" stroke="#B8436F" stroke-width="3" transform="rotate(${a})"/>`).join("") + `<circle r="7" fill="#FFE27A" stroke="#B8436F" stroke-width="3"/>`);
  const laterne = (x: number, y: number) => `<path d="M${x} ${y - 46}V${y - 16}" stroke="#5A2F14" stroke-width="5"/><circle cx="${x}" cy="${y}" r="30" fill="#FFE27A" opacity=".35"/>` + ding(platte(x - 13, y - 16, 26, 32, 8), "#FFD95A", { s: 5, h: 0, k: 5 }) + ding(platte(x - 16, y - 21, 32, 9, 4), "#8A5328", { s: 0, h: 0, k: 4 });
  const stein = (x: number, y: number, b: number, h: number) => ding(platte(x - b / 2, y - h / 2, b, h, h * 0.42), w() > 0.5 ? "#C9BBA4" : "#B5A892", { s: 6, h: 4, k: 4.5 });
  let rand = "";
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.02 + (i / 8) * 0.96), x = 320 - Math.cos(a) * 158, y = 664 + Math.sin(a) * 40; rand += stein(x, y, 52, 42); }
  return bild("0 0 640 760", `<ellipse cx="320" cy="716" rx="230" ry="28" fill="#6E6448" opacity=".45"/>`
    + krone(150, 262, 128, "#4E9A35", 2) + krone(492, 258, 128, "#4E9A35", 3)
    + ding("M210 690C250 640 262 560 252 470C236 420 176 392 150 332L190 318C216 372 262 392 280 402L276 300H362L360 402C384 388 424 366 446 312L486 326C462 392 404 424 390 474C380 560 392 640 436 690Q320 668 210 690Z", holz, { s: 18, h: 8, k: 6, innen: `<path d="M284 400Q276 540 246 680M354 420Q364 560 398 680M318 640Q322 600 318 560" stroke="${dunkler(holz)}" stroke-width="7" fill="none"/>` })
    + krone(320, 170, 176, "#6DB93C", 5) + krone(208, 214, 112, "#7FC846", 7) + krone(432, 210, 112, "#7FC846", 8) + krone(320, 120, 122, "#93D64F", 9)
    + `<path d="M320 556C262 512 270 462 300 462Q314 462 320 478Q326 462 340 462C370 462 378 512 320 556Z" fill="#FF7FB0" opacity=".45" transform="translate(-64 -100) scale(1.2)"/>` + ding("M320 552C258 506 268 456 298 456Q313 456 320 474Q327 456 342 456C372 456 382 506 320 552Z", "#FF5C96", { s: 8, h: 5, k: 7, innen: glanz(346, 474, 8, 6, 30, 0.9) })
    + [[168, 170, 1], [262, 84, 1.1], [388, 96, 0.95], [474, 178, 1.1], [330, 214, 1], [226, 262, 0.9], [424, 264, 0.95], [100, 266, 0.8], [540, 262, 0.8]].map(([x, y, k]) => bluete(x, y, k)).join("")
    + laterne(166, 384) + laterne(474, 376)
    + ding("M162 660C162 628 478 628 478 660C478 700 162 700 162 660Z", "#4FD0E8", { s: 0, h: 0, k: 5, innen: `<path d="M190 660q40-14 84 0t84 0t84 0" stroke="#D9FAFF" stroke-width="6" fill="none"/><path d="M296 632Q290 650 280 662H360Q350 650 344 632Z" fill="#C9F6FF"/>` })
    + rand + `<path d="M300 556Q296 610 288 652M320 560V654M340 556Q344 610 352 652" stroke="#BDF1FC" stroke-width="9" fill="none"/><path d="M310 558Q308 610 304 654M330 558Q332 610 336 654" stroke="#fff" stroke-width="5" fill="none"/>`);
}

/** Truhe, zu oder offen. 240 × 230, Fuß bei y 214. */
export function truhe(offen = false): string {
  const h = "#A9652F", gold = "#FFC83A";
  const kasten = ding("M30 112H210V200Q210 212 198 212H42Q30 212 30 200Z", h, { s: 10, h: 0, k: 6, innen: `<path d="M30 146h180M30 180h180" stroke="${dunkler(h, 0.35)}" stroke-width="5"/>` }) + [44, 176].map((x) => ding(platte(x, 110, 22, 104, 4), gold, { s: 5, h: 3 })).join("") + ding(platte(24, 104, 192, 20, 6), gold, { s: 5, h: 4 });
  const schlossblatt = v("translate(120 126)", ding(zahnkranz(0, 0, 32, 25, 8), gold, { s: 6, h: 4, k: 5.5 }) + `<circle cy="-3" r="8" fill="#5A2F14"/><path d="M0 0V12" stroke="#5A2F14" stroke-width="8"/>`);
  if (!offen) return bild("0 0 240 230", `<ellipse cx="120" cy="214" rx="112" ry="12" fill="#4E7A20" opacity=".45"/>` + kasten + ding("M30 106C30 52 60 34 120 34C180 34 210 52 210 106Z", h, { s: 12, h: 8, k: 6, innen: `<path d="M30 72Q120 50 210 72" stroke="${dunkler(h, 0.35)}" stroke-width="5" fill="none"/>` }) + ding("M44 106C44 62 52 46 66 40L88 36C74 46 66 66 66 106Z", gold, { s: 5, h: 3 }) + ding("M196 106C196 62 188 46 174 40L152 36C166 46 174 66 174 106Z", gold, { s: 5, h: 3 }) + schlossblatt);
  return bild("0 0 240 230", `<ellipse cx="120" cy="214" rx="112" ry="12" fill="#4E7A20" opacity=".45"/>` + ding("M28 84C28 30 60 6 120 6C180 6 212 30 212 84Z", dunkler(h, 0.4), { s: 0, h: 0, k: 6 }) + `<path d="M34 92C34 38 64 14 120 14C176 14 206 38 206 92" stroke="${gold}" stroke-width="10" fill="none"/>`
    + `<ellipse cx="120" cy="86" rx="86" ry="42" fill="#FFF3A0" opacity=".7"/>` + [[70, 96], [104, 84], [140, 90], [172, 98], [122, 104], [88, 108], [156, 110]].map(([x, y]) => teil(kreis(x, y, 17), "#FFD21F", { s: 5, h: 3, k: 4.5, dunkel: "#E59A12", kontur: "#8A5A10" })).join("") + teil("M112 60L132 52L148 66L134 88L114 84Z", "#4FD5C2", { s: 5, h: 4, k: 4.5, kontur: "#14605A" }) + funkel(66, 60, 15) + funkel(172, 56, 13) + kasten + schlossblatt);
}

/** Standplatz aus Steinplatten (Ranka, Truhe). 260 × 90. */
export const podest = (): string => bild("0 0 260 90", [[62, 50, 56, 22], [138, 34, 58, 20], [200, 54, 50, 20], [128, 64, 58, 20]].map(([x, y, a, b]) => `<ellipse cx="${x}" cy="${y + 6}" rx="${a}" ry="${b}" fill="#7F7560"/><ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="#C4B99C"/><path d="M${x - a * 0.5} ${y - b * 0.5}q${a * 0.5}-8 ${a} 0" stroke="#EDE4CB" stroke-width="4" fill="none"/>`).join(""));
/** Einzelne Palme und Felsgruppe als eigenes Bild. */
export const palmenbild = (n: number): string => bild("-10 0 440 560", palme(n % 2 ? 180 : 230, 548, 380, n % 2 ? 46 : -40, n % 2 ? "#9BD04A" : "#86C23C"));
export const felsen = (): string => bild("0 0 460 330", fels(170, 316, 330, 250) + `<path d="M30 160Q90 64 176 66Q286 70 318 170Q250 200 200 170Q150 204 110 172Q70 196 30 160Z" fill="#7DB93A" stroke="#3C5E16" stroke-width="5"/><path d="M60 140Q110 86 176 84Q250 86 290 140" stroke="#B4DE55" stroke-width="10" fill="none"/>` + fels(360, 322, 170, 130) + fels(56, 324, 110, 70));
