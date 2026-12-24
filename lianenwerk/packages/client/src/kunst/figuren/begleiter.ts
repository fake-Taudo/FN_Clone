// Begleiter der Türme (Art-Nummern aus sim/begleiter.ts): Trägerflugzeug, Comanche, Marine-Affe, Phönix, Lava-Phönix.
import { DUNKEL, STAHL, g, type Figur, type Stufen } from "./bau";
import { affe, guertel, haende, panzer, zielen, zweihand } from "./affe";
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
/** Figur je Art; das Aussehen richtet sich nach dem Ausbau des Turms. */
export const BEGLEITER_FIGUREN: Record<string, (l: Stufen) => Figur> = {
  G3: (l) => traegerflugzeug(l.A >= 5), G4: (l) => comanche(l.C >= 5), G5: marine, G6: () => phoenix(false), G7: () => phoenix(true),
  // In dieses Monster verwandelt der Alchemist sich und andere (Form 3)
  GM: monster,
};
/** Größe im Verhältnis zum Turm und Höhe über dem Boden in Zellen. */
export const BEGLEITER_MASS: Record<number, { k: number; hoch: number }> = { 2: { k: 0.94, hoch: 1.05 }, 3: { k: 0.42, hoch: 1 }, 4: { k: 0.56, hoch: 0.95 }, 5: { k: 0.78, hoch: 0 }, 6: { k: 0.72, hoch: 1 }, 7: { k: 1.05, hoch: 1.1 } };
