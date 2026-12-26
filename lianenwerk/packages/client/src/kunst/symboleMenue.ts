// Symbole für Menüs, Anzeige, Zielmodi, Schadensarten und den Schnell-Chat (100 × 100). Ergänzt symbole.ts.
import { KONTUR, KONTUR_KALT, dunkler, funkel, glanz, glied, kreis, platte, teil, zahnkranz } from "./stil";
import { BLAU, GOLD, GRUEN, HOLZ, LILA, ROT, STAHL, bananenform, blattform, flammenform, g, kalt, linie, pfeilform, schneestern, strich, tropfenform, zacken } from "./symboleUpgrades";

/** Weißes Zeichen mit dunkler Kontur: für Tasten. */
const zeichen = (d: string, w = 13): string => `<path d="${d}" fill="none" stroke="${KONTUR}" stroke-width="${w + 13}"/><path d="${d}" fill="none" stroke="#fff" stroke-width="${w}"/>`;
const pfeil = (x: number, y: number, dreh: number, farbe = "#fff", k = 1): string => g(`translate(${x} ${y}) rotate(${dreh}) scale(${k})`, teil("M-9 34V2H-26L0-32L26 2H9V34Q0 38-9 34Z", farbe, { s: 5, h: 0, k: 6.5 / k, dunkel: dunkler(farbe, 0.18) }));
const auf = (kreisfarbe: string, inhalt: string): string => teil(kreis(50, 50, 42), kreisfarbe, { s: 8, h: 5 }) + inhalt;
/** Kleiner Ballon um (0,0), etwa 60 hoch. */
const ballonform = (farbe: string, k = 1): string => g(`scale(${k})`, linie("M0 34Q8 42 0 50", "#F4E3C0", 3, KONTUR, 4 / k) + teil("M0-40C22-40 30-22 28-6C26 14 12 26 0 30C-12 26-26 14-28-6C-30-22-22-40 0-40Z", farbe, { s: 7, h: 5, k: 6 / k, innen: glanz(11, -22, 6, 9, 24, 0.9) }) + teil("M-7 38L0 28L7 38Z", farbe, { s: 0, h: 0, k: 5 / k }));

// ---------- Affenkopf für den Schnell-Chat ----------
const auge = (x: number, y = 50, r = 9): string => teil(kreis(x, y, r, r * 1.15), "#fff", { s: 0, h: 0, k: 4 }) + `<circle cx="${x + 1}" cy="${y + 1}" r="${r * 0.52}" fill="${KONTUR}"/><circle cx="${x + 3}" cy="${y - 2}" r="${r * 0.2}" fill="#fff"/>`;
const maul = (d: string, zunge = ""): string => teil(d, "#8B2230", { s: 0, h: 0, k: 4.5, innen: zunge });
const lachmund = maul("M32 60Q50 66 68 60Q68 82 50 82Q32 82 32 60Z", `<path d="M30 58H70V65Q50 70 30 65Z" fill="#fff"/><path d="M38 84Q50 68 62 84Z" fill="#F2727F"/>`);
const affe = (gesicht: string, extra = "", hinten = ""): string => hinten + [10, 90].map((x) => teil(kreis(x, 54, 12), "#B0642C", { s: 3, h: 2, k: 6 }) + `<circle cx="${x}" cy="54" r="5.500" fill="#E0A56E"/>`).join("")
  + teil("M50 14C76 14 88 32 88 54C88 78 72 92 50 92C28 92 12 78 12 54C12 32 24 14 50 14Z", "#B0642C", { s: 7, h: 4 }) + teil("M42 20C38 10 42 4 50 0C54 8 56 14 54 20Z", "#B0642C", { s: 2, h: 2, k: 5 })
  + `<path d="M50 38C42 26 22 28 22 46C22 54 24 58 28 62C28 78 38 87 50 87C62 87 72 78 72 62C76 58 78 54 78 46C78 28 58 26 50 38Z" fill="#F8D3A2" stroke="#6E3717" stroke-width="2.500"/>` + gesicht + extra;
const nase = `<path d="M46 57Q50 54 54 57Q53 61 50 61Q47 61 46 57Z" fill="#8A4A2A"/>`;
const boegen = strich("M29 50Q36 40 43 50M57 50Q64 40 71 50", 5.5, KONTUR);

export const MENUE_SYMBOLE: Record<string, () => string> = {
  // ---------- Dateien, Wege, Tasten ----------
  flagge: () => glied("M24 96V8", HOLZ, 9) + teil("M28 12C46 4 60 26 90 14V56C62 66 46 46 28 56Z", "#fff", { s: 8, h: 0, dunkel: "#C9D3E6" }),
  runde: () => glied("M22 96V8", HOLZ, 9) + teil("M26 10H88L72 32L88 54H26Z", "#25C4B0", { s: 8, h: 5 }),
  haus: () => teil(platte(18, 42, 64, 50, 5), "#F0B25A", { s: 7, h: 3 }) + teil("M40 92V68Q50 56 60 68V92Z", "#6E3A1C", { s: 0, h: 0, k: 5 }) + teil(platte(68, 8, 14, 24, 3), "#B0533C", { s: 3, h: 0, k: 5.5 }) + teil("M50 6L96 46Q92 58 84 52L50 24L16 52Q8 58 4 46Z", ROT, { s: 5, h: 4 }),
  muell: () => teil("M18 32H82L75 88Q74 95 66 95H34Q26 95 25 88Z", "#AEBBD2", { ...kalt, s: 8, h: 5, innen: strich("M38 44L41 82M50 44V82M62 44L59 82", 5, KONTUR_KALT) }) + linie("M38 16Q38 6 50 6Q62 6 62 16", "#AEBBD2", 4, KONTUR_KALT, 4.5) + teil(platte(10, 16, 80, 16, 6), "#C5CFE2", { ...kalt, s: 3, h: 3 }),
  karte: () => teil("M6 18L34 8L66 20L94 8V80L66 92L34 80L6 90Z", "#F6DDA2", { s: 6, h: 0, dunkel: "#D5AC62", innen: `<path d="M34 0V90L0 100V0Z" fill="#EBC97F" opacity=".6"/><path d="M66 10L100 0V84L66 96Z" fill="#EBC97F" opacity=".6"/><path d="M4 66Q22 52 34 62T62 44" fill="none" stroke="#C9873B" stroke-width="6" stroke-dasharray="9 8"/><path d="M12 30Q22 20 30 30Q24 42 14 40Z" fill="#6DBE4B"/>` }) + strich("M34 10V78M66 22V90", 3.5, "#A8773A") + linie("M70 32L86 48M86 32L70 48", ROT, 6, KONTUR, 4),
  siegel: () => teil("M30 56L20 96L36 88L46 98L52 62ZM70 56L80 96L64 88L54 98L48 62Z", ROT, { s: 4, h: 3 }) + teil(zahnkranz(50, 38, 36, 30, 12), GOLD, { s: 7, h: 5 }) + linie("M34 38L46 50L68 26", "#fff", 7, KONTUR, 4.5),
  download: () => pfeil(50, 36, 180) + linie("M10 62V84Q10 90 16 90H84Q90 90 90 84V62", "#fff", 9),
  upload: () => pfeil(50, 36, 0) + linie("M10 62V84Q10 90 16 90H84Q90 90 90 84V62", "#fff", 9),
  teilenios: () => teil(platte(18, 40, 64, 54, 9), "#fff", { s: 7, h: 0, dunkel: "#C9D3E6" }) + pfeil(50, 34, 0, "#8FD0FF"),
  zumhome: () => teil(platte(10, 10, 80, 80, 20), "#fff", { s: 8, h: 0, dunkel: "#C9D3E6" }) + linie("M50 30V70M30 50H70", BLAU, 9, KONTUR, 4.5),
  profil: () => affe(nase + auge(37) + auge(63) + strich("M40 70Q50 78 60 70", 5, KONTUR)),
  teilen: () => zeichen("M26 50L74 24M26 50L74 76", 7) + [[24, 50], [76, 22], [76, 78]].map(([x, y]) => teil(kreis(x, y, 15), "#25C4B0", { s: 4, h: 3 })).join(""),
  geschenk: () => teil(platte(12, 42, 76, 50, 6), "#FF5A7E", { s: 8, h: 4 }) + teil(platte(6, 26, 88, 22, 6), "#FF7F9A", { s: 4, h: 4 }) + teil(platte(41, 26, 18, 66, 2), GOLD, { s: 4, h: 0, k: 5 }) + teil("M50 26C38 2 12 4 18 18C22 26 38 26 50 26C62 26 78 26 82 18C88 4 62 2 50 26Z", GOLD, { s: 4, h: 3 }),
  fortsetzen: () => teil("M8 22Q8 14 16 14H38L48 24H84Q92 24 92 32V80Q92 88 84 88H16Q8 88 8 80Z", "#F2B544", { s: 8, h: 5 }) + teil("M40 40Q40 34 46 37L68 52Q72 56 68 60L46 74Q40 77 40 71Z", "#fff", { s: 3, h: 0, k: 5.5 }),
  stift: () => g("translate(50 50) rotate(45)", teil(platte(-13, -52, 26, 18, 6), "#FF8AA6", { s: 4, h: 3 }) + teil("M-13-34H13V24L0 50L-13 24Z", GOLD, { s: 6, h: 4, innen: `<path d="M-20 24H20V60H-20Z" fill="#F8D9AE"/><path d="M-8 38H8V60H-8Z" fill="${KONTUR}"/><path d="M-14-40V-30H14V-40Z" fill="#C5CFE2"/>` })),
  zufall: () => g("rotate(-10 50 50)", teil(platte(12, 12, 76, 76, 17), "#fff", { s: 9, h: 0, dunkel: "#C3CEE4" }) + [[32, 32], [68, 32], [50, 50], [32, 68], [68, 68]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="${ROT}" stroke="${KONTUR}" stroke-width="3"/>`).join("")),
  vollbild: () => zeichen("M12 36V12H36M64 12H88V36M88 64V88H64M36 88H12V64", 10),
  ton: () => teil("M8 36H26L52 12V88L26 64H8Z", GOLD, { s: 7, h: 5 }) + zeichen("M66 34Q78 50 66 66M80 20Q102 50 80 80", 7),
  menue: () => zeichen("M16 24H84M16 50H84M16 76H84", 11),
  neustart: () => `<path d="M80 50A32 32 0 1 1 66 22" fill="none" stroke="${KONTUR}" stroke-width="26"/><path d="M80 50A32 32 0 1 1 66 22" fill="none" stroke="#fff" stroke-width="13"/>` + teil("M56 2L94 18L64 44Z", "#fff", { s: 4, h: 0, dunkel: "#CFE6C2" }),
  auto: () => `<path d="M84 50A34 34 0 1 1 68 20" fill="none" stroke="${KONTUR}" stroke-width="24"/><path d="M84 50A34 34 0 1 1 68 20" fill="none" stroke="#7BE04A" stroke-width="11"/>` + teil("M58 2L94 18L66 42Z", "#7BE04A", { s: 4, h: 0 }) + zeichen("M37 66L50 36L63 66M42 56H58", 6),
  pause: () => [18, 56].map((x) => teil(platte(x, 12, 26, 76, 8), "#fff", { s: 6, h: 0, dunkel: "#C9D3E6" })).join(""),
  weiter: () => teil("M24 14Q24 4 34 9L86 43Q94 50 86 57L34 91Q24 96 24 86Z", "#FFFFFF", { s: 7, h: 0, dunkel: "#CFE6C2" }),
  vorlauf: () => [6, 48].map((x) => teil(`M${x} 20Q${x} 10 ${x + 9} 15L${x + 43} 44Q${x + 49} 50 ${x + 43} 56L${x + 9} 85Q${x} 90 ${x} 80Z`, "#FFFFFF", { s: 6, h: 0, dunkel: "#CFE6C2" })).join(""),
  pfeillinks: () => teil("M74 14Q74 4 64 9L14 43Q6 50 14 57L64 91Q74 96 74 86Z", "#FFFFFF", { s: 7, h: 0, dunkel: "#C9D3E6" }),
  pfeilrechts: () => teil("M26 14Q26 4 36 9L86 43Q94 50 86 57L36 91Q26 96 26 86Z", "#FFFFFF", { s: 7, h: 0, dunkel: "#C9D3E6" }),
  kopieren: () => teil(platte(10, 8, 56, 64, 9), "#BFD6F2", { s: 5, h: 0 }) + teil(platte(32, 26, 58, 66, 9), "#fff", { s: 7, h: 0, dunkel: "#C9D3E6", innen: strich("M44 46H78M44 60H78M44 74H66", 5.5, "#9FB3D8") }),
  einfuegen: () => teil(platte(12, 14, 76, 80, 10), HOLZ, { s: 7, h: 4 }) + teil(platte(24, 28, 52, 56, 5), "#fff", { s: 0, h: 0, k: 4.5, innen: strich("M34 42H66M34 55H66M34 68H54", 5.5, "#9FB3D8") }) + teil(platte(32, 6, 36, 20, 7), "#C5CFE2", { ...kalt, s: 4, h: 3 }),
  achtung: () => teil("M42 12Q50 0 58 12L94 78Q100 92 86 92H14Q0 92 6 78Z", GOLD, { s: 8, h: 5 }) + `<path d="M50 36V58" stroke="${KONTUR}" stroke-width="14"/><circle cx="50" cy="77" r="7.500" fill="${KONTUR}"/>`,
  hilfe: () => auf(ROT, `<path d="M50 26V54" stroke="${KONTUR}" stroke-width="22"/><circle cx="50" cy="75" r="10" fill="${KONTUR}"/><path d="M50 26V54" stroke="#fff" stroke-width="12"/><circle cx="50" cy="75" r="6.500" fill="#fff"/>`),
  tuer: () => teil(platte(12, 6, 52, 88, 5), "#8A5328", { s: 6, h: 4 }) + teil(platte(21, 15, 34, 30, 4), "#C98743", { s: 3, h: 0, k: 4.5 }) + teil(platte(21, 53, 34, 32, 4), "#C98743", { s: 3, h: 0, k: 4.5 }) + `<circle cx="54" cy="50" r="5" fill="${GOLD}" stroke="${KONTUR}" stroke-width="3.500"/>` + pfeil(80, 66, 90, "#fff", 0.62),
  alle: () => [[10, 10, "#6BD04A"], [54, 10, GOLD], [10, 54, "#FF7F9A"], [54, 54, "#4FB6FF"]].map(([x, y, f]) => teil(platte(+x, +y, 36, 36, 9), String(f), { s: 5, h: 4 })).join(""),
  chat: () => teil("M22 12H78Q94 12 94 28V54Q94 70 78 70H48L24 92V70H22Q6 70 6 54V28Q6 12 22 12Z", "#fff", { s: 8, h: 0, dunkel: "#C9D3E6" }) + [30, 50, 70].map((x) => `<circle cx="${x}" cy="41" r="6.500" fill="${BLAU}" stroke="${KONTUR}" stroke-width="3.500"/>`).join(""),
  signal: () => [[8, 62, 30], [38, 38, 54], [68, 12, 80]].map(([x, y, h]) => teil(platte(x, y, 22, h, 6), "#5BD33C", { s: 5, h: 4 })).join(""),
  hand: () => teil("M34 94C20 80 6 66 8 58C12 50 22 54 30 62V18Q30 8 39 8Q48 8 48 18V44Q50 38 58 40Q64 40 65 48Q70 43 77 47Q81 50 81 56Q90 54 92 64C92 80 84 88 80 96Q56 102 34 94Z", "#F8D3A2", { s: 8, h: 0, dunkel: "#DDA468", innen: strich("M48 44V58M65 48V60M81 56V66", 4, "#B4743C") }),
  // ---------- Spiel ----------
  reifbanane: () => g("translate(50 50)", bananenform("#F2B21E", "#C97A10")) + `<circle cx="66" cy="58" r="4" fill="#8A5020"/><circle cx="52" cy="72" r="3.500" fill="#8A5020"/><circle cx="74" cy="40" r="3" fill="#8A5020"/>`,
  faulbanane: () => g("translate(50 50)", bananenform("#9A8436", "#5F4A1E")) + `<circle cx="66" cy="58" r="6" fill="#4A3414"/><circle cx="48" cy="74" r="5" fill="#4A3414"/><circle cx="76" cy="38" r="4" fill="#4A3414"/>` + strich("M16 40Q22 32 16 24M32 32Q38 24 32 16", 5, "#B8D64A"),
  ballon: () => g("translate(50 46) scale(1.12)", ballonform("#2F9BEF")),
  platzer: () => teil(zacken(50, 50, 48, 27, 9), "#FF5A7E", { s: 7, h: 5 }) + teil(zacken(50, 50, 22, 12, 9, 0), "#fff", { s: 0, h: 0, k: 5 }),
  verkaufen: () => g("translate(42 56) scale(.86)", bananenform()) + pfeil(78, 30, 0, "#7BE04A", 0.66),
  senden: () => g("translate(38 46) scale(.8)", bananenform()) + pfeil(74, 72, 90, "#7BE04A", 0.66),
  bauen: () => g("translate(52 50) rotate(38)", glied("M0 44V-14", HOLZ, 12) + teil(platte(-34, -40, 68, 30, 8), ROT, { s: 7, h: 5, innen: `<path d="M-20-46V0M20-46V0" stroke="${dunkler(ROT)}" stroke-width="5"/>` })),
  schaden: () => teil(zacken(50, 50, 48, 25, 9), "#FF8A2B", { s: 7, h: 5 }) + teil(zacken(50, 50, 24, 13, 9), "#FFF066", { s: 0, h: 0, k: 5 }),
  funke: () => teil(zahnkranz(50, 50, 46, 38, 9), GOLD, { s: 8, h: 5 }) + g("translate(50 50) scale(.62)", teil("M8-46L-34 6H-6L-16 46L34-12H4Z", "#fff", { s: 5, h: 0, k: 11, dunkel: "#FFE2A0" })),
  faehigkeit: () => auf(LILA, g("translate(50 50) scale(.64)", teil("M8-46L-34 6H-6L-16 46L34-12H4Z", "#FFF066", { s: 5, h: 0, k: 10, dunkel: "#FFC52E" }))),
  medaille: () => teil("M22 4H44L56 40H40ZM78 4H56L44 40H60Z", ROT, { s: 4, h: 4 }) + teil(kreis(50, 64, 30), GOLD, { s: 7, h: 5 }) + teil(kreis(50, 64, 19), "#FFE58A", { s: 0, h: 0, k: 4.5 }) + g("translate(50 66) scale(.4)", blattform()),
  truhe: () => teil(platte(8, 44, 84, 46, 7), "#A9672F", { s: 7, h: 4 }) + teil("M8 46V34Q10 12 34 12H66Q90 12 92 34V46Z", "#C07A3A", { s: 6, h: 5 }) + `<path d="M8 46H92" stroke="${KONTUR}" stroke-width="7"/>` + [18, 68].map((x) => teil(platte(x, 13, 13, 77, 2), GOLD, { s: 3, h: 2, k: 5 })).join("") + teil(platte(38, 36, 24, 28, 6), GOLD, { s: 4, h: 3, k: 5.5 }) + `<circle cx="50" cy="47" r="4.500" fill="${KONTUR}"/><path d="M50 48V57" stroke="${KONTUR}" stroke-width="4.500"/>`,
  bluete: () => Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 - Math.PI / 2; return teil(kreis(50 + Math.cos(a) * 27, 50 + Math.sin(a) * 27, 17), GOLD, { s: 5, h: 4 }); }).join("") + `<circle cx="50" cy="50" r="20" fill="${GOLD}"/>` + teil(kreis(50, 50, 15), GRUEN, { s: 4, h: 3, k: 5.5 }),
  hindernis: () => teil("M4 88L22 48L40 58L58 14L78 42L96 88Z", "#9AA4B4", { ...kalt, s: 9, h: 6, innen: strich("M58 14L52 48L64 64M22 48L28 72", 4.5, dunkler("#9AA4B4")) }) + g("translate(20 86) scale(.36)", blattform()),
  portal: () => teil(kreis(50, 50, 34, 45), LILA, { s: 8, h: 5 }) + teil(kreis(50, 50, 22, 32), "#62F0E0", { s: 5, h: 0, k: 5, dunkel: "#1FA6B8", innen: strich("M50 28Q68 34 62 52Q56 66 46 58Q40 48 50 46", 5) }),
  weiche: () => linie("M50 96V60Q50 44 26 28M50 60Q50 44 74 28", "#E9C48A", 9) + pfeil(24, 22, -48, "#fff", 0.5) + pfeil(76, 22, 48, "#fff", 0.5),
  sand: () => teil("M4 84Q20 48 46 62Q66 36 96 66V88Q50 96 4 84Z", "#F2CB74", { s: 7, h: 4, innen: strich("M18 80Q34 66 52 76M62 66Q76 60 88 72", 4.5, "#C9963C") }) + strich("M30 34Q46 16 60 30Q66 42 54 42M66 20Q82 10 92 24", 7),
  // ---------- Zielmodi ----------
  erster: () => linie("M4 50H54", "#E9C48A", 9) + g("translate(74 50) scale(.62)", ballonform(ROT)) + pfeil(30, 50, 90, "#fff", 0.72),
  letzter: () => linie("M96 50H46", "#E9C48A", 9) + g("translate(26 50) scale(.62)", ballonform(ROT)) + pfeil(70, 50, -90, "#fff", 0.72),
  staerkster: () => g("translate(50 50)", teil("M-46 0C-44-26-20-32 0-32C22-32 44-24 48 0C44 24 22 32 0 32C-20 32-44 26-46 0Z", "#8795B0", { ...kalt, s: 8, h: 5, innen: strich("M-20-40Q-30 0-20 40M16-40Q26 0 16 40", 4.5, dunkler("#8795B0")) }) + teil(platte(-18, 30, 34, 14, 5), "#8A5328", { s: 3, h: 0, k: 5.5 })) + g("translate(50 44) scale(.42)", teil(zacken(0, 0, 40, 18, 5), GOLD, { s: 6, h: 5, k: 12 })),
  naechster: () => [44, 28].map((r, i) => `<circle cx="50" cy="50" r="${r - 6}" fill="none" stroke="${KONTUR}" stroke-width="16"/><circle cx="50" cy="50" r="${r - 6}" fill="none" stroke="${i ? "#7BE04A" : "#fff"}" stroke-width="6"/>`).join("") + teil(kreis(50, 50, 9), ROT, { s: 2, h: 2, k: 5 }),
  manuell: () => `<circle cx="50" cy="50" r="30" fill="none" stroke="${KONTUR}" stroke-width="18"/><path d="M50 4V34M50 96V66M4 50H34M96 50H66" stroke="${KONTUR}" stroke-width="18"/><circle cx="50" cy="50" r="30" fill="none" stroke="#FF5A4E" stroke-width="7"/><path d="M50 4V34M50 96V66M4 50H34M96 50H66" stroke="#FF5A4E" stroke-width="7"/><circle cx="50" cy="50" r="5" fill="#fff" stroke="${KONTUR}" stroke-width="3.500"/>`,
  vorn: () => linie("M2 74Q30 88 50 66T98 50", "#E9C48A", 15) + teil(kreis(80, 38, 18), "#5B6785", { ...kalt, s: 5, h: 3 }) + `<circle cx="80" cy="36" r="6" fill="#FF3B3B" stroke="${KONTUR_KALT}" stroke-width="4"/>` + pfeil(36, 34, 90, "#fff", 0.72),
  nah: () => linie("M2 80Q30 94 50 74T98 62", "#E9C48A", 15) + teil(kreis(50, 60, 18), "#5B6785", { ...kalt, s: 5, h: 3 }) + `<circle cx="50" cy="58" r="6" fill="#FF3B3B" stroke="${KONTUR_KALT}" stroke-width="4"/>` + pfeil(50, 22, 180, "#fff", 0.56),
  verstreut: () => linie("M2 84Q50 96 98 84", "#E9C48A", 9) + [[24, 58], [76, 58], [50, 26]].map(([x, y]) => teil(kreis(x, y, 18), "#5B6785", { ...kalt, s: 5, h: 3 }) + `<circle cx="${x}" cy="${y - 2}" r="6" fill="#FF3B3B" stroke="${KONTUR_KALT}" stroke-width="4"/>`).join(""),
  // ---------- Eigenschaften der Ballons ----------
  regrow: () => teil("M50 94C18 70 6 50 8 32C10 14 26 6 38 12C44 15 48 20 50 26C52 20 56 15 62 12C74 6 90 14 92 32C94 50 82 70 50 94Z", "#FF5A8C", { s: 8, h: 6, innen: glanz(74, 30, 7, 11, 24, 0.9) }) + `<path d="M50 38V74M32 56H68" stroke="${KONTUR}" stroke-width="22"/><path d="M50 38V74M32 56H68" stroke="#fff" stroke-width="11"/>`,
  fortified: () => teil("M50 6C76 6 88 26 86 46C84 70 66 86 50 90C34 86 16 70 14 46C12 26 24 6 50 6Z", "#E8A23C", { s: 8, h: 6, innen: `<path d="M8 28Q50 42 92 28V44Q50 58 8 44ZM8 58Q50 74 92 58V72Q50 88 8 72Z" fill="#8795B0" stroke="${KONTUR_KALT}" stroke-width="4.5"/>` + [22, 50, 78].map((x) => `<circle cx="${x}" cy="${x === 50 ? 43 : 38}" r="3.6" fill="#DCE5F5"/><circle cx="${x}" cy="${x === 50 ? 74 : 69}" r="3.6" fill="#DCE5F5"/>`).join("") }),
  luftschiff: () => g("translate(52 50) scale(1.06)", teil("M-30-8L-50-26L-44-2L-50 24L-30 8Z", "#2E7FC2", { ...kalt, s: 4, h: 3 }) + teil("M-42 0C-30-28 4-34 28-22C40-15 46-7 46 0C46 7 40 15 28 22C4 34-30 28-42 0Z", "#4FB6FF", { ...kalt, s: 11, h: 5, innen: `<path d="M26-34C52-24 52 24 26 34Z" fill="#fff"/><path d="M-18-36Q-10 0-18 36M2-36Q12 0 2 36" stroke="#fff" stroke-width="7" fill="none"/>` })),
  totenkopf: () => teil("M50 8C76 8 90 26 90 46C90 58 84 66 74 70V84Q50 96 26 84V70C16 66 10 58 10 46C10 26 24 8 50 8Z", "#fff", { ...kalt, s: 8, h: 0, dunkel: "#C3CEE4" }) + [32, 68].map((x) => `<ellipse cx="${x}" cy="48" rx="13" ry="14" fill="${KONTUR_KALT}"/>`).join("") + `<path d="M50 58L56 70H44Z" fill="${KONTUR_KALT}"/><path d="M38 78V90M50 80V93M62 78V90" stroke="${KONTUR_KALT}" stroke-width="5"/>`,
  schild: () => teil("M50 6C62 16 76 18 90 18C92 56 78 82 50 96C22 82 8 56 10 18C24 18 38 16 50 6Z", "#5FC8F5", { ...kalt, s: 8, h: 5, innen: `<path d="M50 0V100H0V0Z" fill="#fff" opacity=".28"/>` }),
  getarnt: () => teil("M4 50Q26 18 50 18Q74 18 96 50Q74 82 50 82Q26 82 4 50Z", "#fff", { s: 7, h: 0, dunkel: "#C9D3E6" }) + teil(kreis(50, 50, 19), LILA, { s: 5, h: 3, k: 5.5 }) + `<circle cx="50" cy="50" r="8" fill="${KONTUR}"/><circle cx="56" cy="43" r="4" fill="#fff"/>` + linie("M14 88L86 12", "#FF5A4E", 7, KONTUR, 5),
  immun: () => teil("M50 6C62 16 76 18 90 18C92 56 78 82 50 96C22 82 8 56 10 18C24 18 38 16 50 6Z", "#AEBBD2", { ...kalt, s: 8, h: 5 }) + linie("M34 36L66 68M66 36L34 68", "#FF4B3E", 9, KONTUR_KALT, 5),
  boss: () => teil("M10 42C10 14 28 6 50 6C72 6 90 14 90 42C90 56 84 62 76 66V84Q50 98 24 84V66C16 62 10 56 10 42Z", "#4A3A5E", { ...kalt, s: 8, h: 5 }) + teil("M20 42L44 50Q42 62 32 62Q20 60 20 42ZM80 42L56 50Q58 62 68 62Q80 60 80 42Z", "#FF4B3E", { ...kalt, s: 0, h: 3, k: 4.5, hell: "#FFD23C" }) + `<path d="M34 76H66M42 70V84M50 70V86M58 70V84" stroke="#fff" stroke-width="5"/>`,
  spezial: () => teil(zacken(50, 53, 47, 21, 5), "#FF5A7E", { s: 8, h: 6 }) + `<path d="${zacken(50, 53, 18, 8, 5)}" fill="#fff"/>`,
  elite: () => teil(zacken(50, 53, 47, 21, 5), GOLD, { s: 8, h: 6 }) + teil(kreis(50, 53, 10), ROT, { s: 3, h: 2, k: 5 }),
  gedaempft: () => teil(platte(8, 16, 84, 68, 14), "#8795B0", { ...kalt, s: 8, h: 5 }) + `<path d="M26 40H74M26 60H74" stroke="${KONTUR_KALT}" stroke-width="16"/><path d="M26 40H74M26 60H74" stroke="#DCE5F5" stroke-width="6"/>`,
  // ---------- Schadensarten und Untergrund ----------
  stich: () => g("translate(50 50) rotate(-45) scale(1.1)", pfeilform("#C5CFE2", "#5BD33C")),
  wucht: () => teil("M22 34Q20 20 32 19Q36 9 48 13Q56 6 66 13Q78 9 82 21Q92 24 90 38V56Q88 76 70 78H40Q22 74 22 56Z", "#F0A24A", { s: 8, h: 5, innen: strich("M42 18V42M58 14V42M74 18V42", 4.5, dunkler("#F0A24A", 0.5)) }) + teil("M16 46Q16 38 26 38H52Q64 40 62 50Q60 58 50 58H30Q16 58 16 46Z", "#F7B45E", { s: 4, h: 3 }) + strich("M2 30L12 34M0 52H8M4 74L13 68", 6),
  energie: () => teil("M58 4L16 56H44L34 96L84 38H54Z", "#FFE23C", { s: 7, h: 0, dunkel: "#FFA91E" }),
  hitze: () => g("translate(50 52) scale(1.06)", flammenform()),
  frost: () => g("translate(50 50)", schneestern(43)),
  saeure: () => g("translate(50 52) scale(1.04)", tropfenform("#7BCB2E")) + `<circle cx="82" cy="18" r="6" fill="#B6F05A" stroke="${KONTUR}" stroke-width="4.500"/>`,
  explosion: () => teil(zacken(50, 50, 49, 27, 10), ROT, { s: 7, h: 0 }) + teil(zacken(50, 50, 33, 19, 10, 0.2), "#FF9A2B", { s: 0, h: 0, k: 0 }) + teil(zacken(50, 50, 19, 11, 8), "#FFF066", { s: 0, h: 0, k: 0 }),
  natur: () => g("translate(48 52) rotate(38) scale(1.24)", blattform()) + linie("M20 88L10 98", "#4FA33A", 5),
  land: () => teil("M4 78Q20 36 46 52Q62 24 96 58V84Q50 98 4 78Z", "#6BBE3A", { s: 8, h: 5 }) + strich("M24 44V34M30 42L36 34M70 38V28M64 40L58 32", 5, "#3E8A22"),
  wasser: () => linie("M4 34Q16 20 28 34T52 34T76 34T96 30M4 68Q16 54 28 68T52 68T76 68T96 64", "#5CC8FF", 10, KONTUR_KALT),
  reichweite: () => `<circle cx="50" cy="50" r="38" fill="#25C4B0" opacity=".4"/><circle cx="50" cy="50" r="38" fill="none" stroke="${KONTUR}" stroke-width="16"/><circle cx="50" cy="50" r="38" fill="none" stroke="#62F0E0" stroke-width="6" stroke-dasharray="15 9"/>` + teil(kreis(50, 50, 12), "#fff", { s: 3, h: 0, k: 5.5 }),
  zusammen: () => g("translate(30 8) scale(.68)", affe(nase + auge(37) + auge(63) + strich("M40 70Q50 78 60 70", 5, KONTUR)).replace(/#B0642C/g, "#7E4A2A")) + g("translate(-1 28) scale(.7)", affe(nase + auge(37) + auge(63) + lachmund.replace("M32 60", "M34 62"))),
  // ---------- Schnell-Chat ----------
  emo_lachen: () => affe(boegen + nase + lachmund),
  emo_staunen: () => affe(auge(36, 47, 11) + auge(64, 47, 11) + maul(kreis(50, 74, 9, 11)) + strich("M26 30Q34 22 42 28M58 28Q66 22 74 30", 5, "#5A2B12")),
  emo_jubel: () => affe(boegen + nase + lachmund, [[6, 20, -24], [94, 20, 24]].map(([x, y, d]) => g(`translate(${x} ${y}) rotate(${d})`, glied("M0 34V12", "#B0642C", 9) + teil(kreis(0, 2, 11), "#F8D3A2", { s: 3, h: 0, k: 5.5 }))).join("")),
  emo_traurig: () => affe(auge(36, 48) + auge(64, 48) + nase + strich("M38 78Q50 66 62 78", 5.5, KONTUR) + strich("M26 38L42 32M74 38L58 32", 5.5, "#5A2B12") + g("translate(27 68) scale(.24)", tropfenform("#4FB6FF"))),
  emo_grummel: () => affe(auge(36, 51) + auge(64, 51) + nase + strich("M36 76Q43 68 50 74T64 74", 5.5, KONTUR) + strich("M24 34L44 44M76 34L56 44", 7, "#5A2B12")),
  emo_cool: () => affe(nase + strich("M40 72Q54 80 64 68", 5.5, KONTUR) + teil("M16 40H84V46C84 60 58 62 54 46H46C42 62 16 60 16 46Z", "#28304C", { ...kalt, s: 0, h: 0, k: 5, innen: `<path d="M24 38L34 60H42L32 38ZM62 38L72 60H78L68 38Z" fill="#7FA6E8" opacity=".75"/>` })),
  emo_gruebeln: () => affe(auge(37, 48) + auge(64, 48) + nase + strich("M42 74L60 70", 5.5, KONTUR) + strich("M26 36L44 34M56 28L74 32", 6, "#5A2B12"), g("translate(70 84)", teil("M-26 2Q-30-8-18-12L-4-26Q4-30 6-22L0-12H10Q18-10 16-2Q18 12 6 16H-12Q-24 14-26 2Z", "#F8D3A2", { s: 4, h: 0, k: 5.5, innen: strich("M2-4H14M2 5H13", 3, "#B4743C") }))),
  emo_herz: () => affe(nase + lachmund + [35, 65].map((x) => g(`translate(${x} 47) scale(.27) translate(-50 -50)`, teil("M50 90C14 66 6 46 8 32C10 14 36 6 50 28C64 6 90 14 92 32C94 46 86 66 50 90Z", "#FF3D68", { s: 9, h: 6, k: 14 }))).join("")),
};
void STAHL; void funkel;
