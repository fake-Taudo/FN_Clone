// Neuling-Test: Ein frisches Profil spielt mehrere Partien hintereinander und schaltet Upgrades nur mit gesammelter Turm-XP frei.
// Zeigt, ob die ersten Karten trotz gesperrter Stufen schaffbar sind und wie schnell der Upgrade-Baum aufgeht.
//   npx tsx tools/balance/neuling.ts [Bot=A] [Seeds=1,2] [Partien=4] [frei] [H01]   („frei“ = ohne gesperrte Stufen, „H01“ = mit diesem Helden)
import { Game } from "../../packages/sim/src/game";
import { loadContent, loadUnlocks, PROGRESSION as pr } from "../../packages/sim/src/data";
import { addXp, gratisStufen, matchXp, rundenTurmXp, stufenXp, type LevelState } from "../../packages/sim/src/progression";
import type { ModeDef, PathId } from "../../packages/sim/src/types";
import { makeBot, type BotKind } from "./bots";
import { ensurePowerTable } from "./powerTable";
import { towersForLevel } from "./match";
import { pickSpots } from "./placement";

const PFADE: PathId[] = ["A", "B", "C"];
const FOLGE: [string, ModeDef["id"]][] = [["M01", "leicht"], ["M01", "mittel"], ["M02", "leicht"], ["M03", "leicht"], ["M02", "mittel"], ["M04", "leicht"], ["M03", "mittel"], ["M04", "mittel"]];
const c = loadContent(), kind = (process.argv[2] || "A") as BotKind, seeds = (process.argv[3] || "1,2").split(",").map(Number), partien = Number(process.argv[4] || 4), ohne = process.argv.includes("frei");
const held = c.tower.get(process.argv.find((a) => /^H\d\d$/.test(a)) ?? "");

await ensurePowerTable(3);
for (const s of seeds) {
  let stand: LevelState = { level: 2, xp: 0, meister: 0 };
  const xp: Record<string, number> = {}, frei: Record<string, Record<PathId, number>> = {};
  const g0 = gratisStufen(pr), von = (id: string) => (frei[id] ??= { A: g0, B: g0, C: g0 });
  const zeile: string[] = [];
  for (const [mapId, modeId] of FOLGE.slice(0, partien)) {
    const karte = c.map.get(mapId)!;
    if (karte.level > stand.level) { zeile.push(`${mapId}:zu`); continue; }
    const g = new Game(c, { mapId, modeId, runSeed: s * 977, players: [{ id: "bot", name: "Neuling", farbe: "#2FBF71" }] });
    const bot = makeBot(kind, g, "bot", towersForLevel(stand.level).filter((id) => id !== "T28"), s * 31);
    if (!ohne) bot.gesperrt = (typ, p, k) => k > von(typ)[p];
    // Freischalten wie ein Spieler: immer die günstigste nächste Stufe
    const schalte = () => {
      for (const id of Object.keys(xp)) for (;;) {
        const def = c.tower.get(id)!;
        const wahl = PFADE.filter((p) => von(id)[p] < 5).map((p) => ({ p, n: stufenXp(pr, def, p, von(id)[p] + 1) })).sort((a, b) => a.n - b.n)[0];
        if (!wahl || xp[id] < wahl.n) break;
        xp[id] -= wahl.n; von(id)[wahl.p]++;
      }
    };
    // Held: ab dem zweiten Turm darauf sparen und setzen (liefert dann true: der Bot gibt nichts aus), Fähigkeiten einsetzen, sobald Ballons unterwegs sind
    let heldAb = 0;
    const mitHeld = (): boolean => {
      if (!held) return false;
      const h = g.towers.find((x) => x.def.held);
      if (!h) { const s = g.towers.length > 1 && pickSpots(g, held, 1)[0]; if (!s) return false; const vor = g.towers.length; g.command({ c: "place", p: "bot", tower: held.id, x: s.x, y: s.y }); if (g.towers.length > vor) { heldAb = g.round; return false; } return true; }
      if (g.phase !== "kampf" || g.enemies.length < 8) return false;
      const e = g.enemies[0];
      for (const nr of [0, 1]) g.command({ c: "ability", p: "bot", id: h.id, nr, x: e.x, y: e.y });
      return false;
    };
    let runde = g.round, t = 0, stufe3 = 0, stufe4 = 0;
    while (g.phase === "bau" || g.phase === "kampf") {
      if (g.phase === "bau") { if (!mitHeld()) bot.act(false); g.command({ c: "start", p: "bot" }); t = 0; }
      g.tick(); t++;
      for (const e of g.events) if (e.k === "roundEnd") {
        for (const [id, n] of Object.entries(rundenTurmXp(pr, { runde: e.round, modus: modeId, kartenSchwierigkeit: karte.schwierigkeit, spieler: 1 }, g.towers.map((x) => ({ typ: x.def.id, invested: x.invested }))))) xp[id] = (xp[id] || 0) + n;
        schalte();
        const hoch = Math.max(...Object.values(frei).flatMap((f) => PFADE.map((p) => f[p])));
        if (hoch >= 3 && !stufe3) stufe3 = e.round;
        if (hoch >= 4 && !stufe4) stufe4 = e.round;
        runde = e.round;
      }
      g.events.length = 0;
      if (g.phase === "kampf" && t % 90 === 0) { if (!mitHeld()) bot.act(true); }
      if (t > 60 * 60 * 8) break;
    }
    const sieg = g.phase === "sieg";
    const lohn = matchXp(pr, { runden: sieg ? g.mode.runden : g.round - 1, sieg, modus: modeId, kartenSchwierigkeit: karte.schwierigkeit, spieler: 1 });
    stand = addXp(pr, loadUnlocks(), stand, lohn.gesamt).nachher;
    const offen = Object.values(frei).reduce((a, f) => a + f.A + f.B + f.C, 0);
    zeile.push(`${mapId} ${modeId}: ${sieg ? "Sieg" : "R" + runde}/${g.mode.runden} Leben ${g.lives} Lv ${stand.level} S3@${stufe3} S4@${stufe4} offen ${offen}/${Object.keys(frei).length * 15}${held ? ` ${held.name} ${heldAb ? `ab R${heldAb}, Stufe ${g.towers.find((x) => x.def.held)?.heldStufe ?? "weg"}` : "NIE gesetzt"}` : ""}`);
  }
  console.log(`Seed ${s}\n  ` + zeile.join("\n  "));
}
