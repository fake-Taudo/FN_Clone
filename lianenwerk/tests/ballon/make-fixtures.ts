// Erzeugt die Altstand-Fixtures (Teil 2, Kapitel 10 Punkt 4; Teil 3, Kapitel 8 Punkt 5): einen Solo-Spielstand
// mitten in einer Partie und ein Profil mit Werkbuch-Entdeckungen – erzeugt auf dem Stand VOR dem Umbau.
// Dazu die erwarteten Zahlen, wenn man den Spielstand lädt und drei Runden weiterspielt.
//
//   npx tsx tests/ballon/make-fixtures.ts   (nur auf dem Ausgangsstand ausführen!)
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadContent } from "../../packages/sim/src/data";
import { Game } from "../../packages/sim/src/game";
import { captureState, restoreGame } from "../../packages/sim/src/save";
import { pickSpots } from "../../tools/balance/placement";
import { defaultProfile } from "../../packages/client/src/store/profile";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "fixtures");
const c = loadContent();

export function playRound(g: Game): void {
  if (g.phase !== "bau") return;
  g.command({ c: "start", p: "p1" });
  for (let i = 0; i < 60 * 60 * 5 && (g.phase as string) === "kampf"; i++) { g.tick(); g.events.length = 0; }
}

export function outcome(g: Game) {
  // tief kopiert: die Statistik-Objekte der Partie ändern sich beim Weiterspielen
  return JSON.parse(JSON.stringify({ round: g.round, phase: g.phase, lives: g.lives, kerne: g.players[0].kerne, verdient: g.players[0].verdient, huellen: g.stats.huellen, getoetet: g.stats.getoetet, leaks: g.stats.leaks, tuerme: g.towers.length }));
}

function main(): void {
  const g = new Game(c, { mapId: "M06", modeId: "mittel", runSeed: 9090, players: [{ id: "p1", name: "Altaffe", farbe: "#2FBF71" }] });
  g.players[0].kerne = 9000;
  const place = (t: string, n: number) => { for (const s of pickSpots(g, c.tower.get(t)!, n)) g.command({ c: "place", p: "p1", tower: t, x: s.x, y: s.y }); };
  place("T01", 3); place("T05", 1); place("T12", 1); place("T03", 1);
  for (let i = 0; i < 4; i++) g.command({ c: "upgrade", p: "p1", id: g.towers[0].id, path: "A" });
  g.command({ c: "upgrade", p: "p1", id: g.towers[1].id, path: "B" });
  g.command({ c: "target", p: "p1", id: g.towers[2].id, mode: "staerkster" });
  for (let r = 0; r < 12; r++) playRound(g);
  for (let i = 0; i < 120; i++) { g.tick(); g.events.length = 0; }
  const save = captureState(g);
  if (!save) throw new Error("Kein Spielstand (nicht in der Bauphase?)");
  const resumed = restoreGame(c, JSON.parse(JSON.stringify(save)));
  const before = outcome(resumed);
  for (let r = 0; r < 3; r++) playRound(resumed);
  const after = outcome(resumed);

  const p = defaultProfile(() => 0.3);
  p.name = "Altaffe4"; p.level = 14; p.xp = 120; p.tutorialErledigt = true;
  p.werkbuch = { rostlinge: c.enemies.slice(0, 18).map((e) => e.id), waechter: ["W1", "W2"], bosse: ["B1"] };
  p.siegel = { M01: ["leicht", "mittel"], M06: ["leicht"] };
  p.hinweise = ["tarnung", "flieger", "waechter"];

  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "save-main.json"), JSON.stringify({ _hinweis: "Spielstand vom Ausgangsstand (vor Teil 2). Nicht von Hand ändern.", save, before, after }, null, 1) + "\n");
  writeFileSync(join(OUT, "profil-main.json"), JSON.stringify({ _hinweis: "Profil vom Ausgangsstand (vor Teil 2).", profil: p }, null, 1) + "\n");
  console.log("Fixtures geschrieben:", before, "→", after);
}

if (process.argv[1]?.endsWith("make-fixtures.ts")) main();
