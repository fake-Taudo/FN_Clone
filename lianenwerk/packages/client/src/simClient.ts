// Verbindung zur Simulation: im Solo ein Worker, im Koop (Phase 7) der Server. Gleiche Schnittstelle.
import type { Command, CommandResult, GameOptions } from "@sim/game";
import type { Snapshot } from "@sim/snapshot";

export interface SimLink {
  start(opts: GameOptions): void;
  frame(dt: number): void;
  send(cmd: Command): Promise<CommandResult>;
  setSpeed(n: number): void;
  setPaused(on: boolean): void;
  onSnapshot: ((s: Snapshot, alpha: number) => void) | null;
  onError: ((msg: string) => void) | null;
  dispose(): void;
  readonly speed: number;
  readonly paused: boolean;
}

export class WorkerLink implements SimLink {
  private w: Worker;
  private waiting = false;
  private pending = 0;
  private req = 1;
  private resolvers = new Map<number, (r: CommandResult) => void>();
  onSnapshot: ((s: Snapshot, alpha: number) => void) | null = null;
  onError: ((msg: string) => void) | null = null;
  speed = 1;
  paused = false;

  constructor() {
    this.w = new Worker(new URL("./sim.worker.ts", import.meta.url), { type: "module" });
    this.w.onmessage = (ev) => {
      const m = ev.data;
      if (m.t === "snap") {
        this.waiting = false;
        this.onSnapshot?.(m.snap as Snapshot, m.alpha);
      } else if (m.t === "res") {
        this.resolvers.get(m.req)?.(m.res);
        this.resolvers.delete(m.req);
      } else if (m.t === "error") {
        this.onError?.(m.message);
      }
    };
    this.w.onerror = (e) => this.onError?.(e.message || "Worker-Fehler");
  }

  start(opts: GameOptions): void { this.waiting = true; this.w.postMessage({ t: "init", opts }); }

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

  setSpeed(n: number): void { this.speed = n; this.w.postMessage({ t: "speed", speed: n }); }
  setPaused(on: boolean): void { this.paused = on; this.w.postMessage({ t: "pause", on }); }
  dispose(): void { this.w.terminate(); this.resolvers.clear(); }
}
