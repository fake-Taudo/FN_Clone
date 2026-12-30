// Zeichnungen für das Affenwissen und den Kräfte-Laden: violettes Buch mit Goldmaske, Kieselscheiben mit Metallrand, Hintergründe,
// Holzbanner mit Affenmasken, Podeste, der alte weise Affe und die Sechsecke des Ladens.
import { KONTUR, KONTUR_KALT, bild, dunkler, funkel, glanz, heller, kreis, mische, platte, teil } from "./stil";
import { FELL, GOLD, faust, g, kopf, strich } from "./figuren/bau";
import { affenbild } from "./affen";
import { symbolInhalt } from "./symbole";

const VIOLETT = "#7A3FC4";

/** Goldene Affenmaske auf einem Kreuz (Buchdeckel), um 0/0, etwa 80 hoch. */
const maske = (f = GOLD): string => teil("M-7-44Q0-50 7-44L9-28H-9ZM-9 22H9L7 44Q0 50-7 44ZM-42-5Q-46 2-40 8L-22 9V-8ZM42-5Q46 2 40 8L22 9V-8Z", f, { s: 3, h: 2.5, k: 4, kontur: "#8A5206" })
  + teil("M0-30C18-30 27-19 26-3C26 12 17 26 0 26C-17 26-26 12-26-3C-27-19-18-30 0-30Z", f, { s: 5, h: 4, k: 4, kontur: "#8A5206" })
  + `<path d="M-20-6C-20-15-5-15-4-6C-4 2-18 3-20-6ZM20-6C20-15 5-15 4-6C4 2 18 3 20-6Z" fill="#FFF6D0" stroke="#8A5206" stroke-width="3"/><path d="M-11 11Q0 7 11 11Q12 19 0 19Q-12 19-11 11Z" fill="#8A5206"/><path d="M-6 11V18M0 10V19M6 11V18" stroke="#FFE27A" stroke-width="2.400"/>`;

/** Violettes Buch, schräg gestellt; 200 × 200 um 100/100. */
export const buchInhalt = (): string => g("translate(100 100) rotate(-9)", teil("M-58 66L44 84Q74 70 80 52L68 40L-60 40Z", "#5A2A9E", { s: 6, h: 0, k: 6 }) + teil("M-52 62L42 78Q66 66 72 52L62-60L46-70L-54 44Z", "#FFF1D2", { s: 0, h: 0, k: 5, innen: strich("M-48 56L43 71Q62 62 72 46M-48 50L43 64Q60 56 70 38M58-60L68 44M66-50L74 40", 2.5, "#D9BC8C") })
  + teil("M-58-62Q-60-72-49-73L40-80Q50-80 51-71L57 50Q57 60 47 61L-50 62Q-60 62-61 52Z", VIOLETT, { s: 8, h: 6, k: 6, innen: `<path d="M-46-80L-48 70" stroke="${dunkler(VIOLETT, 0.45)}" stroke-width="6"/><path d="M-62-46L-44-47V-34L-62-33ZM-62 26H-45V40H-62Z" fill="${GOLD}" stroke="#8A5206" stroke-width="3"/><path d="M-30-70L38-75L46 54" fill="none" stroke="#fff" stroke-width="4" opacity=".25"/>` })
  + g("translate(3-8) rotate(-3) scale(1.04)", maske()));
export const buchbild = (): string => bild("22 10 164 176", buchInhalt());

/** Knopf „WISSEN“: das Buch in einem goldenen Ring, links ein grüner Edelstein. */
export const wissensknopf = (): string => {
  const RING = kreis(100, 100, 92), INNEN = kreis(100, 100, 74);
  return bild("-14 -14 218 216", `<path d="${RING}" fill="#1D0E05" opacity=".28" transform="translate(0 9)"/>` + teil(RING, "#E2A02C", { s: 9, h: 6, k: 6, hell: "#FFE27A", innen: `<circle cx="100" cy="100" r="84" fill="none" stroke="#FFE27A" stroke-width="4" opacity=".7"/>` })
    + teil(INNEN, "#3BA9F0", { s: 10, h: 0, k: 5, dunkel: "#1C6FC0", innen: `<ellipse cx="100" cy="56" rx="60" ry="30" fill="#fff" opacity=".25"/>` })
    + g("translate(103 96) scale(.98) translate(-100 -100)", buchInhalt())
    + teil("M8 78L32 102L8 126L-16 102Z", "#E2A02C", { s: 4, h: 3, k: 5 }) + teil("M8 88L22 102L8 116L-6 102Z", "#5BD12E", { s: 4, h: 3, k: 3.5 }) + glanz(12, 97, 4, 2.5, -40, 0.9));
};

// ---------- Kieselscheiben ----------

/** Leicht unrunder Kiesel mit sieben weichen Ecken; je Nummer etwas anders gedreht. */
function kiesel(r: number, dreh: number): string {
  const n = 7, p = Array.from({ length: n }, (_, i) => { const a = dreh + (i / n) * Math.PI * 2, q = r * (i % 2 ? 1.02 : 0.965); return [60 + Math.cos(a) * q, 60 + Math.sin(a) * q]; });
  const mitte = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], z = (q: number[]) => q.map((v) => v.toFixed(1)).join(" ");
  const start = mitte(p[n - 1], p[0]);
  // Zwischen den Ecken leicht nach außen gewölbt, sonst wirkt es wie ein Siebeneck
  return `M${z(start)}` + p.map((q, i) => { const m = mitte(q, p[(i + 1) % n]); return `Q${z([60 + (q[0] - 60) * 1.035, 60 + (q[1] - 60) * 1.035])} ${z(m)}`; }).join("") + "Z";
}
/** Zweifarb-Filter: Die bunten Symbole werden zu leuchtenden Zeichnungen in der Farbe des Zweigs. */
function zweifarb(id: string, dunkel: string, mitte: string, hell: string): string {
  const t = [dunkel, mitte, hell].map((f) => [1, 3, 5].map((i) => (parseInt(f.slice(i, i + 2), 16) / 255).toFixed(3)));
  return `<filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix values=".34 .56 .10 0 -.04 .34 .56 .10 0 -.04 .34 .56 .10 0 -.04 0 0 0 1 0"/><feComponentTransfer>${["R", "G", "B"].map((c, i) => `<feFunc${c} type="table" tableValues="${t.map((x) => x[i]).join(" ")}"/>`).join("")}</feComponentTransfer></filter>`;
}
const strahlen = (o: number, farbe = "#fff"): string => `<g fill="${farbe}" opacity="${o}">` + Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2 + 0.2, b = a + 0.3, q = (w: number) => `${(60 + Math.cos(w) * 80).toFixed(1)} ${(60 + Math.sin(w) * 80).toFixed(1)}`; return `<path d="M60 60L${q(a)}L${q(b)}Z"/>`; }).join("") + "</g>";

const MARKE: Record<string, string> = {
  geld: `<circle r="13" fill="none" stroke="currentColor" stroke-width="4"/><path d="M5-5.500Q0-9-4-6Q-7-2 0 0Q7 2 4 6Q0 9-5 5.500M0-10V10" fill="none" stroke="currentColor" stroke-width="3.500"/>`,
  uhr: `<circle r="13" fill="none" stroke="currentColor" stroke-width="4"/><path d="M0-7V1L5 5" fill="none" stroke="currentColor" stroke-width="3.500"/>`,
  plus: `<path d="M0-13L11 0H4V12H-4V0H-11Z" fill="currentColor"/>`,
  xp: `<path d="M0-14L4-4.500L14-4L6.500 2.500L9 13L0 7L-9 13L-6.500 2.500L-14-4L-4-4.500Z" fill="currentColor"/>`,
};
export type WissenArt = "frei" | "aus" | "kaufbar" | "zu";
/** Wissen auf seiner Scheibe (120 × 120): leuchtet in der Zweigfarbe, grau mit goldenem Schein = kaufbar, dunkelgrau = noch gesperrt. */
export function wissenScheibe(icon: string, art: WissenArt, farbe: string, marke = "", nr = 0): string {
  const d = kiesel(50, nr * 0.61), i = kiesel(43.5, nr * 0.61), an = art === "frei";
  const [tief, mitte, licht] = an ? [mische(farbe, "#020A16", 0.9), farbe, "#FFFFFF"] : art === "zu" ? ["#1D2125", "#6A7176", "#B4BABD"] : art === "aus" ? [mische(farbe, "#15181C", 0.9), mische(farbe, "#666D73", 0.72), mische(farbe, "#E6E9EA", 0.85)] : ["#17191B", "#868C90", "#EFEFEA"];
  const grund = an ? [mische(farbe, "#FFFFFF", 0.12), mische(farbe, "#041226", 0.42), mische(farbe, "#020916", 0.8)] : art === "zu" ? ["#5B6266", "#3A3F43", "#24282B"] : ["#7D8488", "#4A4F53", "#292D30"];
  return bild("-12 -12 144 144", (art === "kaufbar" ? `<radialGradient id="s"><stop offset=".72" stop-color="#FFE9A8"/><stop offset=".8" stop-color="#FFB53E" stop-opacity=".85"/><stop offset="1" stop-color="#FF9A1F" stop-opacity="0"/></radialGradient><circle cx="60" cy="60" r="72" fill="url(#s)"/>` : `<path d="${d}" fill="#0C0416" opacity=".4" transform="translate(0 5)"/>`)
    + `<linearGradient id="m" x1="0" y1="0" x2=".5" y2="1"><stop stop-color="${art === "kaufbar" ? "#FFFFFF" : "#DCE6EE"}"/><stop offset=".5" stop-color="${art === "kaufbar" ? "#F3E9CE" : "#8FA3B2"}"/><stop offset="1" stop-color="${art === "kaufbar" ? "#D9BE84" : "#64788A"}"/></linearGradient><path d="${d}" fill="url(#m)" stroke="${an ? "#23384C" : "#1C2126"}" stroke-width="2.500"/>`
    + `<radialGradient id="b" cx=".5" cy=".46" r=".62"><stop stop-color="${grund[0]}"/><stop offset=".62" stop-color="${grund[1]}"/><stop offset="1" stop-color="${grund[2]}"/></radialGradient><clipPath id="c"><path d="${i}"/></clipPath><path d="${i}" fill="url(#b)" stroke="${an ? mische(farbe, "#04101E", 0.72) : "#16191B"}" stroke-width="3"/><g clip-path="url(#c)">${strahlen(an ? 0.28 : 0.09, licht)}`
    + `${zweifarb("f", tief, mitte, licht)}<g filter="url(#f)"><g transform="translate(60 ${marke ? 65 : 60}) scale(${marke ? 0.6 : 0.68}) translate(-50 -50)">${symbolInhalt(icon)}</g></g></g>`
    + (marke ? `<g transform="translate(60 27)" color="${licht}"><circle r="17" fill="${an ? mische(farbe, "#04101E", 0.72) : "#24282B"}" opacity=".85"/>${MARKE[marke] ?? ""}</g>` : "")
    + `<path d="M24 34Q38 16 62 15" fill="none" stroke="#fff" stroke-width="3.500" opacity="${an ? 0.6 : 0.25}"/>`);
}

// ---------- Hintergründe ----------

const zacken = (x: number, y: number, k: number, r: number) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${k})" d="M-46-30L-14-34L-26-12L8-16L-6 8L30 4L10 34" fill="none" stroke-width="11"/>`;
const wurfstern = (x: number, y: number, k: number, r: number) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${k})" d="M0-40Q6-9 14-14Q9-6 40 0Q9 6 14 14Q6 9 0 40Q-6 9-14 14Q-9 6-40 0Q-9-6-14-14Q-6-9 0-40ZM0-7A7 7 0 1 0 .1-7Z" fill-rule="evenodd"/>`;
const dartform = (x: number, y: number, k: number, r: number) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${k})" d="M-52 0L-20-11C4-18 26-12 34-3L56-16L50 0L56 16L34 3C26 12 4 18-20 11Z"/>`;
const ballon = (x: number, y: number, k: number, r: number) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${k})" d="M0-36C24-36 32-14 28 4C24 22 8 32 4 36L9 45H-9L-4 36C-8 32-24 22-28 4C-32-14-24-36 0-36Z"/>`;
/** Violetter Grund mit hellem Sechseck in der Mitte und dunklen Formen am Rand (1500 × 694). */
export const wissensgrund = (): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 694" preserveAspectRatio="xMidYMid slice"><radialGradient id="g" cx=".5" cy=".34" r=".72"><stop stop-color="#C79BD0"/><stop offset=".3" stop-color="#A45AB4"/><stop offset=".62" stop-color="#6C1F80"/><stop offset="1" stop-color="#31093F"/></radialGradient><rect width="1500" height="694" fill="url(#g)"/>
<path d="M420-60H1090L1330 390L1130 770H380L215 390Z" fill="#E9B9F0" opacity=".13"/><path d="M560-60H940L1090 300L960 640H560L430 300Z" fill="#fff" opacity=".1"/>
<g fill="#25052F" stroke="#25052F" stroke-width="0" stroke-linejoin="round" opacity=".34">${wurfstern(125, 312, 1.1, 10)}${wurfstern(54, 392, 0.95, 40)}${dartform(180, 500, 0.85, 40)}${ballon(62, 160, 1, 12)}${dartform(212, 40, 0.8, -50)}${wurfstern(1412, 392, 1.1, 18)}${dartform(1370, 208, 0.9, 30)}${ballon(1290, 60, 0.9, -14)}${wurfstern(1478, 300, 0.8, 0)}${ballon(1430, 560, 1.1, 20)}${dartform(330, 640, 0.8, -20)}${ballon(420, 90, 0.7, 8)}${dartform(1210, 640, 0.9, 200)}</g>
<g stroke="#25052F" stroke-linecap="round" stroke-linejoin="round" opacity=".32">${zacken(185, 165, 1.1, -10)}${zacken(1350, 540, 1.2, 8)}${zacken(60, 600, 1, 20)}${zacken(1180, 160, 0.8, 0)}</g><g fill="#fff" opacity=".05">${ballon(640, 560, 1.2, 10)}${dartform(880, 470, 1, 30)}${wurfstern(540, 330, 1, 20)}${ballon(980, 200, 0.9, -12)}${dartform(700, 160, 0.9, -30)}</g></svg>`;

const BLITZ = "M10-34L-20 6H-3L-12 34L20-8H3Z";
/** Tiefblauer Grund mit Blitzmuster und Licht in der Mitte (Kräfte-Laden). */
export const kraftgrund = (): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 694" preserveAspectRatio="xMidYMid slice"><radialGradient id="g" cx=".5" cy=".5" r=".72"><stop stop-color="#0E79E8"/><stop offset=".45" stop-color="#08489C"/><stop offset="1" stop-color="#03173C"/></radialGradient><rect width="1500" height="694" fill="url(#g)"/><g fill="#02102E" opacity=".26">${Array.from({ length: 98 }, (_, i) => { const r = Math.floor(i / 14), c = i % 14; return `<path transform="translate(${40 + c * 110 + (r % 2) * 55} ${50 + r * 100}) rotate(${(i * 37) % 24 - 6}) scale(${0.72 + ((i * 7) % 5) * 0.09})" d="${BLITZ}"/>`; }).join("")}</g></svg>`;

/** Graue Metallecke oben links (rechts gespiegelt) mit Schrauben. */
export const metallecke = (): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 330 170"><path d="M236-6H352L330 58Q300 78 268 60Z" fill="#3C3554" stroke="#2A2440" stroke-width="6" opacity=".9"/><path d="M-6-6H252L232 24L128 158Q112 168 96 158L4 138L-6 130Z" fill="#8791A8" stroke="#3E465C" stroke-width="7"/><path d="M-6-6H238L220 14L118 144Q108 151 96 146L12 126" fill="none" stroke="#B4BED1" stroke-width="7"/><path d="M-6-6H200L96 112L-6 92Z" fill="#737D95" opacity=".5"/>${wurfstern(48, 88, 0.55, 0).replace("<path", '<path fill="#C8D0DF"')}<g fill="none" stroke="#535C74" stroke-width="4"><circle cx="196" cy="18" r="9"/><path d="M190 24L202 12"/></g></svg>`;

/** Holzgeschnitzte Affenmaske neben dem Titel (100 × 90). */
export const holzmaske = (): string => bild("-6 -6 112 100", teil("M8 30Q-2 32 0 46Q2 58 12 56ZM92 30Q102 32 100 46Q98 58 88 56Z", "#A8763C", { s: 4, h: 3, k: 5 }) + teil("M16 8L30 3L50 7L70 3L84 8L90 30L88 56L78 78L50 86L22 78L12 56L10 30Z", "#C08A48", { s: 7, h: 5, k: 6, innen: `<path d="M14 20L50 26L86 20M50 6V26" stroke="#8A5A2A" stroke-width="4" fill="none"/>` })
  + `<path d="M22 28L46 32V50L30 54L20 46ZM78 28L54 32V50L70 54L80 46Z" fill="#6A3F18" stroke="${KONTUR}" stroke-width="4" stroke-linejoin="round"/><path d="M27 33L43 36V46L31 49ZM73 33L57 36V46L69 49Z" fill="#F0D09A"/><circle cx="37" cy="42" r="4.500" fill="${KONTUR}"/><circle cx="63" cy="42" r="4.500" fill="${KONTUR}"/><path d="M32 62L68 62L62 76H38Z" fill="#F0D09A" stroke="${KONTUR}" stroke-width="4"/><path d="M41 62V76M50 62V76M59 62V76M34 69H66" stroke="${KONTUR}" stroke-width="3"/>`);

// ---------- Bildnisse ----------

const fenster = (): string => teil(kreis(0, 0, 100, 96), "#9FB4C4", { s: 8, h: 6, k: 5, kontur: "#3B5668", innen: `<circle r="90" fill="none" stroke="#E3EEF5" stroke-width="4" opacity=".6"/>` }) + `<ellipse rx="83" ry="80" fill="#1A8FD6" stroke="#3B5668" stroke-width="4"/><ellipse cy="26" rx="78" ry="52" fill="#4FD0FF" opacity=".55"/>`;
/** Unten ist der Kopf vom Fensterrand abgeschnitten, oben ragt er heraus. */
const schnitt = (s: string): string => `<clipPath id="ps"><path d="M-170-190H170V20H100C100 62 58 84 0 84C-58 84-100 62-100 20H-170Z"/></clipPath><g clip-path="url(#ps)">${s}</g>`;
/** Brille, weißer Bart und Haarkranz: der alte weise Affe. */
export const alterAffe = (): string => {
  const weiss = "#F2EEE6", haar = teil("M-84-30C-112-34-114-2-92 6C-108 22-88 42-74 34C-86-2-78-40-48-62C-66-72-88-56-84-30ZM84-30C112-34 114-2 92 6C108 22 88 42 74 34C86-2 78-40 48-62C66-72 88-56 84-30Z", weiss, { s: 6, h: 3, k: 5 }) + teil("M-34-76C-30-100-8-104 0-92C10-104 32-98 32-76C14-84-14-84-34-76Z", weiss, { s: 4, h: 3, k: 5 });
  const bart = teil("M-60 26C-78 60-52 74-50 88C-40 118-14 112 4 128C18 112 48 114 56 86C60 72 82 58 66 26C44 44 30 36 6 40C-18 36-38 44-60 26Z", weiss, { s: 8, h: 5, k: 5.5, innen: strich("M-34 60Q-30 84-14 98M8 66V110M44 62Q42 84 28 98", 4, "#CFC8BC") });
  const brille = teil(kreis(-32, 2, 27), "#DDF3FF", { s: 0, h: 0, k: 9, kontur: "#22242C" }) + teil(kreis(36, 2, 27), "#DDF3FF", { s: 0, h: 0, k: 9, kontur: "#22242C" }) + strich("M-6 0Q2-6 10 0M-60-6L-86-12M64-6L88-12", 8, "#22242C") + `<circle cx="-26" cy="8" r="10" fill="${KONTUR}"/><circle cx="40" cy="8" r="10" fill="${KONTUR}"/><circle cx="-23" cy="4" r="3.500" fill="#fff"/><circle cx="43" cy="4" r="3.500" fill="#fff"/>` + strich("M-50-34Q-34-46-16-36M20-36Q38-46 56-34", 9, weiss);
  const buch = teil("M-66 0Q-34-16 0 0Q34-16 66 0V52Q34 36 0 52Q-34 36-66 52Z", VIOLETT, { s: 6, h: 4, k: 5.5, innen: strich("M0 0V52", 5, dunkler(VIOLETT, 0.5)) }) + strich("M-58 2Q-32-10-3 4M58 2Q32-10 3 4", 5, "#FFF1D2") + g("translate(30 26) scale(.3)", maske());
  return bild("-130 -126 260 262", teil(kreis(0, 4, 122), "#E2A02C", { s: 9, h: 7, k: 6, hell: "#FFE27A" }) + `<circle cy="4" r="106" fill="#1A6FB0" stroke="${KONTUR}" stroke-width="5"/><clipPath id="aa"><path d="M-140-140H140V40H106A106 106 0 0 1-106 40H-140Z"/></clipPath><g clip-path="url(#aa)">${g("translate(0-6) scale(.92)", kopf({ fell: "#7A4A2A", augen: brille, braue: null, mund: false, schopf: false, vorn: haar + bart, dreh: 0 }))}${g("translate(4 84) scale(.9)", buch)}</g>`);
};

const stern = (n: number, aussen: number, innen: number): string => Array.from({ length: n * 2 }, (_, i) => { const a = (i / n) * Math.PI - 0.2, r = i % 2 ? innen : aussen; return `${i ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join("") + "Z";
/** Bildnis eines Zweigs: Affe in einem runden blauen Fenster; bei den Kräften ein maskierter Held auf einem Zackenstern. */
export function zweigbild(id: string): string {
  const affe: Record<string, string> = { primaer: "T01", militaer: "T19", zauber: "T14", hilfe: "T05", helden: "H01" };
  const box = "-150 -172 300 270";
  if (id !== "kraefte") return bild(box, fenster() + schnitt(affenbild(affe[id] ?? "T01").replace("<svg ", `<svg x="-152" y="-158" width="320" height="327" `)));
  const held = (blau: string) => kopf({ miene: "zaehne", haube: teil("M-6-92C56-98 100-54 100 0C100 46 66 82 4 84C-60 84-98 52-98 2C-98-50-62-88-6-92Z", blau, { s: 9, h: 6, k: 6 }), braue: null });
  return bild(box, fenster() + `<path d="${stern(13, 146, 92)}" fill="#FFC928" stroke="${KONTUR}" stroke-width="5"/><path d="${stern(13, 116, 74)}" fill="#FFF0A0"/>` + g("translate(-92 44) scale(.42)", held("#1F6FE0")) + g("translate(94 44) scale(.42)", held("#1F6FE0")) + schnitt(g("translate(4 -6) scale(.88)", held("#2A86F0"))) + g("translate(-84-92) scale(1.9) rotate(-24)", faust(0, 0)));
}

/** Buch mit zwei grünen Kreispfeilen: alles zurücksetzen. */
export const ruecksetzbild = (): string => {
  const pfeil = teil("M-78 14C-84-40-44-82 4-80L2-104L50-68L6-34L5-54C-26-56-54-32-50 10Z", "#3FC63A", { s: 7, h: 5, k: 6 });
  return bild("-126 -126 252 252", teil(kreis(0, 0, 118), "#E2A02C", { s: 9, h: 7, k: 6, hell: "#FFE27A" }) + `<circle r="102" fill="#2F97EA" stroke="${KONTUR}" stroke-width="5"/>` + g("scale(.86) translate(-100 -100)", buchInhalt()) + g("translate(-14-4)", pfeil) + g("translate(14 4) rotate(180)", pfeil));
};

// ---------- Kräfte-Laden ----------

const SECHSECK = "M60 5Q66 5 72 8L108 29Q114 33 114 40V90Q114 97 108 101L72 122Q60 128 48 122L12 101Q6 97 6 90V40Q6 33 12 29L48 8Q54 5 60 5Z";
/** Sechseck-Kachel: gelb = im Lager, blau = noch keine. */
export const sechseck = (da: boolean): string => bild("0 0 120 130", teil(SECHSECK, da ? "#FFC21F" : "#17335E", { s: 6, h: 5, k: 4, kontur: da ? "#A86404" : "#0B1B36", hell: da ? "#FFE98A" : "#3B6AA8" })
  + g("translate(60 65) scale(.84) translate(-60 -65)", `<path d="${SECHSECK}" fill="${da ? "#FFD84A" : "#0F5FB4"}" stroke="${da ? "#E89A0A" : "#0B2B58"}" stroke-width="3"/>`) + `<path d="M60 22L88 38V74L60 40L32 74V38Z" fill="${da ? "#FFF08A" : "#3BA6F0"}" opacity=".7"/>`);
/** Leuchtender Strahlenkranz hinter der großen Kraft. */
export const kraftstrahlen = (): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-200 -200 400 400"><radialGradient id="r"><stop stop-color="#FFF3B0"/><stop offset=".35" stop-color="#FFC23A" stop-opacity=".9"/><stop offset=".72" stop-color="#F08A18" stop-opacity=".55"/><stop offset="1" stop-color="#E07010" stop-opacity="0"/></radialGradient><circle r="200" fill="url(#r)"/><g fill="#5A2A06" opacity=".32">${Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * Math.PI * 2, b = a + 0.3, q = (w: number) => `${(Math.cos(w) * 175).toFixed(1)} ${(Math.sin(w) * 175).toFixed(1)}`; return `<path d="M0 0L${q(a)}L${q(b)}Z"/>`; }).join("")}</g></svg>`;

/** Rundes Blitzzeichen (Fähigkeit) und gelber Kräfte-Knopf in der Partie. */
export const kraftknopf = (): string => bild("0 0 100 100", teil(platte(6, 6, 88, 88, 22), "#FFC21F", { s: 8, h: 6, k: 6, hell: "#FFEE9A", dunkel: "#E88A0A" }) + teil("M58 14L22 54H44L36 86L78 42H55Z", "#FFFFFF", { s: 5, h: 0, k: 5.5, dunkel: "#FFE2A0" }));
export { VIOLETT as BUCHFARBE, KONTUR_KALT, FELL, funkel, heller };
