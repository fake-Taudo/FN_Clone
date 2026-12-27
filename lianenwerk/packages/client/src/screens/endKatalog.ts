// Dev-Ansichten der Endbildschirme (Teil 4, 7.9): ?ui-katalog=sieg | sieg-schwer | sieg-klein | freispiel | niederlage | aufgegeben | koop | tag | boss | niederlage-boss | statistik.
// Gleiche Bausteine wie im Spiel, mit erfundenem Partiebericht; für Bildprüfung und Messung ohne lange Partie.
import type { Content } from "@sim/content";
import { PROGRESSION, loadUnlocks } from "@sim/data";
import { addXp, matchXp } from "@sim/progression";
import type { MatchReport } from "@sim/report";
import { neuOffen, spielart, xpFaktor } from "@sim/spielarten";
import { newStats } from "@sim/stats";
import type { PlayerShape } from "@sim/net/protocol";
import { ResultsView, type ResultEnd } from "./results";

const NAMEN = ["Mango", "Kiwi", "Papaya mit langem Namen", "Lychee"], FARBEN = ["#3D7BFF", "#A8E05F", "#FFFFFF", "#FF6FB5"], FORMEN: PlayerShape[] = ["kreis", "dreieck", "quadrat", "stern"];

function bericht(c: Content, modus: string, end: ResultEnd, spieler: number): MatchReport {
  const m = c.mode.get(modus)!, runde = end === "sieg" ? m.runden : 17, s = newStats();
  const typen = ["T01", "T03", "T05", "T04", "T01", "T12", "T02"];
  s.huellen = 4128; s.upgrades = 21; s.faehigkeiten = 6; s.verkauft = 2; s.hindernisse = 1;
  s.gebaut = { T01: 4, T03: 2, T05: 2, T04: 1, T12: 1, T02: 1 };
  s.schaden = { stich: 5200, wucht: 2900, energie: 3300, explosion: 1200 };
  s.getoetet = { rot: 1400, blau: 900, gruen: 640, schwarz: 320, moab: 12 };
  for (let i = 0; i < runde; i++) { s.lebenProRunde.push(Math.max(end === "sieg" ? 150 : 0, 200 - i * (end === "sieg" ? 1 : 11))); s.kerneProRunde.push(300 + ((i * 137) % 700)); }
  s.leaks = end === "sieg" ? [{ r: 21, unit: "blei", leben: 14, n: 4, tarn: false, flug: false }] : [{ r: 15, unit: "gruen", leben: 60, n: 20, tarn: true, flug: false }, { r: 17, unit: "gruen", leben: 90, n: 30, tarn: true, flug: false }];
  s.durchbrueche = s.leaks.reduce((a, l) => a + l.leben, 0);
  s.bossZeiten = end === "sieg" ? [{ unit: "moab", runde: 40, sek: 14 }, { unit: "bfb", runde: 60, sek: 38 }] : [];
  const pl = Array.from({ length: spieler }, (_, i) => ({ id: "p" + i, name: NAMEN[i], farbe: FARBEN[i], kerne: 210, verdient: 6480 - i * 900, ausgegeben: 6270 - i * 900 }));
  return {
    mapId: "M04", modus, art: modus, startRunde: m.startRunde ?? 1, ergebnis: end === "sieg" ? "sieg" : "niederlage", runde, runden: m.runden, geschafft: end === "sieg" ? runde : runde - 1, leben: end === "sieg" ? 186 : 0, startLeben: 200, spielzeit: 1510, spieler: pl, stats: s,
    tuerme: typen.map((typ, i) => ({ id: i + 1, typ, owner: pl[i % spieler].id, placer: pl[i % spieler].id, schaden: 5200 - i * 620, huellen: 1300 - i * 150, kerne: 900, stufen: i === 0 ? [3, 0, 1] : [1, i % 3, 0], verkauft: i === 5 })),
  };
}

export function showEndKatalog(parent: HTMLElement, c: Content, art: string): void {
  const end: ResultEnd = art.startsWith("niederlage") || art === "freispiel" ? "niederlage" : art === "aufgegeben" ? "aufgegeben" : "sieg";
  const modus = art === "sieg-schwer" ? "schwer" : art === "koop" || art.startsWith("boss") ? "mittel" : "leicht", spieler = art === "koop" ? 4 : art === "tag" ? 2 : 1;
  const rep = bericht(c, modus, end, spieler), map = c.map.get(rep.mapId)!;
  if (art === "tag") rep.art = "tag-2026-12-25";
  const boss = art.endsWith("boss");
  if (boss) { rep.art = end === "sieg" ? "boss-vortex-elite" : "boss-dreadbloon"; rep.stats.bossStufe = end === "sieg" ? 5 : 2; rep.runde = end === "sieg" ? 126 : 83; rep.geschafft = end === "sieg" ? 126 : 82; }
  if (art === "freispiel") { rep.frei = true; rep.runde = 63; rep.geschafft = 62; }
  const xp = matchXp(PROGRESSION, { runden: rep.geschafft, sieg: end === "sieg", modus: modus as "leicht", kartenSchwierigkeit: map.schwierigkeit, spieler, artFaktor: xpFaktor(rep.art) });
  const start = art === "sieg-klein" ? { level: 14, xp: 200, meister: 0 } : { level: 2, xp: 90, meister: 0 };
  const reward = { xp, stufen: addXp(PROGRESSION, loadUnlocks(), start, xp.gesamt), neuesSiegel: art !== "sieg-klein" && art !== "tag" && !boss, affengeld: art === "tag" ? 150 : art === "freispiel" ? 20 : end === "sieg" ? 75 : 0, neueArten: end === "sieg" && art !== "sieg-klein" && art !== "tag" && !boss ? neuOffen(modus, []) : [], neueStufe: art === "sieg" ? ("mittel" as const) : null, ...(art === "tag" ? { tagesziel: true } : art === "freispiel" ? { rekord: { runde: 63, neu: true } } : {}) };
  const neu = () => { view.dispose(); showEndKatalog(parent, c, art); };
  const view = new ResultsView(c, {
    report: rep, end, reward, bossNeu: art === "boss", turmXp: { T01: 240, T03: 122, T05: 80 }, mapName: map.name, modeName: art === "tag" || boss ? spielart(rep.art)!.name : c.mode.get(modus)!.name, playTime: 1320, enemyIcon: () => "", restart: neu, maps: neu, home: neu, ...(spieler > 1 ? {} : end === "sieg" ? (boss ? {} : { freispiel: neu }) : end === "niederlage" ? { wiederholen: neu } : {}),
    coop: spieler > 1 ? { me: "p0", host: true, look: (id) => { const i = Number(id.slice(1)); return { name: NAMEN[i], farbe: FARBEN[i], form: FORMEN[i] }; }, lobby: neu } : null,
  });
  parent.append(view.el);
  if (art === "statistik") view.el.querySelector<HTMLElement>(".es-stat")?.click();
}
