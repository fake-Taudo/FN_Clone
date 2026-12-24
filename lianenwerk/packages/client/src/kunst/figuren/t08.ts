// T08 Hubschrauberpilot: grüne offene Kanzel mit gelb-schwarzem Rotor. Ab Stufe 3: oben Rasiermesser-Rotor und Apache,
// Mitte Sturmgebläse und Chinook, unten Schubkanzel und Comanche.
import { DUNKEL, GOLD, KONTUR_KALT, STAHL, dunkler, funkel, g, glanz, kalt, klemm, kreis, platte, schein, stoss, strich, teil, zahnkranz, type Figur, type Muendung, type Stufen, type Teil } from "./bau";
import { bordkanone, dreht, fliegerhaube, kampfheli, kapsel, pilot, pilotenhelm, raketenbehaelter, transporter, wiegen } from "./luft";
import { barett } from "./t19";

const kiste = (x: number, y: number, k = 1): string => g(`translate(${x} ${y}) scale(${k})`, teil(platte(-30, -24, 60, 48, 5), "#B5773A", { s: 8, h: 4, innen: strich("M-30-8H30M-30 10H30M-10-24V24M12-24V24", 4, "#6B4326") }) + `<path d="M-2 10C-14 4-12-8-6-8C-3-8-2-5-2-3C-2-5 0-8 3-8C9-8 10 4-2 10Z" fill="#E5312B" stroke="#2C1407" stroke-width="3"/>`);
/** Großes Gebläse unter der Kanzel. */
const geblaese = (x: number, y: number, f: string, r = 34): string => teil(kreis(x, y, r, r * 0.62), DUNKEL, { ...kalt, s: 5, h: 4 }) + [0, 60, 120].map((a) => `<ellipse cx="${x}" cy="${y}" rx="${r * 0.76}" ry="${r * 0.13}" fill="${f}" stroke="${KONTUR_KALT}" stroke-width="3" transform="rotate(${a * 0.5 - 30} ${x} ${y})"/>`).join("") + teil(kreis(x, y, 8, 6), STAHL, { ...kalt, s: 2, h: 2, k: 4 });

/** Kleiner Comanche: Begleiter der unteren Stufen 4 und 5. */
export function comanche(gold: boolean): Figur {
  const f = gold ? "#26304F" : "#3E5560", z = gold ? GOLD : "#5FC8F5";
  const teile = kampfheli({ farbe: f, zier: z, glas: gold ? "#FFC531" : "#7FE3FF", kantig: true, kanone: bordkanone(226, 264, 56, STAHL, 1, 9), raketen: raketenbehaelter(150, 232, "#8E99A8", z), r: 150, blatt: { streif: z } });
  return { teile, schwebt: true, ohneSchatten: true, muendung: [{ an: "kanone", x: 284, y: 264, blitz: "feuer", k: 0.8 }], bewegung: (p) => ({ ...dreht(teile, p.t), rumpf: wiegen(p, 1.2, stoss(p.alter, 0.12)), kanone: { r: klemm(p.ziel, -30, 50) * 0.6 } }) };
}

export function hubschrauber(l: Stufen): Figur {
  const { A, B, C } = l, w = A >= 3 ? 1 : B >= 3 ? 2 : C >= 3 ? 3 : 0, st = [0, A, B, C][w];
  let teile: Teil[], muendung: Muendung[];
  const haube = (f: string, r: string, glas = "#7FE3FF", unten = false) => fliegerhaube(f, r, glas, { unten });
  if (w === 1 && st >= 4) {
    const gold = st >= 5, f = gold ? "#7A1424" : "#2E323F", z = gold ? GOLD : "#E5312B";
    teile = kampfheli({ farbe: f, zier: z, glas: gold ? "#FFC531" : "#FF6A5A", pilot: g("translate(206 176) scale(.44)", pilot(0, 0, 1, { vorn: pilotenhelm(gold ? "#26222E" : "#59627F", gold ? "#FFC531" : "#FF4A3C"), jacke: DUNKEL, visier: true })), kanone: bordkanone(228, 262, gold ? 72 : 60, gold ? GOLD : STAHL, gold ? 3 : 2, gold ? 8 : 9), raketen: raketenbehaelter(150, 224, gold ? "#F6EFD8" : "#8E99A8", z) + (gold ? raketenbehaelter(126, 252, "#F6EFD8", z) : ""), blatt: { blatt: gold ? "#C5CFE2" : "#59627F", streif: z, scharf: true }, r: 166, zusatz: gold ? strich("M210 236l12-14l10 14l12-14", 6, GOLD) : "" });
    muendung = [{ an: "kanone", x: 296, y: 254, blitz: gold ? "strahl" : "feuer", farbe: gold ? "#FFD23C" : undefined, k: 0.9 }, { an: "kanone", x: 302, y: 272, blitz: gold ? "strahl" : "feuer", farbe: gold ? "#FFD23C" : undefined, k: 0.9 }];
  } else if (w === 2 && st >= 4) {
    const navy = st >= 5, f = navy ? "#26304F" : "#7B8AA0", z = navy ? "#5FC8F5" : "#F2C230";
    teile = transporter({ farbe: f, zier: z, glas: navy ? "#8CF03C" : "#8FDDF7", pilot: g("translate(238 206) scale(.5)", pilot(0, 0, 1, { vorn: navy ? barett("#1E222C", { punkt: "#5FC8F5" }) : haube("#59483A", "#C9A23A"), jacke: navy ? "#1E222C" : "#6B4326", miene: "grimmig" })), kanone: bordkanone(230, 262, 58, STAHL, 2, 9), fracht: navy ? "" : strich("M118 250L128 282M196 250L180 282", 7, KONTUR_KALT) + kiste(154, 300, 0.96), davor: navy ? teil(platte(34, 144, 64, 82, 8), "#1B2036", { ...kalt, s: 0, h: 0, k: 5 }) : "" });
    muendung = [{ an: "kanone", x: 294, y: 254, blitz: "feuer", k: 0.8 }, { an: "kanone", x: 300, y: 272, blitz: "feuer", k: 0.8 }];
    if (navy) teile.splice(teile.findIndex((t) => t.id === "bauch") + 1, 0, { id: "marine", an: "rumpf", um: [66, 200], svg: g("translate(66 176) scale(.32)", pilot(0, 0, 1, { vorn: barett("#1E222C", { punkt: "#F2C230" }), jacke: "#1E222C", miene: "zaehne" })) });
  } else if (w === 3 && st >= 4) {
    const gold = st >= 5, f = gold ? "#26304F" : "#3E5560", z = gold ? GOLD : "#5FC8F5";
    teile = kampfheli({ farbe: f, zier: z, glas: gold ? "#FFD75A" : "#8FDDF7", kantig: true, pilot: g("translate(206 180) scale(.44)", pilot(0, 0, 1, { vorn: pilotenhelm(gold ? "#EEF2FB" : "#33394A", gold ? "#FFC531" : "#5FC8F5", strich("M0-128V-52", 14, z)), jacke: DUNKEL, visier: true })), kanone: bordkanone(228, 262, 62, STAHL, gold ? 3 : 2, 8), raketen: raketenbehaelter(150, 232, "#8E99A8", z), blatt: { streif: z }, r: 160, zusatz: gold ? teil("M250 214l7 14l15 2l-11 10l3 15l-14-7l-14 7l3-15l-11-10l15-2Z", GOLD, { ...kalt, s: 0, h: 0, k: 4 }) : "" });
    muendung = [{ an: "kanone", x: 292, y: 254, blitz: "feuer", k: 0.85 }, { an: "kanone", x: 298, y: 272, blitz: "feuer", k: 0.85 }];
  } else {
    const f = w === 1 ? "#E8892A" : w === 2 ? "#DCE6F6" : w === 3 ? "#3F4F9E" : A >= 1 ? "#3FA84A" : C >= 1 ? "#2F9E7A" : "#2EA43E", z = w === 1 ? "#33394A" : w === 2 ? "#3E8ED0" : w === 3 ? "#FFC531" : A >= 2 ? "#E5312B" : C >= 2 ? "#FFC531" : "#7FDB4A";
    const n = A >= 1 ? 4 : 2;
    teile = kapsel({ farbe: f, zier: z, r: w === 1 ? 162 : 150, blatt: w === 1 ? { blatt: "#E6ECF8", streif: "#E5312B", scharf: true } : w === 2 ? { streif: "#3E8ED0" } : undefined,
      pilot: pilot(174, 134, 0.72, { vorn: w === 2 ? haube("#EEF2FB", "#3E8ED0", "#7FE3FF") : w === 3 ? haube("#2B2F5A", "#FFC531", "#FF9B3C") : w === 1 ? haube("#2B2430", "#E5312B", "#FFC531") : haube("#4A2E4A", "#E5312B", B >= 2 ? "#8CF03C" : "#7FE3FF", B >= 2), jacke: "#6B4326", miene: "zaehne", visier: B >= 2 && !w }),
      kanone: n >= 4 ? bordkanone(204, 252, 62, STAHL, 2, 8) + bordkanone(190, 282, 62, STAHL, 2, 8) : bordkanone(204, 268, C >= 1 && !w ? 76 : 64, C >= 1 && !w ? "#C5CFE2" : "#8E99A8", 2, 10),
      hinten: (B >= 1 && w !== 1 ? [0, 1].map((i) => g(`translate(${84 - i * 4} ${232 + i * 30}) rotate(-12)`, teil("M-34-13H22V13H-34Q-42 0-34-13Z", w === 2 ? "#3E8ED0" : "#59627F", { ...kalt, s: 5, h: 3 }) + g("translate(-40 0) rotate(-90) scale(.4)", `<path d="M0 26C-20 10-12-14 0-40C12-14 20 10 0 26Z" fill="#FFB52E" stroke="#C4442A" stroke-width="7"/>`))).join("") : "") + (A === 2 && !w ? teil("M92 88C92 72 122 72 122 88V98H92Z", "#4F9BFF", { ...kalt, s: 0, h: 0, k: 5, innen: glanz(114, 82, 4, 3) }) : ""),
      zusatz: w === 3 ? teil(kreis(140, 246, 22), "#2B2F5A", { ...kalt, s: 4, h: 3, innen: strich("M126 246H154M146 238l8 8l-8 8", 6, "#FFC531") }) : w === 1 ? `<path d="${zahnkranz(142, 246, 24, 16, 9)}" fill="#E6ECF8" stroke="${KONTUR_KALT}" stroke-width="5"/>` : "",
      davor: w === 2 ? geblaese(148, 296, "#7FC4F5", 40) : w === 3 ? geblaese(150, 298, "#FFC531", 32) : "" });
    muendung = n >= 4 ? [{ an: "kanone", x: 274, y: 244, blitz: "feuer", k: 0.7 }, { an: "kanone", x: 262, y: 290, blitz: "feuer", k: 0.7 }] : [{ an: "kanone", x: 276, y: 258, blitz: "feuer", k: 0.7 }, { an: "kanone", x: 290, y: 278, blitz: "feuer", k: 0.7 }];
  }
  if (st >= 5) teile = [{ id: "aura", an: "rumpf", svg: schein(165, 190, 165, w === 1 ? "#FF7A3A" : w === 2 ? "#5FC8F5" : "#FFD75A", 0.34) }, ...teile, { id: "glitzer", svg: funkel(40, 250, 12, "#FFE27A") + funkel(300, 130, 10, "#FFE27A") }];
  const voll = teile;
  return { teile, schwebt: true, ohneSchatten: true, muendung, karte: w && st >= 4 && w !== 2 ? "translate(2 -2) scale(.98)" : w === 2 && st >= 4 ? "translate(30 14) scale(.86)" : "translate(-2 0) scale(.98)", bewegung: (p) => {
    const r = stoss(p.alter, 0.12), z = klemm(p.ziel, -40, 62) * p.wach;
    return { ...dreht(voll, p.t, p.wach), rumpf: wiegen(p, 1.1, r), kanone: { r: z * 0.8, x: -r * 8 }, pilot: { y: Math.sin(p.t * 3.3) * 1.6 + r * 2, r: z * 0.08 }, fracht: { r: Math.sin(p.t * 1.9) * 4 }, aura: { a: 0.7 + 0.3 * Math.sin(p.t * 4) }, glitzer: { a: 0.4 + 0.6 * Math.abs(Math.sin(p.t * 2)) } };
  } };
}
