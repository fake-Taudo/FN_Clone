// Eigene Icon-Sprache (4.6): dicke Kontur, satte Füllung, 32×32-Raster. Keine fremden Icon-Sätze.
import { PROP_SVG, bananeSvg } from "../render/props";

import { bildAdresse } from "../kunst/stil";
import { hatSymbol, symbol } from "../kunst/symbole";
const K = "#2B2D42";
const S = `stroke="${K}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;

/** Affenkopf als Grundlage der Emotes: Ohren, Kopf, helles Gesicht. */
const FACE = `<circle cx="6" cy="15.5" r="4" fill="#C98A4B" ${S} stroke-width="2"/><circle cx="26" cy="15.5" r="4" fill="#C98A4B" ${S} stroke-width="2"/><circle cx="16" cy="16" r="12" fill="#A9714B" ${S}/><ellipse cx="16" cy="18.5" rx="8.5" ry="7.5" fill="#FFE8C2"/>`;

/** Banane (Währung) im 32er-Raster, auch Baustein für „Verkaufen“ und „Senden“. */
const BANANE = bananeSvg("#FFD60A", "#FFF3A3", 2.6);

const P: Record<string, string> = {
  zurueck: `<path d="M22 6L12 16l10 10" fill="none" ${S} stroke-width="4"/>`,
  zahnrad: `<path d="M14 3h4l.8 3.6 2.6 1.1 3.1-2 2.8 2.8-2 3.1 1.1 2.6L30 14v4l-3.6.8-1.1 2.6 2 3.1-2.8 2.8-3.1-2-2.6 1.1L18 30h-4l-.8-3.6-2.6-1.1-3.1 2-2.8-2.8 2-3.1-1.1-2.6L2 18v-4l3.6-.8 1.1-2.6-2-3.1 2.8-2.8 3.1 2 2.6-1.1z" fill="#F2C14E" ${S}/><circle cx="16" cy="16" r="4.5" fill="#FFF6E5" ${S}/>`,
  flagge: `<path d="M8 29V4" fill="none" ${S} stroke-width="3"/><path d="M8.5 5c5-2.5 8 2.5 15 0v12c-7 2.5-10-2.5-15 0z" fill="#fff" ${S}/>`,
  haus: `<path d="M4 16L16 5l12 11" fill="none" ${S} stroke-width="3"/><path d="M8 14v13h16V14" fill="#E0863C" ${S}/><rect x="13" y="19" width="6" height="8" rx="1.5" fill="#FFF6E5" ${S} stroke-width="2"/>`,
  muell: `<path d="M8 11h16l-1.6 16.5a2 2 0 0 1-2 1.8h-8.8a2 2 0 0 1-2-1.8z" fill="#C9CBD1" ${S}/><path d="M5.5 10.5h21M12.5 10V6.5a1.5 1.5 0 0 1 1.5-1.5h4a1.5 1.5 0 0 1 1.5 1.5V10" fill="none" ${S}/><path d="M13.5 16l.6 8.5M18.5 16l-.6 8.5" fill="none" ${S} stroke-width="2"/>`,
  auge: `<path d="M2.5 16c4-6.5 8.8-9.5 13.5-9.5s9.5 3 13.5 9.5c-4 6.5-8.8 9.5-13.5 9.5S6.5 22.5 2.5 16z" fill="#fff" ${S}/><circle cx="16" cy="16" r="5" fill="#2FBF4A" ${S} stroke-width="2.2"/><circle cx="16" cy="16" r="1.8" fill="${K}"/>`,
  karte: `<path d="M3 8l8-3 10 3 8-3v19l-8 3-10-3-8 3z" fill="#C9F2A6" ${S}/><path d="M11 5v19M21 8v19" fill="none" ${S} stroke-width="2"/><path d="M14 13l4 4M18 13l-4 4" stroke="#FF4D4F" stroke-width="2.4" stroke-linecap="round"/>`,
  spielen: `<circle cx="16" cy="16" r="13" fill="#2FBF71" ${S}/><path d="M13 10l9 6-9 6z" fill="#fff" ${S} stroke-width="2.2"/>`,
  siegel: `<circle cx="16" cy="14" r="10" fill="#FFC93C" ${S}/><path d="M10 22l-2 7 4-2 2 3 2-6M22 22l2 7-4-2-2 3-2-6" fill="#E0863C" ${S} stroke-width="2"/><path d="M12 14l3 3 5-6" fill="none" stroke="${K}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  download: `<path d="M16 4v15M10 13l6 6 6-6" fill="none" ${S} stroke-width="3"/><path d="M5 21v5h22v-5" fill="none" ${S} stroke-width="3"/>`,
  upload: `<path d="M16 20V5M10 11l6-6 6 6" fill="none" ${S} stroke-width="3"/><path d="M5 21v5h22v-5" fill="none" ${S} stroke-width="3"/>`,
  buch: `<path d="M16 8c-3-2.5-7-3-11-2v19c4-1 8-.5 11 2 3-2.5 7-3 11-2V6c-4-1-8-.5-11 2z" fill="#FFF6E5" ${S}/><path d="M16 8v19" fill="none" ${S} stroke-width="2.2"/><path d="M8.5 11c2-.4 3.8-.1 5 .6M8.5 15c2-.4 3.8-.1 5 .6M18.5 11.6c1.2-.7 3-1 5-.6" fill="none" stroke="#2FBF71" stroke-width="2" stroke-linecap="round"/><path d="M23 4v7l-2-1.5-2 1.5V4.5" fill="#FF5C8A" ${S} stroke-width="1.8"/>`,
  profil: `<circle cx="16" cy="16" r="13" fill="#FFE8C2" ${S}/><circle cx="7.5" cy="14" r="3" fill="#C98A4B" ${S} stroke-width="2"/><circle cx="24.5" cy="14" r="3" fill="#C98A4B" ${S} stroke-width="2"/><ellipse cx="16" cy="17" rx="7.5" ry="7" fill="#C98A4B" ${S} stroke-width="2"/><ellipse cx="16" cy="19" rx="5" ry="4" fill="#FFE8C2" ${S} stroke-width="1.8"/><circle cx="13" cy="15" r="1.4" fill="${K}"/><circle cx="19" cy="15" r="1.4" fill="${K}"/><path d="M14 20c1.2 1 2.8 1 4 0" fill="none" stroke="${K}" stroke-width="1.6" stroke-linecap="round"/>`,
  teilen: `<circle cx="23.5" cy="7.5" r="4" fill="#19D3C5" ${S}/><circle cx="8.5" cy="16" r="4" fill="#19D3C5" ${S}/><circle cx="23.5" cy="24.5" r="4" fill="#19D3C5" ${S}/><path d="M12 14l8-4.5M12 18l8 4.5" fill="none" ${S} stroke-width="2.4"/>`,
  geschenk: `<rect x="5" y="13" width="22" height="14" rx="2.5" fill="#FF5C8A" ${S}/><rect x="3.5" y="9" width="25" height="6" rx="2" fill="#FF8FAD" ${S}/><path d="M16 9v18" stroke="#FFC93C" stroke-width="4"/><path d="M16 9c-2-5-8-6-8-2.5S13 9 16 9zM16 9c2-5 8-6 8-2.5S19 9 16 9z" fill="#FFC93C" ${S} stroke-width="2"/>`,
  fortsetzen: `<path d="M5 7h9l2.5 3H27v16H5z" fill="#C9F2A6" ${S}/><path d="M13 13.5l7.5 4.5-7.5 4.5z" fill="#2FBF71" ${S} stroke-width="2"/>`,
  pokal: `<path d="M10 5h12v7a6 6 0 0 1-12 0z" fill="#FFC93C" ${S}/><path d="M10 7H5.5c0 4 1.8 6 4.7 6.5M22 7h4.5c0 4-1.8 6-4.7 6.5" fill="none" ${S} stroke-width="2.2"/><path d="M16 18v5M10.5 27h11l-1.5-4h-8z" fill="#E0863C" ${S}/>`,
  uhr: `<circle cx="16" cy="16" r="12" fill="#FFF6E5" ${S}/><path d="M16 9v7l5 3" fill="none" ${S} stroke-width="3"/>`,
  stift: `<path d="M6 26l1.5-6L21 6.5l4.5 4.5L12 24.5z" fill="#F2C14E" ${S}/><path d="M18 9.5l4.5 4.5" ${S}/><path d="M6 26l1.5-6 4.5 4.5z" fill="#FFE8C2" ${S} stroke-width="2"/>`,
  zufall: `<rect x="5" y="5" width="22" height="22" rx="5" fill="#fff" ${S}/><circle cx="11" cy="11" r="2" fill="${K}"/><circle cx="21" cy="11" r="2" fill="${K}"/><circle cx="16" cy="16" r="2" fill="${K}"/><circle cx="11" cy="21" r="2" fill="${K}"/><circle cx="21" cy="21" r="2" fill="${K}"/>`,
  vollbild: `<path d="M5 12V5h7M20 5h7v7M27 20v7h-7M12 27H5v-7" fill="none" ${S} stroke-width="3"/>`,
  ton: `<path d="M4 12h6l8-6v20l-8-6H4z" fill="#FFC93C" ${S}/><path d="M22 11.5c1.6 1.2 2.4 2.7 2.4 4.5s-.8 3.3-2.4 4.5M25 7.5c3 2.3 4.5 5.1 4.5 8.5s-1.5 6.2-4.5 8.5" fill="none" ${S} stroke-width="2.8"/>`,
  herz: `<path d="M16 27C9 22 4 17.5 4 12a6 6 0 0 1 12-1.5A6 6 0 0 1 28 12c0 5.5-5 10-12 15z" fill="#FF5C8A" ${S}/><path d="M8.5 10.5a3 3 0 0 1 3-2.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>`,
  /** Währung (Teil 3): Banane mit braunem Schaft, ersetzt die frühere Münze überall. */
  banane: BANANE,
  reifbanane: BANANE + `<circle cx="20.6" cy="13" r="1.7" fill="#8A5A2B"/><circle cx="18.2" cy="18.6" r="1.4" fill="#8A5A2B"/><circle cx="12.4" cy="22.4" r="1.5" fill="#8A5A2B"/>`,
  faulbanane: bananeSvg("#8A7A3C", "#A8965A", 2.6) + `<circle cx="20.5" cy="14" r="1.6" fill="#4A3A1C"/><circle cx="16" cy="21" r="1.4" fill="#4A3A1C"/><circle cx="8.5" cy="8" r="1.7" fill="${K}"/><path d="M6 6.4l2 .8M11 6.4l-2 .8" stroke="${K}" stroke-width="1.4" stroke-linecap="round"/>`,
  ballon: `<path d="M16 3.5c-5.6 0-9.5 4.4-9.5 10 0 6 4.6 10.6 9.5 11.6 4.9-1 9.5-5.6 9.5-11.6 0-5.6-3.9-10-9.5-10z" fill="#19D3C5" ${S}/><path d="M14 25.2l2-1.4 2 1.4-1 1.8h-2z" fill="#19D3C5" ${S} stroke-width="2"/><path d="M16 27c-1.2 1.4 1 2.2-.4 3.6" fill="none" ${S} stroke-width="2"/><path d="M11 9.5c1-2.2 2.8-3.4 4.6-3.6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>`,
  platzer: `<path d="M17.5 3.3L20.0 8.9L25.1 8.8L24.3 13.7L28.7 17.5L23.1 20.0L23.2 25.1L18.3 24.3L14.5 28.7L12.0 23.1L6.9 23.2L7.7 18.3L3.3 14.5L8.9 12.0L8.8 6.9L13.7 7.7z" fill="#FF8FAD" ${S}/><circle cx="16" cy="16" r="3.4" fill="#FFF6E5" ${S} stroke-width="2"/>`,
  runde: `<path d="M8 28V5" fill="none" ${S}/><path d="M8 6h15l-3.5 5L23 16H8z" fill="#19D3C5" ${S}/><circle cx="8" cy="28" r="2" fill="${K}"/>`,
  pause: `<rect x="7" y="6" width="6.5" height="20" rx="2.5" fill="#fff" ${S}/><rect x="18.5" y="6" width="6.5" height="20" rx="2.5" fill="#fff" ${S}/>`,
  weiter: `<path d="M10 6l15 10-15 10z" fill="#fff" ${S}/>`,
  vorlauf: `<path d="M4 8l11 8-11 8zM16 8l11 8-11 8z" fill="#fff" ${S}/>`,
  auto: `<path d="M24.5 11.5A9.5 9.5 0 1 0 25.5 18" fill="none" ${S} stroke-width="3"/><path d="M26.5 5.5v7h-7" fill="none" ${S} stroke-width="3"/><path d="M12.5 20l3.5-9 3.5 9M13.7 17h4.6" fill="none" stroke="${K}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  info: `<circle cx="16" cy="16" r="12" fill="#8ECAE6" ${S}/><path d="M16 14.5v8" ${S} stroke-width="3.4"/><circle cx="16" cy="9.6" r="2.1" fill="${K}"/>`,
  schloss: `<path d="M10.5 14v-3.5a5.5 5.5 0 0 1 11 0V14" fill="none" ${S} stroke-width="3"/><rect x="6.5" y="13.5" width="19" height="14" rx="3.5" fill="#F2C14E" ${S}/><circle cx="16" cy="19.5" r="2" fill="${K}"/><path d="M16 21v3" ${S}/>`,
  verkaufen: `<g transform="translate(-3.5 3.6) scale(.9)">${BANANE}</g><path d="M26 15.5V4.5M21.8 8.6L26 4.2l4.2 4.4" fill="none" ${S} stroke-width="3"/>`,
  hand: `<path d="M12.5 17V6.5a2.6 2.6 0 0 1 5.2 0V14l6.6 1.6c2 .5 3.2 2.2 2.9 4.2l-.9 5.2c-.4 2.4-2.2 4-4.6 4h-5.2c-1.9 0-3.4-.8-4.5-2.3L6.3 19.6c-1.6-2.2 1.2-4.6 3.2-2.9z" fill="#C98A4B" ${S}/><path d="M17.7 14v4M21.5 15v3.6" fill="none" ${S} stroke-width="2"/>`,
  schliessen: `<path d="M9 9l14 14M23 9L9 23" ${S} stroke-width="3.6"/>`,
  stern: `<path d="M16 4l3.6 7.6 8.2 1-6 5.7 1.6 8.2L16 22.4 8.6 26.5l1.6-8.2-6-5.7 8.2-1z" fill="#F2C14E" ${S}/>`,
  // Zielmodi
  erster: `<path d="M4 16h17" ${S} stroke-width="3"/><path d="M17 9l8 7-8 7" fill="none" ${S} stroke-width="3"/><circle cx="27" cy="16" r="3" fill="#FF4D4F" ${S} stroke-width="2"/>`,
  letzter: `<path d="M11 16h17" ${S} stroke-width="3"/><path d="M15 9l-8 7 8 7" fill="none" ${S} stroke-width="3"/><circle cx="5" cy="16" r="3" fill="#FF4D4F" ${S} stroke-width="2"/>`,
  staerkster: `<rect x="6" y="9" width="20" height="16" rx="4" fill="#8D99AE" ${S}/><rect x="10" y="5" width="12" height="6" rx="2" fill="#B8C0CC" ${S}/><path d="M11 17h10M16 13v8" stroke="#FF4D4F" stroke-width="3" stroke-linecap="round"/>`,
  naechster: `<circle cx="16" cy="16" r="11" fill="none" ${S}/><circle cx="16" cy="16" r="6" fill="none" ${S}/><circle cx="16" cy="16" r="2.4" fill="#FF4D4F" ${S} stroke-width="1.6"/>`,
  manuell: `<path d="M16 4v6M16 22v6M4 16h6M22 16h6" ${S} stroke-width="3"/><circle cx="16" cy="16" r="8" fill="none" stroke="#FF4D4F" stroke-width="3"/><circle cx="16" cy="16" r="2.2" fill="${K}"/>`,
  vorn: `<path d="M3 22c5 0 7-8 13-8s8 8 13 8" fill="none" stroke="#C79B5C" stroke-width="5" stroke-linecap="round"/><circle cx="24" cy="13" r="4.5" fill="#6C757D" ${S}/><path d="M22.5 13h3" stroke="#FF4D4F" stroke-width="2"/>`,
  nah: `<rect x="5" y="16" width="9" height="11" rx="2.5" fill="#A9714B" ${S}/><path d="M3 22c6 0 7-6 13-6s8 6 13 6" fill="none" stroke="#C79B5C" stroke-width="5" stroke-linecap="round"/><circle cx="18" cy="13" r="4.5" fill="#6C757D" ${S}/>`,
  verstreut: `<circle cx="8" cy="20" r="3.6" fill="#6C757D" ${S} stroke-width="2"/><circle cx="16" cy="12" r="3.6" fill="#6C757D" ${S} stroke-width="2"/><circle cx="24" cy="21" r="3.6" fill="#6C757D" ${S} stroke-width="2"/><path d="M3 27h26" stroke="#C79B5C" stroke-width="3" stroke-linecap="round"/>`,
  // Eigenschaften
  flieger: `<path d="M5 13h22" ${S} stroke-width="3"/><path d="M16 13v4" ${S}/><rect x="10" y="17" width="12" height="9" rx="4" fill="#8ECAE6" ${S}/><circle cx="16" cy="13" r="2.2" fill="#B8C0CC" ${S} stroke-width="1.6"/>`,
  getarnt: `<path d="M3 16c4-6 8.5-9 13-9s9 3 13 9c-4 6-8.5 9-13 9s-9-3-13-9z" fill="#fff" ${S} stroke-dasharray="4 3"/><circle cx="16" cy="16" r="4.5" fill="#9B5DE5" ${S} stroke-width="2"/>`,
  immun: `<path d="M16 3.5l10 4v7.5c0 6.5-4.5 11-10 13.5-5.5-2.5-10-7-10-13.5V7.5z" fill="#B8C0CC" ${S}/><path d="M11.5 12.5l9 9M20.5 12.5l-9 9" stroke="#FF4D4F" stroke-width="3.2" stroke-linecap="round"/>`,
  boss: `<path d="M5 24l-1.5-14 7 5.5L16 6l5.5 9.5 7-5.5L27 24z" fill="#F2C14E" ${S}/><rect x="5" y="23" width="22" height="4.5" rx="2" fill="#E0863C" ${S}/>`,
  waechter: `<circle cx="16" cy="16" r="11" fill="#8D99AE" ${S}/><path d="M16 8v16M8 16h16" stroke="${K}" stroke-width="2.4" stroke-linecap="round"/><circle cx="16" cy="16" r="4.5" fill="#F2C14E" ${S} stroke-width="2"/>`,
  spezial: `<path d="M16 3l3 8.5 9 .5-7 5.6 2.5 8.6L16 21l-7.5 5.2L11 17.6 4 12l9-.5z" fill="#FF5C8A" ${S}/>`,
  regenerierend: `<circle cx="16" cy="16" r="12" fill="#2FBF71" ${S}/><path d="M16 9v14M9 16h14" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
  gedaempft: `<rect x="5" y="8" width="22" height="16" rx="5" fill="#6C757D" ${S}/><path d="M10 13h12M10 19h12" stroke="#B8C0CC" stroke-width="2.6" stroke-linecap="round"/>`,
  elite: `<path d="M16 3l3.4 6.8 7.6 1.1-5.5 5.3 1.3 7.5L16 20.2l-6.8 3.5 1.3-7.5L5 10.9l7.6-1.1z" fill="#FFC93C" ${S}/><circle cx="16" cy="13.5" r="2.4" fill="#E0863C"/>`,
  // Schadensarten
  stich: `<path d="M5 27L21 11" ${S} stroke-width="3.2"/><path d="M19 6l8-1-1 8-4.5-2.5z" fill="#B8C0CC" ${S}/>`,
  wucht: `<rect x="5" y="6" width="16" height="11" rx="3" fill="#A9714B" ${S}/><path d="M13 17v10" ${S} stroke-width="3.4"/><path d="M23 9l4-2M23 14l4 2" ${S}/>`,
  energie: `<path d="M18 3L7 18h8l-2 11 12-16h-8z" fill="#F2C14E" ${S}/>`,
  hitze: `<path d="M16 29c-6 0-9-4-9-8.5 0-5 4-7.5 4.5-12.5 3 2 4 4.5 4 7 1.5-1.5 2-3.5 1.5-6 4 2.5 8 6.5 8 11.5S22 29 16 29z" fill="#FF7A3D" ${S}/><path d="M16 26c-2.5 0-3.5-1.8-3.5-3.5 0-2 1.5-3 2-5 2 1.5 5 3.5 5 5.5S18.5 26 16 26z" fill="#FFC93C"/>`,
  frost: `<path d="M16 3v26M4.7 9.5l22.6 13M4.7 22.5l22.6-13" stroke="#8ECAE6" stroke-width="5" stroke-linecap="round"/><path d="M16 3v26M4.7 9.5l22.6 13M4.7 22.5l22.6-13" stroke="${K}" stroke-width="1.6" stroke-linecap="round"/>`,
  saeure: `<path d="M16 3c4 6 9 11 9 16.5a9 9 0 0 1-18 0C7 14 12 9 16 3z" fill="#8BD450" ${S}/><circle cx="13" cy="19" r="2.2" fill="#fff" opacity=".8"/>`,
  explosion: `<path d="M16 2l3 7 7-3-3 7 7 3-7 3 3 7-7-3-3 7-3-7-7 3 3-7-7-3 7-3-3-7 7 3z" fill="#FF4D4F" ${S}/><circle cx="16" cy="16" r="4.5" fill="#FFC93C"/>`,
  natur: `<path d="M6 26c0-12 8-20 21-21-1 13-9 21-21 21z" fill="#2FBF71" ${S}/><path d="M7 25c5-6 9-10 14-13" fill="none" ${S} stroke-width="2"/>`,
  land: `<path d="M3 24c4-2 6-8 10-8s5 5 8 5 5-3 8-3v8H3z" fill="#2FBF71" ${S}/>`,
  wasser: `<path d="M3 13c3-3 5-3 8 0s5 3 8 0 5-3 8 0M3 21c3-3 5-3 8 0s5 3 8 0 5-3 8 0" fill="none" stroke="#3DA9FC" stroke-width="3.6" stroke-linecap="round"/>`,
  reichweite: `<circle cx="16" cy="16" r="12" fill="#19D3C5" fill-opacity=".25" ${S} stroke-dasharray="4 3"/><circle cx="16" cy="16" r="3" fill="${K}"/>`,
  faehigkeit: `<circle cx="16" cy="16" r="12" fill="#9B5DE5" ${S}/><path d="M17.5 6l-7 11h5l-1.5 9 7-11h-5z" fill="#FFC93C" ${S} stroke-width="1.8"/>`,
  menue: `<path d="M7 9h18M7 16h18M7 23h18" ${S} stroke-width="3.4"/>`,
  neustart: `<path d="M24.5 11.5A9.5 9.5 0 1 0 25.5 18" fill="none" ${S} stroke-width="3"/><path d="M26.5 5.5v7h-7" fill="none" ${S} stroke-width="3"/>`,
  // Koop (12)
  zusammen: `<circle cx="21" cy="11.5" r="6" fill="#19D3C5" ${S}/><path d="M11.5 29c0-6 4-9.5 9.5-9.5s9.5 3.5 9.5 9.5z" fill="#19D3C5" ${S}/><circle cx="11" cy="14" r="6" fill="#FFC93C" ${S}/><path d="M1.5 30c0-6 4-9.5 9.5-9.5s9.5 3.5 9.5 9.5z" fill="#FFC93C" ${S}/>`,
  senden: `<g transform="translate(-3.5 5) scale(.84)">${BANANE}</g><path d="M19.5 20.5h10M25.4 15.9l4.5 4.6-4.5 4.6" fill="none" ${S} stroke-width="3"/>`,
  chat: `<path d="M6 6h20a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H15l-6.5 5v-5H6a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z" fill="#fff" ${S}/><circle cx="10.5" cy="14.5" r="2" fill="${K}"/><circle cx="16" cy="14.5" r="2" fill="${K}"/><circle cx="21.5" cy="14.5" r="2" fill="${K}"/>`,
  krone: `<path d="M4.5 24L3 10.5l7 5.5 6-9.5 6 9.5 7-5.5L27.5 24z" fill="#FFC93C" ${S}/><rect x="4.5" y="23" width="23" height="4.5" rx="2" fill="#E0863C" ${S}/>`,
  haken: `<path d="M6 16.5l6.5 6.5L26 9.5" fill="none" stroke="${K}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 16.5l6.5 6.5L26 9.5" fill="none" stroke="#2FBF71" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  signal: `<rect x="4" y="19" width="6" height="9" rx="2" fill="#2FBF71" ${S} stroke-width="2"/><rect x="13" y="13" width="6" height="15" rx="2" fill="#2FBF71" ${S} stroke-width="2"/><rect x="22" y="6" width="6" height="22" rx="2" fill="#2FBF71" ${S} stroke-width="2"/>`,
  kopieren: `<rect x="10" y="9" width="16" height="19" rx="3" fill="#fff" ${S}/><path d="M7 22H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1" fill="none" ${S}/>`,
  einfuegen: `<rect x="5" y="6" width="22" height="23" rx="3" fill="#E8C98F" ${S}/><rect x="10.5" y="3" width="11" height="6" rx="2" fill="#fff" ${S} stroke-width="2.2"/><path d="M10 15h12M10 20h12M10 25h7" stroke="${K}" stroke-width="2.4" stroke-linecap="round"/>`,
  achtung: `<path d="M16 3.5l13.5 23.5h-27z" fill="#FFC93C" ${S}/><path d="M16 11.5v8" stroke="${K}" stroke-width="3.4" stroke-linecap="round"/><circle cx="16" cy="23.5" r="2" fill="${K}"/>`,
  hilfe: `<circle cx="16" cy="16" r="12.5" fill="#FF4D4F" ${S}/><path d="M16 8.5v10" stroke="#fff" stroke-width="3.8" stroke-linecap="round"/><circle cx="16" cy="23.5" r="2.2" fill="#fff"/>`,
  bauen: `<path d="M18.5 12.5L5.5 25.5l3 3 13-13" fill="#A9714B" ${S}/><path d="M13.5 8l5.5-4.5 9.5 9.5-4.5 5.5-3-3-3 1-3.5-3.5 1-3z" fill="#8D99AE" ${S}/>`,
  tuer: `<path d="M6 4h13v24H6z" fill="#A9714B" ${S}/><circle cx="15.5" cy="16.5" r="1.6" fill="#FFC93C"/><path d="M19 16h10M25 11.5l4.5 4.5-4.5 4.5" fill="none" ${S} stroke-width="3"/>`,
  // Teil 4: Leiste, Panel, Endbildschirme
  alle: `<rect x="4" y="4" width="10.5" height="10.5" rx="3" fill="#6EDC84" ${S}/><rect x="17.5" y="4" width="10.5" height="10.5" rx="3" fill="#FFD60A" ${S}/><rect x="4" y="17.5" width="10.5" height="10.5" rx="3" fill="#FF8FB0" ${S}/><rect x="17.5" y="17.5" width="10.5" height="10.5" rx="3" fill="#8ECAE6" ${S}/>`,
  pfeillinks: `<path d="M21 5L9 16l12 11z" fill="#FFF3D9" ${S} stroke-width="3"/>`,
  pfeilrechts: `<path d="M11 5l12 11-12 11z" fill="#FFF3D9" ${S} stroke-width="3"/>`,
  schichten: `<path d="M16 28.5c-6-1.2-10-6-10-12.5C6 9 10.4 4 16 4s10 5 10 12c0 6.500-4 11.300-10 12.500z" fill="#FF6B5E" ${S}/><path d="M16 24.500c-3.800-.9-6.500-4.200-6.500-8.500C9.500 11 12.300 7.800 16 7.800s6.500 3.200 6.500 8.200c0 4.300-2.700 7.600-6.500 8.500z" fill="#FFD60A" stroke="${K}" stroke-width="1.800"/><path d="M16 20.500c-1.900-.6-3.200-2.300-3.200-4.700 0-2.600 1.400-4.200 3.200-4.200s3.200 1.600 3.200 4.200c0 2.400-1.300 4.100-3.200 4.700z" fill="#6EDC84" stroke="${K}" stroke-width="1.600"/>`,
  schaden: `<path d="M16 2.500l3.300 6.700 6.700-3-2.600 7L30 16l-6.600 2.800 2.600 7-6.700-3L16 29.500l-3.300-6.700-6.700 3 2.600-7L2 16l6.600-2.800-2.600-7 6.700 3z" fill="#FF9A3D" ${S}/><circle cx="16" cy="16" r="4" fill="#FFF3D9" stroke="${K}" stroke-width="2"/>`,
  funke: `<path d="M13.500 2.800h5l.7 3.200 2.700 1.100 2.800-1.800 3.500 3.500-1.800 2.800 1.100 2.700 3 .7v5l-3 .7-1.100 2.700 1.800 2.800-3.500 3.500-2.800-1.800-2.700 1.100-.7 3h-5l-.7-3-2.700-1.100-2.800 1.800-3.500-3.500 1.800-2.800L4.500 20.700l-3-.7v-5l3-.7 1.100-2.700-1.800-2.800 3.500-3.500 2.800 1.800L12.800 6z" fill="#FFC93C" ${S} stroke-width="2.200"/><path d="M18 7.500l-6.500 9.700h4.200L14.200 25l7-10h-4.600z" fill="#fff" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>`,
  medaille: `<path d="M10 3l4 9M22 3l-4 9" stroke="#FF3B6B" stroke-width="5"/><path d="M10 3l4 9M22 3l-4 9" fill="none" stroke="${K}" stroke-width="1.400" transform="translate(-2.600 1)"/><circle cx="16" cy="20" r="9" fill="#FFC93C" ${S}/><path d="M12 23c.5-5 3-7.500 8-8-.5 5-3 7.500-8 8z" fill="#2FBF4A" stroke="${K}" stroke-width="1.800" stroke-linejoin="round"/>`,
  truhe: `<path d="M4 14c0-5 3.500-8 12-8s12 3 12 8v2H4z" fill="#A9714B" ${S}/><path d="M4 16h24v11H4z" fill="#8A5A36" ${S}/><path d="M4 16h24" ${S}/><rect x="13" y="13.500" width="6" height="7" rx="1.500" fill="#FFC93C" ${S} stroke-width="2.200"/>`,
  bluete: `${[0, 60, 120, 180, 240, 300].map((w) => `<ellipse cx="16" cy="8" rx="5" ry="6.200" fill="#FFB800" ${S} stroke-width="2.200" transform="rotate(${w} 16 16)"/>`).join("")}<circle cx="16" cy="16" r="5" fill="#2FBF4A" ${S} stroke-width="2.200"/>`,
  teilenios: `<path d="M10 13H6v15h20V13h-4" fill="#FFF3D9" ${S}/><path d="M16 20V4M10.500 9L16 3.500 21.500 9" fill="none" ${S} stroke-width="3"/>`,
  zumhome: `<rect x="4" y="4" width="24" height="24" rx="6" fill="#FFF3D9" ${S}/><path d="M16 10v12M10 16h12" ${S} stroke-width="3.400"/>`,
  // Emotes: acht Affen-Gesichter (12.3)
  emo_lachen: `${FACE}<path d="M10.5 15.5q2-2.5 4 0M17.5 15.5q2-2.5 4 0" fill="none" stroke="${K}" stroke-width="2.2" stroke-linecap="round"/><path d="M11 19.5q5 6.5 10 0z" fill="#C03A3C" ${S} stroke-width="2"/>`,
  emo_staunen: `${FACE}<circle cx="12.5" cy="15" r="2.1" fill="#fff" ${S} stroke-width="1.6"/><circle cx="19.5" cy="15" r="2.1" fill="#fff" ${S} stroke-width="1.6"/><circle cx="12.5" cy="15" r=".9" fill="${K}"/><circle cx="19.5" cy="15" r=".9" fill="${K}"/><ellipse cx="16" cy="22" rx="2.3" ry="2.8" fill="#C03A3C" ${S} stroke-width="2"/>`,
  emo_jubel: `<path d="M4 9l2.5-6M28 9l-2.5-6" stroke="#C98A4B" stroke-width="4" stroke-linecap="round"/>${FACE}<path d="M10.5 15q2-2.5 4 0M17.5 15q2-2.5 4 0" fill="none" stroke="${K}" stroke-width="2.2" stroke-linecap="round"/><path d="M10.5 19q5.5 7.5 11 0z" fill="#C03A3C" ${S} stroke-width="2"/><path d="M27 18l1.5 1.5M5 18l-1.5 1.5" stroke="#FFC93C" stroke-width="2.4" stroke-linecap="round"/>`,
  emo_traurig: `${FACE}<circle cx="12.5" cy="15.5" r="1.5" fill="${K}"/><circle cx="19.5" cy="15.5" r="1.5" fill="${K}"/><path d="M12.5 23.5q3.5-3.5 7 0" fill="none" stroke="${K}" stroke-width="2.2" stroke-linecap="round"/><path d="M11 18.5q-1.5 2.5 0 3.5 1.5-1 0-3.5z" fill="#8ECAE6" stroke="${K}" stroke-width="1.2"/>`,
  aura: `<circle cx="16" cy="16" r="13" fill="none" stroke="#7B61FF" stroke-width="2.4" stroke-dasharray="4 3"/><circle cx="16" cy="16" r="8.5" fill="#CBB8FF" ${S}/><circle cx="16" cy="16" r="3.5" fill="#7B61FF" ${S} stroke-width="2"/>`,
  hindernis: `<path d="M3 26l5-10 5 3 4-9 6 6 6 10z" fill="#9C8F7A" ${S}/><path d="M13 19l2 7M20 15l-1 11" fill="none" stroke="${K}" stroke-width="1.8" stroke-linecap="round"/>`,
  portal: `<ellipse cx="16" cy="16" rx="10" ry="13" fill="#3DD6D0" ${S}/><path d="M16 9c-4 0-6 3-5 6s5 3 6 0-1-4-3-3" fill="none" stroke="#FFF6E5" stroke-width="2.4" stroke-linecap="round"/>`,
  weiche: `<path d="M16 29V17M16 17L7 6M16 17l9-11" fill="none" ${S} stroke-width="4"/><path d="M4 9l3-5 4 3M28 9l-3-5-4 3" fill="none" ${S} stroke-width="2.6"/><circle cx="16" cy="17" r="3" fill="#F2C14E" ${S} stroke-width="2"/>`,
  sand: `<path d="M2 24q7-9 14-3t14-2v8H2z" fill="#E8C27A" ${S}/><path d="M12 12q4-4 8 0t-4 6-4-6z" fill="none" stroke="#B5833A" stroke-width="2.4" stroke-linecap="round"/>`,
  emo_grummel: `${FACE}<path d="M10 12.5l4.5 2M22 12.5l-4.5 2" stroke="${K}" stroke-width="2.4" stroke-linecap="round"/><circle cx="12.5" cy="16" r="1.4" fill="${K}"/><circle cx="19.5" cy="16" r="1.4" fill="${K}"/><path d="M12 22.5l2-1.2 2 1.2 2-1.2 2 1.2" fill="none" stroke="${K}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  emo_cool: `${FACE}<path d="M8.5 14h15" stroke="${K}" stroke-width="2.2"/><rect x="9" y="13" width="6.5" height="4.5" rx="2" fill="${K}"/><rect x="16.5" y="13" width="6.5" height="4.5" rx="2" fill="${K}"/><path d="M13 21.5q4 2.5 7-1" fill="none" stroke="${K}" stroke-width="2.2" stroke-linecap="round"/>`,
  emo_gruebeln: `${FACE}<path d="M10.5 12l4 .5M17.5 11.5q2-1.5 4 0" fill="none" stroke="${K}" stroke-width="2" stroke-linecap="round"/><circle cx="13" cy="15" r="1.4" fill="${K}"/><circle cx="20" cy="14.5" r="1.4" fill="${K}"/><path d="M13 22l6-1.5" stroke="${K}" stroke-width="2.2" stroke-linecap="round"/><circle cx="22" cy="25.5" r="3" fill="#C98A4B" ${S} stroke-width="2"/>`,
  emo_herz: `${FACE}<path d="M12.5 17.5c-2-1.4-3-2.5-3-3.7a1.6 1.6 0 0 1 3-.7 1.6 1.6 0 0 1 3 .7c0 1.2-1 2.3-3 3.7zM19.5 17.5c-2-1.4-3-2.5-3-3.7a1.6 1.6 0 0 1 3-.7 1.6 1.6 0 0 1 3 .7c0 1.2-1 2.3-3 3.7z" fill="#FF5C8A" stroke="${K}" stroke-width="1.2"/><path d="M12 20.5q4 4 8 0" fill="none" stroke="${K}" stroke-width="2.2" stroke-linecap="round"/>`,
};

export type IconName = keyof typeof P | string;
/** Alle eigenen Icons (für ?ui-katalog). */
export const ICON_NAMES: string[] = [...Object.keys(P), ...Object.keys(PROP_SVG)];

/** Gibt es ein Icon mit diesem Namen (eigenes oder Requisit)? */
export function hasIcon(name: string): boolean {
  return hatSymbol(name) || name in P || name in (PROP_SVG as Record<string, string>);
}

export function icon(name: IconName, cls = ""): string {
  // Neue, große Zeichnungen (kunst/symbole.ts) gehen vor; was dort noch fehlt, bleibt beim alten Strich
  if (hatSymbol(name)) return `<img class="ic neu ${cls}" src="${bildAdresse("sym:" + name, () => symbol(name))}" alt="" aria-hidden="true" draggable="false">`;
  const body = P[name] ?? (PROP_SVG as Record<string, string>)[name] ?? P.info;
  return `<svg class="ic ${cls}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${body}</svg>`;
}

/** Rohes SVG-Innenleben eines eigenen Icons (für das Zeichnen auf Canvas, z. B. Immunitäts-Abzeichen am Ballon). */
export function iconBody(name: string): string | undefined {
  return P[name];
}
