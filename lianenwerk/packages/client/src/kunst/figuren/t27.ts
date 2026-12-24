// T27 Affen-U-Boot. Der Kapitän schaut aus dem Turm, das Rohr vorn zielt. Oben Späh- und Reaktorboot (taucht ab),
// Mitte Raketenboot, unten Geschützboot.
import { glanz } from "../stil";
import {
  DUNKEL, FELL, GOLD, HELL, KONTUR_KALT, STAHL, arm, dunkler, faust, g, glied, heller, kalt, klemm, kopf, kreis, platte, schein, stoss, strich, teil, weich,
  type Figur, type KopfOpt, type Muendung, type Stufen, type Teil,
} from "./bau";

/** Bootsfarben je Ausbau. */
interface Lack { rumpf: string; bauch: string; streif: string; glas: string }
const lack = (l: Stufen): Lack => l.A >= 5 ? { rumpf: "#3F4A2E", bauch: "#2C3420", streif: "#B7F23C", glas: "#D8FF6A" } : l.A >= 4 ? { rumpf: "#6E7F4A", bauch: "#525F36", streif: "#D8F23C", glas: "#B6FF5A" } : l.A >= 3 ? { rumpf: "#5B7F8C", bauch: "#44626D", streif: "#8EE05A", glas: "#8EF26A" }
  : l.B >= 5 ? { rumpf: "#4A3444", bauch: "#35242F", streif: "#FF5B3C", glas: "#FFB45A" } : l.B >= 4 ? { rumpf: "#A93A36", bauch: "#7C2828", streif: "#F2F5FB", glas: "#7FE3FF" } : l.B >= 3 ? { rumpf: "#8A93A8", bauch: "#69728A", streif: "#E2413F", glas: "#5FD8F5" }
  : l.C >= 5 ? { rumpf: "#24386E", bauch: "#182750", streif: "#FFC531", glas: "#7FE3FF" } : l.C >= 4 ? { rumpf: "#39455F", bauch: "#283146", streif: "#4F9BFF", glas: "#5FD8F5" } : l.C >= 3 ? { rumpf: "#6F86AE", bauch: "#546790", streif: "#FFC531", glas: "#5FD8F5" }
  : { rumpf: "#8FA3BF", bauch: "#6F819E", streif: "", glas: "#4FD6F2" };

/** Mütze des Kapitäns: weiß mit Schirm; ab Stufe 5 unten der goldene Admiralshut, oben ein Schutzhelm, Mitte Kopfhörer. */
function kappe(l: Stufen): Partial<KopfOpt> {
  if (l.C >= 5) return { schopf: false, vorn: teil("M-104-36C-96-96-46-128 6-128C62-128 104-96 108-40C70-66 40-74 4-74C-36-74-70-62-104-36Z", "#1F2F63", { s: 9, h: 5 }) + strich("M-100-42C-66-66-36-78 4-78C40-78 70-68 104-46", 17) + strich("M-100-42C-66-66-36-78 4-78C40-78 70-68 104-46", 7, GOLD) + teil("M6-120L13-104L31-102L18-90L22-72L6-81L-10-72L-6-90L-19-102L-1-104Z", GOLD, { s: 3, h: 3, k: 5 }) };
  if (l.A >= 4) return { schopf: false, vorn: teil("M-94-22C-96-78-54-108 0-108C56-108 96-78 94-24C60-48 36-56 0-56C-36-56-64-46-94-22Z", l.A >= 5 ? "#2E3820" : "#E8D23C", { s: 9, h: 5, innen: strich("M-34-104Q-44-76-46-52M36-104Q46-76 48-52", 5, dunkler(l.A >= 5 ? "#2E3820" : "#E8D23C")) }) + teil(kreis(0, -82, 17), "#2B2F26", { ...kalt, s: 0, h: 0, k: 4.5 }) + [0, 120, 240].map((r) => `<path d="M0 0L-7-13A15 15 0 0 1 7-13Z" fill="${l.A >= 5 ? "#B7F23C" : "#E8F23C"}" transform="translate(0 -82) rotate(${r})"/>`).join("") + `<circle cx="0" cy="-82" r="3.500" fill="#B7F23C"/>` };
  if (l.B >= 4) return { schopf: false, vorn: teil("M-94-20C-98-80-52-110 0-110C56-110 98-80 94-22C62-44 34-52 0-52C-36-52-66-42-94-20Z", l.B >= 5 ? "#35242F" : "#59627F", { ...kalt, s: 9, h: 5 }) + teil("M-60-52C-30-70 36-70 66-52L60-28C30-42-24-42-54-28Z", l.B >= 5 ? "#FF7A3C" : "#FF9E3C", { s: 5, h: 4, innen: strich("M-40-42Q0-60 40-48", 6, "#fff", 0.7) }) };
  const g2 = l.C >= 3 ? "#26365F" : "#FBFBFF";
  return { vorn: teil("M-86-44C-108-74-76-112-6-114C66-116 108-82 92-46C60-66 30-72 0-72C-32-72-60-64-86-44Z", g2, { s: 8, h: 4, dunkel: l.C >= 3 ? undefined : "#CFD6E6" }) + teil("M-86-46C-60-66-32-74 0-74C30-74 60-68 92-48L90-32C58-52 30-58 0-58C-32-58-58-50-84-30Z", "#33405C", { ...kalt, s: 4, h: 3 }) + teil("M8-60C46-62 88-50 104-34C82-28 40-38 6-46Z", "#28324A", { ...kalt, s: 4, h: 3 }) + strich("M-20-90L-6-102L8-90", 7, GOLD) + (l.B === 3 ? teil(kreis(-92, 4, 21), "#33405C", { ...kalt, s: 5, h: 3 }) + strich("M-90 22Q-70 62-22 62", 5, KONTUR_KALT) + teil(kreis(-20, 60, 8), "#E2413F", { s: 2, h: 2, k: 4 }) : ""), schopf: false };
}

/** Rohr entlang +x um (0,0); Mündung bei x = `l`. */
export const rohr = (l: number, w: number, farbe: string, ring?: string): string => teil(`M-8 ${-w}H${l - 14}V${-w - 5}H${l}V${w + 5}H${l - 14}V${w}H-8Z`, farbe, { ...kalt, s: w * 0.5, h: 3, innen: ring ? strich(`M${l * 0.4} ${-w - 8}V${w + 8}`, 7, ring) : "" }) + teil(kreis(l, 0, w * 0.42, w * 0.95), "#1B2036", { ...kalt, s: 0, h: 0, k: 4.5 });
/** Große Rakete auf dem Rücken, Spitze nach rechts oben. */
export const rakete = (k: number, rumpf: string, spitze: string): string => g(`scale(${k})`, teil("M-52-14L-74-34L-70-8L-78 0L-70 8L-74 34L-52 14Z", spitze, { s: 4, h: 3 }) + teil("M-56-17H18C44-15 62-6 68 0C62 6 44 15 18 17H-56Z", rumpf, { ...kalt, s: 7, h: 4, innen: `<path d="M22-30H80V30H22Q30 0 22-30Z" fill="${spitze}"/>` + strich("M22-20Q30 0 22 20M-32-20V20", 4, KONTUR_KALT) }));

export function affenuboot(l: Stufen): Figur {
  const f = lack(l), st = Math.max(l.A, l.B, l.C);
  const niete = [[96, 268], [250, 262], [230, 292]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.500" fill="${KONTUR_KALT}" opacity=".55"/>`).join("");
  const bullauge = (x: number, y: number, r: number) => teil(kreis(x, y, r), dunkler(f.rumpf, 0.2), { ...kalt, s: 3, h: 3, k: 5.5 }) + teil(kreis(x, y, r - 7), f.glas, { ...kalt, s: 4, h: 0, k: 4, innen: glanz(x + r * 0.2, y - r * 0.28, r * 0.24, r * 0.16) });
  const reaktor = l.A >= 4 ? schein(176, 268, 58, "#C6FF4A", l.A >= 5 ? 0.6 : 0.45) + teil(platte(146, 238, 60, 58, 10), "#E6EAD8", { ...kalt, s: 5, h: 3 }) + teil(kreis(176, 267, 22), l.A >= 5 ? "#DFFF3C" : "#9BE83C", { ...kalt, s: 4, h: 0, k: 5, innen: [0, 120, 240].map((r) => `<path d="M0-3L-11-19A22 22 0 0 1 11-19Z" fill="#26301A" transform="translate(176 267) rotate(${r})"/>`).join("") + `<circle cx="176" cy="267" r="4" fill="#26301A"/>` }) : "";
  const streif = f.streif ? strich("M46 282Q150 330 292 270", 9, f.streif) : "";
  const boot = "M30 250C34 226 70 214 116 214H214C262 214 300 232 306 254C304 288 252 314 176 314C98 314 36 292 30 250Z";
  // Ausrüstung auf dem Deck
  const gr = l.A >= 3, sy = gr ? 150 : 166;
  const sehrohr = l.A >= 1 ? glied(`M66 226V${sy}H88`, l.A >= 5 ? "#59653C" : STAHL, gr ? 17 : 12, kalt) + teil(kreis(gr ? 98 : 90, sy, gr ? 20 : 12), dunkler(STAHL, 0.2), { ...kalt, s: 4, h: 3 }) + teil(kreis(gr ? 100 : 92, sy, gr ? 12 : 6), gr ? "#9BFF4A" : "#7FE3FF", { ...kalt, s: 2, h: 0, k: 4, innen: glanz(gr ? 104 : 94, sy - 5, 4, 3) }) : "";
  const kopfan = kopf({ miene: st >= 4 ? "grimmig" : "keck", dreh: -2, ...kappe(l) });
  const doppel = l.C >= 1, drei = l.C >= 3, schwer = l.C >= 4;
  const rohre = drei ? [[-17, 0.94], [17, 0.94], [0, 1.06]] : doppel ? [[-11, 1], [12, 1]] : [[0, 1.1]];
  const laenge = schwer ? 80 : drei ? 68 : 56, w = schwer ? 12 : drei ? 9.5 : doppel ? 10 : 15, gx = drei ? 238 : 262, gy = drei ? 214 : 226;
  const rohrfarbe = l.C >= 5 ? "#3B57A6" : schwer ? "#59627F" : drei ? "#8FA3BF" : dunkler(f.rumpf, 0.08);
  const spitze = l.B === 2 ? "#FF8A2A" : l.B === 1 ? "#C5CFE2" : undefined;
  const kuppel = drei ? teil("M-40 26C-44-10-22-32 8-32C34-32 46-12 44 26Z", f.rumpf, { ...kalt, s: 8, h: 5, innen: strich("M-38 14H42", 6, f.streif || STAHL) }) : teil(kreis(0, 0, doppel ? 26 : 21), dunkler(f.rumpf, 0.1), { ...kalt, s: 6, h: 4 });
  const geschuetz = g(`translate(${gx} ${gy})`, rohre.map(([y, k]) => g(`translate(6 ${y - (drei ? 6 : 0)}) scale(${k})`, rohr(laenge, w, rohrfarbe, spitze ?? (schwer ? f.streif : undefined)))).join("") + kuppel);
  const heck = teil("M52 236L14 208C8 220 6 236 10 250L-4 262C2 276 16 284 34 284L60 276Z", dunkler(f.rumpf, 0.12), { ...kalt, s: 6, h: 4 });
  const rak = l.B >= 5 ? g("translate(30 172) rotate(-80)", rakete(0.92, "#6B4A66", "#FF5B3C")) + g("translate(72 176) rotate(-80)", rakete(0.92, "#6B4A66", "#FF5B3C")) : l.B >= 4 ? g("translate(48 166) rotate(-78)", rakete(1.16, "#EEF2FB", "#E2413F")) : l.B >= 3 ? g("translate(62 184) rotate(-74)", rakete(0.84, "#EEF2FB", "#E2413F")) : "";
  const schiene = l.B >= 3 ? teil(platte(12, 206, l.B >= 5 ? 88 : 74, 34, 8), DUNKEL, { ...kalt, s: 5, h: 3, innen: strich("M10 222H110", 4, f.streif) }) : "";
  const fahne = l.C >= 5 ? strich("M70 226V104", 13) + strich("M70 226V104", 5, "#E9D9A8") + teil("M66 104C46 94 30 116 0 104V152C28 164 46 142 66 152Z", GOLD, { s: 5, h: 4, innen: `<path d="M34 142C18 132 22 118 29 118C32 118 34 121 34 124C34 121 36 118 39 118C46 118 50 132 34 142Z" fill="#24386E"/>` }) : "";
  const teile: Teil[] = [
    { id: "schraube", an: "boot", um: [4, 256], svg: teil(kreis(0, 246, 9, 20), STAHL, { ...kalt, s: 3, h: 2, k: 5 }) + teil(kreis(4, 274, 8, 17), STAHL, { ...kalt, s: 3, h: 2, k: 5 }) },
    { id: "boot", um: [168, 290], svg: "" },
    { id: "schiene", an: "boot", svg: schiene },
    { id: "rakete", an: "boot", um: [80, 200], svg: rak },
    { id: "fahne", an: "boot", um: [70, 226], svg: fahne },
    { id: "kapitaen", an: "boot", um: [172, 224], svg: arm("M196 214C214 222 222 214 222 200", FELL, 16) + teil("M132 232C130 196 146 182 172 182C200 182 214 198 212 232Z", l.C >= 5 ? "#24386E" : FELL, { s: 6, h: 3, innen: l.C >= 5 ? strich("M172 184V230", 5, GOLD) : `<ellipse cx="176" cy="218" rx="20" ry="24" fill="${HELL}"/>` }) + g("translate(172 126) scale(.76)", kopfan) + faust(222, 194, -80, HELL, 0.86) },
    { id: "sehrohr", an: "boot", um: [66, 226], svg: sehrohr },
    { id: "heck", an: "boot", svg: heck },
    { id: "rumpf", an: "boot", svg: teil("M128 220L136 196H212L222 220Z", dunkler(f.rumpf, 0.06), { ...kalt, s: 5, h: 4, innen: strich("M130 204H220", 5, heller(f.rumpf, 0.5)) }) + teil(boot, f.rumpf, { ...kalt, s: 12, h: 6, innen: `<path d="M20 276Q150 330 312 258V330H20Z" fill="${f.bauch}"/>${streif}${niete}${strich("M92 214Q84 262 100 310M242 216Q252 260 236 306", 4, dunkler(f.rumpf, 0.35))}` }) + (l.A >= 4 ? reaktor + bullauge(102, 262, 21) : bullauge(110, 260, 25) + bullauge(176, 270, 25)) },
    { id: "geschuetz", an: "boot", um: [gx, gy], svg: geschuetz },
    ...(l.A === 2 ? [{ id: "radar", an: "boot", um: [64, 158] as [number, number], svg: teil("M34 122C32 150 60 170 88 162C76 146 58 130 34 122Z", "#DCE6F6", { ...kalt, s: 4, h: 3 }) + strich("M66 144L82 124", 5, KONTUR_KALT) + teil(kreis(83, 122, 7), "#8EF26A", { s: 0, h: 0, k: 4 }) }] : []),
    { id: "wasser", svg: `<path d="M14 300C40 288 58 304 84 298C112 290 128 306 156 300C186 292 200 308 228 300C256 292 276 304 306 292C312 306 296 322 250 330C190 340 110 340 66 330C34 324 14 314 14 300Z" fill="#5FC4EA" opacity=".55"/><path d="M14 300C40 288 58 304 84 298C112 290 128 306 156 300C186 292 200 308 228 300C256 292 276 304 306 292" fill="none" stroke="#fff" stroke-width="6" opacity=".9"/>` },
  ];
  const muendung: Muendung[] = rohre.map(([y]) => ({ an: "geschuetz", x: gx + 6 + laenge, y: gy - (drei ? 6 : 0) + y, blitz: schwer ? "feuer" : "blasen", farbe: l.C >= 5 ? "#FFD75A" : "#FFFFFF", k: schwer ? 1 : 0.7 }));
  return { teile, ohneSchatten: true, muendung, bewegung: (p) => {
    const wiege = Math.sin(p.t * 1.7), z = klemm(p.ziel, -58, 42) * p.wach, k = stoss(p.alter, 0.2), a = (z * Math.PI) / 180, tief = weich(p.tauch) * 116;
    return { boot: { y: wiege * 3.5 + tief, r: wiege * 1.8 - k * 2.4, x: -k * 4 }, geschuetz: { r: z, x: -Math.cos(a) * k * 13, y: -Math.sin(a) * k * 13 }, kapitaen: { y: Math.sin(p.t * 2.3 + 1) * 2 + weich(p.tauch * 2) * 74, r: z * 0.05 - k * 3, a: p.tauch > 0.6 ? 0 : 1 },
      schraube: { sx: 0.4 + Math.abs(Math.sin(p.t * 9)) * 0.6 }, radar: { sx: Math.cos(p.t * 2.4) }, sehrohr: { y: Math.sin(p.t * 1.1) * 2 - weich(p.tauch) * 26 }, fahne: { r: Math.sin(p.t * 3) * 3 }, rakete: { y: -weich(p.aktiv) * 420, a: p.aktiv > 0.92 ? 0 : 1 }, wasser: { x: Math.sin(p.t * 1.3) * 5 } };
  } };
}
