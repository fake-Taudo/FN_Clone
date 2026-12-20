// Koop-Gegenstück zum Solo-Worker (3.2): Die Simulation läuft auf dem Server. Der Link baut jedes Bild einen Snapshot
// aus dem Spiegel und sagt Bewegungen bis zur geschätzten Server-Zeit voraus; Befehle gehen mit Nummer an den Server.
import type { Command, CommandResult } from "@sim/game";
import type { MatchReport } from "@sim/report";
import type { SaveState } from "@sim/save";
import type { Snapshot } from "@sim/snapshot";
import type { SimLink } from "../simClient";
import type { CoopClient } from "./coopClient";

/** Höchstens so weit (Sekunden) wird über den letzten Snapshot hinaus vorausgesagt. */
const MAX_LEAD = 0.15;

export class NetLink implements SimLink {
  onSnapshot: ((s: Snapshot, alpha: number) => void) | null = null;
  onError: ((msg: string, restore?: boolean) => void) | null = null;
  onSave: ((s: SaveState) => void) | null = null;
  /** Geglättete Server-Zeit in Ticks, zu der gezeichnet wird. */
  renderTick = -1;
  private waiters: { res: (r: MatchReport) => void; rej: (e: Error) => void }[] = [];
  private off: () => void;

  constructor(private cc: CoopClient) {
    this.off = cc.on((m) => {
      if (m.t !== "end") return;
      for (const w of this.waiters.splice(0)) w.res(m.report);
    });
  }

  get speed(): number { return this.cc.room?.speed ?? 1; }
  get paused(): boolean { return this.cc.room?.paused ?? false; }
  /** Die Sim läuft auf dem Server: keine Tick-Zeit im Client. */
  readonly tickMs = -1;
  readonly tickPeakMs = -1;

  /** Die Partie startet der Server (Host drückt „Starten“); hier gibt es nichts zu tun. */
  start(): void { /* läuft schon */ }

  frame(dt: number): void {
    const cc = this.cc;
    const dec = cc.dec;
    if (!dec.ready) return;
    const sp = this.speed;
    const running = !this.paused && cc.open;
    const lead = running ? Math.min(MAX_LEAD, Math.max(0, (performance.now() - cc.lastAt) / 1000)) * 60 * sp : 0;
    const target = cc.lastTick + lead;
    if (this.renderTick < 0 || Math.abs(target - this.renderTick) > 20) this.renderTick = target;
    else {
      // Gleichmäßig weiterlaufen und sanft zur Schätzung ziehen: kein Ruckeln bei schwankender Paketankunft
      if (running) this.renderTick += dt * 60 * sp;
      this.renderTick += (target - this.renderTick) * Math.min(1, dt * 6);
      this.renderTick = Math.min(this.renderTick, cc.lastTick + MAX_LEAD * 60 * sp);
    }
    const s = dec.build(this.renderTick);
    if (s) this.onSnapshot?.(s, 0);
  }

  send(cmd: Command): Promise<CommandResult> { return this.cc.command(cmd); }

  /** Bericht kommt mit der Ende-Nachricht des Servers (oder liegt schon vor). */
  report(): Promise<MatchReport> {
    if (this.cc.report) return Promise.resolve(this.cc.report);
    return new Promise((res, rej) => {
      const w = { res, rej };
      this.waiters.push(w);
      setTimeout(() => { const i = this.waiters.indexOf(w); if (i >= 0) { this.waiters.splice(i, 1); rej(new Error("Kein Bericht")); } }, 10_000);
    });
  }

  /** Vorlauf und Pause bestimmt nur der Host (12.2). */
  setSpeed(n: number): void { if (this.cc.isHost) this.cc.msg({ t: "speed", n }); }
  setPaused(on: boolean): void { if (this.cc.isHost) this.cc.msg({ t: "pause", on }); }

  dispose(): void { this.off(); for (const w of this.waiters.splice(0)) w.rej(new Error("Beendet")); }
}
