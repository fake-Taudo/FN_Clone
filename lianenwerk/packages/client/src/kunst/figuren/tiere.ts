// Tiere des Biestzähmers (Art 21–25 Wasser, 31–35 Urzeit, 41–45 Luft), Blick nach rechts, Boden bei y = 326.
// Takt: `wach` = läuft oder fliegt schnell, `tauch` = lauert im Tümpel (nur die Finne schaut heraus), `aktiv` = hält Beute,
// `alter` = Zeit seit dem letzten Biss.
import { GOLD, KONTUR, KONTUR_KALT, dunkler, g, glanz, glied, heller, kalt, klemm, kreis, schein, stoss, strich, teil, type Figur, type Takt, type Teil } from "./bau";
import { feder, zahn } from "./t04";

const z = (n: number) => +n.toFixed(1);
const boese = (x: number, y: number, r: number, iris: string, k = 1): string => teil(kreis(x, y, r), iris, { ...kalt, s: 3, h: 0, k: 5 * k, innen: `<ellipse cx="${x + 2}" cy="${y + 1}" rx="${r * 0.32}" ry="${r * 0.62}" fill="#1B1420"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.2}" fill="#fff"/>` }) + strich(`M${x - r * 1.3} ${y - r * 1.15}L${x + r * 1.2} ${y - r * 0.45}`, 8 * k, KONTUR_KALT);
/** Zahnreihe von a nach b, Spitzen nach unten (oder oben). */
const reihe = (a: [number, number], b: [number, number], n: number, k: number, oben = false): string => Array.from({ length: n }, (_, i) => { const q = (i + 0.5) / n; return zahn(z(a[0] + (b[0] - a[0]) * q), z(a[1] + (b[1] - a[1]) * q), k * (i === n - 2 ? 1.25 : 1), oben ? 180 : 0, "#FFFFFF"); }).join("");
/** Kiefer: im Lauern zu, vor dem Biss weit offen, beim Biss schnappt er zu. */
const kiefer = (p: Takt): number => (p.aktiv > 0.5 ? 4 : p.alter < 0.12 ? 0 : p.alter < 0.3 ? 6 : 13 + p.wach * 13 + (p.ruhig ? 0 : Math.sin(p.t * 5) * 3));

// ---------- Wasser ----------

interface FischOpt { l: number; h: number; farbe: string; bauch: string; flosse?: string; muster?: string; iris?: string; zahn?: number; n?: number; hoch?: number; auge?: number; zier?: string; glut?: string }
export function fisch(o: FischOpt): Figur {
  const { l, h } = o, fl = o.flosse ?? dunkler(o.farbe, 0.12), H: [number, number] = [l * 0.3, h * 0.16], S: [number, number] = [l * 0.97, -h * 0.02], T: [number, number] = [l * 0.86, h * 0.36], zk = o.zahn ?? 1, n = o.n ?? 6, rf = o.hoch ?? h * 0.9;
  const an = (s: string) => g("translate(155 226)", s), rueck = teil(`M${z(l * 0.22)} ${z(-h * 0.8)}C${z(l * 0.04)} ${z(-h * 0.9 - rf * 0.6)} ${z(-l * 0.1)} ${z(-h * 0.8 - rf)} ${z(-l * 0.3)} ${z(-h * 0.84 - rf)}C${z(-l * 0.22)} ${z(-h * 0.8 - rf * 0.4)} ${z(-l * 0.24)} ${z(-h * 0.7)} ${z(-l * 0.32)} ${z(-h * 0.6)}Z`, fl, { ...kalt, s: 8, h: 4 });
  const teile: Teil[] = [
    ...(o.glut ? [{ id: "aura", an: "leib", svg: an(schein(0, 0, l * 1.3, o.glut, 0.35)) }] : []),
    { id: "leib", um: [155, 226], svg: "" },
    { id: "schwanz", an: "leib", um: [155 - l * 0.86, 226], svg: an(teil(`M${z(-l * 0.8)}-12L${z(-l * 1.36)} ${z(-h * 0.98)}C${z(-l * 1.24)} ${z(-h * 0.4)} ${z(-l * 1.2)} ${z(-h * 0.1)} ${z(-l * 1.16)} 0C${z(-l * 1.2)} ${z(h * 0.2)} ${z(-l * 1.24)} ${z(h * 0.42)} ${z(-l * 1.3)} ${z(h * 0.8)}L${z(-l * 0.8)} 12Z`, fl, { ...kalt, s: 9, h: 4 })) },
    { id: "flosse", an: "leib", um: [155, 226 - h * 0.7], svg: an(rueck) },
    { id: "rachen", an: "leib", svg: an(`<path d="M${z(H[0] - 6)} ${z(H[1])}L${z(S[0] - 6)} ${z(S[1] + 6)}L${z(T[0] - 6)} ${z(T[1])}L${z(H[0])} ${z(H[1] + h * 0.4)}Z" fill="#7E1F2B" stroke="${KONTUR_KALT}" stroke-width="6"/>`) },
    { id: "kiefer", an: "leib", um: [155 + H[0], 226 + H[1]], svg: an(reihe([H[0] + l * 0.12, H[1] + h * 0.1], T, n, zk * 0.9, true) + teil(`M${z(H[0] - 8)} ${z(H[1])}L${z(T[0])} ${z(T[1])}C${z(l * 0.9)} ${z(h * 0.62)} ${z(l * 0.6)} ${z(h * 0.92)} ${z(l * 0.16)} ${z(h * 0.94)}Z`, o.bauch, { ...kalt, s: 8, h: 0 })) },
    { id: "rumpf", an: "leib", svg: an(reihe([H[0] + l * 0.12, H[1]], [S[0] - 8, S[1] + 8], n, zk) + teil(`M${z(S[0])} ${z(S[1])}C${z(l * 0.86)} ${z(-h * 0.72)} ${z(l * 0.3)} ${z(-h * 1.08)} ${z(-l * 0.16)} ${z(-h * 0.86)}C${z(-l * 0.6)} ${z(-h * 0.62)} ${z(-l * 0.84)} ${z(-h * 0.26)} ${z(-l)}-7V7C${z(-l * 0.8)} ${z(h * 0.34)} ${z(-l * 0.5)} ${z(h * 0.8)} ${z(-l * 0.02)} ${z(h * 0.95)}C${z(l * 0.14)} ${z(h * 0.98)} ${z(l * 0.24)} ${z(h * 0.9)} ${z(l * 0.26)} ${z(h * 0.6)}C${z(l * 0.24)} ${z(h * 0.4)} ${z(l * 0.26)} ${z(h * 0.26)} ${z(H[0])} ${z(H[1])}L${z(S[0])} ${z(S[1] + 12)}Z`, o.farbe, { ...kalt, s: 12, h: 6, innen: `<path d="M${z(-l * 1.1)} 8C${z(-l * 0.5)} ${z(h * 0.2)} ${z(l * 0.1)} ${z(h * 0.14)} ${z(H[0] + 20)} ${z(H[1] - 4)}L${z(l * 0.5)} ${z(h * 1.2)}H${z(-l)}Z" fill="${o.bauch}"/>` + (o.muster ?? "") })
      + strich([0, 1, 2].map((i) => `M${z(l * 0.1 - i * 12)} ${z(-h * 0.24)}q-9 ${z(h * 0.22)} 0 ${z(h * 0.42)}`).join(""), 4.5, dunkler(o.farbe, 0.5)) + boese(l * 0.5, -h * 0.34, o.auge ?? 12, o.iris ?? "#FFE27A") + `<ellipse cx="${z(l * 0.82)}" cy="${z(-h * 0.24)}" rx="4" ry="3" fill="${KONTUR_KALT}"/>` + (o.zier ?? "")) },
    { id: "brust", an: "leib", um: [155 + l * 0.02, 226 + h * 0.5], svg: an(teil(`M${z(l * 0.12)} ${z(h * 0.42)}C${z(-l * 0.04)} ${z(h * 0.9)} ${z(-l * 0.22)} ${z(h * 1.3)} ${z(-l * 0.44)} ${z(h * 1.42)}C${z(-l * 0.36)} ${z(h * 1.0)} ${z(-l * 0.3)} ${z(h * 0.7)} ${z(-l * 0.16)} ${z(h * 0.42)}Z`, fl, { ...kalt, s: 7, h: 4 })) },
    // Was beim Lauern aus dem Wasser schaut
    { id: "finne", um: [155, 306], svg: `<ellipse cx="150" cy="308" rx="${z(l * 0.6)}" ry="13" fill="none" stroke="#EAFBFF" stroke-width="6" opacity=".85"/>` + g(`translate(155 ${z(306 + h * 0.72)})`, rueck) + `<ellipse cx="150" cy="${z(309 + h * 0.1)}" rx="${z(l * 0.44)}" ry="${z(h * 0.13 + 7)}" fill="#4FB4E4"/>` + strich(`M${z(155 - l * 0.5)} 307Q150 322 ${z(155 + l * 0.42)} 307`, 6, "#EAFBFF") },
  ];
  return { teile, ohneSchatten: true, karte: "translate(6 30) scale(.94)", bewegung: (p) => {
    const w = p.ruhig ? 0 : Math.sin(p.t * (6 + p.wach * 12)), an1 = 1 - p.tauch;
    return { leib: { a: an1, y: p.tauch * 60, sx: 1 + stoss(p.alter, 0.2) * 0.1 }, schwanz: { sx: 1 + w * 0.22, r: w * 7, a: an1 }, flosse: { a: an1, r: w * 2 }, rachen: { a: an1 }, rumpf: { a: an1, r: w * 1.5 }, kiefer: { a: an1, r: kiefer(p) }, brust: { a: an1, r: w * 14 }, aura: { a: an1 }, finne: { a: p.tauch, x: (p.ruhig ? 0 : Math.sin(p.t * 1.5)) * 16, sx: 1 + (p.ruhig ? 0 : Math.sin(p.t * 3)) * 0.05 } };
  } };
}
export const FISCHE: Record<number, FischOpt> = {
  21: { l: 104, h: 84, farbe: "#5F86A8", bauch: "#F2705A", flosse: "#E2508A", muster: [[-40, -30], [-10, -52], [20, -38], [-60, -6], [-22, -14]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#8FB8D6"/>`).join(""), zahn: 1.25, n: 4, hoch: 54, auge: 18, iris: "#FFC531" },
  22: { l: 138, h: 42, farbe: "#7FA6B8", bauch: "#EAF1F8", flosse: "#4F7486", muster: strich("M-90-30L-80 4M-60-36L-50 6M-30-38L-20 8M0-40L10 6M30-38L38 0", 9, "#4F7486"), zahn: 0.86, n: 7, hoch: 40, auge: 13 },
  23: { l: 142, h: 66, farbe: "#8296AE", bauch: "#F6F9FF", flosse: "#6B7F98", zahn: 1.15, n: 6, hoch: 78, auge: 11, iris: "#3A4258" },
  24: { l: 142, h: 76, farbe: "#232838", bauch: "#F6F9FF", flosse: "#1B1F2D", muster: `<ellipse cx="44" cy="-46" rx="30" ry="14" fill="#F6F9FF" transform="rotate(-12 44 -46)"/><path d="M-60-60Q-34-70-22-50Q-40-44-60-60Z" fill="#8E9AB0"/>`, zahn: 1.1, n: 6, hoch: 96, auge: 10, iris: "#5FD3FF" },
  25: { l: 150, h: 92, farbe: "#4E7288", bauch: "#E8DCC4", flosse: "#36566A", muster: strich("M-70-70L-54-40M-40-80L-26-48M-88-46L-72-22M20-86L30-62", 9, "#36566A") + strich("M60-60L84-34M70-64L92-42", 6, "#C9D6E0"), zahn: 1.7, n: 5, hoch: 92, auge: 14, iris: "#FF5A3C", glut: "#5FD3FF" },
};

// ---------- Urzeit ----------

interface EchseOpt { farbe: string; bauch: string; streif: string; kopf: number; bein: number; arm: number; federn?: string; federn2?: string; kamm?: string; iris?: string; zahn?: number; dick?: number; glut?: string; fluegel?: boolean }
export function echsenkopf(o: EchseOpt): { schaedel: string; kiefer: string } {
  return {
    schaedel: (o.federn ? [-64, -38, -12, 14].map((d, i) => feder(-22 + i * 10, -38, 0.62, d - 20, i % 2 ? o.federn2 ?? o.federn! : o.federn!)).join("") : "") + (o.kamm ? [-26, -4, 18].map((x, i) => teil(`M${x - 11}-44L${x - 4 - i * 2}-${70 - i * 6}L${x + 13}-46Z`, o.kamm!, { s: 4, h: 3, k: 5 })).join("") : "") + reihe([16, 4], [94, 0], 7, (o.zahn ?? 1) * 0.86)
      + teil("M-40 26C-52-12-34-50 2-56C24-58 44-50 62-42C84-36 106-28 110-10C112 2 104 6 94 5L14 9L-10 24Z", o.farbe, { s: 10, h: 5, innen: strich("M-30-34L-14-20M-8-50L2-32", 8, o.streif) + `<path d="M10 12L112 8V-4Q60 2 10 0Z" fill="${heller(o.farbe, 0.2)}"/>` }) + boese(24, -28, 12, o.iris ?? "#FFC531") + `<ellipse cx="96" cy="-14" rx="4.500" ry="3.500" fill="${KONTUR}"/>`,
    kiefer: `<path d="M-6 8L92 6L84 20L4 26Z" fill="#7E1F2B"/>` + reihe([20, 14], [86, 12], 6, (o.zahn ?? 1) * 0.72, true) + teil("M-26 10L16 15H88C96 24 86 34 72 34L6 40C-16 40-28 26-26 10Z", o.bauch, { s: 7, h: 3 }),
  };
}
export function echse(o: EchseOpt): Figur {
  const k = o.kopf, b = o.bein, dick = o.dick ?? 1, by = 326 - 92 * b, KX = 214, KY = by - 74 * dick, kopf = echsenkopf(o);
  const bein = (x: number, f: string) => glied(`M${x} ${by}C${x + 20 * b} ${by + 16 * b} ${x + 18 * b} ${by + 32 * b} ${x} ${by + 50 * b}L${x + 8 * b} ${by + 82 * b}`, f, 17 * b) + teil(kreis(x + 2, by + 6, 27 * b, 30 * b), f, { s: 8, h: 4 }) + g(`translate(${z(x + 14 * b)} ${z(by + 86 * b)}) scale(${b})`, teil("M-20 6C-22-8-4-12 8-8L30-2L18 4L34 6H-20Z", f, { s: 4, h: 2 }) + zahn(28, 2, 0.6, -80) + zahn(34, 7, 0.6, -86));
  const teile: Teil[] = [
    ...(o.glut ? [{ id: "aura", svg: schein(160, by - 30, 150, o.glut, 0.32) }] : []),
    { id: "beinH", um: [172, by], svg: bein(168, dunkler(o.farbe, 0.2)) },
    { id: "leib", um: [150, by], svg: "" },
    { id: "schwanz", an: "leib", um: [112, by - 18], svg: teil(`M124 ${z(by - 48 * dick)}C70 ${z(by - 58)} 20 ${z(by - 54)} -26 ${z(by - 84)}C-14 ${z(by - 40)} 44 ${z(by + 6)} 118 ${z(by + 20 * dick)}Z`, o.farbe, { s: 11, h: 5, innen: strich(`M94 ${z(by - 58)}L86 ${z(by - 24)}M62 ${z(by - 60)}L58 ${z(by - 34)}M32 ${z(by - 64)}L32 ${z(by - 42)}`, 10, o.streif) }) + (o.federn ? [0, 1, 2].map((i) => feder(-6 + i * 16, by - 66 + i * 6, 0.62, -104 + i * 12, i % 2 ? o.federn2 ?? o.federn! : o.federn!)).join("") : "") },
    { id: "hals", an: "leib", um: [186, by - 34], svg: teil(`M164 ${z(by - 6)}C158 ${z(by - 60 * dick)} 172 ${z(KY + 4)} ${z(KX - 26 * k)} ${z(KY - 30 * k)}L${z(KX + 20 * k)} ${z(KY + 26 * k)}C216 ${z(by - 34)} 214 ${z(by - 10)} 204 ${z(by + 6)}Z`, o.farbe, { s: 10, h: 0, innen: `<path d="M196 ${z(by + 10)}C200 ${z(by - 40)} 216 ${z(KY + 30)} ${z(KX + 26 * k)} ${z(KY + 20 * k)}L260 ${by}Z" fill="${o.bauch}"/>` }) },
    { id: "rumpf", an: "leib", svg: teil(`M96 ${z(by - 26)}C104 ${z(by - 62 * dick)} 150 ${z(by - 76 * dick)} 190 ${z(by - 54 * dick)}C220 ${z(by - 36)} 224 ${z(by)} 200 ${z(by + 18)}C176 ${z(by + 34 * dick)} 128 ${z(by + 32 * dick)} 108 ${z(by + 12)}C98 ${z(by)} 94 ${z(by - 12)} 96 ${z(by - 26)}Z`, o.farbe, { s: 13, h: 6, innen: `<path d="M110 ${z(by + 6)}Q170 ${z(by + 18)} 216 ${z(by - 26)}V${by + 60}H100Z" fill="${o.bauch}"/>` + strich(`M126 ${z(by - 70 * dick)}L134 ${z(by - 36)}M152 ${z(by - 78 * dick)}L160 ${z(by - 42)}M178 ${z(by - 70 * dick)}L184 ${z(by - 40)}`, 11, o.streif) }) },
    { id: "kopf", an: "hals", um: [KX, KY], svg: g(`translate(${KX} ${z(KY)}) scale(${k})`, kopf.schaedel) },
    { id: "kiefer", an: "kopf", um: [KX - 10 * k, KY + 12 * k], svg: g(`translate(${KX} ${z(KY)}) scale(${k})`, kopf.kiefer) },
    { id: "arm", an: "leib", um: [202, by - 14], svg: (o.fluegel ? feder(204, by - 10, 0.8, 128, o.federn!) + feder(206, by - 14, 0.86, 150, o.federn2 ?? o.federn!) : "") + glied(`M200 ${z(by - 16)}C${z(206 + 10 * o.arm)} ${z(by + 6 * o.arm)} ${z(212 + 14 * o.arm)} ${z(by + 6 * o.arm)} ${z(216 + 20 * o.arm)} ${z(by - 2)}`, o.farbe, 11 * Math.max(0.8, o.arm)) + zahn(222 + 20 * o.arm, by - 2, 0.7, -70) + zahn(218 + 20 * o.arm, by + 6, 0.7, -40) },
    { id: "beinV", um: [136, by], svg: bein(132, o.farbe) },
  ];
  // Kiefer hinter den Schädel
  const kopfTeil = teile.findIndex((t) => t.id === "kopf"), kieferTeil = teile.splice(teile.findIndex((t) => t.id === "kiefer"), 1)[0];
  teile.splice(kopfTeil, 0, kieferTeil);
  const hx = KX + 100 * k, fak = hx > 330 ? 0.8 : 0.9;
  return { teile, karte: `translate(${z(155 - 160 * fak + 6)} ${z(326 * (1 - fak) + 4)}) scale(${fak})`, bewegung: (p) => {
    const lauf = p.ruhig ? 0 : p.t * 15, s = Math.sin(lauf) * p.wach, biss = stoss(p.alter, 0.28), atm = p.ruhig ? 0 : Math.sin(p.t * 2.4), stampf = p.tauch;
    return { beinH: { r: -s * 34, y: Math.max(0, Math.cos(lauf)) * -9 * p.wach - stampf * 26 }, beinV: { r: s * 34, y: Math.max(0, -Math.cos(lauf)) * -9 * p.wach }, leib: { y: Math.abs(Math.sin(lauf)) * -6 * p.wach + atm * 1.4, r: biss * 7 }, schwanz: { r: Math.sin(p.t * 3) * (p.ruhig ? 0 : 5) + s * 6 }, hals: { r: biss * 16 - p.wach * 4 + atm * 1.5, x: biss * 14 }, kopf: { r: biss * 10 + (p.aktiv > 0.5 && !p.ruhig ? Math.sin(p.t * 22) * 6 : 0) }, kiefer: { r: kiefer(p) + 3 }, arm: { r: atm * 6 + s * 10 }, aura: { a: 0.75 + atm * 0.25 } };
  } };
}
export const ECHSEN: Record<number, EchseOpt> = {
  31: { farbe: "#6CBF2E", bauch: "#D6EE9A", streif: "#3E8E22", kopf: 0.84, bein: 0.86, arm: 1.1, federn: "#4FC3E8", federn2: "#2E9E8E", fluegel: true, zahn: 0.8 },
  32: { farbe: "#8FA6D8", bauch: "#EAF1FB", streif: "#5E6FB8", kopf: 0.9, bein: 0.96, arm: 1.2, federn: "#7A4FB0", federn2: "#4F7FE0", iris: "#FF7A2A" },
  33: { farbe: "#A8623A", bauch: "#F0C896", streif: "#5E2E1A", kopf: 0.94, bein: 1.04, arm: 1.3, federn: "#4FC3E8", federn2: "#F6EFD8", iris: "#FFE27A" },
  34: { farbe: "#8A5A34", bauch: "#E8C08A", streif: "#54301A", kopf: 1.22, bein: 1.12, arm: 0.6, dick: 1.12, zahn: 1.35, iris: "#FFC531" },
  35: { farbe: "#A83A2A", bauch: "#FFCF8A", streif: "#5A1620", kopf: 1.28, bein: 1.14, arm: 0.7, dick: 1.18, zahn: 1.6, kamm: "#FF9A2E", iris: "#FFF0A8", glut: "#FF7A2A" },
};

// ---------- Luft ----------

interface VogelOpt { farbe: string; dunkel: string; brust: string; kopf: string; schnabel: string; iris: string; art: "falke" | "uhu" | "adler" | "kondor" | "riese"; spitzen?: string; glut?: string }
const FLUEGEL = "M16 14C4-34-24-84-74-116C-96-130-120-138-146-138L-124-112L-156-100L-122-84L-148-66L-110-58L-128-36L-88-34L-98-12L-56-12C-34 0-10 16 16 14Z";
export function vogelkopf(o: VogelOpt): string {
  const s = o.schnabel, haken = (k = 1) => g(`translate(38 2) scale(${k})`, teil("M-8-20C14-24 40-14 42 8C43 20 34 28 28 24C28 12 14 10-6 12Z", s, { s: 6, h: 4, k: 6 / k }) + strich("M-4-2Q14-4 26 6", 4, dunkler(s, 0.5)));
  if (o.art === "uhu") return teil("M-44-34L-62-78L-14-54ZM44-34L62-78L14-54Z", o.dunkel, { s: 6, h: 4 }) + teil(kreis(0, -8, 52, 48), o.kopf, { s: 11, h: 5, innen: strich("M-30-50L-6-20M30-50L6-20", 10, o.dunkel) }) + [-1, 1].map((q) => teil(kreis(q * 23 + 3, -8, 23), "#FFF1D0", { s: 4, h: 0 }) + teil(kreis(q * 23 + 4, -7, 15), o.iris, { s: 3, h: 0, k: 5, innen: `<circle cx="${q * 23 + 6}" cy="-6" r="8" fill="#1B1420"/><circle cx="${q * 23 + 10}" cy="-11" r="3" fill="#fff"/>` }) + strich(`M${q * 46 + 2}-38L${q * 6 + 3}-18`, 9, KONTUR)).join("") + teil("M-6 2L16 2L6 26Z", s, { s: 4, h: 3, k: 5.5 });
  if (o.art === "kondor") return [[-44, 34], [-24, 46], [0, 50], [24, 44], [42, 30], [-50, 14]].map(([x, y]) => teil(kreis(x, y, 20), "#FFFFFF", { s: 6, h: 0, dunkel: "#D5DCEB" })).join("") + haken(0.9) + teil("M-30 34C-44 10-44-34-14-46C16-56 46-36 44-6C42 12 30 22 24 38Z", o.kopf, { s: 9, h: 5, innen: strich("M-26 10Q-6 18 10 12M-24 24Q-4 32 14 26", 4.5, dunkler(o.kopf, 0.4)) }) + teil("M-10-44C-10-62 20-66 30-48C24-38 4-36-10-44Z", dunkler(o.kopf, 0.2), { s: 4, h: 3 }) + boese(12, -14, 11, o.iris);
  const kamm = o.art === "riese" ? [-78, -54, -30, -6].map((d, i) => feder(-26 + i * 9, -34 - i * 3, 0.95, d, i % 2 ? GOLD : o.dunkel)).join("") : o.art === "adler" ? [-86, -64, -42].map((d, i) => feder(-28 + i * 8, -26, 0.5, d, o.dunkel)).join("") : "";
  return kamm + haken(o.art === "riese" ? 1.2 : 1) + teil("M-46 40C-58 0-46-44-4-50C32-54 54-32 50-2C48 14 38 22 30 26L22 44Z", o.kopf, { s: 11, h: 6, innen: (o.art === "falke" ? `<path d="M10-6C30 0 30 26 16 44H-2C4 26 2 8 10-6Z" fill="${o.dunkel}"/><path d="M-60-60H60V-34Q0-48-60-20Z" fill="${o.dunkel}"/>` : strich("M-38 18L-20 8M-34 34L-14 24M-44 0L-28-8", 5, dunkler(o.kopf, 0.35))) }) + boese(18, -14, o.art === "riese" ? 14 : 12, o.iris);
}
export function vogel(o: VogelOpt): Figur {
  const sp = o.spitzen ?? o.dunkel, fl = (f: string) => teil(FLUEGEL, f, { s: 14, h: 6, innen: `<path d="M-170-160L-60-120L-96-10L-40 0L-60 40H-200Z" fill="${sp}"/>` + strich("M0 0C-30-44-64-74-110-104M-10 6C-44-20-70-34-104-46", 5, dunkler(f, 0.35)) }), kr = "#F2A81E";
  const kralle = (x: number) => glied(`M${x} 256L${x + 6} 276`, kr, 9) + [-1, 0, 1].map((i) => g(`translate(${x + 6} 278) rotate(${i * 34})`, teil("M-6-4H6C7 8 4 16-2 24C-6 14-8 4-6-4Z", kr, { s: 3, h: 2, k: 5 }))).join("");
  const teile: Teil[] = [
    ...(o.glut ? [{ id: "aura", svg: schein(160, 200, 160, o.glut, 0.35) }] : []),
    { id: "leib", um: [155, 220], svg: "" },
    { id: "fluegelH", an: "leib", um: [176, 190], svg: g("translate(176 192) rotate(38) scale(.86)", fl(dunkler(o.farbe, 0.18))) },
    { id: "schwanz", an: "leib", um: [104, 234], svg: [-22, 0, 22].map((d) => feder(112, 234, 1.04, -98 + d, d ? o.farbe : heller(o.farbe, 0.1), sp)).join("") },
    { id: "krallen", an: "leib", um: [160, 250], svg: kralle(144) + kralle(176) },
    { id: "rumpf", an: "leib", svg: teil("M88 236C96 200 144 176 192 186C222 192 230 222 212 244C186 272 122 274 88 236Z", o.farbe, { s: 13, h: 6, innen: `<path d="M130 280C160 262 196 236 214 200L250 230L220 290Z" fill="${o.brust}"/>` + strich("M170 262l8-8M184 252l8-8M186 236l8-8M200 240l7-8", 5, dunkler(o.brust, 0.35)) }) },
    { id: "kopf", an: "leib", um: [198, 208], svg: g(`translate(216 170) scale(${o.art === "riese" ? 1.04 : 0.98})`, vogelkopf(o)) },
    { id: "fluegelV", an: "leib", um: [146, 196], svg: g("translate(146 198)", fl(o.farbe)) },
  ];
  return { teile, ohneSchatten: true, karte: "translate(20 38) scale(.86)", bewegung: (p) => {
    // Schneller Schlag beim Angriff, sonst weites Gleiten
    const f = p.ruhig ? 0.25 : Math.sin(p.t * (4 + p.wach * 9)), hub = p.t || p.ruhig ? f : 0.9, biss = stoss(p.alter, 0.3), sy = 0.42 + hub * 0.62;
    return { leib: { y: -hub * 5, r: p.wach * 8 - p.aktiv * 14 }, fluegelV: { sy, r: hub * 7, sx: 1.02 - Math.abs(hub) * 0.06 }, fluegelH: { sy, r: hub * 5 }, schwanz: { r: hub * 4 }, kopf: { r: biss * 16 - hub * 2, x: biss * 8 }, krallen: { sy: 1 + p.aktiv * 0.28 + p.wach * 0.14, r: p.wach * -10 }, aura: { a: 0.8 + hub * 0.2 } };
  } };
}
export const VOEGEL: Record<number, VogelOpt> = {
  41: { farbe: "#8E9AB0", dunkel: "#4A5268", brust: "#F4F1EA", kopf: "#FFFFFF", schnabel: "#FFC531", iris: "#FFC531", art: "falke" },
  42: { farbe: "#A8703E", dunkel: "#5E3A22", brust: "#F0D2A0", kopf: "#C98A4E", schnabel: "#4A3A30", iris: "#FFB31E", art: "uhu" },
  43: { farbe: "#7A4A26", dunkel: "#4A2A16", brust: "#9A6234", kopf: "#D9A04E", schnabel: "#FFC531", iris: "#FFE27A", art: "adler" },
  44: { farbe: "#2B2F3D", dunkel: "#14161F", brust: "#3A3F52", kopf: "#E88A7A", schnabel: "#F6E3C0", iris: "#FF5A3C", art: "kondor", spitzen: "#F4F8FF" },
  45: { farbe: "#C2571E", dunkel: "#7A1E1A", brust: "#FFB52E", kopf: "#E8862E", schnabel: "#FFD75A", iris: "#7CFF6B", art: "riese", spitzen: "#FFC531", glut: "#FFB52E" },
};
