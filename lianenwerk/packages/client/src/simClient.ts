// Verbindung zur Simulation: im Solo ein Worker, im Koop (Phase 7) der Server. Gleiche Schnittstelle.
import type { Command, CommandResult, GameOptions } from "@sim/game";
import type { MatchReport } from "@sim/report";
import type { SaveState } from "@sim/save";
import type { Snapshot } from "@sim/snapshot";

export interface SimLink {
  start(opts: GameOptions, save?: SaveState | null): void;
  frame(dt: number): void;
  send(cmd: Command): Promise<CommandResult>;
  /** Partiebericht für die Statistik (16.3). */
  report(): Promise<MatchReport>;
  /** Spielstand der Bauphase (nur Solo). */
  onSave: ((s: SaveState) => void) | null;
  setSpeed(n: number): void;
  setPaused(on: boolean): void;
  onSnapshot: ((s: Snapshot, alpha: number) => void) | null;
  /** restore = der Spielstand ließ sich nicht laden. */
  onError: ((msg: string, restore?: boolean) => void) | null;
  dispose(): void;
  readonly speed: number;
  readonly paused: boolean;
  /** Rechenzeit je Sim-Tick in ms (Mittel und Spitze); -1, wenn die Sim woanders läuft (Koop-Server). */
  readonly tickMs: number;
  readonly tickPeakMs: number;
}

export class WorkerLink implements SimLink {
  private w: Worker;
  private waiting = false;
  private pending = 0;
  private req = 1;
  private resolvers = new Map<number, (r: CommandResult) => void>();
  private reports = new Map<number, (r: MatchReport) => void>();
  onSnapshot: ((s: Snapshot, alpha: number) => void) | null = null;
  onError: ((msg: string, restore?: boolean) => void) | null = null;
  onSave: ((s: SaveState) => void) | null = null;
  speed = 1;
  paused = false;
  tickMs = 0;
  tickPeakMs = 0;

  constructor() {
    this.w = new Worker(new URL("./sim.worker.ts", import.meta.url), { type: "module" });
    this.w.onmessage = (ev) => {
      const m = ev.data;
      if (m.t === "snap") {
        this.waiting = false;
        this.tickMs = m.tickMs ?? 0;
        this.tickPeakMs = m.tickPeakMs ?? 0;
        this.onSnapshot?.(m.snap as Snapshot, m.alpha);
      } else if (m.t === "res") {
        this.resolvers.get(m.req)?.(m.res);
        this.resolvers.delete(m.req);
      } else if (m.t === "save") {
        this.onSave?.(m.state as SaveState);
      } else if (m.t === "report") {
        this.reports.get(m.req)?.(m.report);
        this.reports.delete(m.req);
      } else if (m.t === "error") {
        this.onError?.(m.message, !!m.restore);
      }
    };
    this.w.onerror = (e) => this.onError?.(e.message || "Worker-Fehler");
  }

  start(opts: GameOptions, save: SaveState | null = null): void { this.waiting = true; this.w.postMessage({ t: "init", opts, save }); }

  frame(dt: number): void {
    this.pending += dt;
    if (this.waiting) return;
    this.waiting = true;
    this.w.postMessage({ t: "advance", dt: this.pending });
    this.pending = 0;
  }

  send(cmd: Command): Promise<CommandResult> {
    const req = this.req++;
    return new Promise((res) => {
      this.resolvers.set(req, res);
      this.w.postMessage({ t: "cmd", cmd, req });
    });
  }

  report(): Promise<MatchReport> {
    const req = this.req++;
    return new Promise((res) => {
      this.reports.set(req, res);
      this.w.postMessage({ t: "report", req });
    });
  }

  setSpeed(n: number): void { this.speed = n; this.w.postMessage({ t: "speed", speed: n }); }
  setPaused(on: boolean): void { this.paused = on; this.w.postMessage({ t: "pause", on }); }
  dispose(): void { this.w.terminate(); this.resolvers.clear(); this.reports.clear(); }
}
