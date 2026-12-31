// Hintergrund des Titelbilds: strahlend heller Himmel, zur Mitte hin gleißend, verwischte Bäume links und rechts, unten sattes
// Grün mit gelbem Licht. Die Wolken liegen als eigene Bilder darüber und ziehen von der Mitte nach außen (styles/start.css).
import { kennung } from "../stil";

const weich = (id: string, n: number) => `<filter id="${id}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${n}"/></filter>`;
const kopf = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">`;

/** 1600 × 1000, füllt den Bildschirm beschnitten. */
export function titelHimmel(): string {
  const v = kennung(), l = kennung(), g = kennung(), w = kennung();
  return kopf + `<defs>${weich(g, 34)}<linearGradient id="${v}" x2="0" y2="1"><stop stop-color="#12B2EC"/><stop offset=".34" stop-color="#5BD4F8"/><stop offset=".66" stop-color="#C6F4FF"/><stop offset="1" stop-color="#E9FFF2"/></linearGradient>`
    + `<radialGradient id="${l}"><stop stop-color="#fff"/><stop offset=".45" stop-color="#fff" stop-opacity=".86"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`
    + `<linearGradient id="${w}" x2="0" y2="1"><stop stop-color="#B7E93A"/><stop offset=".5" stop-color="#7CCB24"/><stop offset="1" stop-color="#3F9A1C"/></linearGradient></defs>`
    + `<path d="M0 0H1600V1000H0Z" fill="url(#${v})"/>`
    // ferne Hügel und Wiese
    + `<g filter="url(#${g})"><path d="M-80 640Q220 560 520 640T1100 640T1700 610V1080H-80Z" fill="#7FD9C6"/><path d="M-80 760Q240 690 560 800Q800 850 1040 800Q1360 690 1680 760V1080H-80Z" fill="url(#${w})"/><ellipse cx="420" cy="860" rx="330" ry="70" fill="#E6FF52" opacity=".85"/><ellipse cx="1190" cy="860" rx="330" ry="70" fill="#E6FF52" opacity=".85"/></g>`
    + `<ellipse cx="800" cy="520" rx="620" ry="470" fill="url(#${l})"/></svg>`;
}

const WALD = [
  `<path d="M-90-60H150C190 60 130 110 210 170C290 210 230 310 270 380C330 450 260 560 330 640C390 720 330 830 400 960V1100H-90Z" fill="#5DA51F"/><path d="M-90-60H70C130 40 50 130 130 190C200 260 130 350 180 430C240 510 170 610 240 700C300 790 240 900 290 1100H-90Z" fill="#3D7F14"/><path d="M-90 100C40 160-10 260 70 330C130 420 70 520 110 610C170 700 110 800 150 1100H-90Z" fill="#275E10"/>`,
  `<path d="M1690-60H1400C1420 40 1480 80 1420 170C1340 220 1390 300 1340 380C1280 450 1350 550 1280 640C1210 730 1280 830 1200 960V1100H1690Z" fill="#5DA51F"/><path d="M1690-60H1490C1470 60 1540 120 1480 200C1410 270 1470 350 1420 440C1370 520 1430 610 1360 700C1310 790 1360 900 1310 1100H1690Z" fill="#3D7F14"/><path d="M1690 60C1560 140 1620 250 1540 330C1480 430 1540 520 1490 610C1440 710 1490 800 1450 1100H1690Z" fill="#275E10"/>`,
  [`<g fill="#A6DA35"><ellipse cx="250" cy="600" rx="60" ry="34" opacity=".7"/><ellipse cx="190" cy="250" rx="46" ry="30" opacity=".55"/></g>`, `<g fill="#A6DA35"><ellipse cx="1370" cy="560" rx="60" ry="34" opacity=".7"/><ellipse cx="1440" cy="230" rx="46" ry="30" opacity=".55"/></g>`],
] as const;

/** Waldrand links und rechts in drei Tönen, oben überhängend; liegt vor den Wolken. `seite`: −1 links, 1 rechts. */
export function titelWald(seite: number): string {
  const f = kennung(), [links, rechts, licht] = WALD;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${seite < 0 ? 0 : 1150} 0 450 1000" preserveAspectRatio="none"><defs>${weich(f, 16)}</defs><g filter="url(#${f})">${seite < 0 ? links : rechts}${licht[seite < 0 ? 0 : 1]}</g></svg>`;
}

/** Wolkenring um die Mitte; `n` wählt eine von zwei Anordnungen. Die Wolken sind nach außen verwischt. */
export function titelWolken(n: number): string {
  const f = kennung(), s = kennung();
  const wolke = (a: number, r: number, k: number) => {
    const x = 800 + Math.cos(a) * r * 1.25, y = 470 + Math.sin(a) * r * 0.85, w = (Math.atan2(y - 470, x - 800) * 180) / Math.PI;
    return `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${w.toFixed(0)}) scale(${k})"><path d="M-150 26C-196 0-150-44-96-32C-84-78 6-84 34-40C84-66 140-34 126 2C190-2 236 14 300 22C220 30 170 46 110 44H-110Q-140 44-150 26Z" fill="#fff"/><path d="M-60-54C40-60 130-34 330-30C200-16 60-14-60-54ZM-40 50C80 52 200 40 380 52C240 66 90 70-40 50Z" fill="#fff" opacity=".75"/></g>`;
  };
  const strich = (a: number, r: number, l: number) => { const x = 800 + Math.cos(a) * r * 1.2, y = 470 + Math.sin(a) * r * 0.85; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)}l${(Math.cos(a) * l).toFixed(0)} ${(Math.sin(a) * l * 0.7).toFixed(0)}" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`; };
  const W: [number, number, number][] = n ? [[-2.62, 340, 0.85], [-0.46, 370, 1], [3.05, 390, 0.85], [0.18, 400, 0.85], [-1.95, 330, 0.62], [-1.2, 350, 0.6]] : [[-2.95, 360, 1.05], [-0.14, 370, 1.05], [-2.3, 370, 0.85], [-0.85, 370, 0.85], [-1.6, 330, 0.55], [2.9, 420, 0.7]];
  return kopf + `<defs>${weich(f, 9)}${weich(s, 4)}</defs><g filter="url(#${f})">${W.map((w) => wolke(...w)).join("")}</g><g filter="url(#${s})" opacity=".8">${Array.from({ length: 12 }, (_, i) => strich(i * 0.524 + n * 0.26 + 0.1, 300 + ((i * 137) % 150), 45 + ((i * 53) % 60))).join("")}</g></svg>`;
}
