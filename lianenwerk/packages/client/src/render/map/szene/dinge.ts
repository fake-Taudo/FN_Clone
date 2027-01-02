// Räumbare Dinge der grünen und trockenen Karten: Wurzeln, Muschelfelsen, Boote, Säulen, Kakteen, Eis, Felsen.
import { kringel, lutscher, schokostueck } from "./bonbon";
import { ammonit, basaltblock } from "./quellen";
import type { Ctx } from "../../art";
import { K, bretter, fuell, kasten, kreis, lampe, linie, niete, quader, rost, senk, walze, zahnrad, zylinder } from "./bau";
import { holzkiste } from "./hindernisse";
import { schrotthaufen } from "./schrott";
import { KRISTALL, kristalle, zacke } from "./hoehle";
import { hausInDerKrone } from "./krone";
import { TUCH, lampion, stand } from "./nachtmarkt";
import { schuessel } from "./orbit";
import { laubhaufen } from "./schleifen";
import { parkbank, pflanzkuebel } from "./winterpark";
import { hoftanne } from "./tannenhof";
import { reifenstapel, schrottkiste } from "./autohof";
import { sandburg, sonnenliege, strandball, strandtisch } from "./strandbad";
import { bootswrack, schatztruhe, tempelstein } from "./lotus";
import { eisblock } from "./eislauf";
import { kuerbis } from "./kuerbis";
import { farbeimer, farbwuerfel } from "./kubismus";
import { moosfels, riesenpilz, waldfarn } from "./hohlstamm";
import { ballnetz, huerde, huetchen } from "./laufbahn";
import { saeulenkaktus, saguaro } from "./strassenende";
import { schneekanone, skistaender } from "./sesselbahn";
import { saftpumpe, saftfass, orangenkiste } from "./saftfabrik";
import { goldader, goldlore, laternenkiste } from "./goldlager";
import { steinbank, blumenkuebel, buchskugel } from "./heckengarten";
import { gewaechs, type Rinde, type Rohr } from "./holz";
import { blattrose, graesBueschel, stein, GRUEN2 } from "./laub";
import { eiskristalle, haube, schneehaufen } from "./gipfel";
import { muschel, seestern } from "./lagune";
import { waechter } from "./tempel";
import { PALMGRUEN, wedel } from "./tropen";
import { kaktus } from "./western";
import { alpha, bodenSchatten, halm, klecks, oval, rrundeck, rund, schein, shade, weich, zug, type Pkt } from "./malkasten";

const MESSING = "#D9A441", KUPFER = "#C8703C";
type Gras = [string, string, string];
const DG: Gras = ["#1F8A3A", "#46AE3E", "#8FDC55"], MG: Gras = ["#4C8A2C", "#86B53C", "#D2DE6A"], TG: Gras = ["#A07A24", "#CFA63A", "#F0D56C"];

/** Bogenwurzeln, die sich um eine Mitte schlingen. */
export function wurzeln(c: Ctx, x: number, y: number, r: number, rnd: () => number, f: Rinde, gras: Gras, n = 7): void {
  bodenSchatten(c, x + r * 0.2, y + r * 0.34, r * 1.6, r * 1.05, 0.5);
  c.save(); c.translate(x, y); const R: Rohr[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + rnd() * 0.5, b = a + 1.5 + rnd() * 1.2, h = r * (0.5 + rnd() * 0.7), X = (q: number) => Math.cos(q) * r * 0.98, Y = (q: number) => Math.sin(q) * r * 0.6 + r * 0.2; R.push({ p: [X(a), Y(a), X(a) * 0.6, Y(a) - h, X(b) * 0.5, Y(b) - h, X(b), Y(b)], b: r * (0.24 + rnd() * 0.1), spitz: r * 0.12 }); }
  R.sort((p, q) => p.p[1] + p.p[7] - q.p[1] - q.p[7]); gewaechs(c, R, null, f, -r, r, rnd, true, 2.4, 3); c.restore();
  for (const [dx, dy, s] of [[-0.5, -0.24, 0.34], [0.42, -0.4, 0.3], [0.1, 0.24, 0.26]] as const) { rund(c, klecks(x + dx * r, y + dy * r, r * s, r * s * 0.5, rnd, 11, 0.5), 2); c.fillStyle = "#4FA437"; c.fill(); rund(c, klecks(x + dx * r - 1, y + dy * r - 2, r * s * 0.8, r * s * 0.32, rnd, 10, 0.5), 2); c.fillStyle = "#94DB55"; c.fill(); }
  graesBueschel(c, x - r * 0.85, y + r * 0.86, r * 0.5, gras, rnd, 7); graesBueschel(c, x + r * 0.6, y + r * 0.95, r * 0.45, gras, rnd, 6);
}
const KNOTEN: Rinde = { grund: "#8A6038", kontur: "#2C1808", licht: "#DDAE72", furche: "#4A2C12" }, FAHL: Rinde = { grund: "#A08662", kontur: "#352616", licht: "#EAD6AE", furche: "#5E4A30" };

function tonne(c: Ctx, x: number, y: number, r: number, f: string, band: string, wasser: boolean): void {
  bodenSchatten(c, x + r * 0.25, y + r * 0.6, r * 1.3, r * 0.7, 0.45);
  zylinder(c, x, y + r * 0.62, r * 0.68, r * 1.26, f, { ringe: [0.2, 0.52, 0.84], ring: band, r2: r * 0.68, oben: shade(f, 0.1) });
  kreis(c, x + r * 0.2, y - r * 0.62, r * 0.13, "#2A1A10"); if (wasser) { c.strokeStyle = alpha("#FFFFFF", 0.7); c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + r * 0.72, r * 0.9, r * 0.36, 0, 0.1, 3.04); c.stroke(); }
}

const ZUCKERGRAS: [string, string, string] = ["#0E6B3A", "#1E8E48", "#3FB25A"];

export function maleDing(c: Ctx, typ: string, x: number, y: number, r: number, rnd: () => number): boolean {
  switch (typ) {
    case "wurzelknoten": wurzeln(c, x, y, r, rnd, KNOTEN, DG, 8); return true;
    case "wurzelgeflecht": wurzeln(c, x, y, r * 0.95, rnd, FAHL, MG, 7); return true;
    case "fels": stein(c, x - r * 0.1, y, r * 0.9, "#84917E", rnd, "#6FBF3E"); stein(c, x + r * 0.74, y + r * 0.52, r * 0.36, "#7D8A78", rnd, "#6FBF3E"); graesBueschel(c, x - r * 0.85, y + r * 0.84, r * 0.55, DG, rnd, 8); return true;
    case "drehbonbon": kringel(c, x, y - r * 0.06, r * 0.94, ["#F2A02E", "#E8344E", "#B455D9", "#3FA9F5"][Math.floor(rnd() * 4)]); graesBueschel(c, x - r * 0.5, y + r * 1.02, r * 0.66, ZUCKERGRAS, rnd, 7); graesBueschel(c, x + r * 0.5, y + r * 1.0, r * 0.56, ZUCKERGRAS, rnd, 6); return true;
    case "lolli": lutscher(c, x - r * 0.2, y + r * 0.9, r * 0.8, ["#F0405E", "#4F7DF0", "#B455F0", "#FF9A2E"][Math.floor(rnd() * 4)], rnd() > 0.5 ? 0.2 : -0.2); graesBueschel(c, x - r * 0.5, y + r * 1.04, r * 0.7, ZUCKERGRAS, rnd, 8); graesBueschel(c, x + r * 0.2, y + r * 1.02, r * 0.6, ZUCKERGRAS, rnd, 7); return true;
    case "schokostueck": schokostueck(c, x, y, r * 0.86, (rnd() - 0.5) * 0.9); graesBueschel(c, x - r * 0.7, y + r * 0.98, r * 0.62, ZUCKERGRAS, rnd, 7); return true;
    case "ammonit": ammonit(c, x, y, r * 0.98, rnd() * 6.28); return true;
    case "basaltstein": basaltblock(c, x, y, r, rnd); return true;
    case "farnbusch": for (const [a, b, q] of [[-0.3, -0.1, 0.95], [0.42, 0.26, 0.7], [-0.1, 0.5, 0.6]] as const) { bodenSchatten(c, x + a * r + 3, y + b * r + 6, r * q, r * q * 0.6, 0.35, "#2A200E"); for (let i = 0; i < 9; i++) { const w = i * 0.698 + a * 3; wedel(c, x + a * r, y + b * r, w, r * q, r * 0.34, PALMGRUEN, 0.35 + (Math.sin(w) + 1) * 0.22); } } return true;
    case "stumpf": return false;
    case "sonnenliege": sonnenliege(c, x, y, r * 0.9); return true;
    case "strandtisch": strandtisch(c, x, y, r * 0.9); return true;
    case "sandburg": sandburg(c, x, y, r * 0.9, rnd); return true;
    case "strandball": strandball(c, x, y, r * 0.9); return true;
    case "findling": stein(c, x - r * 0.14, y, r * 0.94, "#A8ACA4", rnd); stein(c, x + r * 0.76, y + r * 0.5, r * 0.34, "#9CA098", rnd); graesBueschel(c, x - r * 0.9, y + r * 0.84, r * 0.5, MG, rnd, 7); return true;
    case "bootswrack": bootswrack(c, x, y, r); return true;
    case "schatztruhe": schatztruhe(c, x, y, r * 0.94); return true;
    case "tempelstein": tempelstein(c, x, y, r, rnd); return true;
    case "schneewehe": schneehaufen(c, x, y, r * 0.98, rnd); return true;
    case "eisscholle": eisblock(c, x, y, r); return true;
    case "parkbank": parkbank(c, x, y, r); return true;
    case "pflanzkuebel": pflanzkuebel(c, x, y, r); return true;
    case "schrottkiste": schrottkiste(c, x, y, r, rnd); return true;
    case "reifenstapel": reifenstapel(c, x, y, r, rnd); return true;
    case "tanneblau": case "tannelila": case "tannegruen": case "tanneorange": case "tannenpaar": hoftanne(c, typ, x, y, r); return true;
    case "laubhaufen": laubhaufen(c, x, y, r, rnd); return true;
    case "leuchtkuerbis": schein(c, x, y, r * 2.3, "#FFA62E", 0.4); bodenSchatten(c, x + r * 0.2, y + r * 0.5, r * 1.5, r * 0.7, 0.5, "#0E060C"); kuerbis(c, x, y, r * 0.96, rnd, true); return true;
    case "moosfels": moosfels(c, x, y, r, rnd); return true;
    case "riesenpilz": riesenpilz(c, x, y, r, rnd); return true;
    case "waldfarn": waldfarn(c, x, y, r); return true;
    case "saguaro": saguaro(c, x, y, r, rnd); return true;
    case "saeulenkaktus": saeulenkaktus(c, x, y, r, rnd); return true;
    case "schneekanone": schneekanone(c, x, y, r, rnd); return true;
    case "skistaender": skistaender(c, x, y, r, rnd); return true;
    case "saftpumpe": saftpumpe(c, x, y, r, rnd); return true;
    case "saftfass": saftfass(c, x, y, r, rnd); return true;
    case "orangenkiste": orangenkiste(c, x, y, r, rnd); return true;
    case "goldader": goldader(c, x, y, r, rnd); return true;
    case "goldlore": goldlore(c, x, y, r, rnd); return true;
    case "laternenkiste": laternenkiste(c, x, y, r, rnd); return true;
    case "steinbank": steinbank(c, x, y, r, rnd); return true;
    case "blumenkuebel": blumenkuebel(c, x, y, r, rnd); return true;
    case "buchskugel": buchskugel(c, x, y, r, rnd); return true;
    case "huerde": huerde(c, x, y, r); return true;
    case "ballnetz": ballnetz(c, x, y, r, rnd); return true;
    case "huetchen": huetchen(c, x, y, r); return true;
    case "farbwuerfel": farbwuerfel(c, x, y, r * 0.98, [["#FFE84A", "#FA7A1E", "#D8401A"], ["#8FD0FF", "#3F8FE8", "#1E5AB8"], ["#FF9AC8", "#E0508A", "#9E2E64"]][Math.floor(rnd() * 3)] as [string, string, string]); return true;
    case "farbeimer": farbeimer(c, x, y, r, ["#3FA0FF", "#F0508A", "#FFD21E", "#7A3FD0"][Math.floor(rnd() * 4)], rnd); return true;
    case "muschelfels": stein(c, x - r * 0.1, y, r * 0.9, "#C9B493", rnd); stein(c, x + r * 0.72, y + r * 0.48, r * 0.38, "#BBA583", rnd); for (const [a, b, s] of [[-0.4, -0.3, 0.26], [0.18, -0.5, 0.2], [0.3, 0.06, 0.24], [-0.62, 0.3, 0.2]] as const) muschel(c, x + a * r, y + b * r, r * s, rnd); seestern(c, x - r * 0.02, y - r * 0.02, r * 0.24, "#FF7A5A", rnd); return true;
    case "algenklumpen": {
      bodenSchatten(c, x + r * 0.2, y + r * 0.4, r * 1.4, r * 0.85, 0.42); c.save(); blattrose(c, x, y, r * 1.02, { tief: "#0B4A3A", dunkel: "#14705A", mittel: "#1F9A72", hell: "#46C48A", licht: "#A8F0A8" }, rnd, false, -0.05); c.restore();
      for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, d = rnd() * r * 0.6, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * 0.8, q = r * (0.07 + rnd() * 0.07); kreis(c, X, Y, q, "#C8E05A", 1.3, "#2F5A1A"); kreis(c, X - q * 0.3, Y - q * 0.35, q * 0.3, "#FFFFFF"); } return true;
    }
    case "tonne": tonne(c, x, y, r, "#E0563E", "#F4D9A8", false); return true;
    case "boot": {
      bodenSchatten(c, x + r * 0.2, y + r * 0.45, r * 1.6, r * 0.9, 0.48); c.save(); c.translate(x, y); c.rotate(-0.32 + rnd() * 0.2); c.scale(r / 42, r / 42); const f = "#C8553D";
      const u: Pkt[] = [[-56, -10], [-30, -24], [26, -25], [60, -14], [62, -6], [36, 22], [-28, 24], [-52, 8]]; rund(c, u.map(([a, b]) => [a, b + 6] as Pkt), 10); c.fillStyle = K; c.fill(); rund(c, u, 10); c.fillStyle = senk(c, -24, 24, f, 0.2, 0.36); c.fill(); c.strokeStyle = K; c.lineWidth = 2.8; c.stroke();
      const d: Pkt[] = [[-46, -9], [-26, -18], [24, -19], [50, -11], [28, 6], [-24, 7]]; rund(c, d, 8); c.fillStyle = "#6A4226"; c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke(); for (const q of [-22, 4, 28]) fuell(c, [[q - 5, -20], [q + 5, -20], [q + 6, 8], [q - 4, 8]], "#D9A468", 1.8); linie(c, [[-46, 11], [38, 13]], "#F6E3BE", 3.4); fuell(c, [[-18, 11], [-4, 9], [0, 19], [-14, 21]], "#2A1810", 1.6);
      linie(c, [[-34, -30], [44, 14]], K, 7); linie(c, [[-34, -30], [44, 14]], "#E2B77A", 4); oval(c, 50, 17, 11, 5, 0.5); c.fillStyle = "#E2B77A"; c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke(); c.restore(); graesBueschel(c, x - r, y + r * 0.8, r * 0.5, MG, rnd, 7); graesBueschel(c, x + r * 0.7, y + r * 0.9, r * 0.45, MG, rnd, 6); return true;
    }
    case "netz": case "fischernetz": {
      bodenSchatten(c, x + r * 0.2, y + r * 0.4, r * 1.35, r * 0.85, 0.42); const P = klecks(x, y + r * 0.12, r * 1.02, r * 0.72, rnd, 12, 0.3); rund(c, P.map(([a, b]) => [a, b + 4] as Pkt), 8); c.fillStyle = K; c.fill(); rund(c, P, 8); c.fillStyle = typ === "netz" ? "#B99A62" : "#6E93A8"; c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke(); c.save(); rund(c, P, 8); c.clip();
      for (const [f, d] of [["rgba(30,18,8,0.55)", 1.6], [typ === "netz" ? "#F2DDAE" : "#CDE6F0", 0]] as const) { c.strokeStyle = f; c.lineWidth = 1.7; c.beginPath(); for (let i = -7; i <= 7; i++) { c.moveTo(x + i * r * 0.2 + d, y - r); c.quadraticCurveTo(x + i * r * 0.27 + d, y, x + i * r * 0.17 + r * 0.5 + d, y + r); c.moveTo(x + i * r * 0.2 + d, y - r + d); c.quadraticCurveTo(x + i * r * 0.15 + d, y + d, x + i * r * 0.2 - r * 0.5 + d, y + r + d); } c.stroke(); } c.restore();
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, X = x + Math.cos(a) * r * 0.86, Y = y + r * 0.1 + Math.sin(a) * r * 0.6; kreis(c, X, Y + 2, r * 0.17, K); kreis(c, X, Y, r * 0.16, i % 2 ? "#FFF3DC" : "#E8553B", 1.6); kreis(c, X - r * 0.05, Y - r * 0.05, r * 0.045, "#FFFFFF"); } return true;
    }
    default: return maleTrocken(c, typ, x, y, r, rnd);
  }
}
/** Sand, Tempel, Schnee, Küste. */
function maleTrocken(c: Ctx, typ: string, x: number, y: number, r: number, rnd: () => number): boolean {
  switch (typ) {
    case "wrack": {
      bodenSchatten(c, x + r * 0.3, y + r * 0.5, r * 1.7, r * 0.7, 0.55, "#5A2A0A"); c.save(); c.translate(x, y); c.scale(r / 42, r / 42); c.rotate(-0.1);
      fuell(c, [[-50, 12], [-46, -8], [-26, -12], [-14, -32], [18, -32], [28, -12], [50, -8], [54, 14], [44, 22], [-44, 22]], senk(c, -32, 22, "#B4673C", 0.3, 0.36), 3); fuell(c, [[-20, -12], [-11, -27], [2, -27], [2, -12]], "#3A2A24", 2); fuell(c, [[7, -12], [7, -27], [16, -27], [23, -12]], "#6FA9B4", 2); linie(c, [[10, -14], [16, -24]], "rgba(255,255,255,0.7)", 2.4);
      linie(c, [[-46, 0], [50, 0]], "rgba(40,18,8,0.7)", 2); linie(c, [[-44, -6], [-24, -9]], "rgba(255,220,170,0.7)", 2.4); for (const [X, Y, q] of [[-28, 6, 9], [30, 10, 10], [6, 8, 7]] as const) { rund(c, klecks(X, Y, q, q * 0.6, rnd, 9, 0.6), 2); c.fillStyle = "#6E3216"; c.fill(); }
      kreis(c, 34, 19, 12, "#2E2826", 2.4); kreis(c, 34, 19, 5.6, "#9A8F86", 2); kreis(c, -32, 22, 11, "#2E2826", 2.4); kreis(c, -32, 22, 5, "#7A6E66", 2); kreis(c, 49, 3, 4.6, "#FFE9A8", 2); fuell(c, [[-48, -8], [-26, -13], [-40, -30], [-56, -24]], "#C8794A", 2.4);
      c.restore(); rund(c, klecks(x - r * 0.6, y + r * 0.66, r * 0.8, r * 0.24, rnd, 12, 0.2), 6); c.fillStyle = "#E0A04A"; c.fill(); rund(c, klecks(x + r * 0.5, y + r * 0.74, r * 0.7, r * 0.18, rnd, 12, 0.2), 6); c.fillStyle = "#EDB860"; c.fill(); return true;
    }
    case "sandstein": {
      bodenSchatten(c, x + r * 0.3, y + r * 0.5, r * 1.6, r * 0.8, 0.5, "#5A2A0A");
      for (const [dx, dy, s] of [[-0.12, 0, 1], [0.66, 0.42, 0.46]] as const) for (let i = 0; i < 3; i++) { const q = 1 - i * 0.2, R = r * s, X = x + dx * r + (rnd() - 0.5) * R * 0.14, Y = y + dy * r + R * 0.34 - i * R * 0.42, P = klecks(X, Y, R * q * 0.94, R * q * 0.54, rnd, 11, 0.2); rund(c, P.map(([a, b]) => [a, b + R * 0.3] as Pkt), 4); c.fillStyle = shade("#A2572A", i * 0.05 - 0.1); c.fill(); c.strokeStyle = "#4A220C"; c.lineWidth = 2.4; c.stroke(); rund(c, P, 4); const g = c.createLinearGradient(X - R, Y - R * 0.5, X + R, Y + R * 0.5); g.addColorStop(0, "#FFCB88"); g.addColorStop(0.5, "#E29A55"); g.addColorStop(1, "#B86C34"); c.fillStyle = g; c.fill(); c.strokeStyle = "rgba(107,52,18,0.8)"; c.lineWidth = 1.5; c.stroke(); c.save(); c.clip(); for (let k = 0; k < 5; k++) { const a = X + (rnd() - 0.5) * R * 1.6, b = Y + (rnd() - 0.5) * R * 0.7; linie(c, [[a, b], [a + R * 0.3, b - 2]], k % 2 ? "rgba(255,232,186,0.6)" : "rgba(122,62,22,0.5)", 1.6); } c.restore(); }
      graesBueschel(c, x - r * 0.8, y + r * 0.9, r * 0.5, TG, rnd, 7); return true;
    }
    case "kaktus": kaktus(c, x, y + r * 0.5, r * 1.9, rnd); stein(c, x + r * 0.7, y + r * 0.62, r * 0.24, "#C27E40", rnd); graesBueschel(c, x - r * 0.6, y + r * 0.66, r * 0.46, TG, rnd, 7); return true;
    case "steinkopf": waechter(c, x, y - r * 0.12, r * 0.92, rnd); graesBueschel(c, x - r * 0.8, y + r * 0.92, r * 0.42, DG, rnd, 7); graesBueschel(c, x + r * 0.74, y + r * 0.94, r * 0.4, DG, rnd, 7); return true;
    case "saeule": {
      const F = "#A9B4AC"; bodenSchatten(c, x + r * 0.2, y + r * 0.46, r * 1.6, r * 0.7, 0.5); c.save(); c.translate(x, y); c.rotate(-0.28);
      for (const [a, b, h] of [[-1.02, -0.3, 0.4], [-0.22, 0.42, 0.36], [0.52, 1.0, 0.34]] as const) { const x0 = a * r, x1 = b * r, H = h * r; c.beginPath(); c.moveTo(x0, -H); c.lineTo(x1, -H); c.ellipse(x1, 0, H * 0.36, H, 0, -1.57, 1.57); c.lineTo(x0, H); c.ellipse(x0, 0, H * 0.36, H, 0, 1.57, 4.71); c.closePath(); c.fillStyle = senk(c, -H, H, F, 0.28, 0.42); c.fill(); c.strokeStyle = K; c.lineWidth = 2.6; c.stroke(); for (let i = -2; i <= 2; i++) linie(c, [[x0, i * H * 0.36], [x1, i * H * 0.36]], "rgba(52,68,62,0.55)", 1.8); oval(c, x1, 0, H * 0.36, H); c.fillStyle = shade(F, 0.2); c.fill(); c.strokeStyle = K; c.lineWidth = 2.4; c.stroke(); oval(c, x1, 0, H * 0.18, H * 0.55); c.strokeStyle = "rgba(52,68,62,0.6)"; c.lineWidth = 1.6; c.stroke(); }
      c.restore(); for (const [a, b] of [[-0.6, -0.12], [0.1, -0.36], [0.7, -0.44]] as const) { rund(c, klecks(x + a * r, y + b * r, r * 0.26, r * 0.1, rnd, 10, 0.5), 2); c.fillStyle = "#5FAE3C"; c.fill(); } stein(c, x + r * 0.5, y + r * 0.56, r * 0.2, F, rnd); graesBueschel(c, x - r * 0.7, y + r * 0.8, r * 0.44, DG, rnd, 7); return true;
    }
    case "teleskop": {
      bodenSchatten(c, x + r * 0.2, y + r * 0.6, r * 1.4, r * 0.6, 0.45, "#2C5688"); for (const [a, b] of [[-0.6, 0.8], [0.6, 0.8], [0.04, 0.92]] as const) { linie(c, [[x, y - r * 0.1], [x + a * r, y + b * r]], K, 7); linie(c, [[x, y - r * 0.1], [x + a * r, y + b * r]], "#9A6A3E", 3.8); }
      c.save(); c.translate(x, y - r * 0.24); c.rotate(-0.6); const L = r * 0.95; kasten(c, -L, -r * 0.2, L * 1.2, r * 0.4, senk(c, -r * 0.2, r * 0.2, "#D9A94C", 0.36, 0.36), 2.6); kasten(c, L * 0.2, -r * 0.29, L * 0.8, r * 0.58, senk(c, -r * 0.29, r * 0.29, "#E9C063", 0.36, 0.36), 2.6); for (const q of [-0.7, -0.2, 0.28, 0.86]) kasten(c, q * L, -r * (q > 0.2 ? 0.32 : 0.23), r * 0.11, r * (q > 0.2 ? 0.64 : 0.46), senk(c, -r * 0.3, r * 0.3, "#8E5A2C", 0.3, 0.3), 1.8); oval(c, L, 0, r * 0.1, r * 0.28); c.fillStyle = "#8FE0FF"; c.fill(); c.strokeStyle = K; c.lineWidth = 2.2; c.stroke(); c.restore();
      haube(c, x - r * 0.3, y - r * 0.24, r * 0.36, rnd); schneehaufen(c, x - r * 0.5, y + r * 0.86, r * 0.34, rnd); schneehaufen(c, x + r * 0.62, y + r * 0.86, r * 0.3, rnd); return true;
    }
    case "eisblock": eiskristalle(c, x + r * 0.5, y + r * 0.5, r * 0.5, rnd, 4); eiskristalle(c, x - r * 0.16, y + r * 0.3, r * 0.92, rnd, 5); schneehaufen(c, x - r * 0.56, y + r * 0.74, r * 0.3, rnd); return true;
    case "schneehaufen": schneehaufen(c, x, y, r * 0.98, rnd); linie(c, [[x + r * 0.3, y - r * 0.2], [x + r * 0.62, y - r * 1.1]], K, 6); linie(c, [[x + r * 0.3, y - r * 0.2], [x + r * 0.62, y - r * 1.1]], "#B97B3F", 3.2); linie(c, [[x + r * 0.5, y - r * 1.12], [x + r * 0.78, y - r * 1.06]], K, 6); linie(c, [[x + r * 0.5, y - r * 1.12], [x + r * 0.78, y - r * 1.06]], "#E2452F", 3); return true;
    case "felsen": stein(c, x - r * 0.12, y, r * 0.92, "#8C95A0", rnd, "#86B24E"); stein(c, x + r * 0.7, y + r * 0.5, r * 0.4, "#7F8894", rnd, "#86B24E"); graesBueschel(c, x - r * 0.8, y + r * 0.86, r * 0.5, ["#4F8A3E", "#86B24E", "#CFDD84"], rnd, 8); return true;
    default: return maleTechnik(c, typ, x, y, r, rnd);
  }
}
/** Grauwerk: Rohre, Kessel, Zahnräder, Tresore, Schrott. */
function maleTechnik(c: Ctx, typ: string, x: number, y: number, r: number, rnd: () => number): boolean {
  switch (typ) {
    case "rohr": {
      bodenSchatten(c, x + r * 0.2, y + r * 0.6, r * 1.6, r * 0.6, 0.55); for (const [a, b, f] of [[-0.44, 0.34, "#C8703C"], [0.44, 0.38, "#97A3B4"], [0, -0.18, "#D9A441"]] as const) { const Y = y + b * r, R = r * 0.36, x0 = x - r * 0.98 + a * r * 0.3, x1 = x + r * 0.72 + a * r * 0.3; kasten(c, x0, Y - R, x1 - x0, R * 2, senk(c, Y - R, Y + R, f, 0.4, 0.46), 2.4); c.fillStyle = "rgba(255,255,255,0.4)"; c.fillRect(x0 + 3, Y - R * 0.62, x1 - x0 - 6, R * 0.22); kasten(c, x0 + r * 0.3, Y - R * 1.12, r * 0.16, R * 2.24, senk(c, Y - R, Y + R, shade(f, -0.12), 0.4, 0.4), 1.8); kreis(c, x1, Y, R * 0.62, shade(f, 0.24), 2.4, K, R * 1.04); kreis(c, x1, Y, R * 0.38, "#241C22", 1.8, K, R * 0.7); }
      return true;
    }
    case "stahlfass": case "oelfass": {
      const f = typ === "stahlfass" ? "#6F8FB0" : "#E8743C"; bodenSchatten(c, x + r * 0.25, y + r * 0.7, r * 1.3, r * 0.6, 0.55); zylinder(c, x, y + r * 0.62, r * 0.68, r * 1.24, f, { ringe: [0.06, 0.36, 0.66, 0.94], ring: shade(f, -0.16) }); kreis(c, x + r * 0.24, y - r * 0.6, r * 0.12, "#241C22", 1.4); const g = r * 0.3; fuell(c, [[x, y - g * 0.8], [x + g, y + g * 0.8], [x - g, y + g * 0.8]], "#F6CF3A", 2); linie(c, [[x, y - g * 0.1], [x, y + g * 0.34]], K, 2.6); kreis(c, x, y + g * 0.6, 1.5, K); rost(c, x - r * 0.4, y + r * 0.4, r * 0.18, r * 0.2, rnd); return true;
    }
    case "schlacke": {
      bodenSchatten(c, x + r * 0.2, y + r * 0.5, r * 1.6, r * 0.7, 0.6, "#0E0814"); schein(c, x, y + r * 0.1, r * 1.5, "#FF7A1E", 0.4); const O: [number, number, number][] = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 5 - j; i++) O.push([(i - (4 - j) / 2) * 0.44 + (rnd() - 0.5) * 0.12, 0.5 - j * 0.36, 0.32 + rnd() * 0.1]);
      for (const [a, b, s] of O) { const X = x + a * r, Y = y + b * r, R = s * r, P = klecks(X, Y, R, R * 0.84, rnd, 8, 0.24); rund(c, P, 3); const g = c.createLinearGradient(X, Y - R, X, Y + R); g.addColorStop(0, "#8C7A88"); g.addColorStop(0.6, "#4E3E4C"); g.addColorStop(1, "#FF7A1E"); c.fillStyle = g; c.fill(); c.strokeStyle = "#1A1020"; c.lineWidth = 2; c.stroke(); if (rnd() > 0.5) { linie(c, [[X - R * 0.4, Y], [X, Y + R * 0.26], [X + R * 0.4, Y - R * 0.1]], "#FF8A2E", 2.4); linie(c, [[X - R * 0.2, Y + R * 0.12], [X, Y + R * 0.26]], "#FFE36E", 1.4); } } return true;
    }
    case "zahnrad": bodenSchatten(c, x + r * 0.2, y + r * 0.4, r * 1.5, r * 1.1, 0.55); zahnrad(c, x, y, r * 1.02, 13, MESSING, { dick: r * 0.2 }); zahnrad(c, x + r * 0.72, y + r * 0.62, r * 0.46, 9, KUPFER, { dick: r * 0.12, dreh: 0.2 }); return true;
    case "kessel": {
      bodenSchatten(c, x + r * 0.2, y + r * 0.7, r * 1.5, r * 0.6, 0.55); for (const s of [-1, 1]) fuell(c, [[x + s * r * 0.7, y + r * 0.86], [x + s * r * 0.36, y + r * 0.86], [x + s * r * 0.42, y + r * 0.4], [x + s * r * 0.62, y + r * 0.4]], "#5A4438", 2.2); zylinder(c, x + r * 0.42, y - r * 0.6, r * 0.14, r * 0.5, KUPFER, { ringe: [0.9], ring: MESSING });
      const g = c.createRadialGradient(x - r * 0.34, y - r * 0.4, r * 0.08, x, y, r * 1.05); g.addColorStop(0, "#FFE0B8"); g.addColorStop(0.3, "#E89A5C"); g.addColorStop(0.75, KUPFER); g.addColorStop(1, "#6E3218"); kreis(c, x, y, r * 0.9, g, 2.8, K, r * 0.8); for (const q of [-0.3, 0.34]) { c.beginPath(); c.ellipse(x, y + q * r, r * 0.84, r * 0.16, 0, 0, 3.14); c.strokeStyle = K; c.lineWidth = r * 0.16; c.stroke(); c.strokeStyle = MESSING; c.lineWidth = r * 0.09; c.stroke(); } for (let i = 0; i < 7; i++) { const a = 0.3 + i * 0.42; niete(c, x + Math.cos(a) * r * 0.82, y + r * 0.34 + Math.sin(a) * r * 0.15, 1.8, "#FFE9B0"); }
      kreis(c, x, y + r * 0.06, r * 0.27, MESSING, 2.2); kreis(c, x, y + r * 0.06, r * 0.19, "#FFFBEF", 1.4); linie(c, [[x, y + r * 0.06], [x + r * 0.11, y - r * 0.04]], "#C8342B", 2.2); return true;
    }
    case "kiste": {
      const f = "#C08A50"; bodenSchatten(c, x + r * 0.2, y + r * 0.76, r * 1.4, r * 0.55, 0.5); quader(c, x, y + r * 0.8, r * 1.5, r * 1.12, r * 0.46, f, 2.6); for (let i = 1; i < 4; i++) linie(c, [[x - r * 0.75 + i * r * 0.375, y - r * 0.3], [x - r * 0.75 + i * r * 0.375, y + r * 0.78]], "rgba(70,38,14,0.55)", 1.8); linie(c, [[x - r * 0.62, y + r * 0.66], [x + r * 0.62, y - r * 0.2]], K, r * 0.24); linie(c, [[x - r * 0.62, y + r * 0.66], [x + r * 0.62, y - r * 0.2]], shade(f, 0.2), r * 0.16); for (const Y of [-0.3, 0.66]) kasten(c, x - r * 0.78, y + Y * r, r * 1.56, r * 0.16, senk(c, y + Y * r, y + (Y + 0.16) * r, "#8E9AAA", 0.3, 0.3), 1.8); for (const a of [-0.68, 0.68]) for (const b of [-0.22, 0.74]) niete(c, x + a * r, y + b * r, 1.8, "#E8EEF6"); return true;
    }
    case "schrottberg": schrotthaufen(c, x, y + r * 0.1, r * 0.96, Math.floor(rnd() * 5) + 7); return true;
    case "motorblock": {
      bodenSchatten(c, x + r * 0.2, y + r * 0.66, r * 1.5, r * 0.6, 0.55, "#2C1A10"); quader(c, x + r * 0.1, y + r * 0.72, r * 1.3, r * 0.9, r * 0.4, "#7E8C9C"); for (let i = 0; i < 4; i++) kasten(c, x - r * 0.42 + i * r * 0.3, y - r * 0.5, r * 0.18, r * 0.5, senk(c, y - r * 0.5, y, "#B06A42", 0.3, 0.3), 1.8); for (let i = 0; i < 4; i++) linie(c, [[x - r * 0.3, y + r * (0.06 + i * 0.15)], [x + r * 0.7, y + r * (0.06 + i * 0.15)]], "rgba(24,20,28,0.6)", 2.4); rost(c, x + r * 0.5, y + r * 0.5, r * 0.22, r * 0.14, rnd);
      const px = x - r * 0.62, py = y + r * 0.2; for (let i = 0; i < 3; i++) { const a = -0.6 + i * 2.094; c.save(); c.translate(px, py); c.rotate(a); fuell(c, [[r * 0.1, -r * 0.08], [r * 0.5, -r * 0.2], [r * 0.86, -r * 0.08], [r * 0.84, r * 0.1], [r * 0.46, r * 0.14], [r * 0.1, r * 0.08]], senk(c, -r * 0.2, r * 0.14, "#D8A24A", 0.3, 0.3), 2); c.restore(); } kreis(c, px, py, r * 0.19, "#C8553D", 2.2); return true;
    }
    case "reifen": {
      bodenSchatten(c, x + r * 0.2, y + r * 0.6, r * 1.6, r * 0.65, 0.5, "#2C1A10"); for (const [a, b, s] of [[-0.5, 0.42, 0.62], [0.5, 0.46, 0.6], [0, -0.16, 0.62]] as const) { const X = x + a * r, Y = y + b * r, R = s * r, P: Pkt[] = [[X - R, Y + R * 0.3], [X - R * 0.86, Y - R * 0.44], [X - R * 0.26, Y - R * 0.62], [X, Y - R * 0.9], [X + R * 0.3, Y - R * 0.62], [X + R * 0.88, Y - R * 0.4], [X + R, Y + R * 0.34], [X + R * 0.6, Y + R * 0.6], [X - R * 0.6, Y + R * 0.6]]; rund(c, P, R * 0.28); c.fillStyle = senk(c, Y - R, Y + R * 0.6, a ? "#C2A06A" : "#D2B27C", 0.24, 0.34); c.fill(); c.strokeStyle = K; c.lineWidth = 2.4; c.stroke(); linie(c, [[X - R * 0.28, Y - R * 0.56], [X + R * 0.28, Y - R * 0.56]], "#8A4A2A", 4); linie(c, [[X - R * 0.5, Y], [X - R * 0.2, Y + R * 0.2], [X - R * 0.4, Y + R * 0.4]], "rgba(90,60,26,0.55)", 1.8); linie(c, [[X + R * 0.3, Y - R * 0.2], [X + R * 0.5, Y + R * 0.2]], "rgba(90,60,26,0.55)", 1.8); } return true;
    }
    case "tresor": {
      bodenSchatten(c, x + r * 0.2, y + r * 0.8, r * 1.6, r * 0.6, 0.6); for (const s of [-1, 1]) kasten(c, x + s * r * 0.62 - r * 0.12, y + r * 0.78, r * 0.24, r * 0.16, "#2B3142", 2); quader(c, x, y + r * 0.82, r * 1.7, r * 1.42, r * 0.36, "#56657E", 3); kasten(c, x - r * 0.7, y - r * 0.46, r * 1.4, r * 1.14, senk(c, y - r * 0.46, y + r * 0.7, "#8C9CB4", 0.24, 0.24), 2.4); for (const a of [-0.76, 0.76]) for (const b of [-0.5, 0.72]) niete(c, x + a * r, y + b * r, 2.4, "#D6DEEA");
      kreis(c, x - r * 0.06, y + r * 0.12, r * 0.42, MESSING, 2.6); kreis(c, x - r * 0.06, y + r * 0.12, r * 0.29, "#56657E", 2); for (let i = 0; i < 4; i++) { const a = 0.785 + i * 1.571; linie(c, [[x - r * 0.06, y + r * 0.12], [x - r * 0.06 + Math.cos(a) * r * 0.36, y + r * 0.12 + Math.sin(a) * r * 0.36]], K, 6); linie(c, [[x - r * 0.06, y + r * 0.12], [x - r * 0.06 + Math.cos(a) * r * 0.36, y + r * 0.12 + Math.sin(a) * r * 0.36]], "#FFE9B0", 3); } kreis(c, x - r * 0.06, y + r * 0.12, r * 0.1, "#D8453A", 2); lampe(c, x + r * 0.52, y - r * 0.24, 3.8, "#FF4D4F", 4); return true;
    }
    case "maschinenblock": {
      bodenSchatten(c, x + r * 0.2, y + r * 0.74, r * 1.6, r * 0.6, 0.6); quader(c, x, y + r * 0.84, r * 1.76, r * 0.36, r * 0.16, "#4E5A70", 2.4); for (const [a, f] of [[-0.44, "#D8453A"], [0.44, "#5E9AA8"]] as const) { zylinder(c, x + a * r, y + r * 0.5, r * 0.37, r * 1.02, f, { ringe: [0.2, 0.8], ring: "#D6DEEA" }); kreis(c, x + a * r, y - r * 0.62, r * 0.13, MESSING, 2); } linie(c, [[x - r * 0.44, y - r * 0.7], [x, y - r * 0.86], [x + r * 0.44, y - r * 0.7]], K, 7); linie(c, [[x - r * 0.44, y - r * 0.7], [x, y - r * 0.86], [x + r * 0.44, y - r * 0.7]], "#D6DEEA", 3.6); kreis(c, x, y + r * 0.1, r * 0.17, "#FFFBEF", 2.2); linie(c, [[x, y + r * 0.1], [x + r * 0.08, y]], "#C8342B", 2); return true;
    }
    default: return maleBesonders(c, typ, x, y, r, rnd);
  }
}
/** Raumstation, Höhle, Nachtmarkt und Kronendach. */
function maleBesonders(c: Ctx, typ: string, x: number, y: number, r: number, rnd: () => number): boolean {
  switch (typ) {
    case "solarsegel": {
      bodenSchatten(c, x + r * 0.2, y + r * 0.8, r * 1.7, r * 0.6, 0.55, "#0E0A26"); zylinder(c, x, y + r * 0.86, r * 0.34, r * 0.24, "#A8A4DC", { ringe: [0.5], ring: "#19D3C5" }); kasten(c, x - r * 0.07, y - r * 0.4, r * 0.14, r * 1.1, walze(c, x - r * 0.07, x + r * 0.07, "#D9D6FF"), 2);
      const P = (u: number, v: number): Pkt => [x + (u - 0.5) * r * 2.1 + (0.5 - v) * r * 0.36, y - r * 0.92 + v * r * 1.14 + (u - 0.5) * r * 0.16]; fuell(c, [P(-0.03, -0.05), P(1.03, -0.05), P(1.03, 1.07), P(-0.03, 1.07)], "#E9E7FF", 2.8); for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const q = [P(i / 5 + 0.012, j / 3 + 0.02), P((i + 1) / 5 - 0.012, j / 3 + 0.02), P((i + 1) / 5 - 0.012, (j + 1) / 3 - 0.02), P(i / 5 + 0.012, (j + 1) / 3 - 0.02)]; fuell(c, q, ["#2F6FE0", "#2A5FCB", "#3F86F0"][(i + j) % 3], 1.2, "#122A66"); linie(c, [q[0], q[1]], "rgba(255,255,255,0.35)", 1.2); }
      fuell(c, [P(0.12, 0), P(0.3, 0), P(0.12, 1), P(-0.0, 1)], "rgba(255,255,255,0.26)", 0); lampe(c, x + r * 0.92, y + r * 0.42, 3.4, "#FF5CA8", 5); return true;
    }
    case "container": {
      const f = ["#FF9E3C", "#3FB8C8", "#E05297"][Math.floor(rnd() * 3)]; bodenSchatten(c, x + r * 0.2, y + r * 0.72, r * 1.7, r * 0.6, 0.6, "#0E0A26"); quader(c, x, y + r * 0.8, r * 1.86, r * 1.06, r * 0.48, f, 2.8); for (let i = 0; i < 6; i++) { const X = x - r * 0.8 + i * r * 0.29; kasten(c, X, y - r * 0.12, r * 0.13, r * 0.8, senk(c, y - r * 0.12, y + r * 0.7, shade(f, -0.1), 0.2, 0.2), 1.4); } kasten(c, x - r * 0.42, y + r * 0.08, r * 0.84, r * 0.42, "#F6F4FF", 2); kreis(c, x - r * 0.2, y + r * 0.29, r * 0.12, f, 1.6); for (const q of [0.2, 0.36]) linie(c, [[x, y + r * q], [x + r * 0.32, y + r * q]], "#4B4390", 2.4); for (const a of [-0.9, 0.78]) for (const b of [-0.24, 0.68]) kasten(c, x + a * r, y + b * r, r * 0.14, r * 0.12, "#4B4390", 1.6); lampe(c, x + r * 0.76, y - r * 0.44, 3, "#5CF0B0", 4); return true;
    }
    case "antenne": bodenSchatten(c, x + r * 0.2, y + r * 0.8, r * 1.6, r * 0.6, 0.6, "#0E0A26"); for (const s of [-1, 0, 1]) { linie(c, [[x + s * r * 0.7, y + r * 0.9 - Math.abs(s) * r * 0.1], [x, y + r * 0.1]], K, 6.4); linie(c, [[x + s * r * 0.7, y + r * 0.9 - Math.abs(s) * r * 0.1], [x, y + r * 0.1]], "#D9D6FF", 3.4); } schuessel(c, x, y + r * 0.02, r * 0.98, "#F2F0FF"); return true;
    case "kristall": kristalle(c, x, y + r * 0.2, r * 0.98, rnd, KRISTALL[rnd() > 0.5 ? 1 : 2], 8, KRISTALL[0]); return true;
    case "stalagmit": bodenSchatten(c, x + r * 0.2, y + r * 0.6, r * 1.7, r * 0.7, 0.65, "#0C0A24"); for (const [a, b, w, h] of [[-0.5, 0.3, 0.32, 1.1], [0.46, 0.34, 0.36, 1.3], [0, 0.6, 0.46, 1.96], [-0.62, 0.74, 0.24, 0.6], [0.66, 0.76, 0.22, 0.56]] as const) zacke(c, x + a * r, y + b * r, w * r, h * r, "#8A8CC8", rnd); return true;
    case "felsbrocken": bodenSchatten(c, x + r * 0.2, y + r * 0.6, r * 1.6, r * 0.7, 0.6, "#0C0A24"); stein(c, x - r * 0.08, y + r * 0.02, r * 0.92, "#7A80BC", rnd); kristalle(c, x + r * 0.42, y + r * 0.26, r * 0.36, rnd, KRISTALL[0], 4); stein(c, x + r * 0.74, y + r * 0.62, r * 0.28, "#7A80BC", rnd); stein(c, x - r * 0.72, y + r * 0.64, r * 0.24, "#8A90C8", rnd); return true;
    case "marktstand": stand(c, x, y + r * 0.92, r * 1.66, r * 1.86, TUCH[Math.floor(rnd() * 5)], rnd, false); fuell(c, [[x + r * 0.2, y + r * 0.14], [x + r * 0.84, y + r * 0.06], [x + r * 0.88, y + r * 0.16], [x + r * 0.24, y + r * 0.26]], "#D89A5C", 1.8); return true;
    case "lampion": bodenSchatten(c, x + r * 0.2, y + r * 0.8, r * 1.5, r * 0.5, 0.55, "#0C0C28"); kasten(c, x - r * 0.4, y + r * 0.74, r * 0.8, r * 0.16, "#7A3A30", 2); kasten(c, x - r * 0.08, y - r * 1.2, r * 0.16, r * 1.96, walze(c, x - r * 0.08, x + r * 0.08, "#C8553D"), 2); fuell(c, [[x - r * 0.94, y - r * 1.16], [x - r * 0.8, y - r * 1.02], [x + r * 0.8, y - r * 1.02], [x + r * 0.94, y - r * 1.16], [x + r * 0.76, y - r * 1.2], [x - r * 0.76, y - r * 1.2]], "#C8553D", 2.2); for (const [a, b, f, l] of [[-0.6, -0.5, "#E2483E", 0], [0.6, -0.5, "#F08A2E", 0], [-0.44, 0.24, "#8E5AD8", 1], [0.46, 0.24, "#1FA79A", 1]] as const) { linie(c, [[x + a * r, y - r * 1.04], [x + a * r, y + b * r - r * 0.3]], K, 1.8); lampion(c, x + a * r, y + b * r, r * 0.3, f, !!l); } return true;
    case "fass": {
      const f = ["#F08A2E", "#D8342E", "#F2C62E", "#7FB83A"][Math.floor(rnd() * 4)]; bodenSchatten(c, x + r * 0.2, y + r * 0.76, r * 1.5, r * 0.6, 0.55); weich(c, [[x - r * 0.62, y - r * 0.5], [x - r * 0.8, y + r * 0.14], [x - r * 0.6, y + r * 0.8], [x, y + r * 0.94], [x + r * 0.6, y + r * 0.8], [x + r * 0.8, y + r * 0.14], [x + r * 0.62, y - r * 0.5]]); c.fillStyle = walze(c, x - r * 0.8, x + r * 0.8, "#B87A42"); c.fill(); c.strokeStyle = K; c.lineWidth = 2.6; c.stroke(); for (const q of [-0.42, -0.14, 0.14, 0.42]) { c.beginPath(); c.moveTo(x + q * r, y - r * 0.4); c.quadraticCurveTo(x + q * r * 1.3, y + r * 0.2, x + q * r, y + r * 0.86); c.strokeStyle = "rgba(70,34,10,0.55)"; c.lineWidth = 1.7; c.stroke(); }
      for (const q of [-0.14, 0.52]) { c.beginPath(); c.moveTo(x - r * 0.76, y + q * r); c.quadraticCurveTo(x, y + q * r + r * 0.3, x + r * 0.76, y + q * r); c.strokeStyle = K; c.lineWidth = r * 0.2; c.stroke(); c.strokeStyle = "#97A3B4"; c.lineWidth = r * 0.12; c.stroke(); } kreis(c, x, y - r * 0.5, r * 0.62, "#7A4A22", 2.4, K, r * 0.24); weich(c, [[x - r * 0.5, y - r * 0.5], [x - r * 0.24, y - r * 0.78], [x, y - r * 1.02], [x + r * 0.26, y - r * 0.76], [x + r * 0.5, y - r * 0.5], [x, y - r * 0.34]]); const g = c.createLinearGradient(x - r * 0.4, 0, x + r * 0.5, 0); g.addColorStop(0, shade(f, 0.34)); g.addColorStop(1, shade(f, -0.24)); c.fillStyle = g; c.fill(); c.strokeStyle = shade(f, -0.6); c.lineWidth = 1.9; c.stroke(); return true;
    }
    case "baumhaus": bodenSchatten(c, x + r * 0.2, y + r * 0.8, r * 1.8, r * 0.7, 0.55, "#062A20"); fuell(c, [[x - r * 0.5, y + r], [x - r * 0.26, y + r * 0.6], [x - r * 0.24, y + r * 0.3], [x + r * 0.24, y + r * 0.3], [x + r * 0.28, y + r * 0.6], [x + r * 0.54, y + r], [x, y + r * 0.9]], walze(c, x - r * 0.5, x + r * 0.5, "#94603A"), 2.6); for (const s of [-1, 1]) { linie(c, [[x + s * r * 0.2, y + r * 0.76], [x + s * r * 0.74, y + r * 0.38]], K, 7); linie(c, [[x + s * r * 0.2, y + r * 0.76], [x + s * r * 0.74, y + r * 0.38]], "#B07A44", 4); } hausInDerKrone(c, x, y + r * 0.3, r * 1.46, "#8AA83A", rnd, true, false); return true;
    case "kistenstapel": bodenSchatten(c, x + r * 0.2, y + r * 0.76, r * 1.8, r * 0.6, 0.55, "#062A20"); holzkiste(c, x - r * 0.46, y + r * 0.38, r * 0.54, rnd); holzkiste(c, x + r * 0.5, y + r * 0.44, r * 0.5, rnd, "#A97A44"); holzkiste(c, x + r * 0.02, y - r * 0.44, r * 0.5, rnd, "#CE9A58"); return true;
    case "seilrolle": {
      bodenSchatten(c, x + r * 0.2, y + r * 0.62, r * 1.7, r * 0.7, 0.55, "#062A20"); for (let j = 0; j < 4; j++) { const Y = y + r * (0.44 - j * 0.24); oval(c, x, Y, r * (0.84 - j * 0.03), r * 0.44); c.strokeStyle = "#5A3A14"; c.lineWidth = r * 0.33; c.stroke(); c.strokeStyle = j % 2 ? "#E8C98A" : "#D8B470"; c.lineWidth = r * 0.24; c.stroke(); for (let i = 0; i < 22; i++) { const a = i * 0.2856, X = x + Math.cos(a) * r * (0.84 - j * 0.03), Z = Y + Math.sin(a) * r * 0.44; linie(c, [[X - r * 0.05, Z - r * 0.1], [X + r * 0.05, Z + r * 0.1]], "rgba(110,70,20,0.55)", 1.5); } } kreis(c, x, y - r * 0.28, r * 0.6, "#3A2410", 1.8, K, r * 0.26); linie(c, [[x + r * 0.7, y + r * 0.56], [x + r * 1.02, y + r * 0.8], [x + r * 0.8, y + r * 0.98]], "#5A3A14", r * 0.26); linie(c, [[x + r * 0.7, y + r * 0.56], [x + r * 1.02, y + r * 0.8], [x + r * 0.8, y + r * 0.98]], "#E8C98A", r * 0.16); return true;
    }
    default: return false;
  }
}
export { GRUEN2, bretter, halm, kasten, niete, rrundeck, walze, zug };
