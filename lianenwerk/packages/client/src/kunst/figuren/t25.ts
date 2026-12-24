// T25 Affendorf: runde Strohhütte mit Lagerfeuer. Ab Stufe 3: oben Pfahlhaus, Schule und Festung mit Ballista, Mitte
// Geheimbüro, Bunker und Fort, unten Stadt, Hochhäuser und die goldene Metropole.
import { DUNKEL, GOLD, HOLZ, KONTUR_KALT, STAHL, dunkler, g, glanz, glied, heller, kalt, kreis, platte, schein, stoss, strich, teil, weich, type Figur, type Lage, type Muendung, type Stufen, type Teil } from "./bau";
import { bretter, erde, kiste, mast, mauer, muenze, palme, sack, strohdach, tuch } from "./hof";

/** Trommel mit Bespannung, Boden bei (x,y). */
export const trommel = (x: number, y: number, k = 1, farbe = "#D2502F"): string => g(`translate(${x} ${y}) scale(${k})`, teil("M-26-46C-26-34-20-10-16 0C-8 6 8 6 16 0C20-10 26-34 26-46Z", farbe, { s: 8, h: 4, k: 6 / k, innen: strich("M-26-34L-14-4L-2-34L10-4L24-34", 4, "#FFE3A8") }) + teil(kreis(0, -46, 27, 10), "#FFF1D6", { s: 4, h: 0, k: 6 / k }));
/** Radarschüssel auf Stiel, Drehpunkt (0,0). */
export const schuessel = (k: number, farbe = "#EAF1FB", innen = "#4FB52C"): string => g(`scale(${k})`, teil("M-34-30C-44 2-14 26 22 14Z", farbe, { ...kalt, s: 7, h: 4, k: 6 / k }) + `<path d="M-31-24C-36 0-10 18 16 11Z" fill="${innen}" opacity=".55"/>` + strich("M-7-9L22-38", 9 / k) + strich("M-7-9L22-38", 3.5, STAHL) + teil(kreis(24, -40, 7), "#FF5A3C", { s: 2, h: 0, k: 5 / k }));
/** Preisschild. */
export const schild = (farbe = "#E2413F"): string => teil("M-22-34L0-54L22-34V30Q0 38-22 30Z", farbe, { s: 6, h: 4 }) + `<circle cy="-34" r="6" fill="#2C1407"/>` + `<circle cx="-7" cy="-8" r="6" fill="none" stroke="#fff" stroke-width="5"/><circle cx="8" cy="14" r="6" fill="none" stroke="#fff" stroke-width="5"/>` + strich("M10-14L-9 20", 5, "#fff");
/** Fenster, warm erleuchtet. */
const fenster = (x: number, y: number, b = 26, h = 28, licht = "#FFD75A"): string => teil(platte(x - b / 2, y - h / 2, b, h, 5), licht, { s: 0, h: 0, k: 5.5 }) + strich(`M${x} ${y - h / 2}v${h}M${x - b / 2} ${y}h${b}`, 4);
const tuer = (x: number, y: number, b: number, h: number, rahmen: string): string => teil(`M${x - b / 2 - 8} ${y}V${y - h + 6}Q${x} ${y - h - 24} ${x + b / 2 + 8} ${y - h + 6}V${y}Z`, rahmen, { s: 6, h: 3 }) + teil(`M${x - b / 2 + 2} ${y + 2}V${y - h + 12}Q${x} ${y - h - 8} ${x + b / 2 - 2} ${y - h + 12}V${y + 2}Z`, "#2F1A12", { s: 0, h: 0, k: 5 });
/** Drehbare Ballista auf dem Dach; Pfeil nach rechts, Drehpunkt (0,0). */
const ballista = (): string => glied("M-6-58C34-40 34 40-6 58", "#C98A45", 13) + strich("M-6-58L-34 0L-6 58", 6) + strich("M-6-58L-34 0L-6 58", 2.5, "#F6EFD8") + teil(platte(-62, -13, 104, 26, 7), "#8A5630", { s: 7, h: 4, innen: strich("M-70 0H50", 4, "#5A3418") }) + teil(platte(-54, -20, 22, 40, 5), GOLD, { s: 5, h: 3 }) + teil(platte(4, -19, 20, 38, 5), GOLD, { s: 5, h: 3 });
const bolzen = (): string => glied("M-34 0H58", "#5B6480", 7, { ...kalt, k: 5 }) + teil("M52-17L98 0L52 17L60 0Z", "#E4EAF5", { ...kalt, s: 6, h: 4 }) + teil("M-34 0L-52-13L-30-11ZM-34 0L-52 13L-30 11Z", "#E2413F", { s: 3, h: 2, k: 5 });
/** Lagerfeuer im Steinkreis, Mitte (x,y). */
const feuer = (x: number, y: number): { steine: string; flamme: string } => ({
  steine: glied(`M${x - 18} ${y - 4}L${x + 16} ${y - 12}M${x + 18} ${y - 4}L${x - 16} ${y - 12}`, "#8A5630", 8, { k: 5 }) + [-26, -10, 8, 24].map((dx, i) => teil(kreis(x + dx, y + (i % 3 ? 5 : 0), 10, 8), "#A9AFBA", { s: 3, h: 2, k: 5 })).join(""),
  flamme: teil(`M${x - 15} ${y - 8}C${x - 22} ${y - 32} ${x - 6} ${y - 38} ${x - 3} ${y - 60}C${x + 8} ${y - 48} ${x + 8} ${y - 38} ${x + 13} ${y - 44}C${x + 24} ${y - 24} ${x + 16} ${y - 6} ${x} ${y - 4}Q${x - 10} ${y - 4} ${x - 15} ${y - 8}Z`, "#FF7A1E", { s: 5, h: 0, k: 5.5 }) + `<path d="M${x - 6} ${y - 9}C${x - 11} ${y - 24} ${x} ${y - 28} ${x + 1} ${y - 38}C${x + 10} ${y - 26} ${x + 11} ${y - 10} ${x} ${y - 8}Z" fill="#FFE27A"/>` });
/** Runde Hütte mit Strohdach, Boden bei (x,y). */
function huette(x: number, y: number, k: number, o: { wand?: string; dach?: string; bund?: string; pfosten?: string; tuer?: boolean } = {}): { wand: string; dach: string } {
  const p = o.pfosten ?? "#5FA62C", wand = o.wand ?? "#D9A765";
  return {
    wand: g(`translate(${x} ${y}) scale(${k})`, teil("M-78-104H78L70-6C40 10-40 10-70-6Z", wand, { s: 14, h: 5, k: 6 / k, innen: strich("M-52-104L-48 2M-26-104L-24 6M26-104L24 6M52-104L48 2", 4, dunkler(wand, 0.35)) }) + (o.tuer === false ? "" : g("translate(0 6)", tuer(0, 0, 48, 74, "#8A5630"))) + [-74, -40, 40, 74].map((px) => glied(`M${px}-104L${px * 0.92} ${Math.abs(px) > 60 ? -2 : 4}`, p, 11, { k: 5.5 / k })).join("") + strich("M-76-36Q0-24 76-36", 9 / k) + strich("M-76-36Q0-24 76-36", 4, heller(p, 0.3))),
    dach: g(`translate(${x} ${y - 200 * k}) scale(${k})`, strohdach(110, 104, o.dach, o.bund)),
  };
}
/** Hausblock in Blech, Stein oder Gold mit erleuchteten Fenstern. */
function hochhaus(x: number, y: number, b: number, h: number, farbe: string, dach: string, o: { licht?: string; sp?: number; form?: "flach" | "spitz" | "kuppel" } = {}): string {
  const sp = o.sp ?? 2, licht = o.licht ?? "#FFE27A", rows = Math.max(1, Math.floor((h - 16) / 27)), fw = (b - 14) / sp;
  return teil(platte(x - b / 2, y - h, b, h, 5), farbe, { ...kalt, s: 11, h: 4, innen: Array.from({ length: rows * sp }, (_, i) => `<rect x="${(x - b / 2 + 7 + (i % sp) * fw + fw * 0.16).toFixed(1)}" y="${(y - h + 14 + Math.floor(i / sp) * 27).toFixed(1)}" width="${(fw * 0.68).toFixed(1)}" height="15" rx="3" fill="${(i * 7) % 5 === 3 ? dunkler(farbe, 0.4) : licht}"/>`).join("") })
    + (o.form === "spitz" ? teil(`M${x - b / 2 - 5} ${y - h}L${x} ${y - h - b * 0.8}L${x + b / 2 + 5} ${y - h}Z`, dach, { ...kalt, s: 8, h: 4 }) : o.form === "kuppel" ? teil(`M${x - b / 2 - 3} ${y - h}C${x - b / 2 - 3} ${y - h - b * 0.76} ${x + b / 2 + 3} ${y - h - b * 0.76} ${x + b / 2 + 3} ${y - h}Z`, dach, { ...kalt, s: 8, h: 4, innen: glanz(x + b * 0.2, y - h - b * 0.32, b * 0.09, b * 0.14, 24, 0.7) }) : teil(platte(x - b / 2 - 5, y - h - 9, b + 10, 16, 5), dach, { ...kalt, s: 5, h: 3 }));
}
const affenkopf = (k: number, hut = ""): string => g(`scale(${k})`, teil(kreis(-26, 2, 9), "#8D4D24", { s: 3, h: 2, k: 5 / k }) + teil(kreis(26, 2, 9), "#8D4D24", { s: 3, h: 2, k: 5 / k }) + teil(kreis(0, 0, 26), "#8D4D24", { s: 6, h: 3, k: 5.5 / k }) + `<ellipse cy="7" rx="19" ry="15" fill="#D08A45"/>` + hut);

export function affendorf(l: Stufen): Figur {
  const { A, B, C } = l, w = A >= 3 ? 1 : B >= 3 ? 2 : C >= 3 ? 3 : 0, st = [0, A, B, C][w];
  const teile: Teil[] = [], z: Teil[] = [], feu = feuer(262, 312);
  let karte = "translate(4 14) scale(.97)", muendung: Muendung[] | undefined, extra: (p: { t: number; alter: number; ziel: number; wach: number; takt: number }) => Record<string, Lage> = () => ({});
  const grund = (farbe = "#7FBF4A") => ({ id: "grund", svg: teil("M22 300C22 276 90 268 156 268C224 268 292 276 292 300C292 322 224 328 156 328C90 328 22 322 22 300Z", farbe, { s: 6, h: 3 }) });
  const deko = (o: { trommeln?: [number, number, number][]; radar?: [number, number, number]; radarFuss?: number; preis?: [number, number]; feuer?: boolean; reif?: boolean } = {}) => {
    if (A >= 2 && o.trommeln) z.push(...o.trommeln.map(([x, y, k], i) => ({ id: `trommel${i}`, um: [x, y] as [number, number], svg: trommel(x, y, k, i ? "#3D8BE0" : undefined) })));
    if (B >= 2 && o.radar) { const [x, y, k] = o.radar; z.push({ id: "radarfuss", svg: strich(`M${x} ${y}V${o.radarFuss ?? y + 40}`, 14) + strich(`M${x} ${y}V${o.radarFuss ?? y + 40}`, 6, STAHL) }, { id: "radar", um: [x, y], svg: g(`translate(${x} ${y})`, schuessel(k)) }); }
    if (C >= 1 && o.preis) z.push({ id: "preis", um: [o.preis[0], o.preis[1] - 50], svg: g(`translate(${o.preis[0]} ${o.preis[1]}) scale(.74)`, schild()) + (C >= 2 ? g(`translate(${o.preis[0] - 26} ${o.preis[1] + 8}) rotate(18) scale(.6)`, schild("#FFB81E")) : "") });
  };
  if (!w) {
    const h = huette(150, 300, 1.02, { bund: B >= 1 ? "#E85A9A" : undefined, dach: A >= 1 ? "#E9B24A" : undefined });
    teile.push(grund(), { id: "wand", svg: h.wand }, { id: "dach", um: [150, 190], svg: h.dach });
    if (A >= 1) teile.splice(1, 0, { id: "wimpelmast", svg: mast(232, 280, 200) }, { id: "wimpel", um: [230, 86], svg: g("translate(230 86) scale(-1 1)", tuch(0, 0, "#E2413F", 0.8)) });
    deko({ trommeln: [[52, 318, 0.92], [92, 326, 0.78]], radar: [244, 176, 0.86], radarFuss: 290, preis: [70, 238] });
    if (B >= 1) z.push({ id: "herz", um: [206, 236], svg: g("translate(214 240) scale(.62)", teil("M0 34C-34 10-42-10-30-26C-18-38-4-30 0-18C4-30 18-38 30-26C42-10 34 10 0 34Z", "#FF7AA8", { s: 7, h: 4, k: 9 }) + strich("M4-22L-8-2L8 6L-4 28", 7, "#fff")) });
    z.push({ id: "feuer", svg: feu.steine }, { id: "flamme", um: [262, 304], svg: feu.flamme });
  } else if (w === 1) {
    // Pfahlhaus; mit Stufe 4 Schule mit Doktorhut, mit Stufe 5 goldene Festung mit Ballista
    const f = st >= 5 ? "#F0B93A" : st >= 4 ? "#7A4FB0" : "#C98A45", dachf = st >= 5 ? "#C2302C" : st >= 4 ? "#4A2B7E" : "#D99A4E", rahmen = st >= 5 ? "#7A1E1A" : st >= 4 ? "#FFC531" : "#E2302B";
    if (st >= 5) teile.push({ id: "schein", um: [156, 180], svg: schein(156, 180, 160, "#FFD75A", 0.35) });
    teile.push(grund(), { id: "pfaehle", svg: [76, 118, 196, 236].map((x) => glied(`M${x} 262V312`, st >= 5 ? "#C98A1E" : "#8A5630", 15)).join("") + strich("M76 304L118 266M196 266L236 304", 9) + strich("M76 304L118 266M196 266L236 304", 4, "#B5773A") },
      { id: "wand", svg: bretter(64, 160, 184, 108, f, { quer: true, n: 5 }) + tuer(156, 268, 50, 72, rahmen) + fenster(94, 214, 26, 30) + fenster(218, 214, 26, 30) + teil(platte(52, 258, 208, 16, 4), heller(f, 0.2), { s: 4, h: 3 }) + strich("M136 270L126 318M176 270L186 318", 13) + strich("M136 270L126 318M176 270L186 318", 6, "#DFA45C") + strich("M132 284H180M129 302H183", 11) + strich("M133 284H179M130 302H182", 5, "#DFA45C") });
    if (st < 5) teile.push({ id: "mast", svg: mast(208, 130, 96) }, { id: "fahne", um: [206, 40], svg: tuch(206, 38, st >= 4 ? "#7A4FB0" : "#E2302B", 0.86, st >= 4 ? `<circle cx="-28" cy="16" r="9" fill="#FFC531"/>` : "") });
    teile.push({ id: "dach", um: [156, 160], svg: teil("M40 172L118 82H194L272 172L258 182H54Z", dachf, { s: 13, h: 6, innen: strich("M98 104L72 180M134 84L122 180M178 84L190 180M214 104L240 180M66 142H246M92 112H220", 4, dunkler(dachf, 0.42)) }) + teil(platte(108, 74, 96, 15, 5), heller(dachf, 0.18), { s: 4, h: 3 }) });
    if (st === 4) z.push({ id: "hut", um: [150, 84], svg: g("translate(150 62)", teil("M-34-2V20Q0 38 34 20V-2Z", "#2B2F45", { ...kalt, s: 7, h: 4 }) + teil("M0-34L66-8L0 16L-66-8Z", "#3A4060", { ...kalt, s: 7, h: 5 }) + strich("M0-8L46 2V28", 7) + strich("M0-8L46 2V28", 3, GOLD) + teil("M40 26H52L56 48H36Z", GOLD, { s: 3, h: 3, k: 5 })) }, { id: "rolle", svg: g("translate(240 304) rotate(-14)", teil(platte(-34, -11, 68, 22, 9), "#FFF4DA", { s: 5, h: 3 }) + teil(kreis(0, 2, 12), "#E2413F", { s: 4, h: 3, k: 5 }) + strich("M-4 12L-10 28M4 12L10 28", 7, "#E2413F")) });
    if (st === 3) z.push({ id: "pfeil", svg: g("translate(242 112) rotate(148) scale(.7)", teil("M-22-5L-44-20C-50-10-46-2-38 0C-46 2-50 10-44 20L-22 5Z", "#FFB81E", { s: 3, h: 3, k: 7 }) + teil("M-30 0C-26-13-6-17 16-10L26 0L16 10C-6 17-26 13-30 0Z", "#4B4F5C", { ...kalt, s: 5, h: 3, k: 7 })) });
    if (st >= 5) {
      z.push({ id: "turmkrone", svg: teil("M96 82V56H116V66H136V56H176V66H196V56H216V82Z", "#FFC531", { s: 8, h: 4 }) }, { id: "ballista", um: [156, 44], svg: g("translate(156 44)", ballista()) }, { id: "bolzen", an: "ballista", um: [156, 44], svg: g("translate(156 44)", bolzen()) }, { id: "fahnen", svg: "" });
      muendung = [{ an: "ballista", x: 250, y: 44, blitz: "staub", k: 0.9 }];
      extra = (p) => { const links = Math.abs(p.ziel) > 90, r = p.wach > 0.02 ? p.ziel : links ? -172 : -8, s = stoss(p.alter, 0.2), a = (r * Math.PI) / 180; return { ballista: { r, sy: links ? -1 : 1, x: -Math.cos(a) * s * 14, y: -Math.sin(a) * s * 14 }, bolzen: { x: p.alter < 0.1 ? 50 : -16 * weich((p.alter - 0.2) / Math.max(0.2, p.takt * 0.5)), a: p.alter < 0.25 ? 0 : 1 } }; };
      karte = "translate(4 40) scale(.88)";
    }
    deko({ trommeln: st >= 5 ? [[46, 322, 0.84], [270, 322, 0.84]] : [[48, 316, 0.95], [88, 326, 0.8]], radar: [84, 120, 0.7], radarFuss: 150, preis: [62, 232] });
  } else if (w === 2) {
    const tarn = st === 4, f = st >= 5 ? "#5B6B8C" : tarn ? "#6E8B3D" : "#2F3D63", hell = heller(f, 0.2);
    if (st >= 5) teile.push({ id: "schein", um: [156, 190], svg: schein(156, 190, 160, "#FF9A3C", 0.32) });
    teile.push(grund());
    if (st === 3) {
      teile.push({ id: "wand", svg: teil(platte(54, 164, 200, 150, 8), f, { ...kalt, s: 14, h: 5, innen: strich("M54 296H254", 12, dunkler(f, 0.4)) }) + tuer(154, 314, 48, 72, STAHL) + [88, 220].map((x) => teil(platte(x - 18, 214, 36, 24, 5), "#7CFF6B", { ...kalt, s: 0, h: 0, k: 5.5, innen: strich(`M${x - 20} 222H${x + 20}M${x - 20} 230H${x + 20}`, 2.5, "#2E7D2A") })).join("") + teil(platte(40, 150, 228, 26, 7), hell, { ...kalt, s: 6, h: 4 }) },
        { id: "antenne", um: [226, 150], svg: strich("M226 150V72M212 96H240M216 82H236", 10, KONTUR_KALT) + strich("M226 150V72M212 96H240M216 82H236", 4, STAHL) }, { id: "licht", svg: teil(kreis(226, 66, 9), "#FF3A3A", { ...kalt, s: 2, h: 2, k: 5 }) },
        { id: "radarfuss", svg: strich("M94 150V118", 14, KONTUR_KALT) + strich("M94 150V118", 6, STAHL) }, { id: "radar", um: [94, 114], svg: g("translate(94 114)", schuessel(1.15)) },
        { id: "agent", um: [160, 150], svg: g("translate(160 122)", teil("M-26 30Q-24 12 0 12Q24 12 26 30Z", "#1E222C", { ...kalt, s: 4, h: 0 }) + affenkopf(1, `<path d="M-24-6H-3L-6 8Q-14 12-21 7ZM24-6H3L6 8Q14 12 21 7Z" fill="#12151C"/><path d="M-26-7H26" stroke="#12151C" stroke-width="5"/>`)) });
    } else {
      const fleck = tarn ? `<path d="M50 190q26-20 48 0q-6 26-34 22ZM150 176q34-14 54 6q-14 24-44 16ZM86 246q26-16 44 2q-14 22-38 14ZM196 238q30-12 44 6q-12 22-38 14Z" fill="#4C6A2A"/><path d="M110 200q20-10 30 4q-10 14-26 10ZM216 200q18-8 28 4q-8 14-24 10Z" fill="#A9B65A"/>` : "";
      const zinnen = `M${st >= 5 ? 36 : 44} 314V174H${st >= 5 ? 62 : 70}V188H98V174H128V188H184V174H214V188H242V174H${st >= 5 ? 276 : 268}V314Z`;
      teile.push({ id: "wand", svg: teil(zinnen, f, { ...kalt, s: 14, h: 5, innen: fleck + (st >= 5 ? [[70, 212], [214, 216], [60, 262], [228, 268], [96, 238]].map(([x, y]) => `<rect x="${x}" y="${y}" width="28" height="13" rx="4" fill="${dunkler(f, 0.16)}"/>`).join("") : "") }) + tuer(156, 314, 54, 78, st >= 5 ? "#E8702A" : "#3A4A1E") + (tarn ? [88, 224].map((x) => teil(platte(x - 20, 222, 40, 16, 5), "#1E222C", { ...kalt, s: 0, h: 0, k: 5.5 })).join("") : "") },
        { id: "sack", svg: tarn ? [[34, 316], [62, 320], [48, 302], [250, 320], [278, 316], [264, 302]].map(([x, y]) => teil(kreis(x, y, 18, 11), "#D9B56E", { s: 5, h: 3, k: 5.5 })).join("") : "" });
      const kanone = (id: string, x: number, sp: number) => ({ id, um: [x, 158] as [number, number], svg: teil(kreis(x, 164, 24, 22), DUNKEL, { ...kalt, s: 7, h: 4 }) + g(`translate(${x} 158) scale(${sp} 1) rotate(-14)`, teil("M-8-13H50V13H-8C-18 8-18-8-8-13Z", st >= 5 ? "#E8702A" : "#59627F", { ...kalt, s: 6, h: 4 }) + teil(platte(44, -17, 14, 34, 4), STAHL, { ...kalt, s: 4, h: 3 })) });
      teile.push(kanone("kanoneL", 74, -1), kanone("kanoneR", 238, 1));
      // Fäuste: Zeichen „Zu den Waffen“ auf dem Turm in der Mitte
      teile.push({ id: "turm", svg: teil(st >= 5 ? "M112 188V96H200V188Z" : "M116 188V118H196V188Z", hell, { ...kalt, s: 10, h: 4, innen: tarn ? `<path d="M112 140q26-14 40 4q-12 18-34 12ZM164 164q20-10 40 2v20h-30Z" fill="#4C6A2A"/>` : "" }) + teil(st >= 5 ? "M96 96L156 48L216 96Z" : platte(106, 106, 100, 16, 5), st >= 5 ? "#E8702A" : "#3A4A1E", { ...kalt, s: 7, h: 4 }) + g(`translate(156 ${st >= 5 ? 138 : 152})`, teil("M0-34L32-22V8C28 26 14 34 0 40C-14 34-28 26-32 8V-22Z", "#C2302C", { s: 7, h: 4 }) + teil("M-15-8C-15-18-4-20 0-16C6-20 16-17 15-8V4C14 12 9 14 9 22H-8C-8 14-14 12-15 4Z", GOLD, { s: 5, h: 3, k: 5, innen: strich("M-5-14V-2M4-14V-2", 3, "#A8620E") })) });
      if (st >= 5) teile.push({ id: "mast", svg: mast(156, 50, 48) }, { id: "fahne", um: [154, 6], svg: tuch(154, 6, "#E2302B", 0.8, `<circle cx="-28" cy="16" r="9" fill="#FFC531"/>`) }, { id: "horn", svg: "" });
      else teile.push({ id: "horn", um: [156, 104], svg: g("translate(156 90) rotate(-20)", teil("M-34-7H8L44-26V26L8 7H-34Z", "#FF9A2E", { s: 6, h: 4 }) + teil(platte(-42, -10, 12, 20, 4), STAHL, { ...kalt, s: 3, h: 2, k: 5 })) });
      if (st >= 5) karte = "translate(6 26) scale(.92)";
    }
    deko({ trommeln: [[40, 322, 0.8], [274, 322, 0.8]], preis: [276, 262] });
    if (st === 3 && A < 1 && C < 1) z.push({ id: "akten", svg: kiste(262, 306, 0.56, { voll: false }) });
  } else {
    if (st >= 5) teile.push({ id: "schein", um: [156, 170], svg: schein(156, 170, 165, "#FFB52E", 0.42) });
    teile.push(grund(st >= 4 ? "#8FA0B8" : "#D9B56E"));
    if (st === 3) {
      const a = huette(84, 288, 0.6, { tuer: true, wand: "#E9C48A" }), b = huette(232, 290, 0.6, { tuer: true, wand: "#E9C48A" }), m = huette(156, 312, 0.92, { wand: "#F2D29A", dach: "#F0A92E", bund: "#E2413F", pfosten: "#E2413F" });
      teile.push({ id: "sonne", um: [156, 74], svg: schein(156, 74, 62, "#FFC531", 0.5) + Array.from({ length: 10 }, (_, i) => g(`translate(156 74) rotate(${i * 36})`, teil("M-9-40L0-58L9-40Z", "#FF9A1E", { s: 3, h: 2, k: 5 }))).join("") + teil(kreis(156, 74, 34), "#FFC531", { s: 8, h: 5 }) }, { id: "huetten", svg: a.wand + b.wand }, { id: "daecher", um: [156, 230], svg: a.dach + b.dach }, { id: "wand", svg: m.wand }, { id: "dach", um: [156, 210], svg: m.dach }, { id: "geld", svg: muenze(38, 312, 14) + muenze(62, 320, 12) + muenze(270, 316, 15) });
    } else if (st === 4) {
      teile.push({ id: "stadtH", svg: hochhaus(70, 284, 52, 150, "#5F7FB8", "#33487A") + hochhaus(244, 284, 54, 168, "#4FA3A8", "#2A6A74", { form: "spitz" }) + hochhaus(204, 290, 42, 110, "#E9A65A", "#B5673A") }, { id: "stadt", svg: hochhaus(150, 306, 84, 214, "#3D63B8", "#24407E", { sp: 3 }) + hochhaus(96, 314, 50, 98, "#D9714A", "#9A3E2A", { form: "kuppel" }) + hochhaus(214, 316, 52, 74, "#6CBF6A", "#3A7E3E") },
        { id: "reklame", um: [150, 74], svg: g("translate(150 62)", teil(kreis(0, 0, 32), "#FFC531", { s: 7, h: 4 }) + affenkopf(0.78, `<circle cx="-8" cy="0" r="3.5" fill="#2C1407"/><circle cx="8" cy="0" r="3.500" fill="#2C1407"/>` + strich("M-7 12Q0 18 8 12", 4))) }, { id: "vorplatz", svg: g("translate(262 318)", "") + muenze(40, 316, 13) });
      karte = "translate(6 18) scale(.95)";
    } else {
      const go = "#FFC531", or = "#E07A1E";
      teile.push({ id: "stadtH", svg: hochhaus(52, 288, 46, 150, "#F2A83A", or, { form: "spitz", licht: "#FFF6C8" }) + hochhaus(262, 288, 46, 162, "#F2A83A", or, { form: "spitz", licht: "#FFF6C8" }) + hochhaus(98, 296, 48, 196, go, or, { form: "kuppel", licht: "#FFF6C8" }) + hochhaus(216, 296, 48, 186, go, or, { form: "kuppel", licht: "#FFF6C8" }) }, { id: "stadt", svg: hochhaus(157, 310, 80, 214, "#FFD75A", or, { sp: 3, licht: "#FFFBE0" }) },
        ...palme("p", 157, 94, 34, 0.5, { bananen: 0, blatt: "#7ED13C" }), { id: "haupt", svg: g("translate(157 206)", teil(kreis(0, 0, 34), "#C2302C", { s: 8, h: 5 }) + affenkopf(0.86, `<path d="M-24-20L-28-46L-12-34L0-52L12-34L28-46L24-20Z" fill="#FFC531" stroke="#2C1407" stroke-width="6"/><circle cx="-8" cy="2" r="3.500" fill="#2C1407"/><circle cx="8" cy="2" r="3.500" fill="#2C1407"/>` + strich("M-7 14Q0 20 8 14", 4))) }, { id: "vorplatz", svg: kiste(56, 318, 0.62) + kiste(260, 318, 0.62) + sack(104, 328, 0.56) + sack(212, 328, 0.56) + muenze(150, 320, 14) + muenze(176, 322, 12) });
      karte = "translate(4 22) scale(.93)";
    }
    deko({ trommeln: [[44, 322, 0.76], [272, 322, 0.76]], radar: st === 3 ? undefined : [70, 118, 0.6], radarFuss: 140 });
  }
  void erde; void HOLZ; void mauer;
  return { teile: [...teile, ...z], karte, muendung, bewegung: (p) => {
    const k = p.ruhig ? 0 : 1, s = p.t, tr = (i: number) => { const q = (s * 1.7 + i * 0.5) % 1; return A >= 2 && k ? Math.max(0, 1 - q * 5) : 0; }, puls = p.aktiv ? Math.sin(s * 14) * 0.03 : 0;
    return { dach: { sy: 1 + Math.sin(s * 1.7) * 0.012 * k + puls, r: Math.sin(s * 1.1) * 0.6 * k }, daecher: { sy: 1 + Math.sin(s * 1.7 + 1) * 0.014 * k }, flamme: { sy: 1 + Math.sin(s * 9) * 0.1 * k, sx: 1 + Math.sin(s * 13) * 0.06 * k, r: Math.sin(s * 7) * 3 * k },
      fahne: { sx: 1 + Math.sin(s * 5) * 0.09 * k, r: Math.sin(s * 4) * 4 * k }, wimpel: { sx: 1 + Math.sin(s * 5) * 0.09 * k, r: Math.sin(s * 4) * 4 * k }, trommel0: { sy: 1 - tr(0) * 0.1, sx: 1 + tr(0) * 0.05 }, trommel1: { sy: 1 - tr(1) * 0.1, sx: 1 + tr(1) * 0.05 },
      radar: { r: Math.sin(s * 0.9) * 26 * k }, preis: { r: Math.sin(s * 1.6) * 8 * k }, herz: { sx: 1 + Math.sin(s * 4) * 0.05 * k, sy: 1 + Math.sin(s * 4) * 0.05 * k }, licht: { a: k && Math.sin(s * 5) < 0 ? 0.35 : 1 }, agent: { r: Math.sin(s * 0.8) * 5 * k }, sonne: { r: s * 14 * k }, reklame: { sx: 1 + Math.sin(s * 1.2) * 0.05 * k, r: Math.sin(s * 1.2) * 3 * k }, hut: { y: Math.sin(s * 1.6) * 2 * k },
      horn: { sx: 1 + (p.aktiv ? 0.12 + Math.sin(s * 22) * 0.08 : 0), sy: 1 + (p.aktiv ? 0.12 + Math.sin(s * 22) * 0.08 : 0) }, kanoneL: { r: Math.sin(s * 0.7) * 3 * k, x: p.aktiv ? Math.abs(Math.sin(s * 9)) * 5 : 0 }, kanoneR: { r: Math.sin(s * 0.7 + 1) * 3 * k, x: p.aktiv ? -Math.abs(Math.sin(s * 9 + 1)) * 5 : 0 },
      schein: { a: 0.8 + Math.sin(s * 2.4) * 0.2 * k }, phinten: { r: Math.sin(s * 1.5) * 3 * k }, pkrone: { r: Math.sin(s * 1.5 + 0.5) * 2.5 * k }, ...extra(p) };
  } };
}
export { bolzen as ballistabolzen };
