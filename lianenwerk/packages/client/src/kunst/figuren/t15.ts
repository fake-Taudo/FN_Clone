// T15 Eisaffe: weißes Fell, blaues Gesicht. Ab Stufe 3: oben brüchiges Eis, Mitte Sturm, unten die Cryo-Kanone.
import { DUNKEL, GOLD, HAUBE, KONTUR_KALT, STAHL, arm, band, dunkler, faust, g, glanz, handOffen, heller, kalt, klemm, kreis, platte, ruhe, schein, stirnbrille, stoss, strich, teil, weich, type Bewegung, type Figur, type KopfOpt, type Stufen, type Teil } from "./bau";
import { affe, haende, halstuch, panzer, vor, umhangform, zielen, zweihand } from "./affe";
import { schneestern } from "../symboleUpgrades";

/** Eiskristall: spitze Säule, Fuß bei (0,0), zeigt nach oben. */
export const kristall = (h: number, b: number, farbe = "#8FDDF7"): string => teil(`M${-b} 0L${-b * 0.86} ${-h * 0.66}L0 ${-h}L${b * 0.86} ${-h * 0.6}L${b} 0Z`, farbe, { ...kalt, s: b * 0.5, h: 3, k: 5.5, innen: strich(`M${-b * 0.1} 0V${-h * 0.62}L0 ${-h}`, 3, "#fff", 0.8) });
/** Mehrere Kristalle im Fächer. */
export const kristalle = (liste: [number, number, number][], farbe?: string): string => liste.map(([d, h, b]) => g(`rotate(${d})`, kristall(h, b, farbe))).join("");
/** Kristallkrone: strahlenförmig um die Kopfmitte. */
const krone = (liste: [number, number, number][], farbe?: string, r = 74): string => liste.map(([d, h, b]) => g(`rotate(${d}) translate(0 ${-r})`, kristall(h, b, farbe))).join("");
/** Eisfaust um (0,0). */
const eisfaust = (farbe: string): string => teil("M-34-26L-8-38L26-34L40-12L36 22L10 38L-24 32L-40 6Z", farbe, { ...kalt, s: 10, h: 5, innen: strich("M-10-36L-4-10L-38 4M-4-10L34-14M-4-10L8 36", 4, "#fff", 0.6) });
const PUP = "#1F7FD6";

/** Cryo-Kanone entlang +x um (0,0). */
export function cryo(st: number): string {
  const f = st >= 5 ? "#2B3A78" : st >= 4 ? "#4A7FC4" : "#7FB4E0", r = st >= 5 ? GOLD : "#E6F4FF";
  return teil("M-60-20H40C56-26 78-30 92-28V28C78 30 56 26 40 20H-60C-70 12-70-12-60-20Z", f, { ...kalt, s: 8, h: 4, innen: strich("M-30-24V24M24-24V24", 7, r) }) + teil("M84-34H100C108-16 108 16 100 34H84C76 16 76-16 84-34Z", r, { ...kalt, s: 5, h: 4 }) + teil(kreis(97, 0, 9, 25), "#D7F2FF", { ...kalt, s: 5, h: 0, k: 5 })
    + teil(kreis(-6, -28, 19), "#8FDDF7", { ...kalt, s: 5, h: 3, innen: glanz(0, -34, 6, 4) }) + (st >= 4 ? [[-44, -20, -16, 34], [44, -26, 6, 40], [66, -30, 18, 32]].map(([x, y, d, h]) => g(`translate(${x} ${y}) rotate(${d})`, kristall(h * (st >= 5 ? 1.3 : 1), 11, st >= 5 ? "#6FA8FF" : "#8FDDF7"))).join("") : "")
    + (st >= 5 ? g("translate(98 0) rotate(90)", kristall(56, 20, "#6FA8FF")) : "") + teil(platte(-34, 16, 22, 34, 7), DUNKEL, { ...kalt, s: 4, h: 3 });
}

/** Schlag: Arme hoch, dann reißt der Affe sie auseinander und die Kälte breitet sich aus. */
const kaelteschlag: Bewegung = (p) => {
  const q = ruhe(p), dauer = klemm(p.takt * 0.45, 0.3, 0.8), nach = klemm(p.alter / dauer, 0, 1), vorher = klemm((p.alter - p.takt * 0.55) / (p.takt * 0.4 + 0.01), 0, 1) * (p.alter < p.takt * 1.4 ? 1 : 0) * p.wach;
  const r = stoss(p.alter, 0.42), hoch = weich(vorher), auf = (1 - weich(nach)) * p.wach;
  return { ...q, armH: { r: hoch * 74 - auf * 26 + Math.sin(p.t * 2) * 4, }, armV: { r: -hoch * 74 + auf * 26 - Math.sin(p.t * 2) * 4 }, koerper: { ...q.koerper, sx: 1 + r * 0.1 - hoch * 0.03, sy: 1 - r * 0.12 + hoch * 0.05 }, kopf: { r: q.kopf.r, y: (q.kopf.y ?? 0) + r * 8 - hoch * 5 },
    flocken: { r: Math.sin(p.t * 0.9) * 8, y: Math.sin(p.t * 1.7) * 5, a: 0.9 + 0.1 * Math.sin(p.t * 2.3) }, wirbel: { r: Math.sin(p.t * 2.6) * 10, sx: 1 + Math.sin(p.t * 3.1) * 0.05 + r * 0.16, a: 0.65 + r * 0.35 }, aura: { a: 0.6 + r * 0.4, sx: 1 + r * 0.25, sy: 1 + r * 0.25 }, umhang: { r: Math.sin(p.t * 2.6) * 4 } };
};
const flocke = (x: number, y: number, r: number): string => g(`translate(${x} ${y})`, schneestern(r));

export function eisaffe(l: Stufen): Figur {
  const { A, B, C } = l, w = A >= 3 ? 1 : B >= 3 ? 2 : C >= 3 ? 3 : 0, st = [0, A, B, C][w];
  const fell = w === 1 && st >= 5 ? "#D9D2FF" : "#F2F8FF", hell = w === 1 ? ["#3D9FE8", "#D23A52", "#6A3BC4"][st - 3] : w === 2 && st >= 5 ? "#2F6FD0" : "#3D9FE8";
  const eis = w === 1 ? ["#8FDDF7", "#6FC4FF", "#8A7BFF"][st - 3] : "#8FDDF7";
  let kopfteil: KopfOpt = { miene: "wach", dreh: -2, fell, hell, pupille: PUP, braue: "#35C3EA", vorn: (B === 1 || B === 2 ? "" : "") + (C === 1 || C === 2 ? krone(C === 2 ? [[-24, 34, 10], [28, 34, 10], [2, 46, 12]] : [[2, 38, 11]]) : A === 2 ? strich("M-70-42Q-4-84 74-40", 16, KONTUR_KALT) + strich("M-70-42Q-4-84 74-40", 7, "#8FDDF7") : ""),
    schopf: !(C === 1 || C === 2) };
  if (w === 1) {
    const zacken = st >= 5 ? [[-74, 44, 14], [74, 44, 14], [-38, 58, 16], [38, 58, 16], [0, 70, 19]] : st >= 4 ? [[-62, 36, 13], [62, 36, 13], [-32, 46, 15], [32, 46, 15], [0, 54, 17]] : [[-56, 30, 12], [58, 30, 12], [-28, 42, 14], [30, 40, 14], [0, 50, 15]];
    kopfteil = { ...kopfteil, miene: st >= 4 ? "grimmig" : "keck", braue: st >= 5 ? "#3A2A80" : "#35C3EA", schopf: false, hinten: krone(zacken as [number, number, number][], eis), vorn: st >= 4 ? teil("M-70-34C-40-56 60-56 84-30L72-22L46-32L28-14L10-34L-20-32L-44-18Z", eis, { ...kalt, s: 5, h: 4, innen: strich("M-50-34L-20-42M30-42L62-30", 4, "#fff", 0.8) }) : "" };
  } else if (w === 2) {
    const farbe = ["#4F9BFF", "#EAF4FF", "#24305E"][st - 3], pelz = st >= 5 ? "#5CE1FF" : "#fff";
    kopfteil = { ...kopfteil, miene: st >= 4 ? "grimmig" : "wach", schopf: false, ohren: false, haube: teil("M-6-98C62-104 106-56 104 2C104 40 88 66 60 82C74 60 92 20 78-32C64-58 30-58 14-38C-4-60-50-60-64-30C-74-4-66 20-54 40C-44 62-30 74-12 82C-66 84-106 48-106 2C-106-54-68-94-6-98Z", farbe, { s: 10, h: 5, innen: st >= 5 ? strich("M-86 10Q-80-70-6-78T88 6", 7, "#5CE1FF") : "" })
      + strich("M-54 40C-70 14-76-8-64-32C-50-60-4-60 14-40C30-60 66-58 80-30C90 6 82 40 66 66", st >= 5 ? 14 : 24, KONTUR_KALT) + strich("M-54 40C-70 14-76-8-64-32C-50-60-4-60 14-40C30-60 66-58 80-30C90 6 82 40 66 66", st >= 5 ? 6 : 14, pelz),
      ...(st >= 5 ? { augen: teil("M-62-24C-36-40 56-40 82-22C88-6 84 10 78 18C40 28-24 28-54 18C-62 6-66-10-62-24Z", "#5CE1FF", { ...kalt, s: 8, h: 0, dunkel: "#1F8FD0", innen: `<path d="M-44-40H-18L-42 34H-70Z" fill="#fff" opacity=".75"/>` + strich("M4-34V30M44-34V30", 4, "#1F8FD0") }) } : { vorn: st >= 4 ? stirnbrille("#7FE3FF", "#2F6FD0", -58) : "" }) };
  } else if (w === 3) {
    kopfteil = { ...kopfteil, miene: "grimmig", schopf: false, hinten: "", haube: teil(HAUBE, ["#5FA8E8", "#3A6FC4", "#2B3A78"][st - 3], { ...kalt, s: 9, h: 5, innen: strich("M-64-50Q-6-96 68-46", 8, st >= 5 ? GOLD : "#E6F4FF") }), vorn: st >= 4 ? krone(st >= 5 ? [[-34, 44, 13], [36, 44, 13], [1, 60, 16]] : [[-26, 32, 11], [28, 32, 11], [1, 44, 13]], st >= 5 ? "#6FA8FF" : "#8FDDF7") : stirnbrille("#7FE3FF", "#2F6FD0", -62) };
  }
  const anzug = w === 2 ? ["#4F9BFF", "#EAF4FF", "#24305E"][st - 3] : w === 3 ? ["#5FA8E8", "#3A6FC4", "#2B3A78"][st - 3] : w === 1 && st >= 5 ? "#4B2F9A" : undefined;
  const aermel = anzug ?? fell;
  let teile = affe({ kopf: kopfteil, fell, hell, anzug, schwanz: null, schwanzFell: fell, umhang: w === 1 && st >= 5 ? umhangform("#4B2F9A") : w === 2 && st >= 5 ? umhangform("#2F8FE0") : undefined,
    kleid: w === 2 ? (st >= 5 ? panzer("#33427A", "#5CE1FF") : strich("M152 196V300", 7, dunkler(aermel, 0.35)) + strich("M96 286Q152 304 208 286", 18, "#fff")) : w === 3 ? panzer(["#8CC4F2", "#5C8CD8", "#3B4C94"][st - 3], "#D7F2FF") : w === 1 && st >= 5 ? panzer("#6A4BC4", "#C9B8FF") : "",
    davor: (B === 1 || B === 2) && w !== 2 ? halstuch(B === 2 ? "#2F6FD0" : "#5FA8E8") : w === 1 ? g("translate(112 212)", kristalle([[-52, 34, 10], [-18, 40, 11]], eis)) + g("translate(190 212)", kristalle([[52, 34, 10], [18, 40, 11]], eis)) : "" });
  const eisband = A >= 1 && w !== 1 ? "#8FDDF7" : undefined;
  if (w === 3) {
    teile.push(...zweihand(g("translate(212 234)", cryo(st)), haende({ farbe: aermel, hell, band: eisband, hx: 176, hy: 268, vx: 232, vy: 256 })));
    return { teile, karte: st >= 5 ? "translate(4 26) scale(.9)" : "translate(2 12) scale(.95)", bewegung: zielen({ rueck: 14, dauer: 0.26 }), muendung: [{ an: "waffe", x: st >= 5 ? 352 : 312, y: 234, blitz: "staub", k: 0.8 }] };
  }
  const faustform = w === 1 && st >= 4;
  const armH: Teil = { id: "armH", an: "koerper", um: [122, 222], svg: arm("M122 224C100 240 86 244 66 240", aermel) + (eisband ? band(86, 243, 96, eisband, 13) : "") + (faustform ? g(`translate(44 236) scale(${st >= 5 ? -1.12 : -1} ${st >= 5 ? 1.12 : 1})`, eisfaust(eis)) : g("translate(58 238) scale(-1 1)", handOffen(0, 0, -14, hell))) };
  const armV: Teil = { id: "armV", an: "koerper", um: [178, 222], svg: arm("M178 224C200 240 220 244 240 240", aermel) + (eisband ? band(222, 243, 84, eisband, 13) : "") + (faustform ? g(`translate(264 236) scale(${st >= 5 ? 1.12 : 1})`, eisfaust(eis)) : handOffen(250, 238, -14, hell)) };
  teile = vor(teile, "rumpf", armH, armV);
  if (st >= 4) teile.unshift({ id: "aura", um: [155, 240], svg: schein(155, 236, 150, w === 1 ? eis : "#8FDDF7", 0.4) });
  if (w === 2) teile.push({ id: "wirbel", um: [155, 250], svg: [[96, 262, 0], [118, 292, 1], ...(st >= 4 ? [[132, 226, 2]] : [])].map(([rx, y, i]) => strich(`M${155 - rx} ${y - 8}C${155 - rx * 0.5} ${y + 26} ${155 + rx * 0.6} ${y + 26} ${155 + rx} ${y - 6}C${155 + rx * 1.04} ${y - 24} ${155 + rx * 0.8} ${y - 26} ${155 + rx * 0.82} ${y - 12}`, 11 - i, "#2F8FE0", 0.55) + strich(`M${155 - rx} ${y - 8}C${155 - rx * 0.5} ${y + 26} ${155 + rx * 0.6} ${y + 26} ${155 + rx} ${y - 6}C${155 + rx * 1.04} ${y - 24} ${155 + rx * 0.8} ${y - 26} ${155 + rx * 0.82} ${y - 12}`, 6 - i * 0.5, "#fff", 0.95)).join("") });
  teile.push({ id: "flocken", um: [155, 150], svg: flocke(38, 92, w === 2 ? 22 : 16) + flocke(286, 74, w === 2 ? 26 : 19) + flocke(300, 168, 12) + (w === 2 ? flocke(20, 178, 14) : "") });
  return { teile, karte: st >= 4 ? "translate(12 18) scale(.92)" : "translate(2 4) scale(.98)", bewegung: kaelteschlag, muendung: [{ an: "rumpf", x: 155, y: 240 }] };
}
export { STAHL, faust, heller };
