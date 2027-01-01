// Kartengenerator: baut die Karten aus den Beschreibungen in specs*.ts, prüft sie mit tools/validate-maps
// und schreibt data/maps/Mxx.json sowie eine SVG-Übersicht nach dist/karten-uebersicht.html.
// Aufruf: npm run maps:gen [-- M03 M05 …] [-- --dry]   (--dry: nur prüfen, nichts schreiben)
// Der Generator ist deterministisch (fester Zufall je Karte): gleiche Beschreibung, gleiche JSON-Datei.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildMap, formatJson } from "./lib";
import { SPECS } from "./specs";
import { validateMap, strongSpots } from "../validate-maps";
import { MapRuntime, mainPathIds, spawnPathIds } from "../../packages/sim/src/map";
import type { MapDef } from "../../packages/sim/src/types";

const only = process.argv.slice(2).filter((a) => /^M\d\d$/.test(a));
const write = !process.argv.includes("--dry");
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const S = 16;
const svgs: string[] = [];

function svgOf(def: MapDef): string {
  const rt = new MapRuntime(def);
  const P = def.palette;
  const parts: string[] = [];
  parts.push(`<rect width="${32 * S}" height="${18 * S}" fill="${P.boden}"/>`);
  parts.push(`<rect x="${2 * S}" y="${2 * S}" width="${28 * S}" height="${14 * S}" fill="none" stroke="#0004" stroke-dasharray="4 4"/>`);
  if (def.wasser.length) parts.push(`<path fill-rule="evenodd" fill="${P.wasser || "#3DA9FC"}" d="${def.wasser.map((w) => "M" + w.map(([x, y]) => `${x * S},${y * S}`).join("L") + "Z").join(" ")}"/>`);
  for (const a of def.sperrflaechen || []) parts.push(`<path fill="${a.art === "lava" ? "#FF6B35" : "#111"}" opacity="0.8" d="M${a.punkte.map(([x, y]) => `${x * S},${y * S}`).join("L")}Z"/>`);
  for (const p of rt.paths) parts.push(`<polyline fill="none" stroke="${P.wegRand}" stroke-width="${1.1 * S + 3}" stroke-linejoin="round" points="${p.poly.map(([x, y]) => `${x * S},${y * S}`).join(" ")}"/>`);
  for (const p of rt.paths) parts.push(`<polyline fill="none" stroke="${P.weg}" stroke-width="${1.1 * S - 3}" stroke-linejoin="round" points="${p.poly.map(([x, y]) => `${x * S},${y * S}`).join(" ")}"/>`);
  const col: Record<string, string> = { bruecke: "#8B5A2B", steg: "#C79B5C", laufband: "#2a2", eis: "#bdf", treibsand: "#d9a", stroemung: "#19D3C5", seilbahn: "#333", lava: "#f40", tunnel: "#5a3a1e" };
  const tmp = [0, 0, 0];
  for (const w of def.wege) for (const a of w.abschnitte || []) {
    const p = rt.pathById.get(w.id)!;
    const pts: string[] = [];
    for (let d = a.von; d <= a.bis; d += 0.2) { p.sample(d, tmp); pts.push(`${tmp[0] * S},${tmp[1] * S}`); }
    parts.push(`<polyline fill="none" stroke="${a.tempo && a.tempo < 0 && a.art === "laufband" ? "#d22" : col[a.art]}" stroke-width="6" opacity="0.85" points="${pts.join(" ")}"/>`);
  }
  for (const w of def.wege) for (const wb of w.weichen || []) { rt.pathById.get(w.id)!.sample(wb.bei, tmp); parts.push(`<rect x="${tmp[0] * S - 5}" y="${tmp[1] * S - 5}" width="10" height="10" fill="#ff0" stroke="#000"/>`); }
  for (const w of def.wege) if (w.muendetIn?.portal) {
    const p = rt.pathById.get(w.id)!; p.sample(p.length, tmp);
    parts.push(`<circle cx="${tmp[0] * S}" cy="${tmp[1] * S}" r="9" fill="#E05297" stroke="#000"/>`);
    rt.pathById.get(w.muendetIn.weg)!.sample(0, tmp);
    parts.push(`<circle cx="${tmp[0] * S}" cy="${tmp[1] * S}" r="9" fill="#19D3C5" stroke="#000"/>`);
  }
  for (const s of strongSpots(def)) parts.push(`<circle cx="${s.x * S}" cy="${s.y * S}" r="2" fill="#f00"/>`);
  for (const d of def.deko) parts.push(`<circle cx="${d.position[0] * S}" cy="${d.position[1] * S}" r="${d.groesse * S * 0.4}" fill="${d.kollision ? "#0a5" : "#9e6"}" stroke="#000" stroke-width="0.5" opacity="0.8"><title>${d.typ}</title></circle>`);
  for (const pl of def.sonderplatten || []) parts.push(`<rect x="${(pl.position[0] - pl.radius) * S}" y="${(pl.position[1] - pl.radius) * S}" width="${pl.radius * 2 * S}" height="${pl.radius * 2 * S}" fill="${pl.art === "leuchtplatte" ? "#19D3C5" : "#9B5DE5"}" stroke="#000"/>`);
  for (const o of def.hindernisse) parts.push(`<circle cx="${o.position[0] * S}" cy="${o.position[1] * S}" r="${o.radius * S}" fill="#8B5A2B" stroke="#000"/><text x="${o.position[0] * S}" y="${o.position[1] * S + 3}" font-size="8" text-anchor="middle" fill="#fff">${o.preis}</text>`);
  for (const e of def.karteneffekte) {
    if (e.typ === "laternen") for (const [x, y] of e.positionen) parts.push(`<circle cx="${x * S}" cy="${y * S}" r="${e.radius * S}" fill="#FFC93C" opacity="0.18"/>`);
    if (e.typ === "magnetkran") parts.push(`<circle cx="${e.position[0] * S}" cy="${e.position[1] * S}" r="${e.radius * S}" fill="none" stroke="#F2C14E" stroke-width="3"/>`);
    if (e.typ === "leuchtturm") parts.push(`<circle cx="${e.position[0] * S}" cy="${e.position[1] * S}" r="8" fill="#FF4D4F"/>`);
  }
  if (def.herzbaum) parts.push(`<circle cx="${def.herzbaum[0] * S}" cy="${def.herzbaum[1] * S}" r="${1.5 * S}" fill="#FF5C8A" stroke="#000" stroke-width="2"/>`);
  for (const id of spawnPathIds(def)) { rt.pathById.get(id)!.sample(0, tmp); parts.push(`<circle cx="${tmp[0] * S}" cy="${tmp[1] * S}" r="7" fill="#C8553D" stroke="#000"/>`); }
  return `<figure><figcaption>${def.id} ${def.name}</figcaption><svg width="${32 * S}" height="${18 * S}" viewBox="0 0 ${32 * S} ${18 * S}">${parts.join("")}</svg></figure>`;
}

let bad = 0;
for (const spec of SPECS) {
  if (only.length && !only.includes(spec.id)) continue;
  let def: MapDef;
  try { def = buildMap(spec); } catch (e) { console.log(spec.id, "BAU-FEHLER", (e as Error).message); bad++; continue; }
  const r = validateMap(def);
  const rt = new MapRuntime(def);
  const sp = spawnPathIds(def).map((id) => `${id}:${rt.remaining(id, 0).toFixed(0)}`).join(" ");
  const br = def.wege.filter((w) => !mainPathIds(def).includes(w.id)).map((w) => `${w.id}:${rt.pathById.get(w.id)!.length.toFixed(0)}`).join(" ");
  console.log(`${def.id} ${def.name.padEnd(28)} Weg ${r.weglaenge.toFixed(1).padStart(5)}  bebaubar ${(r.bebaubar * 100).toFixed(0)}%  Plätze ${r.bauplaetze}  Wasser ${r.wasserplaetze}  stark ${r.starkBlockiert}  Hind ${def.hindernisse.length}  Deko ${def.deko.length}  Spawns ${sp}  Zweige ${br}`);
  if (r.fehler.length) { bad++; for (const f of r.fehler) console.log("   ✗", f); }
  if (write) writeFileSync(resolve(ROOT, `data/maps/${def.id}.json`), formatJson(def));
  svgs.push(svgOf(def));
}
mkdirSync(resolve(ROOT, "dist"), { recursive: true });
writeFileSync(resolve(ROOT, "dist/karten-uebersicht.html"), `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#222;color:#eee;font:12px sans-serif;display:flex;flex-wrap:wrap;gap:6px;padding:6px}figure{margin:0}figcaption{padding:2px}</style>${svgs.join("")}`);
console.log(bad ? `${bad} Karte(n) mit Fehlern` : "alle Karten gültig");
