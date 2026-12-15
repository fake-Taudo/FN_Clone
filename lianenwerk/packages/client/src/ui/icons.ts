// Eigene Icon-Sprache (4.6): dicke Kontur, satte Füllung, 32×32-Raster. Keine fremden Icon-Sätze.
import { PROP_SVG } from "../render/props";

const K = "#2B2D42";
const S = `stroke="${K}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;

const P: Record<string, string> = {
  herz: `<path d="M16 27C9 22 4 17.5 4 12a6 6 0 0 1 12-1.5A6 6 0 0 1 28 12c0 5.5-5 10-12 15z" fill="#FF5C8A" ${S}/><path d="M8.5 10.5a3 3 0 0 1 3-2.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>`,
  kern: `<circle cx="16" cy="16" r="12" fill="#FFC93C" ${S}/><circle cx="16" cy="16" r="8" fill="none" stroke="#E0A21C" stroke-width="2"/><path d="M16 9.5c3 2.5 3 10 0 13-3-3-3-10.5 0-13z" fill="#8BD450" ${S} stroke-width="2"/><path d="M9.5 11a7 7 0 0 1 3-3" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>`,
  runde: `<path d="M8 28V5" fill="none" ${S}/><path d="M8 6h15l-3.5 5L23 16H8z" fill="#19D3C5" ${S}/><circle cx="8" cy="28" r="2" fill="${K}"/>`,
  pause: `<rect x="7" y="6" width="6.5" height="20" rx="2.5" fill="#fff" ${S}/><rect x="18.5" y="6" width="6.5" height="20" rx="2.5" fill="#fff" ${S}/>`,
  weiter: `<path d="M10 6l15 10-15 10z" fill="#fff" ${S}/>`,
  vorlauf: `<path d="M4 8l11 8-11 8zM16 8l11 8-11 8z" fill="#fff" ${S}/>`,
  auto: `<path d="M24.5 11.5A9.5 9.5 0 1 0 25.5 18" fill="none" ${S} stroke-width="3"/><path d="M26.5 5.5v7h-7" fill="none" ${S} stroke-width="3"/><path d="M12.5 20l3.5-9 3.5 9M13.7 17h4.6" fill="none" stroke="${K}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  info: `<circle cx="16" cy="16" r="12" fill="#8ECAE6" ${S}/><path d="M16 14.5v8" ${S} stroke-width="3.4"/><circle cx="16" cy="9.6" r="2.1" fill="${K}"/>`,
  schloss: `<path d="M10.5 14v-3.5a5.5 5.5 0 0 1 11 0V14" fill="none" ${S} stroke-width="3"/><rect x="6.5" y="13.5" width="19" height="14" rx="3.5" fill="#F2C14E" ${S}/><circle cx="16" cy="19.5" r="2" fill="${K}"/><path d="M16 21v3" ${S}/>`,
  verkaufen: `<circle cx="14" cy="17" r="9.5" fill="#FFC93C" ${S}/><path d="M14 12v10M11 14.5h4.5a2 2 0 0 1 0 4H12.5a2 2 0 0 0 0 4H17" fill="none" stroke="${K}" stroke-width="2" stroke-linecap="round"/><path d="M22 4v7M19 7.5l3-3.5 3 3.5" fill="none" ${S}/>`,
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
};

export type IconName = keyof typeof P | string;

export function icon(name: IconName, cls = ""): string {
  const body = P[name] ?? (PROP_SVG as Record<string, string>)[name] ?? P.info;
  return `<svg class="ic ${cls}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${body}</svg>`;
}
