// Hintergrund des Homescreens: Wolken, Ruinenstadt, blauer Dunst mit Silhouetten, dunkler Dschungel. Reine Flächen ohne Kontur,
// je weiter weg, desto blauer und heller.
import { bild, busch, eck, ei, faecher, farbe, fensterblatt, finger, fleck, kurve, m, oval, strich, v, wuerfel, z } from "./mal";

/** Wolkenbank aus flachen Schleiern. 700 × 170. */
export function wolken(n: number): string {
  const bank = n ? "20,112 90,92 170,84 240,62 330,54 420,70 510,76 590,96 680,104 600,120 470,118 380,132 260,124 150,130 70,124" : "30,96 120,84 180,60 270,48 350,30 440,40 500,64 590,74 670,92 590,108 500,104 420,122 300,116 190,124 100,112";
  return bild("0 0 700 170", m(kurve(bank), "#FFFFFF,#FFFFFF@.45,#E3F6FE") + m(kurve(n ? "60,146 150,136 260,140 330,150 230,158 120,156" : "360,148 450,138 560,142 640,152 540,160 430,158"), "#FFFFFF/.9,#E3F6FE/.8"));
}

/** Leuchtend blaue Hügel, Hochhausruinen, Riesenaffe mit weißen Augen und Schüssel. */
export function stadt(): string {
  const w = wuerfel(9);
  const haus = (p: string, seite: string, f: string, fx: number, fy: number, sp: number, r: number, dreh: number) => {
    let fenster = "";
    for (let i = 0; i < r; i++) for (let k = 0; k < sp; k++) if (w() > 0.16) fenster += `<path d="M${fx + k * 14} ${fy + i * 17}h8.500v10h-8.500z"/>`;
    return `<path d="${eck(seite)}" fill="#6C9FCB"/>` + m(eck(p), f) + `<g fill="#5E95BC" opacity=".75" transform="rotate(${dreh} ${fx} ${fy})">${fenster}</g>`;
  };
  return bild("860 60 520 260", m("M860 330V240C920 214 980 210 1040 214C1090 180 1150 196 1186 236C1230 186 1310 176 1390 196V330Z", "#7DE0FB,#66D2F2")
    + m("M1080 330C1120 250 1220 244 1270 262C1320 268 1350 270 1390 262V330Z", "#7CC3DA,#6FB9CD")
    // Schiefer Turm mit Antenne
    + strich("M934 112L950 156", 5, "#6C9FCB") + `<circle cx="933" cy="108" r="6.500" fill="#6C9FCB"/>`
    + haus("936,150 990,142 1012,270 950,280", "936,150 914,170 930,280 950,280", "#84BAD8,#7AB4CF", 944, 160, 3, 7, -8)
    // Der Riese
    + m("M1016 210C1022 192 1034 182 1036 176H1058C1062 186 1072 194 1080 212C1096 220 1104 240 1108 290H996C996 246 1002 220 1016 210Z", "#86C6DA,#73BBCF")
    + m("M1042 116C1068 116 1084 132 1084 152C1084 162 1080 170 1074 176C1078 184 1070 188 1062 184C1048 190 1032 190 1020 184C1012 188 1004 184 1010 174C1002 168 1000 160 1000 150C1002 130 1018 116 1042 116Z", "#7FBBD6,#7BC0D6")
    + `<path d="M1006 146C1020 134 1064 134 1078 146L1074 170C1050 176 1030 176 1010 170Z" fill="#72B4CE"/>` + oval(1025, 166, 7, 9.500, "#FFFFFF") + oval(1049, 165, 8.500, 9.500, "#FFFFFF") + oval(1026, 169, 5, 6, "#EEF0FF") + oval(1050, 168, 6, 6, "#EEF0FF")
    + haus("1062,216 1108,226 1112,290 1058,290", "1046,232 1062,216 1062,290 1046,290", "#7DB6D3,#74B2CA", 1068, 232, 3, 4, 6)
    + haus("1002,236 1040,240 1042,296 998,296", "990,246 1002,236 1002,296 990,296", "#82BDD6,#74B4CA", 1007, 248, 2, 3, 3)
    + haus("1108,250 1130,254 1132,296 1106,296", "1100,256 1108,250 1108,296 1100,296", "#78B8D2,#70B4C8", 1112, 262, 1, 2, 3)
    // Schüssel auf Stelzen
    + strich("M1160 214L1146 276M1168 214L1184 276M1150 246L1178 250M1152 262L1182 236M1164 210V262", 5, "#6FAFD6") + v("rotate(-24 1160 200)", m(ei(1160, 200, 34, 26, 0), "#5C93C6,#7DB3DC", { r: "sr" }) + oval(1158, 198, 27, 19, "#4C82B6") + oval(1162, 203, 20, 13, "#6FA6D2", 0.6) + strich("M1158 198L1134 180", 4, "#7DB3DC") + `<circle cx="1133" cy="179" r="5" fill="#7DB3DC"/>`)
    + m("M860 330V282C900 270 940 276 980 282C1030 290 1090 280 1140 284C1220 288 1300 280 1390 288V330Z", "#6FBACB/0,#6FBACB@.4,#66AEBE"));
}

/** Lampe aus einem Totenkopf auf gebogenem Stab. */
const schaedel = (x: number, y: number, k: number, f: string, loch: string) => v(`translate(${x} ${y}) scale(${k})`, `<path d="M-30-14C-32-38 32-38 30-12C30 2 24 10 20 14L16 34H-16L-20 14C-26 8-30 0-30-14ZM-4-46H8L6-24H-2Z" fill="${f}"/><path d="M-22-10C-22-20-6-20-6-9C-6 3-21 3-22-10ZM6-9C6-20 22-20 22-10C21 3 6 3 6-9Z" fill="${loch}"/>`
  + `<path d="M-6 32C-8 60 -10 90 6 150H-10C-22 96-20 60-18 32ZM8 32C10 46 26 40 34 56C36 64 26 66 26 76" fill="none" stroke="${f}" stroke-width="7"/>`);
/** Entfernte Palme als Schattenriss. */
const fernpalme = (x: number, y: number, h: number, neig: number, f: string) => strich(`M${x} ${y}Q${x + neig * 0.2} ${y - h * 0.6} ${x + neig} ${y - h}`, h * 0.07, f)
  + `<path d="${[-172, -140, -100, -62, -28, 8].map((a) => { const b = (a * Math.PI) / 180, l = h * 0.42, ex = x + neig + Math.cos(b) * l, ey = y - h + Math.sin(b) * l * 0.7 + l * 0.34; return `M${z(x + neig)} ${z(y - h)}Q${z(x + neig + Math.cos(b) * l * 0.6)} ${z(y - h + Math.sin(b) * l * 0.9 - l * 0.12)} ${z(ex)} ${z(ey)}Q${z(x + neig + Math.cos(b) * l * 0.5)} ${z(y - h + Math.sin(b) * l * 0.4 + l * 0.12)} ${z(x + neig)} ${z(y - h)}Z`; }).join("")}" fill="${f}"/>`;

/** Heller Dunst links und rechts, davor Umrisse: Büsche, Schädellampen, Totempfahl. */
export function dunst(): string {
  const hell = "#69AEC0", mitte = "#5796A8", tief = "#44808F";
  const berg = m("M-900-900H-60C260-560 480-160 640 20C700 84 760 140 830 240L880 330H-900Z", "#4F9BB4,#5FA9BE@.5,#74C0D4@.86,#79C6D8", { r: "u" })
    + m("M3100-900H2280C1960-520 1720-120 1560-40C1470 10 1420 90 1390 200L1360 330H3100Z", "#4F9BB4,#5FA9BE@.5,#6CB6CA@.86,#70BACC", { r: "u" });
  const strahl = (p: string) => m(eck(p), "#9AD4E2/.35,#9AD4E2/0");
  const totem = v("translate(1722 0)", `<path d="M-44 58L-52 40L-34 44L-30 22L-16 40H22L36 24L40 42L56 38L48 60C52 84 50 104 40 118C60 128 62 146 56 160L108 134L112 124C116 150 104 172 62 178C66 190 62 206 54 214C64 232 62 260 54 276L60 400H-58L-52 276C-60 256-60 232-50 214C-60 204-62 190-58 178C-92 172-114 154-116 122L-104 130L-54 156C-60 142-58 128-40 118C-50 102-50 80-44 58Z" fill="${tief}"/>`
    + `<g fill="#3A7282"><path d="M-32 66H30V74H-32ZM-26 80H-8V96H-26ZM8 80H26V96H8ZM-16 104H16V110H-16Z"/><path d="M-22 140a10 10 0 1 0 .1 0ZM22 140a10 10 0 1 0 .1 0ZM-6 158H6L0 172Z"/><path d="M-40 224H40V232H-40ZM-30 246H-8V262H-30ZM8 246H30V262H8Z"/></g><g fill="${mischblau}"><circle cx="-22" cy="150" r="4"/><circle cx="22" cy="150" r="4"/></g>`
    + strich("M-100 138L-60 164M-92 150L-60 170M100 140L62 166M94 152L64 172", 4, "#3A7282"));
  return bild("-300 -900 2800 1310", berg + strahl("420,-200 520,-200 380,240 300,240") + strahl("1660,-200 1760,-200 1640,200 1560,200") + strahl("2060,-300 2200,-300 2060,200 1960,200")
    + fernpalme(560, 330, 330, -20, mitte) + fernpalme(764, 260, 260, 16, "#78BBD0") + fernpalme(-120, 200, 520, 60, mitte) + fernpalme(2320, 240, 560, -80, mitte) + fernpalme(1940, 260, 470, 40, "#5C9FB2") + fernpalme(250, 260, 480, 40, "#5C9FB2")
    + `<path d="${busch("-900,-60 -600,10 -300,-20 -60,60 10,84 60,50 130,70 170,120 260,140 300,190 340,176 390,240 440,226 480,250 560,210 660,250", 420, 58, 21)}" fill="${tief}"/>`
    + schaedel(412, 136, 0.72, tief, hell) + schaedel(470, 146, 0.8, tief, hell)
    + `<path d="${busch("1500,300 1560,250 1620,214 1700,240 1790,196 1850,170 1900,200 1960,150 2030,100 2100,40 2300,20 2600,-20 3100,-60", 420, 58, 34)}" fill="${tief}"/>`
    + totem + schaedel(1828, 118, 0.76, "#3C7685", hell) + schaedel(1884, 116, 0.72, "#3C7685", hell)
    + m(eck("-900,250 3100,250 3100,410 -900,410"), "#4C8E98/0,#4C8E98@.6,#4E9490"));
}
const mischblau = "#7DBFD0";

/** Vasenbaum: Krone aus runden Lappen auf dickem Hals, wie eine Riesenpflanze. */
const vase = (x: number, y: number, k: number, f: string, tief: string) => v(`translate(${x} ${y}) scale(${k})`,
  `<path d="${[-150, -118, -90, -62, -30].map((a) => { const b = (a * Math.PI) / 180; return ei(Math.cos(b) * 42, -44 + Math.sin(b) * 34, 27, 14, a); }).join("")}" fill="${tief}"/>`
  + `<path d="M-44-34C-60-50-42-62-30-50C-28-66-8-64 0-48C8-64 30-64 32-50C44-62 60-50 46-34C40-18 30-6 32 10C34 30 86 36 84 76C80 120-80 120-84 76C-86 36-34 30-32 10C-30-6-38-18-44-34Z" fill="${f}"/>`
  + `<path d="M-32 10C-20 18 20 18 32 10C32 24 40 30 48 36C20 46-20 46-48 36C-40 30-32 24-32 10Z" fill="${tief}" opacity=".4"/>`);

/** Dunkler Dschungel gleich hinter dem Dorf. */
export function dschungel(): string {
  const dunkelt = "#33705D,#28594B@.35,#1D4A3F", [def, fl] = farbe(dunkelt), [def2, fl2] = farbe("#3C7F6B,#2C6353@.45,#235247");
  const gruen = (x: number, y: number, r: number, a: number, f: string) => `<path d="${finger(x, y, r, a, 5, 30)}" fill="${f}"/>`;
  const nadel = (x: number, y: number, l: number, f: string) => faecher(x, y, l, f, 11, -170, -10);
  return bild("-300 -60 2800 540", def + def2
    // Mitte: heller Streifen hinter dem Brunnen
    + m("M860 420V286C940 300 1000 306 1040 300C1130 300 1200 290 1290 300L1420 280V420Z", "#5FA6B0,#4E9490@.6,#46897F")
    + fensterblatt(1010, 372, 92, -84, "#1F5A4E") + fensterblatt(984, 376, 74, -112, "#2A6A5B") + fensterblatt(1026, 384, 66, -44, "#246052")
    + faecher(1248, 398, 104, "#3D8578", 7, -160, -20) + faecher(1248, 398, 100, "#1F5A4E", 9, -176, -4)
    // Links
    + vase(640, 158, 1, "#478F79", "#32705C") + nadel(552, 196, 64, "#2F6B59") + nadel(706, 176, 70, "#2F6B59")
    + `<path d="${busch("-900,20 -500,60 -200,40 -20,76 40,110 90,150 130,190", 480, 62, 5)}" fill="${fl}"/><path d="${busch("120,230 190,170 240,156 280,186 330,240 380,270 392,330", 480, 58, 8)}" fill="${fl}"/>`
    + `<path d="${busch("430,330 470,280 500,250 548,238 600,266 660,266 700,186 750,176 790,220 830,250 872,290 900,350 910,410", 480, 50, 12)}" fill="${fl2}"/>` + gruen(420, 300, 66, -58, "#24574A") + gruen(410, 330, 60, -20, "#1C463C")
    + faecher(410, 390, 84, "#1B463B", 9, -178, -6) + v("translate(752 178)", `<path d="${finger(0, 20, 60, -90, 4, 24)}" fill="#33705D"/>`) + gruen(494, 262, 44, -100, "#2E6A58")
    // Rechts
    + vase(1536, 164, 1.06, "#478F79", "#32705C") + `<path d="${busch("1372,400 1384,320 1400,240 1440,190 1500,214 1580,224 1640,246 1700,280 1760,320 1800,350", 480, 50, 17)}" fill="${fl2}"/>` + v("translate(1614 196)", `<path d="${finger(0, 10, 56, -86, 4, 26)}" fill="#2F6B59"/>`)
    + fensterblatt(1800, 330, 110, -128, "#2A6456") + fensterblatt(1808, 336, 118, -62, "#24594D") + gruen(1766, 326, 60, -150, "#1F5247")
    + m("M1560 420V330C1640 300 1700 330 1780 340C1840 330 1900 330 1960 300V420Z", "#235447,#1B463B")
    + `<path d="${busch("1890,330 1906,270 1930,230 1966,206 2010,180 2050,160 2090,120 2120,70 2160,40 2220,60 2400,30 2700,40 3100,0", 480, 62, 27)}" fill="${fl}"/>`
    + m(eck("-900,330 3100,330 3100,480 -900,480"), "#1B463B/0,#1B463B/.55")
    + fleck(1100, 330, 260, 90, "#8FD0D0", 0.35));
}
