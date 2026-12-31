// Bilder und Banner fürs Profil: Nahaufnahmen der Affen vor farbigem Grund, dazu breite Kopfbilder. Kennungen aus data/belohnungen.json.
import { affenbild, type Ausbau } from "./affen";
import { bildAdresse } from "./stil";
import { fleck, kurve, m, oval, strich, v, wuerfel } from "./heim/mal";

type Muster = "strahlen" | "punkte" | "zacken" | "sterne" | "rauten" | "wellen" | "blitze";
/** Affe, Ausbau (oben, Mitte, unten), Mitte des Ausschnitts, seine Breite, zwei Farben, Muster. */
type Ausschnitt = [affe: string, ausbau: string, x: number, y: number, b: number, hell: string, tief: string, muster: Muster];
const AVATAR: Record<string, Ausschnitt> = {
  A01: ["T01", "000", 160, 122, 236, "#7FD3FF", "#2F86DE", "strahlen"], A02: ["T03", "000", 150, 126, 240, "#FFB46B", "#E0662A", "rauten"],
  A03: ["T15", "000", 168, 126, 250, "#B7A6FF", "#6A54D8", "punkte"], A04: ["T18", "000", 160, 126, 240, "#FFE27A", "#E9A51E", "wellen"],
  A05: ["T19", "000", 148, 122, 240, "#D7E58A", "#7E9A32", "zacken"], A06: ["T26", "000", 140, 118, 210, "#7DE0E8", "#1D8FA8", "wellen"],
  A07: ["T14", "000", 158, 112, 250, "#C99BFF", "#7436C4", "sterne"], A08: ["T06", "000", 160, 126, 240, "#FFE27A", "#F0A01E", "strahlen"],
  A09: ["T11", "000", 148, 122, 240, "#FF9E8A", "#C93B34", "zacken"], A10: ["T05", "000", 156, 122, 240, "#8FE3C6", "#2A9C7C", "rauten"],
  A11: ["T22", "000", 158, 122, 246, "#A8E27A", "#3F9A3A", "punkte"], A12: ["H01", "000", 156, 122, 256, "#FF9A7A", "#C63A3E", "strahlen"],
  A13: ["T14", "052", 158, 130, 250, "#FFD26B", "#E2571C", "strahlen"], A14: ["T09", "520", 172, 126, 256, "#8EA0C8", "#33406E", "wellen"],
  A15: ["T22", "052", 158, 124, 256, "#FFE98A", "#D8A02A", "punkte"], A16: ["T05", "205", 160, 124, 246, "#FFC58A", "#D9762A", "rauten"],
  A17: ["T16", "520", 158, 122, 256, "#8FD0FF", "#2C6CC4", "strahlen"], A18: ["T10", "000", 146, 62, 190, "#A9E2FF", "#3E9BE0", "wellen"],
  A19: ["T20", "052", 158, 122, 250, "#FFB58A", "#C2562E", "zacken"], A20: ["T17", "052", 160, 122, 256, "#B8F27A", "#4FA22A", "punkte"],
  A21: ["T19", "052", 158, 122, 240, "#9BD8FF", "#2B7FC9", "sterne"], A22: ["T26", "052", 160, 120, 230, "#FFD98A", "#C9822A", "wellen"],
  A23: ["T18", "205", 166, 126, 250, "#A8E8FF", "#3AA6D8", "punkte"], A24: ["T23", "205", 158, 122, 250, "#FFA8C8", "#D24C86", "wellen"],
  A25: ["T04", "520", 158, 126, 256, "#7FE0FF", "#1F86C2", "wellen"], A26: ["T04", "052", 158, 126, 262, "#C8E08A", "#5E8A2E", "zacken"],
  A27: ["T07", "052", 156, 122, 260, "#8C7BE8", "#3A2A9E", "blitze"], A28: ["T15", "205", 160, 122, 250, "#D8F2FF", "#7CC2EC", "sterne"],
  A29: ["T16", "052", 156, 122, 256, "#FF8A6B", "#B3241E", "zacken"], A30: ["T11", "520", 154, 126, 250, "#FFD98A", "#D87A1C", "strahlen"],
  A31: ["T20", "205", 156, 122, 250, "#D09BFF", "#6A2EB8", "rauten"], A32: ["T23", "052", 156, 122, 250, "#8AF0E0", "#1C9C94", "strahlen"],
  A33: ["T22", "205", 156, 128, 256, "#FFB23A", "#C62A12", "zacken"], A34: ["T14", "205", 156, 126, 260, "#8B7BD8", "#2A1E66", "sterne"],
  A35: ["T06", "205", 158, 122, 250, "#FF7AD0", "#7A1E9E", "blitze"], A36: ["T06", "520", 156, 122, 262, "#FFF3A0", "#F2B01E", "strahlen"],
};

const zahl = (n: number): string => n.toFixed(1);
/** Fünfzackiger Stern als Pfad. */
export function sternform(x: number, y: number, r: number, innen = 0.48, dreh = 0): string {
  let d = "";
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + dreh + (i * Math.PI) / 5, q = i % 2 ? r * innen : r; d += `${i ? "L" : "M"}${zahl(x + Math.cos(a) * q)} ${zahl(y + Math.sin(a) * q)}`; }
  return d + "Z";
}
const BLITZ = "M8-20L-10 4H0L-6 22L12-4H2Z";
/** Muster in 200 × 200, eine Spur heller als der Grund. */
function muster(art: Muster): string {
  const f = 'fill="#fff" opacity=".17"', alle = (n: number, s: (i: number) => string) => Array.from({ length: n }, (_, i) => s(i)).join("");
  if (art === "strahlen") return `<path d="${alle(9, (i) => { const q = (w: number) => `${zahl(100 + Math.cos(w) * 190)} ${zahl(104 + Math.sin(w) * 190)}`, a = (i / 9) * Math.PI * 2; return `M100 104L${q(a)}L${q(a + 0.35)}Z`; })}" ${f}/>`;
  if (art === "punkte") return `<g ${f}>${alle(20, (i) => `<circle cx="${(i % 5) * 46 + ((i / 5) | 0) % 2 * 23}" cy="${((i / 5) | 0) * 52 + 18}" r="${9 + (i % 3) * 3}"/>`)}</g>`;
  if (art === "zacken") return `<path d="${alle(5, (i) => `M-10 ${20 + i * 46}l28-26 28 26 28-26 28 26 28-26 28 26 28-26 28 26v16l-28-26-28 26-28-26-28 26-28-26-28 26-28-26-28 26Z`)}" ${f}/>`;
  if (art === "sterne") return `<path d="${[[24, 34, 17], [168, 28, 22], [92, 20, 9], [182, 92, 12], [16, 104, 11], [40, 168, 21], [176, 160, 17], [120, 186, 10]].map(([x, y, r]) => sternform(x, y, r, 0.45, x)).join("")}" ${f}/>`;
  if (art === "rauten") return `<path d="${alle(16, (i) => `M${(i % 4) * 58 + ((i / 4) | 0) % 2 * 29} ${((i / 4) | 0) * 56 - 6}l20 27-20 27-20-27Z`)}" ${f}/>`;
  if (art === "wellen") return `<g fill="none" stroke="#fff" stroke-width="12" opacity=".17">${alle(5, (i) => `<path d="M-20 ${22 + i * 44}q24-24 48 0t48 0 48 0 48 0 48 0"/>`)}</g>`;
  return `<g ${f}>${[[30, 40, 1.3], [172, 46, 1.6], [98, 24, 0.8], [20, 130, 0.9], [184, 140, 1.1], [60, 184, 1]].map(([x, y, k]) => `<path d="${BLITZ}" transform="translate(${x} ${y}) scale(${k}) rotate(12)"/>`).join("")}</g>`;
}
/** Bild fürs Profil, 200 × 200. */
export function avatarBild(id: string): string {
  const [affe, a, x, y, b, hell, tief, art] = AVATAR[id] ?? AVATAR.A01, ausbau = { A: +a[0], B: +a[1], C: +a[2] } as Ausbau, k = 200 / b;
  const innen = affenbild(affe, +a ? ausbau : undefined).replace(/^<svg[^>]*>|<\/svg>$/g, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><radialGradient id="g" cx=".5" cy=".42" r=".75"><stop stop-color="${hell}"/><stop offset="1" stop-color="${tief}"/></radialGradient><path d="M0 0H200V200H0Z" fill="url(#g)"/>${muster(art)}<g transform="scale(${k.toFixed(4)}) translate(${zahl(b / 2 - x)} ${zahl(b / 2 - y)})">${innen}</g></svg>`;
}
export const avatar = (id: string): string => bildAdresse("avatar:" + id, () => avatarBild(id));

// ---------- Banner, 900 × 200 ----------

const huegel = (y: number, h: number, f: string, saat: number, n = 9): string => { const r = wuerfel(saat), p: [number, number][] = Array.from({ length: n + 2 }, (_, i) => [(i - 0.5) * (900 / n), y - r() * h]); return m(kurve([[-60, 230], ...p, [980, 230]]), f); };
const wolke = (x: number, y: number, k: number, f = "#FFFFFF", o = 0.85): string => `<g transform="translate(${x} ${y}) scale(${k})" fill="${f}" opacity="${o}"><circle r="26"/><circle cx="30" cy="-14" r="32"/><circle cx="66" cy="-2" r="26"/><circle cx="92" cy="8" r="17"/><path d="M-4 4H96V25H0Z"/></g>`;
const palme = (x: number, y: number, k: number, f = "#1E7A3A", s = "#7A4A22"): string => v(`translate(${x} ${y}) scale(${k})`, strich("M0 0Q10-46 2-92", 11, s) + [-160, -128, -96, -62, -34, -8].map((a) => { const w = (a * Math.PI) / 180, ex = Math.cos(w) * 58, ey = Math.sin(w) * 34 + 16; return `<path d="M2-92Q${zahl(ex * 0.6)} ${zahl(ey * 0.5 - 122)} ${zahl(ex)} ${zahl(ey - 92)}Q${zahl(ex * 0.5)} ${zahl(ey * 0.4 - 98)} 2-92Z" fill="${f}"/>`; }).join(""));
const ballon = (x: number, y: number, r: number, f: string): string => { const t = kurve([[x, y - r], [x + r * 0.84, y - r * 0.42], [x + r * 0.72, y + r * 0.44], [x, y + r], [x - r * 0.72, y + r * 0.44], [x - r * 0.84, y - r * 0.42]]); return strich(`M${x} ${y + r}q8 ${r * 0.8} -4 ${r * 1.5}`, 2.5, "#FFFFFF", 0.7) + m(`M${x} ${y + r - 2}l7 10h-14Z`, f) + m(t, f, { schatten: ["#00000033", r * 0.12, -r * 0.12] }) + oval(x + r * 0.34, y - r * 0.44, r * 0.13, r * 0.24, "#FFFFFF", 0.8, 28); };
const viele = (n: number, saat: number, s: (r: () => number, i: number) => string): string => { const r = wuerfel(saat); return Array.from({ length: n }, (_, i) => s(r, i)).join(""); };
const punkt = (x: number, y: number, r: number, f = "#FFFFFF", o = 1): string => oval(x, y, r, r, f, o);
const muenze = (x: number, y: number, r: number): string => m(`M${zahl(x - r)} ${zahl(y)}a${zahl(r)} ${zahl(r * 0.62)} 0 1 0 ${zahl(2 * r)} 0a${zahl(r)} ${zahl(r * 0.62)} 0 1 0 ${zahl(-2 * r)} 0Z`, "#FFE98A,#FFB91E@.5,#D9860C", { k: 3, kontur: "#A85E06", licht: ["#FFF9CF", 0, 3] });
const HINTEN = (f: string): string => m("M0 0H900V200H0Z", f);

const BANNER: Record<string, () => string> = {
  // Himmel mit Wolken
  B01: () => HINTEN("#3FA2F2,#8AD0FF@.6,#CDEEFF") + fleck(740, 40, 160, 120, "#FFFBD0", 0.9) + wolke(90, 90, 1.5) + wolke(330, 48, 0.8, "#FFFFFF", 0.6) + wolke(520, 120, 1.7) + wolke(800, 150, 1.4) + wolke(230, 170, 1.2) + wolke(690, 40, 0.6, "#FFFFFF", 0.5),
  B02: () => HINTEN("#8FE08A,#4DB860@.5,#1F7E44") + fleck(450, 30, 300, 120, "#F4FFB8", 0.7) + huegel(120, 50, "#3E9E52", 11) + palme(120, 190, 1.4, "#17693A") + palme(300, 210, 1.1, "#1F7E44") + palme(640, 200, 1.5, "#17693A") + palme(800, 214, 1.2, "#1F7E44") + huegel(172, 36, "#155C32", 5) + huegel(196, 26, "#0E4726", 8),
  B03: () => HINTEN("#54C4F4,#B8F0FF") + fleck(180, 40, 150, 100, "#FFF6B0", 0.95) + punkt(180, 46, 30, "#FFF3A0") + m("M0 104H900V200H0Z", "#2FA8D8,#59D2E6") + strich("M40 122q30-10 60 0t60 0M420 118q30-10 60 0t60 0M700 128q30-10 60 0t60 0", 4, "#FFFFFF", 0.6) + m(kurve([[-40, 170], [160, 150], [420, 166], [660, 148], [940, 164], [940, 230], [-40, 230]]), "#FFE7A8,#EDBE68") + palme(720, 176, 1.5, "#239A4C") + palme(800, 184, 1.1, "#2FB05A") + m(sternform(330, 184, 14), "#FF8A5C"),
  B04: () => HINTEN("#7ED0FF,#D8F4FF") + wolke(140, 50, 1) + wolke(620, 60, 1.2) + huegel(130, 50, "#8BD85E", 21, 6) + huegel(166, 40, "#5CBB3E", 9, 7) + huegel(192, 20, "#3E9A2C", 4, 8) + viele(26, 7, (r, i) => { const x = r() * 900, y = 160 + r() * 38; return punkt(x, y, 5.5, ["#FFFFFF", "#FFD23A", "#FF8FC0", "#FF6A4A"][i % 4]) + punkt(x, y, 2.2, "#C9780C"); }),
  // Sternennacht
  B05: () => HINTEN("#0E1746,#2A2F86@.6,#5B4AB0") + viele(70, 13, (r) => punkt(r() * 900, r() * 150, 0.8 + r() * 2, "#FFFFFF", 0.4 + r() * 0.6)) + fleck(730, 56, 110, 90, "#FFF6C8", 0.6) + punkt(730, 56, 34, "#FFF3C0") + punkt(744, 48, 29, "#232A78") + huegel(166, 46, "#171C4E", 6) + huegel(190, 30, "#0B0F30", 12),
  B06: () => HINTEN("#6FC3F0,#C8EEFF@.7,#EAFAFF") + viele(9, 5, (r, i) => { const x = i * 112 - 10, h = 60 + r() * 80; return m(`M${x} 200L${zahl(x + 40)} ${zahl(200 - h)}L${zahl(x + 70)} ${zahl(200 - h * 0.7)}L${zahl(x + 112)} 200Z`, "#E8FAFF,#8ECBEE@.7,#5FA6D8", { r: "sr", licht: ["#FFFFFF", -5, 5] }); }) + m("M0 176H900V200H0Z", "#FFFFFF,#D8F0FC") + viele(46, 3, (r) => punkt(r() * 900, r() * 190, 1.5 + r() * 3, "#FFFFFF", 0.9)),
  B07: () => HINTEN("#FFB25A,#FFDD9A") + punkt(210, 70, 40, "#FFF4C8") + fleck(210, 70, 140, 100, "#FFF4C8", 0.7) + m("M560 170L660 66L760 170Z", "#E8A24E,#B4702A", { r: "r" }) + m("M720 172L790 100L860 172Z", "#DB9340,#A8641F", { r: "r" }) + huegel(150, 30, "#EBA84E", 14, 5) + huegel(182, 26, "#CF8230", 17, 6) + [[90, 176, 1], [440, 188, 1.2]].map(([x, y, k]) => v(`translate(${x} ${y}) scale(${k})`, strich("M0 0V-62M0-24H-22V-44M0-34H22V-56", 15, "#3F8A3A"))).join(""),
  // Ballonfest
  B08: () => HINTEN("#3F7BE8,#7FB4FF@.6,#BFE0FF") + wolke(260, 150, 1.3, "#FFFFFF", 0.6) + wolke(660, 60, 1, "#FFFFFF", 0.5) + ([[60, 70, 34, "#E8352B"], [150, 120, 27, "#2F8CF0"], [240, 62, 31, "#5CBF2E"], [345, 104, 36, "#FFC62A"], [452, 58, 29, "#F05CB4"], [540, 112, 33, "#E8352B"], [640, 74, 28, "#8E4BE0"], [738, 108, 36, "#2F8CF0"], [838, 62, 32, "#FFC62A"]] as const).map(([x, y, r, f]) => ballon(x, y, r, f)).join(""),
  B09: () => HINTEN("#2A0E22,#6E1A1E@.6,#C9401A") + m("M260 200L400 48L436 62L470 44L640 200Z", "#4A2430,#2A141E") + m("M392 56L440 74L480 52L462 96L470 150L440 116L424 170L412 106Z", "#FFE27A,#FF8A1E@.5,#E0361A") + fleck(438, 40, 170, 90, "#FF9A2E", 0.75) + viele(40, 19, (r) => punkt(280 + r() * 330, r() * 130, 1.2 + r() * 3, r() > 0.5 ? "#FFD23A" : "#FF7A2A", 0.9)) + huegel(182, 34, "#3A1620", 7) + huegel(202, 24, "#210B14", 15),
  B10: () => HINTEN("#1B9CC8,#0E5E9C@.5,#0A2F66") + `<path d="M120 0L60 200H190L210 0ZM420 0L400 200H520L500 0ZM700 0L740 200H840L770 0Z" fill="#fff" opacity=".1"/>` + viele(30, 23, (r) => { const x = r() * 900, y = r() * 190, q = 3 + r() * 9; return `<circle cx="${zahl(x)}" cy="${zahl(y)}" r="${zahl(q)}" fill="none" stroke="#BFF2FF" stroke-width="2.500" opacity=".7"/>`; }) + viele(11, 31, (r, i) => { const x = i * 88 + r() * 30, h = 50 + r() * 60; return strich(`M${zahl(x)} 205q-14-${zahl(h * 0.4)} 2-${zahl(h * 0.6)}t2-${zahl(h * 0.4)}`, 9, ["#2FB88A", "#F0628A", "#1E8F78"][i % 3]); }) + ([[300, 84, "#FFB43A"], [610, 60, "#FF7A6A"], [720, 130, "#FFD84A"]] as const).map(([x, y, f]) => m(`M${x - 28} ${y}Q${x} ${y - 24} ${x + 24} ${y}Q${x} ${y + 24} ${x - 28} ${y}ZM${x + 18} ${y}l22-16v32Z`, f) + punkt(x - 14, y - 4, 3.5, "#20130A")).join(""),
  // Weltraum
  B11: () => HINTEN("#120A38,#3A1470@.5,#7A1E8E") + fleck(300, 120, 300, 110, "#C24BE0", 0.55) + fleck(660, 60, 240, 100, "#3AA6F0", 0.45) + viele(80, 41, (r) => punkt(r() * 900, r() * 200, 0.7 + r() * 2.2, "#FFFFFF", 0.4 + r() * 0.6)) + m(kurve([[690, 20], [748, 44], [772, 100], [748, 156], [690, 180], [632, 156], [608, 100], [632, 44]]), "#FFC46A,#E0762E@.6,#8A2E3E", { r: "sr", innen: strich("M600 70Q690 96 780 62M600 116Q690 142 780 108", 14, "#FFDF9A", 0.45) }) + strich("M566 134Q690 158 826 70", 13, "#FFE6B0", 0.9) + punkt(160, 60, 26, "#7FD6F2") + punkt(152, 54, 8, "#4FA8CC") + `<path d="${sternform(420, 60, 15) + sternform(486, 150, 10)}" fill="#FFF3A0"/>`,
  B12: () => HINTEN("#FFD24A,#F2A01E@.5,#B9640E") + `<path d="${Array.from({ length: 14 }, (_, i) => { const a = Math.PI + (i / 14) * Math.PI, q = (w: number) => `${zahl(450 + Math.cos(w) * 700)} ${zahl(210 + Math.sin(w) * 700)}`; return `M450 210L${q(a)}L${q(a + 0.11)}Z`; }).join("")}" fill="#FFF6B8" opacity=".45"/>` + viele(70, 37, (r, i) => { const x = r() * 900, tief = Math.abs(x - 450) / 450; return muenze(x, 196 - (1 - tief) * 54 * r() - (i % 5) * 4, 15 + r() * 7); }) + `<g fill="#FFFFFF">${[[130, 50], [330, 34], [620, 58], [800, 40]].map(([x, y]) => `<path d="M${x} ${y - 18}Q${x + 3} ${y - 3} ${x + 18} ${y}Q${x + 3} ${y + 3} ${x} ${y + 18}Q${x - 3} ${y + 3} ${x - 18} ${y}Q${x - 3} ${y - 3} ${x} ${y - 18}Z"/>`).join("")}</g>`,
};
export const bannerBild = (id: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 200" preserveAspectRatio="xMidYMid slice"><g stroke-linecap="round" stroke-linejoin="round">${(BANNER[id] ?? BANNER.B01)()}</g></svg>`;
export const banner = (id: string): string => bildAdresse("banner:" + id, () => bannerBild(id));
