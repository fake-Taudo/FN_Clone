// T01 Wurfpfeilaffe. Grundform wirft mit der Hand; ab Stufe 3: oben Katapult, Mitte drei Pfeile und Fanclub, unten Armbrust.
import { funkel, glanz, zahnkranz } from "../stil";
import {
  DUNKEL, FELL, GOLD, HAUBE, HOLZ, KONTUR_KALT, STAHL, arm, band, beine, dunkler, faust, fuss, g, glied, handOffen, heller, kalt, klemm, kopf, kreis, platte,
  ruhe, rumpf, schein, schwanz, stirnband, stirnbrille, stoss, strich, teil, weich, wurfpfeil, type Bewegung, type Figur, type KopfOpt, type Stufen, type Teil, type Takt,
} from "./bau";

const kopfan = (x: number, y: number, k: number, o: KopfOpt) => g(`translate(${x} ${y}) scale(${k})`, kopf(o));

/** Kleine Zusätze der Stufen 1 und 2, die auf jeder Form sitzen: Brille (unten), Stirnband (Mitte). */
function kopfschmuck(l: Stufen): { vorn: string; hinten: string } {
  const b = l.B === 2 ? stirnband("#FFC531") : { vorn: "", hinten: "" };
  return { vorn: b.vorn + (l.C === 1 ? stirnbrille("#7FD6F5") : l.C === 2 ? stirnbrille("#7BC64A", "#4C6B2A") : ""), hinten: b.hinten };
}
/** Pfeilgurt über dem Bauch (oben, Stufe 2). */
const gurt = (n = 3) => strich("M112 214L190 276", 21) + strich("M112 214L190 276", 11, "#7A4A28") + Array.from({ length: n }, (_, i) => g(`translate(${132 + i * 18} ${230 + i * 14}) rotate(-52) scale(.5)`, teil("M-9 14V-8L0-26L9-8V14Z", STAHL, { ...kalt, s: 4, h: 2, k: 8 }))).join("");

// ---------- Werfer ----------

/** Farben des Wurfpfeils: So sieht er in der Hand und im Flug aus. */
export const pfeilfarben = (l: Stufen): { spitze: string; flosse: string; rumpf?: string } => ({
  flosse: l.B >= 5 ? "#E24BE0" : l.B >= 4 ? "#3F8CFF" : l.B >= 3 ? "#E0352F" : "#FFB81E", spitze: l.B >= 5 ? "#FF9BF6" : l.A >= 1 ? "#F1F6FF" : "#B9C3D6", rumpf: l.B >= 5 ? "#4A2A66" : undefined,
});

function werfer(l: Stufen): Figur {
  const b = l.B, club = b >= 4, plasma = b >= 5, drei = b >= 3;
  const s = kopfschmuck(drei ? { ...l, B: 0 } : l);
  const tuch = plasma ? "#33283F" : "#2E63D8";
  const kopfteil: KopfOpt = club
    ? { miene: "grimmig", dreh: -4, schopf: false, ohren: true, hinten: teil("M-82-10C-116-4-132 18-126 46C-114 38-106 42-104 60C-88 50-80 34-78 14Z", tuch, { s: 5, h: 3 }), haube: teil(HAUBE, tuch, { s: 9, h: 5, innen: plasma ? strich("M-60-56Q-6-98 62-52", 7, "#8F3FD1") : strich("M-60-56Q-6-98 62-52", 7, heller(tuch, 0.35)) }),
        ...(plasma ? { augen: teil("M-66-22C-30-40 56-40 88-22L84 16C50 24-28 24-58 18Z", "#5B2B86", { s: 6, h: 3 }) + [[-30, 2, 21], [14, -15, 19], [52, 3, 20]].map(([x, y, r]) => teil(kreis(x, y, r), "#2B1B3D", { s: 0, h: 3, k: 5 }) + teil(kreis(x, y, r - 7), "#FF5CF0", { s: 4, h: 0, k: 0, dunkel: "#C21FC0", innen: glanz(x + 4, y - 5, 4, 3) })).join("") } : {}), vorn: s.vorn }
    : { miene: "grimmig", dreh: -4, ...(drei ? (() => { const r = stirnband("#D9302B"); return { hinten: r.hinten, vorn: r.vorn + s.vorn }; })() : { hinten: s.hinten, vorn: s.vorn }) };
  const pfeil = (r: number, k = 0.86) => g(`rotate(${r})`, g("translate(26 0)", wurfpfeil({ ...pfeilfarben(l), k })));
  const bund = drei ? pfeil(-36, 0.92) + pfeil(26, 0.92) + pfeil(-5, 1.06) : pfeil(-4, 1.16);
  const teile: Teil[] = [
    ...(club ? [{ id: "umhang", an: "koerper", um: [150, 206] as [number, number], svg: teil("M112 206C84 236 62 276 60 306C82 296 98 300 108 312C128 296 170 296 186 306C196 276 196 236 184 206Z", plasma ? "#3A2A4C" : "#2B57C4", { s: 9, h: 4, innen: strich("M104 236Q86 268 84 298M130 240Q120 272 120 302", 4, dunkler(tuch, 0.4)) }) }] : []),
    { id: "schwanz", an: "koerper", um: [122, 278], svg: schwanz(FELL, club ? tuch : drei ? "#D9302B" : "#6CBF2E") },
    { id: "beine", svg: arm("M132 280C122 294 112 300 106 306", FELL, 23) + fuss(100, 314, 6) + arm("M170 282C184 290 196 294 206 304", FELL, 23) + fuss(212, 312, -6) },
    { id: "koerper", um: [152, 306], svg: "" },
    { id: "armV", an: "koerper", um: [178, 222], svg: arm("M178 222C200 232 220 230 238 222") + (l.B >= 1 && !drei ? band(222, 228, 74, "#FFC531", 14) : drei ? band(222, 228, 74, club ? tuch : "#D9302B", 14) : "") + handOffen(250, 217, -18) },
    { id: "rumpf", an: "koerper", svg: rumpf({ kleid: l.A >= 2 ? gurt() : "" }) + (club ? teil("M104 206C124 224 178 224 198 204C200 220 190 230 176 230C150 236 124 234 110 226C102 220 102 212 104 206Z", tuch, { s: 5, h: 3 }) : "") },
    { id: "kopf", an: "koerper", um: [156, 196], svg: kopfan(158, 116, 0.98, kopfteil) },
    { id: "wurfarm", an: "koerper", um: [122, 222], svg: arm("M122 222C90 226 62 208 50 172") + (l.B >= 2 && !drei ? band(60, 196, -26, "#FFC531", 14) : drei ? band(60, 196, -26, club ? tuch : "#D9302B", 14) : "") },
    { id: "pfeil", an: "wurfarm", um: [42, 150], svg: g("translate(38 146) rotate(-34)", (plasma ? schein(30, 0, 44, "#FF5CF0", 0.45) : "") + bund) + (l.A >= 1 && !drei ? funkel(96, 74, 13) + funkel(112, 100, 8) : "") },
    { id: "hand", an: "wurfarm", svg: faust(43, 154, -34) },
  ];
  return { teile, karte: "translate(20 8) scale(.97)", bewegung: wurf(drei ? 1 : 0), muendung: [{ an: "rumpf", x: 232, y: 214, ...(plasma ? { blitz: "plasma", farbe: "#FF5CF0", k: 0.7 } as const : {}) }] };
}
/** Überkopfwurf: Beim Schuss liegt der Arm schon vorn, danach holt er wieder aus. */
export const wurf = (hart: number): Bewegung => (p: Takt) => {
  const r = ruhe(p), dauer = klemm(p.takt * 0.85, 0.16, 0.62), k = klemm(p.alter / dauer, 0, 1);
  // vorn (1) → ausgeholt (0); ohne Gegner hängt der Arm entspannt
  const vorn = k < 0.3 ? 1 : 1 - weich((k - 0.3) / 0.7), z = klemm(p.ziel, -55, 55);
  const holt = p.wach * (1 - vorn) * -10, w = vorn * (142 + z * 0.75) + holt + (1 - p.wach) * -28 + Math.sin(p.t * 2.4) * 2;
  return { ...r, wurfarm: { r: w }, pfeil: { a: k < 0.42 ? 0 : 1, r: 0 }, koerper: { ...r.koerper, r: vorn * (9 + hart * 2) - p.wach * (1 - vorn) * 5 }, kopf: { r: (r.kopf.r ?? 0) + z * 0.16 - vorn * 4, y: r.kopf.y },
    armV: { r: p.wach * z * 0.5 - vorn * 34 + (1 - p.wach) * 40 }, schwanz: { r: (r.schwanz.r ?? 0) - vorn * 16 }, umhang: { r: Math.sin(p.t * 3) * 3 + vorn * 12 } };
};

// ---------- Katapult ----------

/** Stachelkugel um (0,0). */
export function stachelkugel(r: number, stufe: number): string {
  const farbe = stufe >= 5 ? "#3A3340" : stufe >= 4 ? "#474D5E" : "#596073", n = 9;
  const dorne = Array.from({ length: n }, (_, i) => g(`rotate(${(i / n) * 360 + 12}) translate(0 ${-r * 0.86})`, teil(`M${-r * 0.27} 0L0 ${-r * 0.62}L${r * 0.27} 0Z`, stufe >= 4 ? "#C9D2E2" : "#8B94A8", { ...kalt, s: 3, h: 2, k: 5.5 }))).join("");
  const licht = stufe >= 5 ? "#FF8A1E" : "#FFE23C";
  return dorne + teil(kreis(0, 0, r), farbe, { ...kalt, s: r * 0.25, h: 4, innen: stufe >= 5 ? strich(`M${-r} ${-r * 0.2}L${-r * 0.4} ${-r * 0.35}L${-r * 0.2} ${-r}M${r * 0.3} ${-r}L${r * 0.45} ${-r * 0.3}L${r} 0M${-r * 0.7} ${r * 0.8}L${-r * 0.2} ${r * 0.4}L${r * 0.5} ${r * 0.9}`, 5, licht) : "" })
    + (stufe >= 4 ? `<circle r="${r * 0.42}" fill="none" stroke="${licht}" stroke-width="5"/>` : "") + teil(kreis(0, 0, r * 0.26), stufe >= 4 ? "#DDE4F0" : "#8B94A8", { ...kalt, s: 3, h: 2, k: 4 });
}
function katapult(l: Stufen): Figur {
  const st = l.A, s = kopfschmuck(l), holz = st >= 5 ? "#3D3548" : st >= 4 ? "#7C879C" : HOLZ, beschlag = st >= 5 ? GOLD : st >= 4 ? "#FFD23C" : "#8B94A8", r = st >= 5 ? 41 : st >= 4 ? 36 : 31;
  const o = st >= 4 ? kalt : {};
  const rad = (x: number, y: number, q: number) => teil(kreis(x, y, q), dunkler(holz, 0.12), { ...o, s: 6, h: 4, innen: strich(`M${x - q} ${y}H${x + q}M${x} ${y - q}V${y + q}`, 5, dunkler(holz, 0.45)) }) + teil(kreis(x, y, q * 0.34), beschlag, { ...kalt, s: 3, h: 2, k: 4.5 });
  // Metallplatten und Leuchtlinien der höheren Stufen
  const zier = st >= 5 ? strich("M166 292H232L246 278H318", 5, "#FF8A1E") : st >= 4 ? strich("M166 292H318", 5, "#FFE23C") : strich("M176 286H232M250 290H312", 3.5, dunkler(holz, 0.35));
  const helm: Partial<KopfOpt> = st >= 5 ? { schopf: false, haube: teil(HAUBE, "#3D3548", { s: 9, h: 5, innen: strich("M-64-50Q-6-96 68-46", 8, GOLD) }), hinten: teil("M-70-60L-96-108L-34-84ZM62-64L92-108L28-86Z", GOLD, { s: 5, h: 4 }), miene: "zaehne" }
    : st >= 4 ? { schopf: false, haube: teil(HAUBE, "#76839E", { ...kalt, s: 9, h: 5, innen: strich("M-6-92V-40", 9, "#FFD23C") }), miene: "grimmig" } : { miene: "keck" };
  const teile: Teil[] = [
    { id: "schwanz", an: "koerper", um: [70, 280], svg: g("translate(-38 26) scale(.9)", schwanz()) },
    { id: "beine", svg: g("translate(-30 34) scale(.9)", beine()) },
    { id: "koerper", um: [104, 306], svg: g("translate(-30 34) scale(.9)", rumpf({ kleid: st >= 5 ? `<path d="M90 190H214V300H90Z" fill="#3D3548"/>${strich("M112 214L190 214M151 214V290", 6, GOLD)}` : st >= 4 ? `<path d="M90 236H214V300H90Z" fill="#76839E"/>${strich("M96 240H210", 6, "#FFD23C")}` : `<path d="M90 246H214V300H90Z" fill="#9C5A2B"/>${strich("M96 250H210", 6, "#D9A255")}`, bauch: st < 5 })) },
    { id: "kopf", an: "koerper", um: [112, 208], svg: kopfan(104, 134, 0.88, { dreh: -2, ...helm, vorn: (st < 4 ? s.vorn : l.C ? s.vorn : ""), ...(st >= 4 ? {} : { hinten: s.hinten }) }) },
    { id: "rahmenH", svg: teil("M214 306L244 214L262 214L296 306L276 306L253 240L236 306Z", dunkler(holz, 0.22), { ...o, s: 5, h: 0 }) },
    { id: "loeffel", um: [254, 252], svg: glied("M254 252L188 220", dunkler(holz, 0.05), st >= 4 ? 19 : 16, o) + (st >= 4 ? strich("M238 244L210 231", 5, st >= 5 ? "#FF8A1E" : "#FFE23C") : strich("M232 247l6-12M214 238l6-12", 6, "#E6C588")) + teil("M198 232C178 244 150 232 146 208C160 222 180 216 192 202C206 206 208 222 198 232Z", beschlag, { ...kalt, s: 5, h: 3 }) },
    { id: "kugel", an: "loeffel", um: [174, 196], svg: g(`translate(${174 - (st - 3) * 2} ${196 - (st - 3) * 3})`, (st >= 5 ? schein(0, 0, 62, "#FF8A1E", 0.4) : "") + stachelkugel(r, st)) },
    { id: "rahmen", svg: teil("M150 280H330C336 280 338 284 338 290V304H146V288C146 282 146 280 150 280Z", holz, { ...o, s: 7, h: 4, innen: zier }) + teil("M232 304L250 232C252 226 262 226 264 232L286 304H266L257 266L250 304Z", holz, { ...o, s: 5, h: 3 }) + rad(182, 306, st >= 4 ? 21 : 18) + rad(306, 306, st >= 4 ? 21 : 18) },
    { id: "achse", um: [254, 252], svg: st >= 4 ? teil(zahnkranz(254, 252, 21, 15, 8), beschlag, { ...kalt, s: 4, h: 3, k: 5 }) + teil(kreis(254, 252, 6), DUNKEL, { ...kalt, s: 0, h: 0, k: 4 }) : teil(kreis(254, 252, 12), beschlag, { ...kalt, s: 3, h: 2, k: 5 }) },
    { id: "hebel", an: "koerper", um: [118, 236], svg: arm("M104 238C112 256 124 262 138 258", FELL, 18) + (l.B >= 1 ? band(122, 258, 84, "#FFC531", 13) : "") + strich("M152 284L144 252", 15) + strich("M152 284L144 252", 6, "#D9A255") + faust(144, 256, -10) },
  ];
  return { teile, muendung: [{ an: "rahmen", x: 268, y: 150, blitz: "staub", k: 0.8 }], bewegung: (p) => {
    const q = ruhe(p), dauer = klemm(p.takt * 0.8, 0.3, 1.1), k = klemm(p.alter / dauer, 0, 1), vorn = k < 0.22 ? 1 : 1 - weich((k - 0.22) / 0.6);
    const federt = p.alter < 0.28 ? Math.sin(p.alter * 46) * (1 - p.alter / 0.28) * 6 : 0, w = vorn * 92 + federt;
    return { ...q, loeffel: { r: w }, achse: { r: w }, kugel: { a: k < 0.62 ? 0 : 1, sx: 0.6 + 0.4 * weich((k - 0.62) / 0.2), sy: 0.6 + 0.4 * weich((k - 0.62) / 0.2), r: p.t * 12 },
      rahmen: { y: -stoss(p.alter, 0.16) * 5, r: -stoss(p.alter, 0.2) * 1.6 }, hebel: { r: -vorn * 24 }, koerper: { ...q.koerper, r: vorn * 5 - (1 - vorn) * p.wach * 2 }, kopf: { r: (q.kopf.r ?? 0) + vorn * 5 } };
  } };
}

// ---------- Armbrust ----------

/** Armbrust entlang +x um (0,0), etwa 170 lang; Sehne und Bolzen kommen als eigene Teile dazu. */
export function armbrustform(st: number): string {
  const holz = st >= 5 ? "#8C2330" : st >= 4 ? "#3C3F57" : "#8A5630", bogen = st >= 5 ? GOLD : st >= 4 ? "#6C7793" : "#7D879B", h = st >= 5 ? 70 : st >= 4 ? 62 : 56;
  return teil(`M62 ${-h}C92 ${-h * 0.72} 100 ${-h * 0.3} 88 0C100 ${h * 0.3} 92 ${h * 0.72} 62 ${h}C66 ${h * 0.66} 74 ${h * 0.34} 70 0C74 ${-h * 0.34} 66 ${-h * 0.66} 62 ${-h}Z`, bogen, { ...kalt, s: 5, h: 4 })
    + teil("M-62-9H86C94-9 96 9 86 9H-20L-34 24H-58L-52 9H-62C-68 8-68-8-62-9Z", holz, { ...(st >= 4 ? kalt : {}), s: 6, h: 4, innen: st >= 5 ? strich("M-50 0H80", 5, GOLD) : strich("M-48 2H70", 3.5, dunkler(holz, 0.4)) })
    + (st >= 4 ? teil(kreis(40, 0, st >= 5 ? 13 : 10), st >= 5 ? "#FF5B4A" : "#B14BFF", { s: 3, h: 0, k: 5, innen: glanz(44, -4, 4, 3) }) + teil(platte(-30, -31, 58, 15, 6), DUNKEL, { ...kalt, s: 4, h: 3, k: 5 }) + teil(kreis(28, -23, 9), "#7FE3FF", { ...kalt, s: 0, h: 0, k: 4.5 }) + strich("M-8-16V-9M14-16V-9", 7, KONTUR_KALT) : "");
}
export const bolzenform = (st: number): string => glied("M-34 0H40", st >= 5 ? "#F2E2B0" : "#D9B27A", 5, { k: 4.5 }) + teil("M-42-9L-24-9L-16 0L-24 9L-42 9L-36 0Z", st >= 5 ? "#E2413F" : st >= 4 ? "#B14BFF" : "#FFB81E", { s: 2, h: 2, k: 4.5 }) + teil("M36-10L64 0L36 10L42 0Z", "#E6ECF8", { ...kalt, s: 3, h: 2, k: 5 });

function armbrustschuetze(l: Stufen): Figur {
  const st = l.C, s = kopfschmuck({ ...l, C: 0 }), h = st >= 5 ? 70 : st >= 4 ? 62 : 56;
  const stoff = st >= 5 ? "#B32632" : st >= 4 ? "#3B4060" : "#5E8F35";
  // Kapuze mit Zipfel; der Meister trägt dazu einen goldenen Reif
  const kapuze = teil("M-6-94C40-96 78-78 96-44C112-52 116-70 112-86C130-60 126-28 100-10C102 10 96 28 86 42C92 14 92-18 78-36C64-58 30-58 14-38C-4-60-50-60-64-30C-74-4-66 16-56 24C-60 48-52 64-38 80C-80 70-102 36-100 0C-100-54-62-92-6-94Z", stoff, { s: 9, h: 5, innen: strich("M-78-20Q-60-70-8-76M60-70Q84-52 90-28", 4, dunkler(stoff, 0.35)) });
  const reif = st >= 5 ? teil("M-70-44L-78-92L-44-68L-20-108L4-72L34-108L50-68L82-90L78-42C40-70-28-72-70-44Z", GOLD, { s: 6, h: 5, innen: strich("M-66-50Q0-80 74-50", 4, "#B8791A") }) + teil(kreis(4, -66, 9), "#FF5B4A", { s: 3, h: 0, k: 4.5 }) : "";
  const augen = st === 4 ? teil(kreis(48, -6, 29), "#59627F", { ...kalt, s: 5, h: 3 }) + teil(kreis(48, -6, 17), "#B14BFF", { s: 4, h: 0, k: 4.5, innen: glanz(54, -13, 6, 4) }) + strich("M20-14Q-30-40-84-24", 14) + strich("M20-14Q-30-40-84-24", 5, "#59627F") : "";
  const teile: Teil[] = [
    ...(st >= 4 ? [{ id: "umhang", an: "koerper", um: [140, 206] as [number, number], svg: teil("M114 204C86 238 70 278 72 310C90 300 104 302 112 312C126 300 150 298 164 304L178 208Z", dunkler(stoff, 0.12), { s: 9, h: 4, innen: strich("M108 236Q94 268 94 300", 4, dunkler(stoff, 0.45)) }) }] : []),
    { id: "schwanz", an: "koerper", um: [122, 278], svg: schwanz(FELL, stoff) },
    { id: "beine", svg: beine() },
    { id: "koerper", um: [152, 306], svg: "" },
    { id: "rumpf", an: "koerper", svg: rumpf({ kleid: `<path d="M90 190H214V262Q152 278 90 262Z" fill="${stoff}"/>${strich("M96 262Q152 278 208 262", 6, dunkler(stoff, 0.4))}${strich("M152 200V268", 4, dunkler(stoff, 0.4))}` + (l.A >= 2 ? gurt(3) : ""), bauch: true }) },
    { id: "kopf", an: "koerper", um: [156, 196], svg: kopfan(156, 114, 0.98, { miene: st >= 4 ? "streng" : "grimmig", dreh: 0, schopf: false, ohren: false, haube: kapuze, hinten: s.hinten, vorn: s.vorn + augen + reif }) },
    { id: "waffe", an: "koerper", um: [160, 232], svg: g("translate(212 232)", armbrustform(st)) },
    { id: "sehneZu", an: "waffe", svg: strich(`M274 ${232 - h}L168 ${228}L274 ${232 + h}`, 3.5, "#F6EFD8") },
    { id: "sehneAuf", an: "waffe", svg: strich(`M274 ${232 - h}L276 228L274 ${232 + h}`, 3.5, "#F6EFD8") },
    { id: "bolzen", an: "waffe", um: [240, 226], svg: g("translate(224 226)", bolzenform(st)) },
    { id: "haende", an: "waffe", um: [160, 232], svg: arm("M118 226C124 250 146 258 166 252", FELL, 18) + (l.B >= 1 ? band(140, 254, 96, "#FFC531", 13) : "") + faust(172, 250, -8) + arm("M184 222C204 246 218 250 236 246", FELL, 18) + faust(240, 243, -10) },
  ];
  return { teile, muendung: [{ an: "waffe", x: 296, y: 226, blitz: "funken", farbe: st >= 5 ? "#FFD75A" : st >= 4 ? "#D79BFF" : "#FFF3C8", k: 0.7 }], bewegung: (p) => {
    const q = ruhe(p), z = klemm(p.ziel, -62, 62) * p.wach + (1 - p.wach) * 14, k = klemm(p.alter / klemm(p.takt * 0.8, 0.12, 0.7), 0, 1), r = stoss(p.alter, 0.2), a = (z * Math.PI) / 180;
    const auf = k < 0.55 ? 1 : 0;
    return { ...q, waffe: { r: z, x: -Math.cos(a) * r * 14, y: -Math.sin(a) * r * 14 }, sehneAuf: { a: auf }, sehneZu: { a: 1 - auf }, bolzen: { a: auf ? 0 : 1, x: -8 * (1 - weich((k - 0.55) / 0.3)) },
      koerper: { ...q.koerper, r: -r * 4 }, kopf: { r: (q.kopf.r ?? 0) + z * 0.14 - r * 3, y: q.kopf.y }, umhang: { r: Math.sin(p.t * 2.6) * 3 - r * 8 }, schwanz: { r: (q.schwanz.r ?? 0) + r * 10 } };
  } };
}

export const wurfpfeilaffe = (l: Stufen): Figur => (l.A >= 3 ? katapult(l) : l.C >= 3 ? armbrustschuetze(l) : werfer(l));
