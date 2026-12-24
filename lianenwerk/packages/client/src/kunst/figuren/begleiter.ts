// Begleiter der Türme (Art-Nummern aus sim/begleiter.ts): Trägerflugzeug, Comanche, Marine-Affe, Phönix, Lava-Phönix,
// Wachkanonen (8–13) und die Tiere des Biestzähmers (21–45).
import { DUNKEL, KONTUR_KALT, STAHL, g, kalt, klemm, kreis, schein, stoss, strich, teil, type Blitz, type Figur, type Stufen } from "./bau";
import { affe, guertel, haende, panzer, zielen, zweihand } from "./affe";
import { WACHFARBE, wachkopf } from "./t05";
import { ECHSEN, FISCHE, VOEGEL, echse, fisch, vogel } from "./tiere";
import { comanche } from "./t08";
import { phoenix } from "./t14";
import { monster } from "./t17";
import { barett, buechse } from "./t19";
import { traegerflugzeug } from "./t26";

/** Marine-Affe: schwarzes Barett, dunkle Weste, Mehrlaufwaffe. */
function marine(): Figur {
  const b = buechse({ A: 0, B: 0, C: 5 }), teile = affe({ kopf: { miene: "zaehne", dreh: -4, schopf: false, vorn: barett("#1E222C", { rand: "#12151C", punkt: "#F2C230" }) }, ky: 122, kk: 0.94, schwanz: null, anzug: "#2C3342", bauch: false, stiefel: "#1B1F29", kleid: panzer("#2C3342", "#5FC8F5") + guertel("#12151C", STAHL, 280) });
  teile.push(...zweihand(g("translate(198 236)", b.svg), haende({ farbe: "#2C3342", hx: 180, hy: 254, vx: 250, vy: 250, handschuh: DUNKEL })));
  return { teile, muendung: [{ an: "waffe", x: 198 + b.x, y: 236 + b.y, blitz: "feuer", k: 0.75 }], bewegung: zielen({ rueck: 6, dauer: 0.07 }) };
}
/** Wachkanone auf vier Beinen; der Kopf dreht sich zum Ziel. */
function wache(art: number): Figur {
  const bein = (x: number, x2: number) => strich(`M${x} 266L${x2} 318`, 25, KONTUR_KALT) + strich(`M${x} 266L${x2} 318`, 13, DUNKEL) + teil(kreis(x2, 318, 15, 9), STAHL, { ...kalt, s: 4, h: 2 });
  const blitz: Blitz = art === 13 ? "plasma" : art === 12 ? "plasma" : art === 11 ? "strahl" : "feuer", mx = [0, 0, 0, 0, 0, 0, 0, 0, 96, 98, 98, 102, 110, 124][art];
  return { teile: [...(art === 13 ? [{ id: "aura", svg: schein(155, 200, 130, "#7CFF6B", 0.35) }] : []), { id: "beineH", svg: bein(136, 112) + bein(176, 200) }, { id: "beine", svg: bein(140, 78) + bein(172, 234) }, { id: "sockel", svg: teil(kreis(155, 256, 34, 20), DUNKEL, { ...kalt, s: 7, h: 4 }) }, { id: "kopf", um: [155, 214], svg: g("translate(155 214) scale(1.34)", wachkopf(WACHFARBE[art], art)) }],
    muendung: [{ an: "kopf", x: 155 + mx * 1.34, y: 214, blitz, farbe: art === 13 ? "#B6FF9A" : art === 12 ? "#FF9BE6" : art === 11 ? "#CFF3FF" : undefined, k: art === 9 ? 0.6 : 0.8 }],
    bewegung: (p) => { const r = klemm(p.ziel, -50, 60) * p.wach + (1 - p.wach) * (p.ruhig ? 0 : Math.sin(p.t * 1.4) * 10), s = stoss(p.alter, 0.14); return { kopf: { r, x: -Math.cos((r * Math.PI) / 180) * s * 15, y: -Math.sin((r * Math.PI) / 180) * s * 15 }, aura: { a: 0.8 + (p.ruhig ? 0 : Math.sin(p.t * 4) * 0.2) } }; } };
}
const jeArt = <T>(l: Record<number, T>, f: (o: T, art: number) => Figur): Record<string, () => Figur> => Object.fromEntries(Object.entries(l).map(([a, o]) => ["G" + a, () => f(o, +a)]));
/** Figur je Art; das Aussehen richtet sich nach dem Ausbau des Turms. */
export const BEGLEITER_FIGUREN: Record<string, (l: Stufen) => Figur> = {
  G3: (l) => traegerflugzeug(l.A >= 5), G4: (l) => comanche(l.C >= 5), G5: marine, G6: () => phoenix(false), G7: () => phoenix(true),
  ...jeArt(WACHFARBE, (_, art) => wache(art)), ...jeArt(FISCHE, fisch), ...jeArt(ECHSEN, echse), ...jeArt(VOEGEL, vogel),
  // In dieses Monster verwandelt der Alchemist sich und andere (Form 3)
  GM: monster,
};
/** Größe im Verhältnis zum Turm und Höhe über dem Boden in Zellen. */
export const BEGLEITER_MASS: Record<number, { k: number; hoch: number }> = { 2: { k: 0.94, hoch: 1.05 }, 3: { k: 0.42, hoch: 1 }, 4: { k: 0.56, hoch: 0.95 }, 5: { k: 0.78, hoch: 0 }, 6: { k: 0.72, hoch: 1 }, 7: { k: 1.05, hoch: 1.1 },
  8: { k: 0.5, hoch: 0 }, 9: { k: 0.52, hoch: 0 }, 10: { k: 0.52, hoch: 0 }, 11: { k: 0.52, hoch: 0 }, 12: { k: 0.52, hoch: 0 }, 13: { k: 0.66, hoch: 0 },
  21: { k: 0.44, hoch: 0 }, 22: { k: 0.52, hoch: 0 }, 23: { k: 0.74, hoch: 0 }, 24: { k: 0.9, hoch: 0 }, 25: { k: 1.25, hoch: 0 },
  31: { k: 0.44, hoch: 0 }, 32: { k: 0.54, hoch: 0 }, 33: { k: 0.66, hoch: 0 }, 34: { k: 1, hoch: 0 }, 35: { k: 1.28, hoch: 0 },
  41: { k: 0.44, hoch: 1.2 }, 42: { k: 0.5, hoch: 1.2 }, 43: { k: 0.62, hoch: 1.3 }, 44: { k: 0.82, hoch: 1.35 }, 45: { k: 1.2, hoch: 1.5 } };
