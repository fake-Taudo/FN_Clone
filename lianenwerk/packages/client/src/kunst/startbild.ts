// Zeichnungen für den Startbildschirm: Himmel, Luftschiff von vorn, Blätterhügel und Ballons im Vordergrund.
import { KONTUR_KALT, bild, dunkler, glanz, heller, kennung, kreis, mische, platte, teil, zahnkranz } from "./stil";

const weich = (id: string, n: number) => `<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${n}"/></filter>`;

/** Himmel mit Licht in der Mitte, unscharfem Dschungel an den Seiten und Wiese. 1600 × 1000, wird beschnitten eingesetzt. */
export function himmel(): string {
  const f = kennung(), g = kennung(), v = kennung(), l = kennung();
  const strahl = (x: number, b: number) => `<path d="M800 700L${x - b} 1010H${x + b}Z" fill="#F4FFB8"/>`;
  const wolke = (x: number, y: number, k: number) => `<path transform="translate(${x} ${y}) scale(${k})" d="M-170 40C-190 0 -130 -40 -92 -22C-80 -76 10 -84 32 -34C82 -58 138 -20 120 16C172 18 176 56 130 56H-140Q-164 56 -170 40Z"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${weich(f, 9)}${weich(g, 20)}`
    + `<linearGradient id="${v}" x2="0" y2="1"><stop stop-color="#22AEEF"/><stop offset=".55" stop-color="#8ADFFB"/><stop offset=".8" stop-color="#E4FAFF"/></linearGradient><radialGradient id="${l}"><stop stop-color="#fff"/><stop offset=".45" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`
    + `<path d="M0 0H1600V1000H0Z" fill="url(#${v})"/><g fill="#fff" filter="url(#${f})">${wolke(250, 170, 1.5)}${wolke(1330, 150, 1.6)}${wolke(560, 70, 0.8)}${wolke(1040, 300, 1)}${wolke(420, 420, 1.3)}${wolke(1210, 470, 1.4)}</g>`
    + `<g filter="url(#${g})"><path d="M-60 640Q400 560 800 660Q1200 560 1660 640V1060H-60Z" fill="#7FD0DE"/><path d="M-80 1060V120Q40 60 150 190Q290 260 250 420Q390 520 330 680Q470 740 440 1060Z" fill="#3E9A2E"/><path d="M1680 1060V120Q1560 60 1450 190Q1310 260 1350 420Q1210 520 1270 680Q1130 740 1160 1060Z" fill="#3E9A2E"/>`
    + `<path d="M-80 420Q90 420 130 560Q250 640 210 800V1060H-80ZM1680 420Q1510 420 1470 560Q1350 640 1390 800V1060H1680Z" fill="#256E22"/><path d="M-60 830Q300 720 800 790Q1300 720 1660 830V1060H-60Z" fill="#A6DB3A"/><path d="M-60 930Q300 850 800 900Q1300 850 1660 930V1060H-60Z" fill="#7CC22B"/>${strahl(800, 120)}${strahl(470, 60)}${strahl(1130, 60)}</g>`
    + `<ellipse cx="800" cy="480" rx="640" ry="430" fill="url(#${l})"/></svg>`;
}

/** Grauwerk-Luftschiff von vorn: Stahlrumpf mit Kupferband, Zahnrad auf dem Bug, zwei Sensoraugen, Gondel. 640 × 500. */
export function luftschiff(): string {
  const stahl = "#7E8BA3", o = { kontur: KONTUR_KALT, k: 7 };
  const auge = (x: number, n: number) => `<g transform="translate(${x} 226) scale(${n} 1)">` + teil(kreis(0, 0, 58), "#4B566E", { ...o, s: 8, h: 5 }) + teil(kreis(0, 0, 42), "#F4FBFF", { ...o, s: 0, h: 0, k: 5 }) + `<circle cx="-8" cy="8" r="23" fill="#21C4CF"/><circle cx="-8" cy="8" r="12" fill="#0E2B45"/>` + glanz(-1, -1, 6, 5, 0, 0.95)
    + teil("M-64 -66Q0 -76 66 -30L60 14Q8 -20 -64 -26Z", "#3A4358", { ...o, s: 6, h: 4 }) + `</g>`;
  const flosse = (n: number) => `<g transform="translate(320 0) scale(${n} 1)">` + teil("M180 120L306 60Q318 92 296 196L214 214Z", "#E3701C", { ...o, s: 9, h: 5 }) + `<path d="M236 104L286 82M242 136L290 122" stroke="#FFC04A" stroke-width="9"/></g>`;
  const naht = [-150, -78, 78, 150].map((x) => `<path d="M${320 + x} -20Q${320 + x * 1.5} 150 320 372" fill="none" stroke="${dunkler(stahl, 0.35)}" stroke-width="5"/>`).join("");
  return bild("0 -76 640 500", flosse(1) + flosse(-1)
    + teil("M320 -60C480 -60 560 40 548 160C536 280 440 366 320 368C200 366 104 280 92 160C80 40 160 -60 320 -60Z", stahl, { ...o, s: 20, h: 9, k: 8, dunkel: "#55617A", hell: "#B9C6DA", innen: naht + `<path d="M84 96Q320 190 556 96V136Q320 232 84 136Z" fill="#E3701C"/><path d="M84 96Q320 190 556 96M84 136Q320 232 556 136" fill="none" stroke="${KONTUR_KALT}" stroke-width="5"/>` + [130, 200, 440, 510].map((x) => `<circle cx="${x}" cy="${Math.round(139 + (1 - ((x - 320) / 236) ** 2) * 46 - 22)}" r="7" fill="#FFC04A" stroke="${KONTUR_KALT}" stroke-width="4"/>`).join("") })
    + auge(176, 1) + auge(464, -1)
    + teil(zahnkranz(320, 262, 62, 48, 10), "#D9A25C", { ...o, s: 8, h: 5 }) + teil(kreis(320, 262, 26), "#3A4358", { ...o, s: 5, h: 0, k: 6 }) + `<path d="M306 262H334M320 248V276" stroke="#FFC04A" stroke-width="7"/>`
    + `<path d="M250 350L262 384M390 350L378 384" stroke="${KONTUR_KALT}" stroke-width="12"/>` + teil(platte(214, 372, 212, 46, 20), "#3A4358", { ...o, s: 8, h: 4, innen: [246, 283, 320, 357, 394].map((x) => `<circle cx="${x}" cy="395" r="11" fill="#FFE27A" stroke="${KONTUR_KALT}" stroke-width="4"/>`).join("") }));
}

/** Blätterhügel: dicht belaubte Kuppel mit gezacktem Blattrand. `b` × `h`, unten ebenfalls belaubt. */
export function huegel(b: number, h: number, farbe: string, blaetter: number): string {
  const mx = b / 2, rx = b / 2 - 30, ry = h - 40, blatt = (a: number, r: number, n: number, f: string) => {
    const x = mx - Math.cos(a) * rx * r, y = h - Math.sin(a) * ry * r, w = (Math.atan2(-Math.sin(a) * rx, -Math.cos(a) * ry) * 180) / Math.PI + n;
    return `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${w.toFixed(0)})">` + teil("M-46 -8C-26 -34 14 -34 44 0C14 34 -26 34 -46 8Z", f, { s: 6, h: 3, k: 5, kontur: "#173D14", innen: `<path d="M-40 0H28" stroke="${dunkler(f, 0.35)}" stroke-width="4"/>` }) + `</g>`;
  };
  let s = "";
  for (let i = 0; i < blaetter; i++) s += blatt(0.04 + (i / (blaetter - 1)) * (Math.PI - 0.08), 0.98, i % 2 ? 24 : -20, i % 3 ? farbe : heller(farbe, 0.22));
  const kern = `M${mx - rx} ${h + 20}V${h}A${rx} ${ry} 0 0 1 ${mx + rx} ${h}V${h + 20}Z`;
  s += `<path d="${kern}" fill="${dunkler(farbe, 0.28)}" transform="translate(0 6)"/>`;
  // Unterer Rand: Blätter hängen über die Kante, damit der Hügel nirgends gerade endet
  for (let i = 0, z = Math.round(b / 62); i < z; i++) s += `<g transform="translate(${(40 + (i / (z - 1)) * (b - 80)).toFixed(0)} ${h + (i % 2 ? 4 : 14)}) rotate(${i % 2 ? 62 : 118})">` + teil("M-46 -8C-26 -34 14 -34 44 0C14 34 -26 34 -46 8Z", dunkler(farbe, 0.16), { s: 6, h: 3, k: 5, kontur: "#173D14" }) + `</g>`;
  for (const [r, n] of [[0.84, 0.9], [0.69, 0.78], [0.54, 0.64], [0.38, 0.5], [0.2, 0.3]]) for (let i = 0, z = Math.round(blaetter * n); i < z; i++) s += blatt(0.1 + (i / (z - 1)) * (Math.PI - 0.2), r, i % 2 ? -26 : 22, mische(farbe, "#1E5A1E", i % 3 ? 0.16 : 0.32));
  return bild(`0 0 ${b} ${h + 60}`, s);
}

/** Ballon für den Vordergrund. 220 × 300; `muster`: Streifen oder Punkte wie bei den Ballons im Spiel; `u`: Unschärfe. */
export function ballon(farbe: string, muster: "" | "streifen" | "zickzack" = "", u = 0): string {
  const f = kennung(), form = "M110 10C172 10 208 58 206 118C203 184 152 236 118 252H102C68 236 17 184 14 118C12 58 48 10 110 10Z", rand = dunkler(farbe, 0.5);
  const innen = muster === "streifen" ? `<path d="M0 78Q110 128 220 78V124Q110 176 0 124ZM0 172Q110 222 220 172V214Q110 262 0 214Z" fill="#FFE27A"/>` : muster === "zickzack" ? `<path d="M0 132L28 104L62 140L96 104L130 140L164 104L198 140L222 110V150L198 178L164 142L130 178L96 142L62 178L28 142L0 168Z" fill="#fff" opacity=".9"/>` : "";
  return bild("-20 -20 260 330", (u ? weich(f, u) : "") + `<g${u ? ` filter="url(#${f})"` : ""}>` + teil("M98 248H122L134 276Q110 288 86 276Z", dunkler(farbe, 0.18), { s: 5, h: 3, k: 6, kontur: rand })
    + teil(form, farbe, { s: 18, h: 7, k: 6, kontur: rand, dunkel: dunkler(farbe, 0.3), hell: heller(farbe, 0.4), innen }) + `<path d="M150 40Q184 66 186 112" fill="none" stroke="#fff" stroke-width="15" opacity=".8"/>` + glanz(181, 138, 7, 9, 0, 0.8) + `</g>`);
}
