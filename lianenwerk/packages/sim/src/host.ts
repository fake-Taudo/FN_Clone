// Zeitsteuerung: fester Zeitschritt mit Akkumulator (3.2). Wird im Worker und auf dem Server benutzt.
import type { Content } from "./content";
import { DT, Game, type Command, type CommandResult, type GameOptions } from "./game";
import { restoreGame, type SaveState } from "./save";
import { makeSnapshot, type Snapshot } from "./snapshot";

export const MAX_TICKS_PER_STEP = 6;

export class SimHost {
  game: Game;
  speed = 1;
  paused = false;
  private acc = 0;
  private towerVersion = -1;

  /** Mit Spielstand: die Partie geht in dessen Bauphase weiter (16.2). */
  constructor(c: Content, o: GameOptions, save?: SaveState | null) {
    this.game = save ? restoreGame(c, save, { debug: o.debug }) : new Game(c, o);
  }

  command(cmd: Command): CommandResult { return this.game.command(cmd); }

  /** Echte vergangene Zeit in Sekunden. Gibt die Anzahl ausgeführter Ticks zurück. */
  advance(realSeconds: number): number {
    if (this.paused) { this.acc = 0; return 0; }
    this.acc += Math.min(0.25, Math.max(0, realSeconds)) * this.speed;
    let n = 0;
    while (this.acc >= DT && n < MAX_TICKS_PER_STEP) {
      this.game.tick();
      this.acc -= DT;
      n++;
    }
    if (n >= MAX_TICKS_PER_STEP) this.acc = Math.min(this.acc, DT); // Spirale vermeiden: Rest verwerfen
    return n;
  }

  /** Anteil des angebrochenen Ticks (für Interpolation). */
  get alpha(): number { return Math.min(1, this.acc / DT); }

  snapshot(): Snapshot {
    const s = makeSnapshot(this.game, this.towerVersion);
    this.towerVersion = this.game.towerVersion;
    return s;
  }

  forceTowers(): void { this.towerVersion = -1; }
}
