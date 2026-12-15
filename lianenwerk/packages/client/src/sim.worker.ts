// Solo: Die Simulation läuft in diesem Worker, damit das Rendering nie blockiert.
import { loadContent } from "@sim/data";
import { SimHost } from "@sim/host";
import type { Command, GameOptions } from "@sim/game";

type In =
  | { t: "init"; opts: GameOptions }
  | { t: "advance"; dt: number }
  | { t: "cmd"; cmd: Command; req: number }
  | { t: "speed"; speed: number }
  | { t: "pause"; on: boolean };

let host: SimHost | null = null;
const content = loadContent();

self.onmessage = (ev: MessageEvent<In>) => {
  const m = ev.data;
  try {
    if (m.t === "init") {
      host = new SimHost(content, m.opts);
      host.forceTowers();
      post();
      return;
    }
    if (!host) return;
    if (m.t === "advance") { host.advance(m.dt); post(); }
    else if (m.t === "cmd") {
      const res = host.command(m.cmd);
      (self as unknown as Worker).postMessage({ t: "res", req: m.req, res });
    } else if (m.t === "speed") host.speed = m.speed;
    else if (m.t === "pause") host.paused = m.on;
  } catch (err) {
    (self as unknown as Worker).postMessage({ t: "error", message: String(err instanceof Error ? err.stack || err.message : err) });
  }
};

function post() {
  if (!host) return;
  const s = host.snapshot();
  (self as unknown as Worker).postMessage({ t: "snap", snap: s, alpha: host.alpha, speed: host.speed, paused: host.paused }, [s.en.buffer, s.pr.buffer, s.tw.buffer, s.zn.buffer, s.dr.buffer, s.bm.buffer]);
}
