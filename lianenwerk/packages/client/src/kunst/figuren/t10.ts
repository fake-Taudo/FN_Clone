// T10 Affenfliegerass: Doppeldecker mit rotem Schal. Ab Stufe 3: oben Jagdflugzeug und Tarnkappenbomber, Mitte Bomber,
// unten Zielflugzeug, Spukgestalt und die Fliegende Festung.
import { DUNKEL, GOLD, KONTUR_KALT, STAHL, g, glanz, kalt, kreis, platte, schein, stoss, strich, teil, type Figur, type Muendung, type Stufen, type Teil } from "./bau";
import { doppeldecker, dreht, fliegerhaube, maschine, nurfluegler, pilot, pilotenhelm, schal, wiegen } from "./luft";
import { bombrakete } from "./t21";

/** Fliegerbombe mit Leitwerk um (0,0), Spitze nach rechts. */
export const fliegerbombe = (farbe: string, flosse: string, k = 1, zier = ""): string => g(`scale(${k})`, teil("M-30-9L-58-26L-50 0L-58 26L-30 9Z", flosse, { ...kalt, s: 4, h: 3 }) + teil("M-40-13C-24-27 14-28 38-13C50-5 50 5 38 13C14 28-24 27-40 13Z", farbe, { ...kalt, s: 8, h: 4, innen: zier + glanz(16, -13, 10, 4, 10, 0.7) }));
/** Ananas mit Lunte. */
export const ananas = (k = 1): string => g(`scale(${k})`, teil("M-4-22C-22-34-24-50-14-58C-10-48-6-46-2-44C-6-58 2-68 10-70C8-58 10-50 12-46C18-52 26-52 30-46C22-40 16-32 10-22Z", "#4FA82E", { s: 5, h: 3 }) + teil("M4-26C28-26 36-6 32 14C28 34 14 42 0 42C-18 40-30 26-28 6C-26-14-14-26 4-26Z", "#FFC531", { s: 9, h: 5, innen: strich("M-30-4L20 44M-22-20L34 30M-6-30L38 10M26-26L-30 26M36-8L-14 44M10-32L-34 6", 3.5, "#B97A14") }));
const geschuetzturm = (x: number, y: number, unten = false): string => g(`translate(${x} ${y})${unten ? " scale(1 -1)" : ""}`, strich("M8-14L44-30M8-6L46-18", 11, KONTUR_KALT) + strich("M8-14L44-30M8-6L46-18", 4.5, STAHL) + teil("M-24 4C-24-20-10-30 4-30C20-30 28-16 28 4Z", "#8FDDF7", { ...kalt, s: 5, h: 0, k: 5.5, innen: strich("M-8-16L2-26", 6, "#fff", 0.85) }));

export function fliegerass(l: Stufen): Figur {
  const { A, B, C } = l, w = A >= 3 ? 1 : B >= 3 ? 2 : C >= 3 ? 3 : 0, st = [0, A, B, C][w];
  let teile: Teil[], muendung: Muendung[] = [{ an: "rumpf", x: 262, y: 200, blitz: "feuer", k: 0.7 }];
  const px = 180, py = 104, pk = 0.62;
  if (w === 1 && st >= 4) {
    teile = nurfluegler(st >= 5 ? "#B4232E" : "#2B2F3D", st >= 5 ? "#F6EFD8" : "#E5312B", st >= 5 ? "#FFC531" : "#5FC8F5", { duesen: st >= 5, gold: st >= 5, pilot: g("translate(240 210) scale(.32)", pilot(0, 0, 1, { vorn: pilotenhelm(st >= 5 ? "#F6EFD8" : "#3E4354", st >= 5 ? "#E5312B" : "#FF4A3C"), jacke: DUNKEL, visier: true })) });
    muendung = [{ an: "rumpf", x: 250, y: 170, blitz: "feuer", k: 0.8 }, { an: "rumpf", x: 236, y: 252, blitz: "feuer", k: 0.8 }];
  } else if (w === 1) {
    teile = maschine({ farbe: "#7B8496", bauch: "#C5CFE2", fluegel: "#6B7488", streif: "#5FA62C", nase: "hai", scheibe: "#8FDDF7", pilot: pilot(px, py, pk, { vorn: fliegerhaube("#6B4326", "#C9A23A", "#7FE3FF"), jacke: "#6B4326", miene: "zaehne" }), ring: ["#5FA62C", "#fff"],
      unterZusatz: g("translate(128 306) scale(.5)", bombrakete(1)) + g("translate(190 292) scale(.5)", bombrakete(1)) });
    muendung = [{ an: "rumpf", x: 226, y: 276, blitz: "feuer", k: 0.8 }];
  } else if (w === 2) {
    const f = ["#7A7A3E", "#3F5A3A", "#59566B"][st - 3], z = ["#F2C230", "#F2C230", "#E5312B"][st - 3];
    teile = maschine({ farbe: f, streif: z, nase: "glas", motoren: st >= 5 ? 2 : 1, dick: st >= 5 ? 1.24 : 1.12, haube: st >= 5 ? "#8E1F2B" : undefined, pilot: pilot(168, 96, pk, { vorn: st >= 5 ? pilotenhelm("#8E1F2B", "#FFC531", strich("M0-128V-52", 11, GOLD)) : fliegerhaube(st >= 4 ? "#2F4030" : "#6B4326", "#C9A23A", "#7FE3FF", { unten: st >= 4 }), jacke: st >= 5 ? "#3A3340" : "#6B4326", visier: st >= 4 }), ring: st >= 5 ? ["#8E1F2B", "#FFC531"] : ["#3E8ED0", "#E5312B"],
      last: st >= 5 ? g("translate(204 296) scale(1.12)", fliegerbombe("#8E1F2B", GOLD, 1.25, strich("M-6-30V30", 9, GOLD))) : st >= 4 ? g("translate(214 286)", fliegerbombe("#5B6B4A", "#8CF03C", 1.12, teil(kreis(0, 0, 14), "#F2C230", { ...kalt, s: 0, h: 0, k: 4, innen: [0, 120, 240].map((r) => `<path d="M0 0L-6-12A14 14 0 0 1 6-12Z" fill="#1B2036" transform="rotate(${r})"/>`).join("") }))) : [186, 232].map((x) => g(`translate(${x} 272) scale(.7)`, fliegerbombe("#59627F", "#E5312B"))).join("") });
    muendung = [{ an: "rumpf", x: 282, y: 244, blitz: "feuer", k: 0.7 }];
  } else if (w === 3) {
    const f = ["#2F6FB8", "#2B2F3D", "#C5CFE2"][st - 3];
    teile = maschine({ farbe: f, bauch: st >= 5 ? "#8E99B4" : undefined, fluegel: st >= 5 ? "#AEB9D0" : undefined, streif: ["#E5312B", "#E5312B", "#3E6EA8"][st - 3], nase: st >= 5 ? "glas" : "spitz", motoren: st >= 5 ? 2 : st >= 4 ? 1 : 0, dick: st >= 5 ? 1.26 : st >= 4 ? 1.1 : 1, haube: st >= 5 ? "#3E6EA8" : undefined, scheibe: st === 3 ? "#8FDDF7" : undefined,
      pilot: pilot(st >= 4 ? 170 : px, st >= 5 ? 88 : st >= 4 ? 96 : py, pk, { vorn: pilotenhelm(["#2F6FB8", "#1E222C", "#EEF2FB"][st - 3], ["#FFC531", "#FF4A3C", "#5FC8F5"][st - 3], strich("M0-128V-52", 11, ["#fff", "#E5312B", "#3E6EA8"][st - 3])), jacke: ["#1F4F8C", "#33394A", "#3E6EA8"][st - 3], visier: true, miene: "zaehne" }), ring: st >= 5 ? ["#3E6EA8", "#FFC531"] : ["#3E8ED0", "#E5312B"],
      last: st === 4 ? [196, 238].map((x) => g(`translate(${x} 272) scale(.62)`, fliegerbombe("#4FA82E", "#2E5E16"))).join("") : "",
      zusatz: st === 3 ? teil(kreis(236, 206, 17), "#fff", { ...kalt, s: 0, h: 0, k: 5, innen: strich("M236 190V222M220 206H252", 4, "#E5312B") + `<circle cx="236" cy="206" r="8" fill="none" stroke="#E5312B" stroke-width="4"/>` }) : "" });
    if (st >= 5) teile = [...teile.filter((t) => t.id !== "rumpf"), { id: "turm1", an: "rumpf", svg: geschuetzturm(244, 158) + geschuetzturm(92, 172) + geschuetzturm(236, 268, true) }, teile.find((t) => t.id === "rumpf")!];
    if (st === 4) teile = [...teile.filter((t) => t.id !== "rumpf"), { id: "rohre", an: "rumpf", svg: [0, 1].map((i) => teil(platte(210 - i * 26, 232 + i * 8, 54, 15, 5), DUNKEL, { ...kalt, s: 4, h: 3, k: 5 })).join("") }, teile.find((t) => t.id === "rumpf")!];
    muendung = st >= 5 ? [{ an: "rumpf", x: 292, y: 128, blitz: "feuer", k: 0.8 }, { an: "rumpf", x: 286, y: 298, blitz: "feuer", k: 0.8 }, { an: "rumpf", x: 140, y: 142, blitz: "feuer", k: 0.8 }] : [{ an: "rumpf", x: 268, y: 240, blitz: "feuer", k: 0.8 }];
  } else {
    const f = A >= 1 ? "#5DAE2C" : C >= 1 ? "#C4382E" : B >= 1 ? "#8A8E3A" : "#4C9A2A";
    teile = doppeldecker({ farbe: f, haube: B >= 1 ? "#E8A33C" : C >= 1 ? "#59627F" : "#2F8FE8", streb: "#FFC531", ring: C >= 2 ? ["#1B2036", "#FF4A3C"] : undefined, schal: schal(96, 134, C >= 1 ? "#F6EFD8" : "#E5312B", 1), pilot: pilot(124, 78, 0.64, { vorn: fliegerhaube(A >= 2 ? "#4A3020" : "#6B3A20", "#F2C230", B >= 2 ? "#8CF03C" : "#7FE3FF", { unten: B >= 2 }), jacke: "#6B4326", miene: "zaehne", visier: B >= 2 }), zusatz: A >= 1 ? strich(`M110 232l16-16l16 16${A >= 2 ? "M142 232l16-16l16 16" : ""}`, 8, "#F6EFD8") : "" });
    if (B >= 1) teile.splice(teile.findIndex((t) => t.id === "unten"), 0, { id: "last", an: "rumpf", um: [180, 290], svg: g("translate(150 306) scale(.62)", ananas()) });
    muendung = [{ an: "rumpf", x: 280, y: 262, blitz: "feuer", k: 0.7 }, { an: "rumpf", x: 292, y: 150, blitz: "feuer", k: 0.7 }];
  }
  if (st >= 5) teile = [{ id: "aura", an: "rumpf", svg: schein(165, 200, 165, w === 1 ? "#FFB02E" : w === 2 ? "#FF6A3A" : "#8EC1FF", 0.34) }, ...teile];
  const grossform = w === 1 && st >= 4;
  return { teile, schwebt: true, ohneSchatten: true, muendung, karte: grossform ? "translate(-14 -30) scale(1)" : w === 0 ? "translate(6 -14) scale(.94)" : `translate(${st >= 5 ? 14 : 8} ${st >= 5 ? -2 : -20}) scale(${st >= 5 ? 0.92 : 0.96})`, bewegung: (p) => {
    const r = stoss(p.alter, 0.16);
    return { ...dreht(teile, p.t, p.wach), rumpf: wiegen(p, 1, r * 0.5), pilot: { y: Math.sin(p.t * 3.1) * 1.5 + r * 2, r: Math.sin(p.t * 1.9) * 2 }, schal: { r: Math.sin(p.t * 9) * 7, sx: 1 + Math.sin(p.t * 11) * 0.08 }, strahl: { sx: 0.9 + 0.16 * Math.sin(p.t * 31), sy: 1 }, last: { r: Math.sin(p.t * 2.6) * 2 }, aura: { a: 0.7 + 0.3 * Math.sin(p.t * 4) } };
  } };
}
