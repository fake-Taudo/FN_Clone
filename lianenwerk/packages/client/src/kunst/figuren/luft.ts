// Flugzeuge und Hubschrauber: gemeinsame Bauteile für Affenfliegerass, Hubschrauberpilot, Flugzeugträger und ihre Begleiter.
// Alle Maschinen fliegen nach rechts; Flugzeuge haben die Nase bei x ≈ 300, Hubschrauber die Rotornabe über dem Piloten.
import { DUNKEL, GOLD, KONTUR_KALT, STAHL, dunkler, g, glanz, heller, kalt, kopf, kreis, platte, strich, teil, type KopfOpt, type Lage, type Miene, type Takt, type Teil } from "./bau";
import { flammenform } from "../symboleUpgrades";

// ---------- Piloten ----------

/** Lederhaube mit Fliegerbrille auf der Stirn (Kopfkoordinaten). */
export function fliegerhaube(leder: string, rahmen: string, glas: string, o: { unten?: boolean } = {}): string {
  const y = o.unten ? -6 : -58;
  return teil("M-96 8C-112-70-70-118 0-120C68-120 112-72 98 6L78 30C84-4 84-30 70-44C40-62-40-62-66-42C-80-24-74 10-60 40C-82 40-94 26-96 8Z", leder, { s: 9, h: 5, innen: strich("M0-122V-52M-60-104Q-40-76-44-50M62-102Q42-76 48-50", 4.5, dunkler(leder, 0.4)) })
    + strich(`M-94 ${y - 2}Q0 ${y - 22} 94 ${y - 4}`, 19) + strich(`M-94 ${y - 2}Q0 ${y - 22} 94 ${y - 4}`, 9, dunkler(leder, 0.3))
    + [[-24, 0], [44, -2]].map(([x, dy]) => teil(platte(x - 30, y + dy - 22, 58, 42, 12), rahmen, { s: 5, h: 4 }) + teil(platte(x - 21, y + dy - 14, 40, 26, 7), glas, { s: 3, h: 0, k: 4.5, innen: strich(`M${x - 12} ${y + dy + 9}L${x + 5} ${y + dy - 11}`, 6, "#fff", 0.85) })).join("");
}
/** Moderner Pilotenhelm mit Visier (Kopfkoordinaten). */
export function pilotenhelm(farbe: string, visier: string, zier = ""): string {
  return teil("M-104 14C-118-72-66-126 2-126C70-126 116-76 102 10L88 44C70 58 62 30 80 8C80-20 74-36 56-46C20-58-36-58-60-40C-76-20-72 12-56 44C-78 60-98 44-104 14Z", farbe, { s: 10, h: 5, innen: zier })
    + teil("M-66-34C-30-50 60-50 88-30L84 10C40 22-30 22-62 10Z", visier, { ...kalt, s: 7, h: 0, innen: strich("M-40-18L-20 6M-18-26L8 4", 7, "#fff", 0.75) })
    + teil(kreis(-88, 14, 20), dunkler(farbe, 0.25), { ...kalt, s: 4, h: 3 }) + strich("M-82 32Q-60 66-20 60", 5, KONTUR_KALT) + teil(kreis(-18, 60, 7), DUNKEL, { s: 0, h: 0, k: 4 });
}
/** Pilot als ein Teil: Schultern und Kopf bei (x,y). */
export const pilot = (x: number, y: number, k: number, o: { vorn: string; jacke: string; miene?: Miene; visier?: boolean; kopf?: Partial<KopfOpt>; dreh?: number }): string =>
  g(`translate(${x} ${y}) scale(${k})`, teil("M-66 150C-72 96-40 74 6 74C54 74 80 98 76 150Z", o.jacke, { s: 8, h: 4 }) + kopf({ miene: o.miene ?? "grimmig", dreh: o.dreh ?? -3, schopf: false, vorn: o.vorn, ...(o.visier ? { augen: "", braue: null } : {}), ...o.kopf }));
/** Schal, der nach hinten flattert; Ansatz bei (x,y). */
export const schal = (x: number, y: number, farbe: string, k = 1): string => g(`translate(${x} ${y}) scale(${k})`, teil("M0-12C-26-26-46-4-72-18C-84-24-96-20-104-12C-98-4-100 4-108 12C-88 22-74 8-56 12C-34 18-18 22 2 12Z", farbe, { s: 5, h: 3, innen: strich("M-20-10Q-40 6-66-4", 4, dunkler(farbe, 0.3)) }));

// ---------- Propeller und Rotoren ----------

/** Propeller von der Seite: ein schmaler Kreis mit zwei Blättern; dreht sich über `propLage`. */
export function propeller(id: string, an: string, x: number, y: number, r: number, farbe = STAHL): Teil[] {
  return [{ id: "scheibe-" + id, an, um: [x, y], svg: `<ellipse cx="${x}" cy="${y}" rx="${r * 0.2}" ry="${r}" fill="#E8F2FF" opacity=".42"/><ellipse cx="${x}" cy="${y}" rx="${r * 0.2}" ry="${r}" fill="none" stroke="#fff" stroke-width="3" opacity=".6"/>` },
    { id: "prop-" + id, an, um: [x, y], svg: teil(`M${x - 5} ${y}C${x - 15} ${y - r * 0.5} ${x - 11} ${y - r} ${x + 3} ${y - r}C${x + 13} ${y - r * 0.8} ${x + 9} ${y - r * 0.4} ${x + 5} ${y}C${x + 15} ${y + r * 0.5} ${x + 11} ${y + r} ${x - 3} ${y + r}C${x - 13} ${y + r * 0.8} ${x - 9} ${y + r * 0.4} ${x - 5} ${y}Z`, farbe, { ...kalt, s: 4, h: 3, k: 5 }) + strich(`M${x - 9} ${y - r * 0.84}h18M${x - 9} ${y + r * 0.84}h18`, 7, "#FFC531") },
    { id: "nabe-" + id, an, svg: teil(`M${x - 8} ${y - 13}C${x + 8} ${y - 12} ${x + 18} ${y - 5} ${x + 20} ${y}C${x + 18} ${y + 5} ${x + 8} ${y + 12} ${x - 8} ${y + 13}Z`, dunkler(farbe, 0.1), { ...kalt, s: 4, h: 3, k: 5 }) }];
}
/** Hauptrotor in Schrägsicht: zwei Blattpaare und die flirrende Scheibe. */
export function rotor(id: string, an: string, x: number, y: number, r: number, o: { blatt?: string; streif?: string; scharf?: boolean } = {}): Teil[] {
  const f = o.blatt ?? DUNKEL, s = o.streif ?? "#FFC531", h = o.scharf ? 11 : 8;
  const paar = [-1, 1].map((v) => teil(o.scharf ? `M${x} ${y - 5}L${x + v * r * 0.94} ${y - h}L${x + v * r} ${y}L${x + v * r * 0.8} ${y + h}L${x} ${y + 5}Z` : `M${x} ${y - 5}H${x + v * r * 0.97}Q${x + v * r} ${y} ${x + v * r * 0.97} ${y + 6}H${x}Z`, f, { ...kalt, s: 3, h: 2.5, k: 5 }) + strich(`M${x + v * r * 0.6} ${y - 5}l${v * 6} 10M${x + v * r * 0.76} ${y - 5}l${v * 6} 10`, 7, s)).join("");
  return [{ id: "scheibe-" + id, an, um: [x, y], svg: `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.17}" fill="#EAF3FF" opacity=".34"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.17}" fill="none" stroke="#fff" stroke-width="3" opacity=".5"/>` },
    { id: "blatt2-" + id, an, um: [x, y], svg: paar }, { id: "blatt1-" + id, an, um: [x, y], svg: paar }, { id: "nabe-" + id, an, svg: teil(platte(x - 11, y - 10, 22, 17, 6), STAHL, { ...kalt, s: 4, h: 3, k: 5 }) }];
}
/** Lagen aller Propeller und Rotoren in diesem Augenblick. */
export function dreht(teile: readonly Teil[], t: number, wach = 1): Record<string, Lage> {
  const out: Record<string, Lage> = {};
  let i = 0;
  for (const { id } of teile) {
    if (id.startsWith("prop-")) { const v = Math.cos(t * 47 + i++ * 0.35 + 0.3); out[id] = { sy: Math.abs(v) < 0.12 ? 0.12 * Math.sign(v || 1) : v, a: 0.95 }; }
    else if (id.startsWith("blatt1-")) out[id] = { sx: Math.cos(t * 23) || 0.05, r: Math.sin(t * 23) * 3 };
    else if (id.startsWith("blatt2-")) out[id] = { sx: Math.cos(t * 23 + 1.05), r: -Math.sin(t * 23) * 3 };
    else if (id.startsWith("heck-")) out[id] = { r: t * 1400 };
    else if (id.startsWith("scheibe-")) out[id] = { a: 0.55 + 0.45 * wach };
  }
  return out;
}
/** Leichtes Wiegen einer Maschine in der Luft; der Rückstoß drückt sie nach hinten. */
export const wiegen = (p: Takt, k = 1, stoss = 0): Lage => ({ y: Math.sin(p.t * 2.3) * 3.5 * k + stoss * 2, r: Math.sin(p.t * 1.7) * 1.5 * k - stoss * 2, x: -stoss * 5 });

// ---------- Flugzeuge ----------

/** Kokarde in Schrägsicht. */
const kokarde = (x: number, y: number, r: number, a = "#3E8ED0", b = "#E5312B"): string => teil(kreis(x, y, r, r * 0.52), a, { s: 0, h: 0, k: 4.5 }) + `<ellipse cx="${x}" cy="${y}" rx="${r * 0.66}" ry="${r * 0.34}" fill="#fff"/><ellipse cx="${x}" cy="${y}" rx="${r * 0.4}" ry="${r * 0.21}" fill="${b}"/>`;

/** Doppeldecker: Rumpf, zwei Tragflächen mit gelben Streben, blaue Motorhaube. */
export function doppeldecker(o: { farbe: string; haube: string; streb: string; ring?: [string, string]; zusatz?: string; pilot: string; schal: string }): Teil[] {
  const f = o.farbe, d = dunkler(f, 0.14);
  const flaeche = (dy: number, fa: string) => teil(`M52 ${158 + dy}L118 ${124 + dy}H304L252 ${168 + dy}V${178 + dy}Q248 ${186 + dy} 238 ${186 + dy}H64Q50 ${184 + dy} 52 ${170 + dy}Z`, fa, { s: 8, h: 4, innen: `<path d="M50 ${168 + dy}H252L306 ${124 + dy}V${140 + dy}L254 ${190 + dy}H48Z" fill="${dunkler(fa, 0.28)}"/>` + strich(`M118 ${168 + dy}L176 ${122 + dy}M186 ${168 + dy}L242 ${122 + dy}`, 4, dunkler(fa, 0.35)) });
  return [
    { id: "schal", an: "rumpf", um: [92, 128], svg: o.schal },
    { id: "leitwerk", an: "rumpf", svg: teil("M36 214L14 150C26 138 46 142 54 156L84 208Z", f, { s: 6, h: 4 }) + teil("M2 220L34 202H86L72 226Q68 232 60 232H14Q0 230 2 220Z", d, { s: 5, h: 3 }) },
    { id: "unten", an: "rumpf", svg: flaeche(98, d) },
    { id: "bauch", an: "rumpf", svg: teil("M36 206C80 186 140 180 246 184C268 190 276 206 274 222C270 246 244 256 210 256H156C100 250 56 236 36 222Z", f, { s: 11, h: 5, innen: strich("M70 214H232", 8, heller(f, 0.35)) + (o.zusatz ?? "") }) + teil("M212 178C246 174 280 184 288 214C284 246 250 260 214 258C204 236 202 200 212 178Z", o.haube, { ...kalt, s: 9, h: 5, innen: strich("M234 172V264", 5, dunkler(o.haube, 0.35)) }) + strich("M96 172V268M238 172V268M132 146V236M282 142V228", 16, KONTUR_KALT) + strich("M96 172V268M238 172V268M132 146V236M282 142V228", 7, o.streb) },
    { id: "pilot", an: "rumpf", um: [122, 150], svg: o.pilot },
    { id: "oben", an: "rumpf", svg: flaeche(0, f) + kokarde(104, 152, 28, ...(o.ring ?? [])) + kokarde(232, 146, 26, ...(o.ring ?? [])) },
    ...propeller("a", "rumpf", 298, 216, 66),
    { id: "rumpf", um: [165, 210], svg: "" },
  ];
}

export interface MaschineOpt { farbe: string; bauch?: string; fluegel?: string; streif: string; nase?: "hai" | "glas" | "spitz"; motoren?: 0 | 1 | 2; haube?: string; dick?: number; last?: string; zusatz?: string; unterZusatz?: string; pilot: string; scheibe?: string; ring?: [string, string]; turbine?: boolean }
/** Tiefdecker mit einer Tragfläche nach vorn und einer nach hinten. */
export function maschine(o: MaschineOpt): Teil[] {
  const f = o.farbe, fl = o.fluegel ?? f, d = o.dick ?? 1, m = o.motoren ?? 0, y0 = 208, hy = (y: number) => y0 + (y - y0) * d;
  const rumpfform = `M14 ${hy(184)}C60 ${hy(168)} 130 ${hy(162)} 214 ${hy(166)}C258 ${hy(168)} 292 ${hy(186)} 304 ${hy(208)}C294 ${hy(236)} 250 ${hy(250)} 196 ${hy(250)}C120 ${hy(250)} 52 ${hy(228)} 14 ${hy(196)}Z`;
  const nase = o.nase === "hai" ? `<path d="M314 ${hy(214)}C280 ${hy(216)} 250 ${hy(218)} 232 ${hy(208)}C238 ${hy(240)} 262 ${hy(248)} 292 ${hy(238)}Z" fill="#8E1F2B" stroke="${KONTUR_KALT}" stroke-width="5"/><path d="M302 ${hy(215)}l-10 11l-8-10l-10 12l-9-11l-10 11l-9-13M288 ${hy(240)}l-7-9l-8 11l-8-11l-8 7" fill="none" stroke="#fff" stroke-width="7"/>` + teil(kreis(264, hy(192), 11), "#fff", { ...kalt, s: 0, h: 0, k: 4.5, innen: `<circle cx="268" cy="${hy(194)}" r="5" fill="#1B2036"/>` }) + strich(`M250 ${hy(178)}L280 ${hy(188)}`, 6, KONTUR_KALT)
    : o.nase === "glas" ? `<path d="M248 ${hy(150)}H320V${hy(270)}H248Q264 ${hy(208)} 248 ${hy(150)}Z" fill="#8FDDF7"/>` + strich(`M258 ${hy(150)}Q272 ${hy(208)} 258 ${hy(270)}M284 ${hy(160)}Q294 ${hy(208)} 284 ${hy(260)}M250 ${hy(208)}H320`, 5, KONTUR_KALT) + strich(`M266 ${hy(196)}l10-14`, 6, "#fff", 0.85) : `<path d="M264 ${hy(150)}H320V${hy(270)}H264Q276 ${hy(208)} 264 ${hy(150)}Z" fill="${o.streif}"/>`;
  const flu = (vorn: boolean): string => vorn ? teil(`M112 222H216L${178} 296Q170 306 154 304L84 298Q70 294 78 282Z`, fl, { s: 8, h: 5, innen: strich(`M92 290L172 298`, 10, o.streif) }) + (o.ring ? g("translate(142 262) scale(.9)", kokarde(0, 0, 25, ...o.ring)) : "")
    : teil(`M150 ${hy(172)}L190 98Q196 88 210 90L238 94Q248 98 242 108L220 ${hy(172)}Z`, dunkler(fl, 0.12), { s: 6, h: 3, innen: strich("M186 104L248 108", 9, o.streif) });
  const motor = (id: string, x: number, y: number, r: number): Teil[] => [{ id: "motor" + id, an: "rumpf", svg: teil(`M${x - 46} ${y - 13}H${x - 4}Q${x + 6} ${y} ${x - 4} ${y + 13}H${x - 46}Q${x - 60} ${y} ${x - 46} ${y - 13}Z`, o.haube ?? dunkler(f, 0.2), { ...kalt, s: 6, h: 3, innen: strich(`M${x - 14} ${y - 18}V${y + 18}`, 5, o.streif) }) }, ...propeller(id, "rumpf", x + 2, y, r)];
  return [
    { id: "leitwerk", an: "rumpf", svg: teil(`M24 ${hy(186)}L8 ${hy(128)}Q8 ${hy(120)} 20 ${hy(120)}L42 ${hy(122)}Q50 ${hy(124)} 56 ${hy(134)}L92 ${hy(180)}Z`, fl, { s: 6, h: 4, innen: strich(`M0 ${hy(138)}H64`, 11, o.streif) }) },
    { id: "hinten", an: "rumpf", svg: flu(false) },
    ...(m >= 1 ? motor("h", 256, 122, 34) : []),
    { id: "pilot", an: "rumpf", um: [180, 170], svg: o.pilot },
    { id: "scheibe", an: "rumpf", svg: o.scheibe ? teil(`M226 ${hy(172)}L242 ${hy(172) - 46}Q258 ${hy(172) - 36} 262 ${hy(172) + 4}Z`, o.scheibe, { ...kalt, s: 0, h: 0, k: 5.5, innen: strich(`M240 ${hy(172) - 10}l8-20`, 5, "#fff", 0.85) }) : "" },
    { id: "last", an: "rumpf", um: [190, 256], svg: o.last ?? "" },
    { id: "bauch", an: "rumpf", svg: teil(rumpfform, f, { s: 13, h: 6, innen: `<path d="M10 ${hy(214)}C90 ${hy(236)} 220 ${hy(234)} 310 ${hy(212)}V${hy(262)}H10Z" fill="${o.bauch ?? dunkler(f, 0.18)}"/>` + strich(`M84 ${hy(160)}V${hy(256)}`, 9, o.streif) + nase + (o.zusatz ?? "") }) },
    { id: "hoehe", an: "rumpf", svg: teil(`M4 ${hy(204)}L32 ${hy(192)}H82L64 ${hy(216)}Q60 ${hy(222)} 52 ${hy(222)}H16Q2 ${hy(220)} 4 ${hy(204)}Z`, fl, { s: 5, h: 3 }) },
    { id: "vorn", an: "rumpf", svg: flu(true) + (o.unterZusatz ?? "") },
    ...(m >= 1 ? motor("v", 208, 272, 38) : []), ...(m >= 2 ? motor("w", 164, 292, 34) : []),
    ...(m === 0 && !o.turbine ? propeller("a", "rumpf", 308, 208, 58) : []),
    ...(o.turbine ? [{ id: "strahl", an: "rumpf", um: [12, hy(192)] as [number, number], svg: g(`translate(-6 ${hy(192)}) rotate(-90) scale(.7)`, flammenform()) }] : []),
    { id: "rumpf", um: [165, 210], svg: "" },
  ];
}

/** Nurflügler (Tarnkappenbomber) in Schrägsicht: Nase rechts. */
export function nurfluegler(farbe: string, streif: string, glas: string, o: { duesen?: boolean; gold?: boolean; pilot?: string } = {}): Teil[] {
  const kante = heller(farbe, 0.22);
  return [
    ...(o.duesen ? [{ id: "strahl", an: "rumpf", um: [84, 200] as [number, number], svg: g("translate(62 172) rotate(-94) scale(.86)", flammenform()) + g("translate(54 234) rotate(-92) scale(.86)", flammenform()) }] : []),
    { id: "last", an: "rumpf", um: [200, 220], svg: "" },
    { id: "bauch", an: "rumpf", svg: teil("M318 206C292 192 262 182 236 164L128 62C116 54 100 56 98 68L122 160L84 176L112 204L78 232L108 248L52 322C48 334 62 340 76 334L244 250C268 236 296 222 318 206Z", farbe, { ...kalt, s: 14, h: 7, innen: `<path d="M322 206L236 164L128 62L120 60L150 160L196 204L156 254L52 334L76 336L244 250Z" fill="${kante}" opacity=".55"/>`
      + strich("M96 84L166 92M104 108L188 114", 11, streif) + strich("M64 316L142 300M82 292L176 280", 11, streif) + (o.gold ? strich("M128 62L236 164L318 206L244 250L76 334", 9, GOLD) : "") }) },
    { id: "kanzel", an: "rumpf", svg: teil("M150 214C152 176 196 158 238 172C264 180 284 194 290 206C278 222 250 238 214 242C176 246 150 238 150 214Z", dunkler(farbe, 0.05), { ...kalt, s: 9, h: 5 }) + teil("M196 208C198 182 226 174 250 184C266 190 276 198 280 206C268 216 246 224 222 226C204 226 196 220 196 208Z", glas, { ...kalt, s: 6, h: 0, k: 5.5, innen: (o.pilot ?? "") + strich("M214 206L230 186M232 212L250 190", 7, "#fff", 0.75) }) },
    { id: "rumpf", um: [180, 206], svg: "" },
  ];
}

// ---------- Hubschrauber ----------

/** Heckrotor: dreht sich über `dreht` (id „heck-…“). */
export const heckrotor = (id: string, an: string, x: number, y: number, r: number, farbe = DUNKEL): Teil[] => [{ id: "heck-" + id, an, um: [x, y], svg: [0, 90].map((a) => g(`rotate(${a} ${x} ${y})`, teil(platte(x - 5, y - r, 10, r * 2, 4), farbe, { ...kalt, s: 3, h: 2, k: 4.5 }) + strich(`M${x - 5} ${y - r * 0.8}h10M${x - 5} ${y + r * 0.8}h10`, 5, "#FFC531"))).join("") + teil(kreis(x, y, 7), STAHL, { ...kalt, s: 2, h: 2, k: 4.5 }) }];
/** Doppelläufige Bordkanone um (x,y). */
export const bordkanone = (x: number, y: number, l: number, farbe: string, n = 2, w = 10): string => Array.from({ length: n }, (_, i) => { const dy = (i - (n - 1) / 2) * w * 1.9, dx = (i % 2) * 14; return teil(platte(x + dx, y + dy - w, l, w * 2, 5), farbe, { ...kalt, s: 5, h: 3, k: 5.5, innen: [0.3, 0.5, 0.7].map((q) => `<circle cx="${x + dx + l * q}" cy="${y + dy}" r="3.4" fill="${KONTUR_KALT}"/>`).join("") }) + `<ellipse cx="${x + dx + l}" cy="${y + dy}" rx="4" ry="${w * 0.62}" fill="#14121C"/>`; }).join("");

/** Offene Kanzel wie eine Schale, Heckausleger nach oben, Kufen. */
export function kapsel(o: { farbe: string; zier: string; pilot: string; kanone: string; blatt?: { blatt?: string; streif?: string; scharf?: boolean }; r?: number; zusatz?: string; davor?: string; hinten?: string }): Teil[] {
  const f = o.farbe;
  return [
    { id: "heck", an: "rumpf", svg: teil("M100 226C64 214 40 170 34 112L66 106C72 146 88 170 122 184Z", f, { s: 8, h: 4, innen: strich("M50 108C56 150 74 184 104 204", 7, o.zier) }) + teil("M18 104L60 96L66 124L30 132Z", dunkler(f, 0.12), { s: 5, h: 3 }) },
    ...heckrotor("a", "rumpf", 40, 114, 36),
    { id: "mast", an: "rumpf", svg: strich("M104 210C84 130 110 60 166 46", 19, KONTUR_KALT) + strich("M104 210C84 130 110 60 166 46", 9, dunkler(f, 0.1)) + teil(platte(158, 26, 22, 34, 6), STAHL, { ...kalt, s: 5, h: 3 }) + (o.hinten ?? "") },
    { id: "pilot", an: "rumpf", um: [172, 210], svg: o.pilot },
    { id: "kanone", an: "rumpf", um: [206, 268], svg: o.kanone },
    { id: "schale", an: "rumpf", svg: strich("M122 268L112 304M216 268L226 304M84 304C88 314 96 316 106 316H242C256 316 266 310 272 298", 17, KONTUR_KALT) + strich("M122 268L112 304M216 268L226 304M84 304C88 314 96 316 106 316H242C256 316 266 310 272 298", 8, "#59627F") + teil("M84 172C76 238 118 288 186 286C240 284 270 252 272 206C250 220 220 224 190 220C146 216 108 202 84 172Z", f, { s: 14, h: 6, innen: strich("M80 214C120 250 220 262 276 226", 10, o.zier) + (o.zusatz ?? "") }) + (o.davor ?? "") },
    ...rotor("h", "rumpf", 169, 28, o.r ?? 150, o.blatt),
    { id: "rumpf", um: [172, 210], svg: "" },
  ];
}
/** Geschlossener Kampfhubschrauber: schlanker Rumpf, zwei Kanzeln, Stummelflügel mit Raketen. */
export function kampfheli(o: { farbe: string; zier: string; glas: string; pilot?: string; kanone: string; blatt?: { blatt?: string; streif?: string; scharf?: boolean }; r?: number; kantig?: boolean; raketen?: string; zusatz?: string; davor?: string }): Teil[] {
  const f = o.farbe, form = o.kantig ? "M6 156L112 152L150 118H204L262 164L312 210L286 240L214 254H124L86 208L10 178Z" : "M6 158C50 158 86 156 112 152C124 122 164 108 204 120C252 134 304 176 312 208C308 232 262 252 208 254H136C104 250 92 226 82 204L10 180Z";
  const kan = o.kantig ? "M150 172L166 134H200L246 172L270 204H188Z" : "M140 178C142 142 170 128 200 134C240 142 274 174 284 202C250 208 214 206 188 200C162 196 144 192 140 178Z";
  return [
    { id: "heck", an: "rumpf", svg: teil("M2 172L-6 112L22 106L54 160Z", f, { ...kalt, s: 6, h: 4, innen: strich("M-10 122H40", 9, o.zier) }) + teil("M8 196L30 176H74L62 200Z", dunkler(f, 0.15), { ...kalt, s: 4, h: 3 }) },
    ...heckrotor("a", "rumpf", 14, 134, 36),
    { id: "mast", an: "rumpf", svg: teil("M136 128L150 92H190L206 128Z", dunkler(f, 0.12), { ...kalt, s: 6, h: 4 }) + teil(platte(160, 62, 20, 34, 5), STAHL, { ...kalt, s: 5, h: 3 }) },
    { id: "kanone", an: "rumpf", um: [236, 262], svg: o.kanone },
    { id: "bauch", an: "rumpf", svg: strich("M126 250L116 290M206 250L214 290M92 292H238C250 292 256 288 260 280", 15, KONTUR_KALT) + strich("M126 250L116 290M206 250L214 290M92 292H238C250 292 256 288 260 280", 7, "#59627F") + teil(form, f, { ...kalt, s: 14, h: 6, innen: strich("M0 172L96 178L132 226H300", 9, o.zier) + (o.zusatz ?? "") }) + teil(kan, o.glas, { ...kalt, s: 8, h: 0, k: 6, innen: (o.pilot ?? "") + strich("M164 178L186 142M214 186L230 158", 8, "#fff", 0.6) }) + strich("M210 136L214 204", 6, KONTUR_KALT) },
    { id: "raketen", an: "rumpf", svg: (o.raketen ?? "") + (o.davor ?? "") },
    ...rotor("h", "rumpf", 170, 62, o.r ?? 158, o.blatt),
    { id: "rumpf", um: [170, 200], svg: "" },
  ];
}
/** Transporthubschrauber mit zwei Rotoren und Fracht. */
export function transporter(o: { farbe: string; zier: string; glas: string; pilot: string; kanone: string; fracht?: string; davor?: string }): Teil[] {
  const f = o.farbe;
  return [
    { id: "fracht", an: "rumpf", um: [160, 246], svg: o.fracht ?? "" },
    { id: "mast", an: "rumpf", svg: teil("M34 166L28 74Q30 62 44 62H74Q88 64 92 78L110 160Z", f, { ...kalt, s: 9, h: 5, innen: strich("M20 104H110", 10, o.zier) }) + teil(platte(48, 40, 18, 30, 5), STAHL, { ...kalt, s: 4, h: 3 }) + teil("M214 142L224 106H262L276 146Z", dunkler(f, 0.1), { ...kalt, s: 6, h: 4 }) + teil(platte(234, 80, 18, 30, 5), STAHL, { ...kalt, s: 4, h: 3 }) },
    { id: "kanone", an: "rumpf", um: [232, 262], svg: o.kanone },
    { id: "bauch", an: "rumpf", svg: [[70, 262], [206, 266]].map(([x, y]) => teil(kreis(x, y, 17), "#33394A", { ...kalt, s: 4, h: 3 }) + teil(kreis(x, y, 7), STAHL, { ...kalt, s: 0, h: 0, k: 4 })).join("") + teil("M14 176C16 146 60 134 110 132H246C288 138 314 172 312 212C308 246 270 258 226 258H74C38 254 10 226 14 176Z", f, { ...kalt, s: 16, h: 7, innen: strich("M10 224H320", 12, o.zier) + (o.davor ?? "") }) + [92, 132].map((x) => teil(kreis(x, 178, 15), o.glas, { ...kalt, s: 4, h: 0, k: 5, innen: glanz(x + 4, 172, 5, 4) })).join("") + teil("M176 156C180 146 194 142 214 142H244C278 148 300 176 302 206H186C176 200 172 172 176 156Z", o.glas, { ...kalt, s: 9, h: 0, k: 6, innen: o.pilot + strich("M196 196L222 150M260 200L276 172", 8, "#fff", 0.6) }) },
    ...rotor("h", "rumpf", 57, 44, 96), ...rotor("v", "rumpf", 243, 82, 96),
    { id: "rumpf", um: [165, 200], svg: "" },
  ];
}
/** Raketenbündel unter dem Stummelflügel. */
export const raketenbehaelter = (x: number, y: number, farbe: string, spitze: string): string => teil(`M${x - 40} ${y - 24}H${x + 46}L${x + 38} ${y - 8}H${x - 46}Z`, dunkler(farbe, 0.2), { ...kalt, s: 4, h: 3 }) + [0, 1].map((i) => g(`translate(${x + i * 10 - 4} ${y + 4 + i * 17})`, teil("M-38-9H30C44-8 52-3 54 0C52 3 44 8 30 9H-38Z", farbe, { ...kalt, s: 4, h: 3, k: 5, innen: `<path d="M26-12H60V12H26Z" fill="${spitze}"/>` }))).join("");
