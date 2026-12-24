// Plantagen-Test (Teil 3, Kapitel 7): Was bringt eine Bananenplantage je Pfad, Kaufrunde und Modus?
//
// Bot A spielt wie ohne Plantage. Dazu steht eine geschenkte Plantage auf der Karte, die er nicht kennt. Ihre Kosten und ihr Ertrag
// laufen über eine eigene Kasse, die Partie bleibt also dieselbe: gleiche Türme, gleiche Rundendauer. Gemessen wird in der echten
// Simulation, mit Abwürfen, Verderben, Bank und Markt.
//
//   sofort   Kauf und Vollausbau 5/2/0 auf einen Schlag (so früh kann sich die Plantage überhaupt bezahlt machen)
//   selbst   Kauf, danach zahlt die Plantage jede Stufe aus dem eigenen Ertrag
import { Game } from "../../packages/sim/src/game";
import type { Content } from "../../packages/sim/src/content";
import type { Tower } from "../../packages/sim/src/entities";
import type { PathId } from "../../packages/sim/src/types";
import { FOOTPRINT } from "../../packages/sim/src/map";
import { makeBot } from "./bots";
import { botLevel, towersForLevel } from "./match";

export interface FarmSpec {
  mapId: string; modeId: string; seed: number;
  main: PathId; second: PathId;
  /** Runde, vor der gekauft wird. */
  kauf: number;
  ausbau: "sofort" | "selbst";
  /** Anteil der von Hand geholten Bananen. */
  quote: number;
}

export interface FarmResult extends FarmSpec {
  /** Ertrag und Ausgaben je Runde (Index 0 = Runde 1), nur gespielte Runden. */
  ertrag: number[]; ausgaben: number[]; sek: number[];
  /** Verdienst des Bots je Runde ohne die Plantage. */
  bot: number[];
  win: boolean;
  /** Runde, an deren Ende Kaufpreis und Ausbau wieder drin sind (0 = nie). */
  bezahlt: number;
  /** Runde, vor der der Vollausbau fertig war (0 = nie). */
  voll: number;
}

export function runFarmTest(c: Content, s: FarmSpec): FarmResult {
  const g = new Game(c, { mapId: s.mapId, modeId: s.modeId, runSeed: s.seed, players: [{ id: "bot", name: "Bot", farbe: "#2FBF71" }] });
  const bot = makeBot("A", g, "bot", towersForLevel(botLevel(c, s.mapId, s.modeId)).filter((id) => id !== "T28"), s.seed ^ 0x5bd1e995);
  bot.sammelquote = s.quote;
  const me = g.players[0], def = c.tower.get("T28")!;
  let t: Tower | null = null, kasse = 0, vorher = 0, voll = 0, kaufpreis = 0;
  const ertrag: number[] = [], ausgaben: number[] = [], sek: number[] = [], botErtrag: number[] = [];
  let e = 0, a = 0, ticks = 0, verdient = me.verdient;
  /** Ertrag der Plantage aus der Kasse des Bots in ihre eigene umbuchen. */
  const umbuchen = () => {
    if (!t) return;
    const f = t.farm!, d = f.ertrag + f.bank - vorher;
    if (d) { vorher += d; me.kerne -= d; me.verdient -= d; kasse += d; e += d; }
  };
  /** Fähigkeiten der Plantage: Affennomie ist ihr Ertrag. Ein Kredit bringt unterm Strich nichts und würde die Kasse des Bots mitbelasten, er wird zurückgenommen. */
  const geldregen = () => {
    for (const ev of g.events) if (ev.k === "geld" && ev.tower === t?.id) {
      me.kerne -= ev.n;
      if (me.schulden) me.schulden = 0;
      else { me.verdient -= ev.n; kasse += ev.n; e += ev.n; }
    }
    g.events.length = 0;
  };
  /** Kauf auf Rechnung der Plantage. */
  const kaufe = (preis: number, cmd: Parameters<Game["command"]>[0]) => {
    const eigenes = me.kerne;
    me.kerne = preis; kasse -= preis; a += preis;
    const r = g.command(cmd);
    me.kerne += eigenes;
    if (!r.ok) throw new Error(`Plantage: ${JSON.stringify(cmd)} ${JSON.stringify(r)}`);
  };
  const naechste = (): { path: PathId; preis: number } | null => {
    // Günstigste Stufe zuerst: So baut jemand aus, der jede Stufe aus dem Ertrag bezahlt
    let best: { path: PathId; preis: number } | null = null;
    for (const [p, cap] of [[s.main, 5], [s.second, 2]] as const) if (t!.levels[p] < cap) {
      const preis = g.upgradeCost(t!, p, t!.levels[p] + 1);
      if (!best || preis < best.preis) best = { path: p, preis };
    }
    return best;
  };
  while (g.phase === "bau" || g.phase === "kampf") {
    if (g.phase === "bau") {
      bot.sammeln(); umbuchen();
      if (!t && g.round >= s.kauf) {
        const ort = platz(g);
        kaufpreis = g.priceAt(def, ort.x, ort.y);
        kaufe(kaufpreis, { c: "place", p: "bot", tower: "T28", x: ort.x, y: ort.y });
        t = g.towers[g.towers.length - 1];
      }
      // „selbst“: Ausgeben darf die Plantage nur, was sie eingenommen hat; den Kaufpreis bekam sie geschenkt
      if (t) for (let n = naechste(); n && (s.ausbau === "sofort" || kasse + kaufpreis >= n.preis); n = naechste()) kaufe(n.preis, { c: "upgrade", p: "bot", id: t.id, path: n.path });
      if (t && !voll && !naechste()) voll = g.round;
      bot.act(false);
      g.command({ c: "start", p: "bot" });
      umbuchen();
      ticks = 0;
    }
    const r = g.round;
    g.tick(); geldregen(); ticks++;
    if (ticks % 15 === 0) { bot.sammeln(); umbuchen(); }
    if (g.phase === "kampf" && ticks % 90 === 0) { bot.act(true); geldregen(); }
    if (g.round !== r || (g.phase !== "kampf" && g.phase !== "bau")) {
      // Der Geldsack zählt zu der Runde, die ihn gefüllt hat
      bot.sammeln(); umbuchen();
      ertrag.push(e); ausgaben.push(a); sek.push(Math.round(ticks / 6) / 10); botErtrag.push(me.verdient - verdient);
      e = a = 0; verdient = me.verdient;
    }
    if (ticks > 60 * 60 * 8) break;
  }
  // Bezahlt ist sie, sobald die Kasse nach dem letzten Kauf im Plus ist und bleibt
  let summe = 0, bezahlt = 0;
  for (let i = 0; i < ertrag.length; i++) {
    summe += ertrag[i] - ausgaben[i];
    if (summe < 0) bezahlt = 0;
    else if (!bezahlt && i + 1 >= s.kauf) bezahlt = i + 1;
  }
  return { ...s, ertrag, ausgaben, sek, bot: botErtrag, win: g.phase === "sieg", bezahlt, voll };

  /** Weit weg vom Weg, mit Platz für den Erntekreis; belegte Plätze übergeht der Bot. */
  function platz(gg: Game): { x: number; y: number } {
    const r = FOOTPRINT[def.fussabdruck];
    let best: { x: number; y: number; d: number } | null = null;
    for (let x = 1.5; x < 31; x += 0.5) for (let y = 1.5; y < 17; y += 0.5) {
      if (gg.map.checkPlacement(def, x, y, gg.towers, gg.removed) !== null) continue;
      const d = Math.min(gg.map.pathDistance(x, y), 5) - (gg.towers.some((q) => Math.hypot(q.x - x, q.y - y) < q.r + r + 0.5) ? 2 : 0);
      if (!best || d > best.d) best = { x, y, d };
    }
    if (!best) throw new Error("kein Platz für die Plantage");
    return best;
  }
}
