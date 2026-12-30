// Solo: Die Simulation läuft in diesem Worker, damit das Rendering nie blockiert.
// In der Bauphase meldet er nach jeder Änderung einen Spielstand (16.2), am Ende den Partiebericht (16.3).
import { loadContent } from "@sim/data";
import { SimHost } from "@sim/host";
import type { Command, GameOptions } from "@sim/game";
import { matchReport } from "@sim/report";
import type { SaveState } from "@sim/save";

type In =
  | { t: "init"; opts: GameOptions; save?: SaveState | null }
  | { t: "advance"; dt: number }
  | { t: "cmd"; cmd: Command; req: number }
  | { t: "speed"; speed: number }
  | { t: "pause"; on: boolean }
  | { t: "report"; req: number };

let host: SimHost | null = null;
const content = loadContent();
const out = self as unknown as Worker;
/** Zuletzt gespeicherter Stand (Kennung); leer in der Kampfphase, damit die nächste Bauphase sofort speichert. */
let saveKey = "";

function stateKey(): string {
  const g = host!.game;
  return `${g.round}|${g.towerVersion}|${g.removed.size}|${g.clearing.length}|${g.players.map((p) => `${p.kerne}/${Object.values(p.kraefte ?? {}).join("/")}`).join(",")}|${g.objekte.length}|${g.autoStart}|${g.lives}`;
}

function checkSave(): void {
  const g = host!.game;
  if (g.phase !== "bau" && !(g.phase === "kampf" && g.mode.ohnePause)) { if (g.phase === "kampf") saveKey = ""; return; }
  // Aplatzolypse: ein Stand je Runde, vom Augenblick des Wechsels
  const key = g.phase === "kampf" ? "runde" + g.round : stateKey();
  if (key === saveKey) return;
  saveKey = key;
  const state = host!.stand();
  if (state) out.postMessage({ t: "save", state });
}

self.onmessage = (ev: MessageEvent<In>) => {
  const m = ev.data;
  try {
    if (m.t === "init") {
      host = new SimHost(content, m.opts, m.save);
      host.forceTowers();
      saveKey = stateKey(); // erst nach der ersten Änderung speichern
      post();
      return;
    }
    if (!host) return;
    if (m.t === "advance") { host.advance(m.dt); post(); checkSave(); }
    else if (m.t === "cmd") {
      if (m.cmd.c === "start") checkSave(); // Stand beim Rundenstart
      const res = host.command(m.cmd);
      out.postMessage({ t: "res", req: m.req, res });
      checkSave();
    } else if (m.t === "speed") host.speed = m.speed;
    else if (m.t === "pause") host.paused = m.on;
    else if (m.t === "report") out.postMessage({ t: "report", req: m.req, report: matchReport(host.game) });
  } catch (err) {
    out.postMessage({ t: "error", message: String(err instanceof Error ? err.stack || err.message : err), restore: m.t === "init" && !!m.save });
  }
};

/** Zeitlupe beim Boss-Tod (15.3): 0,6 s Echtzeit auf ×0,4, nur Solo. */
export const BOSS_SLOWMO = { factor: 0.4, seconds: 0.6 } as const;

function post() {
  if (!host) return;
  const s = host.snapshot();
  for (const ev of s.ev) if (ev.k === "bossDown" && content.units.get(ev.unit)?.kind === "boss") host.slowmo(BOSS_SLOWMO.factor, BOSS_SLOWMO.seconds);
  out.postMessage({ t: "snap", snap: s, alpha: host.alpha, speed: host.speed, paused: host.paused, tickMs: host.tickMs, tickPeakMs: host.tickPeakMs }, [s.en.buffer, s.pr.buffer, s.tw.buffer, s.zn.buffer, s.dr.buffer, s.bm.buffer]);
}
