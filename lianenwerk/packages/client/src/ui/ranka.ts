// Ranka, die Orang-Ingenieurin (Kapitel 2): orange-rötliches Fell, Schweißerbrille auf der Stirn, Kabelzöpfe.
// Kleines Porträt als SVG für Ladebildschirme und Sprechblasen; eigene Gestaltung aus einfachen Formen.
export function rankaSvg(): string {
  const ink = "#2B2D42";
  return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <g stroke="${ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M24 52 C10 64 20 80 12 96" fill="none" stroke="#1B7F8C" stroke-width="7"/>
    <path d="M96 52 C110 64 100 80 108 96" fill="none" stroke="#1B7F8C" stroke-width="7"/>
    <rect x="5" y="92" width="14" height="10" rx="3" fill="#E0863C"/>
    <rect x="101" y="92" width="14" height="10" rx="3" fill="#E0863C"/>
    <path d="M40 22 L46 8 L52 20 L60 6 L66 20 L74 9 L80 23" fill="#C8552B"/>
    <ellipse cx="60" cy="60" rx="40" ry="38" fill="#D9622B"/>
    <ellipse cx="60" cy="70" rx="27" ry="25" fill="#F4B183"/>
    <path d="M22 40 Q60 26 98 40" fill="none" stroke-width="7"/>
    <circle cx="45" cy="36" r="11" fill="#19D3C5"/>
    <circle cx="75" cy="36" r="11" fill="#19D3C5"/>
    <circle cx="45" cy="36" r="11" fill="none" stroke="#F2C14E" stroke-width="3"/>
    <circle cx="75" cy="36" r="11" fill="none" stroke="#F2C14E" stroke-width="3"/>
    <ellipse cx="49" cy="62" rx="4.5" ry="5.5" fill="${ink}" stroke="none"/>
    <ellipse cx="71" cy="62" rx="4.5" ry="5.5" fill="${ink}" stroke="none"/>
    <path d="M56 74 Q60 77 64 74" fill="none" stroke-width="3"/>
    <path d="M48 84 Q60 93 72 84" fill="none" stroke-width="3.5"/>
  </g>
  <circle cx="41" cy="32" r="3.2" fill="#fff"/><circle cx="71" cy="32" r="3.2" fill="#fff"/>
  <circle cx="50.5" cy="60" r="1.6" fill="#fff"/><circle cx="72.5" cy="60" r="1.6" fill="#fff"/>
</svg>`;
}
