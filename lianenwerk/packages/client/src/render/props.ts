// Requisiten (Kapitel 4.4/4.6): 86 kleine Gegenstände in der eigenen Icon-Sprache (dicke Kontur, satte Füllung,
// 32×32-Raster). Sie dienen als Upgrade- und Fähigkeits-Icons im Panel und werden als Bilder an die Türme gehängt,
// damit jedes Upgrade sichtbar wird. Reine Daten: keine DOM-Zugriffe beim Laden des Moduls.

const K = "#2B2D42";
const S = `stroke="${K}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
const S2 = `stroke="${K}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;
/** Kontur mit eigener Strichstärke (keine doppelten Attribute: Bilder werden als strenges XML gelesen). */
const sw = (w: number) => `stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const HI = `fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".75"`;

const f = (n: number) => Math.round(n * 100) / 100;
/** Banane im 32er-Raster (Währung, Teil 3): auch Baustein für HUD-Icon, Plantage und Upgrades. */
export function bananeSvg(fill = "#FFD60A", shine = "#FFF3A3", w = 2.4): string {
  return `<path d="M24.5 6C28 15 23.5 26 11 28.6C8 29.2 5.4 28.6 4.4 27.2C12.5 24.6 17.8 17.5 18.4 7.6z" fill="${fill}" ${sw(w)}/><path d="M21.2 10.5C20.6 16.6 17.2 21.4 11.5 24.6" fill="none" stroke="${shine}" stroke-width="2.2" stroke-linecap="round"/><path d="M18.9 7.6L19.9 3.2L23.6 3.9L23.7 6.6" fill="#8A5A2B" ${sw(w - 0.2)}/><circle cx="5" cy="27.6" r="1.5" fill="#6B4320"/>`;
}
/** Kleine Banane an beliebiger Stelle. */
const mini = (x: number, y: number, k: number, rot = 0, fill?: string) => `<g transform="translate(${x} ${y}) scale(${k}) rotate(${rot} 16 16)">${bananeSvg(fill, undefined, 3.4)}</g>`;
/** Stern-/Zacken-Polygon um (cx, cy). */
function spikes(cx: number, cy: number, n: number, ro: number, ri: number, rot = -Math.PI / 2): string {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? ri : ro;
    const a = rot + (i * Math.PI) / n;
    pts.push(`${f(cx + Math.cos(a) * r)},${f(cy + Math.sin(a) * r)}`);
  }
  return pts.join(" ");
}
/** Zahnrad-Umriss mit n Zähnen. */
function gear(cx: number, cy: number, n: number, ro: number, ri: number): string {
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, w = (Math.PI * 2) / n;
    for (const [k, r] of [[0, ri], [0.2, ro], [0.5, ro], [0.7, ri]] as const) {
      const a = a0 + k * w;
      pts.push(`${f(cx + Math.cos(a) * r)},${f(cy + Math.sin(a) * r)}`);
    }
  }
  return pts.join(" ");
}
/** Sägeblatt: schräge Zähne. */
function saw(cx: number, cy: number, n: number, ro: number, ri: number): string {
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, w = (Math.PI * 2) / n;
    pts.push(`${f(cx + Math.cos(a0) * ri)},${f(cy + Math.sin(a0) * ri)}`);
    pts.push(`${f(cx + Math.cos(a0 + w * 0.85) * ro)},${f(cy + Math.sin(a0 + w * 0.85) * ro)}`);
  }
  return pts.join(" ");
}

export const PROP_SVG = {
  kiesel: `<ellipse cx="16" cy="18" rx="11.5" ry="8.5" fill="#B8C0CC" ${S}/><ellipse cx="20" cy="20" rx="4" ry="2.5" fill="#8D99AE"/><path d="M9 15.5a5 5 0 0 1 4-3" ${HI}/>`,
  fernrohr: `<path d="M4 22.5l17-9.5 3.2 5.8-17 9.5z" fill="#9C6644" ${S}/><path d="M11 18.5l3.2 5.8" ${S2}/><ellipse cx="24.5" cy="14.5" rx="3" ry="4.6" transform="rotate(-29 24.5 14.5)" fill="#8ECAE6" ${S}/><path d="M7.5 20.5l8-4.5" ${HI}/>`,
  brille: `<path d="M3 14l4-2M29 14l-4-2" ${S}/><circle cx="10" cy="17" r="6.2" fill="#CFF7A6" ${S}/><circle cx="22" cy="17" r="6.2" fill="#CFF7A6" ${S}/><path d="M15.8 16q.2-1.6.4 0" ${S}/><path d="M7.5 15a3 3 0 0 1 2.5-2" ${HI}/><path d="M19.5 15a3 3 0 0 1 2.5-2" ${HI}/>`,
  linse: `<path d="M19.5 19.5l8 8" stroke="${K}" stroke-width="5.5" stroke-linecap="round"/><path d="M19.5 19.5l8 8" stroke="#9C6644" stroke-width="2.6" stroke-linecap="round"/><circle cx="13" cy="13" r="9" fill="#8ECAE6" ${S}/><path d="M8.5 10.5a5.5 5.5 0 0 1 4.5-3" ${HI}/>`,
  antenne: `<path d="M16 28V10M10 28h12" ${S}/><path d="M9 12.5a9 9 0 0 1 0-10M23 12.5a9 9 0 0 0 0-10" fill="none" ${S}/><circle cx="16" cy="8" r="3.6" fill="#FF4D4F" ${S}/>`,
  zahnrad: `<polygon points="${gear(16, 16, 8, 13.5, 10)}" fill="#8D99AE" ${S}/><circle cx="16" cy="16" r="4.2" fill="#F2C14E" ${S}/>`,
  feder: `<path d="M8 5h16M8 27h16" ${sw(3)}/><path d="M10 7l12 3.5-12 3.5 12 3.5-12 3.5 12 3.5" fill="none" stroke="${K}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 7l12 3.5-12 3.5 12 3.5-12 3.5 12 3.5" fill="none" stroke="#B8C0CC" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  blitz: `<path d="M19 2.5L7 18h8.5L13 29.5 25.5 13H17z" fill="#FFD23F" ${S}/>`,
  flamme: `<path d="M16 29c-6.2 0-9.5-4-9.5-8.7 0-5.3 4.3-7.8 4.8-13 3.2 2 4.2 4.7 4.2 7.4 1.6-1.6 2.1-3.7 1.6-6.4 4.2 2.6 8.4 6.8 8.4 12S22.2 29 16 29z" fill="#FF7A3D" ${S}/><path d="M16 26.2c-2.6 0-3.7-1.9-3.7-3.7 0-2.1 1.6-3.2 2.1-5.3 2.1 1.6 5.3 3.7 5.3 5.8s-1.1 3.2-3.7 3.2z" fill="#FFD23F"/>`,
  tropfen: `<path d="M16 3c4.5 6.5 9.5 11.5 9.5 17a9.5 9.5 0 0 1-19 0C6.5 14.5 11.5 9.5 16 3z" fill="#3DA9FC" ${S}/><path d="M11.5 19a5 5 0 0 1 2-4" ${HI}/>`,
  flocke: `<path d="M16 3v26M4.7 9.5l22.6 13M4.7 22.5l22.6-13" stroke="${K}" stroke-width="5.4" stroke-linecap="round"/><path d="M16 3v26M4.7 9.5l22.6 13M4.7 22.5l22.6-13" stroke="#BDE8FF" stroke-width="2.6" stroke-linecap="round"/><path d="M13 5.5l3 3 3-3M13 26.5l3-3 3 3" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`,
  dorn: `<path d="M5 28C9 18 15 10 28 3.5 22 14.5 16.5 22 5 28z" fill="#7B4B94" ${S}/><path d="M11 17c-3-1-5-3.5-5.5-6.5 3.5.5 6 2.5 7 5" fill="#8BD450" ${S2}/><path d="M12 22c4-4 8-9 12-14" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"/>`,
  kette: `<rect x="2.5" y="10" width="13" height="9" rx="4.5" fill="none" stroke="${K}" stroke-width="5.2"/><rect x="16.5" y="13" width="13" height="9" rx="4.5" fill="none" stroke="${K}" stroke-width="5.2"/><rect x="2.5" y="10" width="13" height="9" rx="4.5" fill="none" stroke="#B8C0CC" stroke-width="2.4"/><rect x="16.5" y="13" width="13" height="9" rx="4.5" fill="none" stroke="#B8C0CC" stroke-width="2.4"/><path d="M11 13.5h9" stroke="${K}" stroke-width="5.2" stroke-linecap="round"/><path d="M11 13.5h9" stroke="#8D99AE" stroke-width="2.4" stroke-linecap="round"/>`,
  kugel: `<circle cx="16" cy="17" r="11" fill="#6C757D" ${S}/><circle cx="19" cy="20" r="5" fill="#4A4E69" opacity=".5"/><path d="M10 14a6.5 6.5 0 0 1 5-5" ${HI}/>`,
  trommel: `<path d="M5 11v13c0 2.5 5 4 11 4s11-1.5 11-4V11" fill="#E0863C" ${S}/><path d="M5 13l5.5 13M16 15l-5.5 13M16 15l5.5 13M27 13l-5.5 13" stroke="#FFF6E5" stroke-width="1.6"/><ellipse cx="16" cy="11" rx="11" ry="4.5" fill="#FFF6E5" ${S}/><path d="M20 3l-3 7M27 4l-6 6" ${sw(2.8)}/>`,
  bolzen: `<path d="M5 27L23.5 8.5" stroke="${K}" stroke-width="5" stroke-linecap="round"/><path d="M5 27L23.5 8.5" stroke="#9C6644" stroke-width="2.4" stroke-linecap="round"/><path d="M21 5l7.5-1.5L27 11z" fill="#B8C0CC" ${S}/><path d="M4 22l3 3-4 1.5zM9.5 27.5l-3-3-1 4z" fill="#FF5C8A" ${S2}/>`,
  rakete: `<path d="M8 24l-5 5M10.5 26.5l-3 3M5.5 21.5l-3 3" stroke="#FF9F1C" stroke-width="3" stroke-linecap="round"/><path d="M9 23c0-8 7-17 19-19-2 12-11 19-19 19z" fill="#E9ECEF" ${S}/><path d="M28 4c-1 4-2.5 6.5-4.5 8.5l-4-4C21.5 6.5 24 5 28 4z" fill="#FF4D4F" ${S2}/><path d="M9 23l-1-6 4.5-2.5M9 23l6 1 2.5-4.5" fill="#FF7A1A" ${S2}/><circle cx="17.5" cy="14.5" r="2.6" fill="#8ECAE6" ${S2}/>`,
  mine: `<ellipse cx="16" cy="21" rx="12.5" ry="6.5" fill="#4A4E69" ${S}/><rect x="10.5" y="12" width="11" height="8" rx="2.5" fill="#7A8B3A" ${S}/><circle cx="16" cy="11.5" r="3" fill="#FF4D4F" ${S2}/><path d="M7 21.5h18" stroke="#F2C94C" stroke-width="2" stroke-dasharray="3 3"/>`,
  granate: `<circle cx="14.5" cy="19" r="10" fill="#4A4E69" ${S}/><rect x="16" y="6.5" width="6" height="5" rx="1.5" transform="rotate(35 19 9)" fill="#8D99AE" ${S2}/><path d="M22 6c1-2 3-3 5-2.5" fill="none" ${S2}/><polygon points="${spikes(27.5, 4, 5, 3.6, 1.6)}" fill="#FFD23F" ${S2}/><path d="M9 15a6.5 6.5 0 0 1 4-3.5" ${HI}/>`,
  stern: `<polygon points="${spikes(16, 17, 5, 13, 6)}" fill="#F2C14E" ${S}/><path d="M12 13.5l2-3" ${HI}/>`,
  saege: `<polygon points="${saw(16, 16, 12, 14, 10.5)}" fill="#BFC5CC" ${S}/><circle cx="16" cy="16" r="5.5" fill="#F28C28" ${S}/><circle cx="16" cy="16" r="1.8" fill="${K}"/>`,
  wurzel: `<path d="M16 3v9M16 12c-1 6-6 8-10 14M16 12c1 5 3 7 2 15M16 12c3 4 8 5 10 11" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/><path d="M16 3v9M16 12c-1 6-6 8-10 14M16 12c1 5 3 7 2 15M16 12c3 4 8 5 10 11" fill="none" stroke="#8C5A3C" stroke-width="2.4" stroke-linecap="round"/><path d="M16 5c3-2 6-2 8-1-2 3-5 3.5-8 2.5" fill="#8BD450" ${S2}/>`,
  blatt: `<path d="M6 26c0-12 8-20 21-21-1 13-9 21-21 21z" fill="#2FBF71" ${S}/><path d="M7 25c5-6 9-10 14-13" fill="none" ${S2}/>`,
  pilz: `<path d="M12.5 17h7l1.5 11h-10z" fill="#FFF6E5" ${S}/><path d="M3.5 18c0-8 5.5-13 12.5-13s12.5 5 12.5 13z" fill="#E85A71" ${S}/><circle cx="11" cy="12" r="2.2" fill="#fff"/><circle cx="19" cy="10" r="1.8" fill="#fff"/><circle cx="22.5" cy="15" r="1.6" fill="#fff"/>`,
  herz: `<path d="M16 27C9 22 4 17.5 4 12a6 6 0 0 1 12-1.5A6 6 0 0 1 28 12c0 5.5-5 10-12 15z" fill="#FF5C8A" ${S}/><path d="M8.5 10.5a3 3 0 0 1 3-2.5" ${HI}/>`,
  schild: `<path d="M16 3.5l10.5 4v7.5c0 6.5-4.7 11-10.5 13.5C10.2 26 5.5 21.5 5.5 15V7.5z" fill="#3A7BD5" ${S}/><path d="M16 8v16M10 14h12" stroke="#FFF6E5" stroke-width="2.6" stroke-linecap="round"/>`,
  banane: bananeSvg(),
  fahne: `<path d="M8 29V4" ${sw(3)}/><path d="M8.5 5c5-2 9 2 16 0v12c-7 2-11-2-16 0z" fill="#C1121F" ${S}/><path d="M13 9l3 3M16 9l-3 3" stroke="#F4B400" stroke-width="2" stroke-linecap="round"/>`,
  fackel: `<path d="M13 29l1.5-14h3L19 29z" fill="#9C6644" ${S}/><rect x="12" y="13" width="8" height="4" rx="1.5" fill="#8D99AE" ${S2}/><path d="M16 13c-4 0-5.5-2.5-5.5-5 0-3 2.5-4 3-7 2 1.5 2.5 3 2.5 4.5 1-1 1.5-2 1.2-3.5 2.5 1.5 4.3 3.5 4.3 6 0 2.5-1.5 5-5.5 5z" fill="#FF7A3D" ${S2}/><path d="M16 11.5c-1.4 0-2-1-2-2s.8-1.8 1.2-3c1.2 1 2.8 2 2.8 3s-.6 2-2 2z" fill="#FFD23F"/>`,
  auge: `<path d="M3 16c4-6.5 8.5-9.5 13-9.5s9 3 13 9.5c-4 6.5-8.5 9.5-13 9.5S7 22.5 3 16z" fill="#fff" ${S}/><circle cx="16" cy="16" r="5.5" fill="#19D3C5" ${S2}/><circle cx="16" cy="16" r="2.4" fill="${K}"/><circle cx="14.5" cy="14.5" r="1.2" fill="#fff"/>`,
  magnet: `<path d="M6 5h6.5v11a3.5 3.5 0 0 0 7 0V5H26v11a10 10 0 0 1-20 0z" fill="#E63946" ${S}/><path d="M6 5h6.5v5H6zM19.5 5H26v5h-6.5z" fill="#B8C0CC" ${S}/>`,
  batterie: `<rect x="5" y="9" width="20" height="15" rx="3" fill="#2FBF71" ${S}/><rect x="25" y="13" width="3.5" height="7" rx="1" fill="#8D99AE" ${S2}/><path d="M16 11.5l-4 6h3.5l-1.5 4.5 4.5-6.5h-3.5z" fill="#FFD23F" ${S2}/>`,
  spule: `<rect x="6" y="4" width="20" height="4.5" rx="2" fill="#8D99AE" ${S}/><rect x="6" y="23.5" width="20" height="4.5" rx="2" fill="#8D99AE" ${S}/><rect x="9" y="8.5" width="14" height="15" fill="#E0863C" ${S}/><path d="M9 12h14M9 15.5h14M9 19h14" stroke="#B5562A" stroke-width="1.6"/>`,
  prisma: `<path d="M2 20h7" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M14 5l10 19H4z" fill="#CDEBFF" ${S}/><path d="M19.5 15l9-4M20.5 17l9 0M21.5 19l8.5 4" stroke-width="2.4" stroke-linecap="round" stroke="#FF5C8A"/><path d="M20.5 17l9 0" stroke="#FFD23F" stroke-width="2.4" stroke-linecap="round"/><path d="M21.5 19l8.5 4" stroke="#3DA9FC" stroke-width="2.4" stroke-linecap="round"/>`,
  drohne: `<path d="M3 9h10M19 9h10" ${sw(3)}/><path d="M8 9v4M24 9v4" ${S}/><rect x="7" y="12" width="18" height="11" rx="5" fill="#4FC3F7" ${S}/><circle cx="16" cy="17.5" r="3" fill="#1D4E89" ${S2}/><circle cx="15" cy="16.5" r="1" fill="#fff"/>`,
  helm: `<path d="M5 21c0-8 5-14 11-14s11 6 11 14z" fill="#7D8A96" ${S}/><rect x="3" y="20" width="26" height="5" rx="2.5" fill="#5C6670" ${S}/><path d="M16 7v13" stroke="#D64545" stroke-width="3"/><path d="M9 14a7 7 0 0 1 3.5-4" ${HI}/>`,
  rucksack: `<path d="M11 8V6a5 5 0 0 1 10 0v2" fill="none" ${S}/><rect x="6" y="8" width="20" height="20" rx="6" fill="#8C5A3C" ${S}/><rect x="10" y="17" width="12" height="8" rx="2.5" fill="#B5793F" ${S2}/><path d="M10 13h12" ${S2}/>`,
  harpune: `<path d="M4 28L22 10" stroke="${K}" stroke-width="5" stroke-linecap="round"/><path d="M4 28L22 10" stroke="#B5793F" stroke-width="2.4" stroke-linecap="round"/><path d="M19.5 7.5L29 3l-4.5 9.5zM20 13l-2-6M19 12l6 2" fill="#B8C0CC" ${S2}/>`,
  netz: `<path d="M5 8l22 0 0 18-22 0z" fill="#F6D743" fill-opacity=".25" ${S}/><path d="M5 14l6-6M5 20l12-12M5 26l18-18M11 26l16-16M17 26l10-10M23 26l4-4M27 14l-6-6M27 20l-12-12M27 26l-18-18M21 26l-16-16M15 26l-10-10M9 26l-4-4" stroke="${K}" stroke-width="1.3"/><circle cx="5" cy="8" r="2" fill="#F6D743" ${S2}/><circle cx="27" cy="8" r="2" fill="#F6D743" ${S2}/>`,
  anker: `<circle cx="16" cy="6.5" r="3.5" fill="none" ${sw(3)}/><path d="M16 10v17M10 14h12" ${sw(3.6)}/><path d="M5 18c0 6 5 9.5 11 9.5S27 24 27 18" fill="none" ${sw(3.6)}/><path d="M16 10v17M10 14h12M5 18c0 6 5 9.5 11 9.5S27 24 27 18" fill="none" stroke="#5C6670" stroke-width="1.4"/><path d="M3 20l2-3 3 2.5M29 20l-2-3-3 2.5" fill="none" ${S}/>`,
  torpedo: `<path d="M4 12l3 4-3 4M2 16h5" ${S}/><path d="M7 11h15c4 0 7 2.5 7 5s-3 5-7 5H7z" fill="#1D4E89" ${S}/><path d="M12 11v10M16 11v10" stroke="#B5A642" stroke-width="2.4"/><path d="M22 13.5c2 0 4 1 4.5 2.5" ${HI}/>`,
  blase: `<circle cx="13" cy="17" r="9.5" fill="#BDE8FF" fill-opacity=".7" ${S}/><circle cx="24" cy="8.5" r="4.5" fill="#BDE8FF" fill-opacity=".7" ${S2}/><path d="M8.5 14a5.5 5.5 0 0 1 4-4" ${HI}/>`,
  wolke: `<path d="M8 25a5.5 5.5 0 0 1-1-10.9A7.5 7.5 0 0 1 21.5 11 6 6 0 0 1 25 25z" fill="#F2EEFA" ${S}/><path d="M10 17a4 4 0 0 1 3-3" fill="none" stroke="#B8C0CC" stroke-width="2" stroke-linecap="round"/>`,
  uhr: `<rect x="13" y="2.5" width="6" height="4" rx="1.5" fill="#8D99AE" ${S2}/><circle cx="16" cy="18" r="11" fill="#FFF6E5" ${S}/><path d="M16 18V11.5M16 18l5 3" ${sw(2.6)}/><circle cx="16" cy="18" r="1.6" fill="${K}"/><path d="M24.5 7.5l2 2" ${S}/>`,
  chip: `<path d="M11 3v5M16 3v5M21 3v5M11 24v5M16 24v5M21 24v5M3 11h5M3 16h5M3 21h5M24 11h5M24 16h5M24 21h5" ${sw(2)}/><rect x="7.5" y="7.5" width="17" height="17" rx="2.5" fill="#1E2228" ${S}/><rect x="12" y="12" width="8" height="8" rx="1.5" fill="#3CE05A"/>`,
  virus: `<path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.4l2.8 2.8M6.8 25.2l2.8-2.8M22.4 9.6l2.8-2.8" ${sw(2.6)}/><circle cx="16" cy="3" r="2" fill="#3CE05A" ${S2}/><circle cx="16" cy="29" r="2" fill="#3CE05A" ${S2}/><circle cx="3" cy="16" r="2" fill="#3CE05A" ${S2}/><circle cx="29" cy="16" r="2" fill="#3CE05A" ${S2}/><circle cx="16" cy="16" r="9" fill="#3CE05A" ${S}/><circle cx="13" cy="14" r="1.8" fill="${K}"/><circle cx="19" cy="14" r="1.8" fill="${K}"/><path d="M12.5 19.5q3.5 2.5 7 0" fill="none" ${S2}/>`,
  schuessel: `<path d="M14 21l-4 8h12l-4-8" fill="#8D99AE" ${S}/><path d="M4 9a14 14 0 0 0 19 13z" fill="#F2EEFA" ${S}/><path d="M13.5 15.5l9-9" ${S}/><circle cx="23.5" cy="5.5" r="2.6" fill="#8E5CC9" ${S2}/>`,
  kristall: `<path d="M16 2.5l8.5 8-8.5 19-8.5-19z" fill="#9B5DE5" ${S}/><path d="M7.5 10.5h17M16 2.5l-3.5 8L16 29.5l3.5-19z" fill="none" stroke="${K}" stroke-width="1.4"/><path d="M12 7.5l2.5-2" ${HI}/>`,
  hammer: `<path d="M17 13L6 27" stroke="${K}" stroke-width="5.6" stroke-linecap="round"/><path d="M17 13L6 27" stroke="#B5793F" stroke-width="2.8" stroke-linecap="round"/><rect x="11" y="4" width="18" height="9" rx="2" transform="rotate(38 20 8.5)" fill="#7D8A96" ${S}/>`,
  faust: `<rect x="6" y="8" width="18" height="15" rx="6" fill="#E0863C" ${S}/><path d="M11.5 8.5v6M16.5 8.5v6M21 9v5.5" ${S2}/><path d="M6.5 17c3-1 6 0 7.5 2.5" fill="none" ${S2}/><rect x="8" y="22" width="14" height="7" rx="2" fill="#F2C14E" ${S}/>`,
  krone: `<path d="M5 24l-1.5-14 7 5.5L16 6l5.5 9.5 7-5.5L27 24z" fill="#F2C14E" ${S}/><rect x="5" y="23" width="22" height="4.5" rx="2" fill="#E0863C" ${S}/><circle cx="16" cy="18" r="2.4" fill="#FF5C8A" ${S2}/>`,
  ziel: `<circle cx="16" cy="16" r="12.5" fill="#FF4D4F" ${S}/><circle cx="16" cy="16" r="8.5" fill="#fff" ${S2}/><circle cx="16" cy="16" r="4.5" fill="#FF4D4F" ${S2}/><circle cx="16" cy="16" r="1.5" fill="${K}"/>`,
  pfeile: `<path d="M4 7l9 9-9 9M15 7l9 9-9 9" fill="none" stroke="${K}" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 7l9 9-9 9M15 7l9 9-9 9" fill="none" stroke="#19D3C5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
  ring: `<circle cx="16" cy="19" r="9" fill="none" stroke="${K}" stroke-width="6.2"/><circle cx="16" cy="19" r="9" fill="none" stroke="#F2C14E" stroke-width="3"/><path d="M11 6h10l-5 6z" fill="#19D3C5" ${S2}/>`,
  motor: `<rect x="4" y="11" width="18" height="14" rx="3" fill="#5C6670" ${S}/><path d="M8 11V7h10v4M22 15h4v6h-4" fill="#8D99AE" ${S}/><path d="M8 15h10M8 18h10M8 21h10" stroke="#B8C0CC" stroke-width="1.6"/><circle cx="27.5" cy="9" r="2.5" fill="#F2EEFA" ${S2}/>`,
  kanister: `<path d="M6 10l4-4h14a2 2 0 0 1 2 2v19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" fill="#D7263D" ${S}/><path d="M14 6V3h6v3" fill="none" ${S2}/><path d="M10 13l12 10M22 13L10 23" stroke="#FFF6E5" stroke-width="2" stroke-linecap="round"/>`,
  eimer: `<path d="M7 9a9 6 0 0 1 18 0" fill="none" ${S}/><path d="M5 11h22l-3 17H8z" fill="#3A7BD5" ${S}/><path d="M6 15h20" stroke="#BDE8FF" stroke-width="2"/>`,
  feuerwerk: `<path d="M16 29V18" ${sw(3)}/><path d="M16 14V4M16 14l7-7M16 14l9 0M16 14l7 7M16 14H6M16 14L9 7M16 14l-7 7" stroke="#FFD23F" stroke-width="2.6" stroke-linecap="round"/><circle cx="16" cy="4" r="2" fill="#FF5C8A"/><circle cx="25" cy="14" r="2" fill="#19D3C5"/><circle cx="6" cy="14" r="2" fill="#9B5DE5"/><circle cx="23" cy="7" r="1.6" fill="#FF7A3D"/><circle cx="9" cy="7" r="1.6" fill="#2FBF71"/><circle cx="16" cy="14" r="3" fill="#fff" ${S2}/>`,
  glut: `<path d="M4 25c2-5 6-7 10-6 3-4 9-4 13 1 1 3 0 6-2 7H6c-2 0-3-1-2-2z" fill="#4A3B32" ${S}/><path d="M9 24c1-2 3-3 5-2M17 23c2-2 4-2 6 0" stroke="#FF7A1A" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="M13 15c-2-2-1-5 1-7 0 2 2 3 2 5 1-1 1-2 1-3 2 2 2 4 0 6z" fill="#FF7A3D" ${S2}/>`,
  sonne: `<path d="M16 2v5M16 25v5M2 16h5M25 16h5M6 6l3.5 3.5M22.5 22.5L26 26M6 26l3.5-3.5M22.5 9.5L26 6" stroke="${K}" stroke-width="5" stroke-linecap="round"/><path d="M16 2v5M16 25v5M2 16h5M25 16h5M6 6l3.5 3.5M22.5 22.5L26 26M6 26l3.5-3.5M22.5 9.5L26 6" stroke="#FFC93C" stroke-width="2.4" stroke-linecap="round"/><circle cx="16" cy="16" r="7.5" fill="#FFD23F" ${S}/>`,
  seil: `<circle cx="16" cy="16" r="11.5" fill="#C9A26B" ${S}/><path d="M16 16m-7.5 0a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0M16 16m-3.5 0a3.5 3.5 0 1 0 7 0" fill="none" stroke="#8C5A3C" stroke-width="2"/><path d="M27 18c2 3 2 7 0 10" fill="none" ${S}/>`,
  laptop: `<rect x="6" y="5" width="20" height="14" rx="2" fill="#1E2228" ${S}/><path d="M9 9h7M9 12h10M9 15h5" stroke="#3CE05A" stroke-width="1.8" stroke-linecap="round"/><path d="M3 21h26l-2.5 5h-21z" fill="#8D99AE" ${S}/>`,
  lampe: `<path d="M12 22c0-3-5-5-5-11a9 9 0 0 1 18 0c0 6-5 8-5 11z" fill="#FFE066" ${S}/><rect x="11.5" y="22" width="9" height="6.5" rx="2" fill="#8D99AE" ${S}/><path d="M13.5 25h5" ${S2}/><path d="M11 10a5 5 0 0 1 4-4" ${HI}/>`,
  pollen: `<circle cx="10" cy="12" r="5" fill="#FFD23F" ${S}/><circle cx="21" cy="10" r="4" fill="#FFD23F" ${S}/><circle cx="17" cy="21" r="6" fill="#FFD23F" ${S}/><circle cx="7" cy="24" r="2.6" fill="#FFD23F" ${S2}/><circle cx="16" cy="20" r="1.2" fill="#E0A21C"/><circle cx="19" cy="23" r="1.2" fill="#E0A21C"/><circle cx="9" cy="11" r="1.1" fill="#E0A21C"/>`,
  blume: `<path d="M16 30V20" stroke="#2FBF71" stroke-width="3" stroke-linecap="round"/><g fill="#FF9EC4" ${S2}><circle cx="16" cy="7" r="5"/><circle cx="23.5" cy="12.5" r="5"/><circle cx="20.5" cy="21" r="5"/><circle cx="11.5" cy="21" r="5"/><circle cx="8.5" cy="12.5" r="5"/></g><circle cx="16" cy="15" r="4.5" fill="#FFD23F" ${S2}/>`,
  feder2: `<path d="M27 3C14 5 7 13 6 25l3 1C11 15 18 8 27 3z" fill="#F4B400" ${S}/><path d="M27 3C19 11 13 18 9 26" fill="none" ${S2}/><path d="M6 25l-2 4" ${S}/><path d="M17 11l-4-1M14 15l-4-1M20 9l-1-4" stroke="#C1121F" stroke-width="1.6" stroke-linecap="round"/>`,
  welle: `<path d="M2 20c3-5 6-5 9 0s6 5 9 0 6-5 9 0v9H2z" fill="#3DA9FC" ${S}/><path d="M3 12c3-5 6-5 9 0s6 5 9 0 5-4 8-1" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/><path d="M3 12c3-5 6-5 9 0s6 5 9 0 5-4 8-1" fill="none" stroke="#8ECAE6" stroke-width="2.4" stroke-linecap="round"/>`,
  kessel: `<path d="M11 8c-1-2 1-3 0-5M16 8c-1-2 1-3 0-5M21 8c-1-2 1-3 0-5" fill="none" stroke="#B8C0CC" stroke-width="2" stroke-linecap="round"/><path d="M4 11h24l-2 12a6 6 0 0 1-6 5H12a6 6 0 0 1-6-5z" fill="#4A4E69" ${S}/><rect x="3" y="9" width="26" height="4" rx="2" fill="#7D8A96" ${S}/><path d="M9 18c2 1 4 1 6 0s4-1 6 0" fill="none" stroke="#8BD450" stroke-width="2.4" stroke-linecap="round"/>`,
  kolben: `<path d="M12.5 3h7M13.5 3v8L5 26a2.5 2.5 0 0 0 2.2 3.5h17.6A2.5 2.5 0 0 0 27 26l-8.5-15V3" fill="#F2EEFA" ${S}/><path d="M9 20h14l3.3 6a1.5 1.5 0 0 1-1.3 2H7a1.5 1.5 0 0 1-1.3-2z" fill="#B5D33D"/><circle cx="14" cy="23.5" r="1.6" fill="#fff"/><circle cx="19" cy="25" r="1.1" fill="#fff"/>`,
  harz: `<path d="M16 3c-6 4-11 9-11 15a11 11 0 0 0 22 0c0-6-5-11-11-15z" fill="#F0A202" ${S}/><path d="M22 26c0 2 1 4 0 5" stroke="#F0A202" stroke-width="3" stroke-linecap="round"/><path d="M10 15a6.5 6.5 0 0 1 4-5" ${HI}/><circle cx="18" cy="20" r="2" fill="#8C5A12" opacity=".5"/>`,
  // Bananenplantage T28 (Teil 3): Fähigkeit, dann Bank (A), Reifezeit (B) und Markt (C)
  korb: `${mini(5, 0, 0.62, -20)}${mini(11, -1, 0.62, 15)}<path d="M4 15h24l-3.4 13H7.4z" fill="#C98A4B" ${S}/><path d="M6 20h20M7 24.5h18M12 15.5l1 12M20 15.5l-1 12" stroke="#8C5A3C" stroke-width="1.8"/><path d="M3 15h26" ${sw(4)}/><path d="M4 15h24" stroke="#E3AE72" stroke-width="1.6" stroke-linecap="round"/>`,
  sparschwein: `<path d="M8 24v5M12 25v4M20 25v4M24 23v6" ${sw(3)}/><path d="M9 9l1-5 4.5 3.5" fill="#FF8FAD" ${S}/><path d="M4 17c0-6 5-10 12-10 6 0 10 3 11.5 7.5l1.5.5v5l-2.5.5C25 25 21 27 16 27 9 27 4 23 4 17z" fill="#FF9EC4" ${S}/><ellipse cx="28" cy="17.5" rx="2.2" ry="3.2" fill="#FF7BA5" ${S2}/><circle cx="21.5" cy="14" r="1.5" fill="${K}"/><path d="M12.5 10.5h6" ${sw(2.6)}/><path d="M4 16c-2-1-2-4 0-4" fill="none" ${S2}/>`,
  kassenbuch: `<rect x="6" y="3.5" width="20" height="25" rx="2.5" fill="#2FBF71" ${S}/><path d="M10.5 4v24" ${S2}/><rect x="13" y="8" width="10" height="6" rx="1.5" fill="#FFF6E5" ${S2}/><path d="M14.5 19h7M14.5 22.5h5" stroke="#FFF6E5" stroke-width="2" stroke-linecap="round"/><path d="M20 28v3l2-1.5 2 1.5v-3" fill="#FF4D4F" ${S2}/>`,
  tresor: `<rect x="4" y="5" width="24" height="21" rx="3" fill="#7D8A96" ${S}/><path d="M8 26v3M24 26v3" ${sw(3.4)}/><rect x="7.5" y="8.5" width="17" height="14" rx="2" fill="#B8C0CC" ${S2}/><circle cx="16" cy="15.5" r="4.6" fill="#F2C14E" ${S2}/><path d="M16 11v9M11.5 15.5h9" ${S2}/><path d="M5 11h1.5M5 20h1.5" ${sw(2.4)}/>`,
  bankhaus: `<path d="M3 13L16 4l13 9z" fill="#F2C14E" ${S}/><rect x="5" y="13" width="22" height="3" fill="#FFF6E5" ${S2}/><path d="M8 16v9M13.3 16v9M18.7 16v9M24 16v9" stroke="${K}" stroke-width="5"/><path d="M8 16v9M13.3 16v9M18.7 16v9M24 16v9" stroke="#FFF6E5" stroke-width="2.2"/><rect x="3.5" y="25" width="25" height="4" rx="1" fill="#C98A4B" ${S}/>${mini(12.2, 5.2, 0.24)}`,
  dschungelbank: `<path d="M16 5V1.5l5 1.5-5 1.5" fill="#FF4D4F" ${S2}/><path d="M7 13a9 8 0 0 1 18 0z" fill="#2FBF71" ${S}/><rect x="4" y="13" width="24" height="3.5" rx="1" fill="#F2C14E" ${S2}/><rect x="6" y="16.5" width="20" height="9.5" fill="#FFF6E5" ${S}/><path d="M10 16.5v9M22 16.5v9" stroke="#F2C14E" stroke-width="3"/><path d="M13 26v-5a3 3 0 0 1 6 0v5z" fill="#8C5A3C" ${S2}/><rect x="3" y="26" width="26" height="3.5" rx="1" fill="#C98A4B" ${S}/><path d="M11 11c1-2.5 3-3.5 5-3.5" ${HI}/>`,
  duenger: `<path d="M8 9c-3 5-4 11-3 17 0 2 1.5 3 3.5 3h15c2 0 3.5-1 3.5-3 1-6 0-12-3-17z" fill="#D9B07A" ${S}/><path d="M8 9c1-2 0-4 1-6 4 1.5 10 1.5 14 0 1 2 0 4 1 6z" fill="#C9955A" ${S}/><path d="M8 9h16" ${S2}/><path d="M16 25v-6M16 20c-4 0-5-2-5-4.5 3 0 5 1.5 5 4.5zM16 21c4 0 5-2 5-4.5-3 0-5 1.5-5 4.5z" fill="#2FBF71" ${S2}/>`,
  kuehlkiste: `<path d="M4 12h24v15a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#4FC3F7" ${S}/><path d="M3 8a2 2 0 0 1 2-2h22a2 2 0 0 1 2 2v4H3z" fill="#E3F6FF" ${S}/><path d="M12 6V3.5h8V6" fill="none" ${S2}/><path d="M16 15v11M11.2 17.7l9.6 5.6M11.2 23.3l9.6-5.6" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`,
  staude: `<path d="M15 30c1-6 1-10 0-15" fill="none" stroke="${K}" stroke-width="6.5" stroke-linecap="round"/><path d="M15 30c1-6 1-10 0-15" fill="none" stroke="#8BBF4B" stroke-width="3" stroke-linecap="round"/><path d="M15 15C10 9 5 9 2 14c5-1.5 8-1 13 1zM15 15c5-6 10-6 14-1-5-1.5-9-1-14 1zM15 15C12 9 12 4 17 2c1 5 1 9-2 13z" fill="#2FBF71" ${S2}/>${mini(14, 14, 0.46, 10)}`,
  goldbanane: `<path d="M5 8l1.3 2.7L9 12l-2.7 1.3L5 16l-1.3-2.7L1 12l2.7-1.3zM27 20l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="#FFF3A3" ${S2}/>${bananeSvg("#FFB300", "#FFF8D0")}`,
  superstaude: `<path d="M9 30c1-5 1-8 0-12M23 30c-1-5-1-8 0-12M16 30V13" fill="none" stroke="${K}" stroke-width="5.5" stroke-linecap="round"/><path d="M9 30c1-5 1-8 0-12M23 30c-1-5-1-8 0-12M16 30V13" fill="none" stroke="#8BBF4B" stroke-width="2.4" stroke-linecap="round"/><path d="M9 18c-3-4-6-4-8-1 3-.5 5 0 8 1zM9 18c1-5 4-6 7-4-3 1-5 2-7 4zM23 18c3-4 6-4 8-1-3-.5-5 0-8 1zM23 18c-1-5-4-6-7-4 3 1 5 2 7 4zM16 13C12 8 8 8 6 11c4-1 7 0 10 2zM16 13c4-5 8-5 10-2-4-1-7 0-10 2zM16 13c-2-5-1-9 1-11 2 4 2 8-1 11z" fill="#2FBF71" ${S2}/>${mini(9.5, 14, 0.42, 5, "#FFB300")}`,
  marktstand: `<path d="M6 14v15M26 14v15" ${sw(3)}/><rect x="4" y="19" width="24" height="6" rx="1.5" fill="#C98A4B" ${S}/>${mini(9, 12.5, 0.34)}${mini(15, 12.5, 0.34, 20)}<path d="M4 5h24l2 7c0 2-1.7 3-3.3 3S23.5 14 23.5 12.5c0 1.5-1.6 2.5-3.7 2.5S16 14 16 12.5c0 1.5-1.7 2.5-3.8 2.5s-3.7-1-3.7-2.5C8.5 14 6.9 15 5.3 15S2 14 2 12z" fill="#FF4D4F" ${S}/><path d="M9.5 6l-1 6.5M16 6v6.5M22.5 6l1 6.5" stroke="#FFF6E5" stroke-width="3.2"/>`,
  preisschild: `<path d="M4 15L15 4h12a1.5 1.5 0 0 1 1.5 1.5V17L17.5 28.5a2 2 0 0 1-2.8 0L4 18a2 2 0 0 1 0-3z" fill="#FFF6E5" ${S}/><circle cx="23.5" cy="9" r="2.2" fill="${K}"/>${mini(7.5, 9.5, 0.46)}`,
  kundschaft: `<circle cx="10" cy="11" r="6" fill="#C98A4B" ${S}/><path d="M2 28c0-6 3.5-9.5 8-9.5s8 3.5 8 9.5z" fill="#3A7BD5" ${S}/><circle cx="21" cy="13" r="6" fill="#A9714B" ${S}/><path d="M13 29c0-6 3.5-8.5 8-8.5s8.5 2.5 8.5 8.5z" fill="#FF5C8A" ${S}/><path d="M18.5 13.5a3 3 0 0 0 5 0M8 11.5a2.5 2.5 0 0 0 3.5 0" fill="none" ${S2}/><path d="M22 3.5c1-1.5 3-1 3 .5 0 1.5-1.5 2.5-3 3.5-1.5-1-3-2-3-3.5 0-1.5 2-2 3-.5z" fill="#FF4D4F" ${S2}/>`,
  handelskarren: `${mini(3, 0, 0.52, -15)}${mini(9, -1.5, 0.52, 10)}${mini(15, 0, 0.52, 30)}<path d="M2 13h23l-2.5 10h-18z" fill="#C98A4B" ${S}/><path d="M4 18h20" stroke="#8C5A3C" stroke-width="1.8"/><path d="M24.5 14l5-3" ${sw(3)}/><circle cx="9" cy="25" r="4" fill="#5C6670" ${S}/><circle cx="19.5" cy="25" r="4" fill="#5C6670" ${S}/><circle cx="9" cy="25" r="1.2" fill="#FFF6E5"/><circle cx="19.5" cy="25" r="1.2" fill="#FFF6E5"/>`,
  boerse: `<rect x="3" y="4" width="26" height="19" rx="2.5" fill="#1E4D3A" ${S}/><path d="M7 18l5-5 4 3 8-8" fill="none" stroke="#7CFF9B" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M19.5 8H24v4.5" fill="none" stroke="#7CFF9B" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 23l-3 6M22 23l3 6" ${sw(3)}/>${mini(12, 15.5, 0.46)}`,
} as const satisfies Record<string, string>;

export type PropName = keyof typeof PROP_SVG;
export const PROP_NAMES = Object.keys(PROP_SVG) as PropName[];
export function isProp(name: string): name is PropName { return name in PROP_SVG; }

/** Vollständiges SVG-Dokument (für Bilder auf der Leinwand). */
function svgDoc(name: PropName, px: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="-1 -1 34 34">${PROP_SVG[name]}</svg>`;
}

const images = new Map<string, HTMLImageElement>();
/** Rasterbild einer Requisite (lädt beim ersten Aufruf, danach aus dem Zwischenspeicher). */
export function propImage(name: string): HTMLImageElement | null {
  if (!isProp(name) || typeof Image === "undefined") return null;
  let img = images.get(name);
  if (!img) {
    img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgDoc(name, 96));
    images.set(name, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

/** Alle Requisiten vorab laden (beim Start), damit beim ersten Upgrade nichts fehlt. */
export function preloadProps(): void { for (const n of PROP_NAMES) propImage(n); }
