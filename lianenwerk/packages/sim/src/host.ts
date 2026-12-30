// Zeitsteuerung: fester Zeitschritt mit Akkumulator (3.2). Wird im Worker und auf dem Server benutzt.
import type { Content } from "./content";
import { DT, Game, type Command, type CommandResult, type GameOptions } from "./game";
import { captureState, restoreGame, type SaveState } from "./save";
import { makeSnapshot, type SnapPuffer, type Snapshot } from "./snapshot";

export const MAX_TICKS_PER_STEP = 6;

export class SimHost {
  game: Game;
  speed = 1;
  paused = false;
  private acc = 0;
  private towerVersion = -1;
  /** Gesetzt (Koop-Server): Zustandsbilder teilen sich ihre Felder und gelten nur bis zum nächsten. */
  puffer: SnapPuffer | undefined;
  /** Zeitlupe (15.3: Boss-Tod 0,6 s auf ×0,4): Faktor und verbleibende Echtzeit. */
  private slowF = 1;
  private slowT = 0;
  /** Rechenzeit je Tick in ms: gleitendes Mittel und Spitze der letzten Sekunde (für ?perf=1). */
  tickMs = 0;
  tickPeakMs = 0;
  private peakAge = 0;

  /** Mit Spielstand: die Partie geht in dessen Bauphase weiter (16.2). */
  constructor(c: Content, o: GameOptions, save?: SaveState | null) {
    this.game = save ? restoreGame(c, save, { debug: o.debug, vorrat: o.vorrat }) : new Game(c, o);
    if (this.game.mode.ohnePause) this.game.onWechsel = () => { this.wechsel = captureState(this.game); };
  }

  /** Aplatzolypse kennt keine Bauphase: Hier liegt der Stand vom Beginn der laufenden Runde. */
  private wechsel: SaveState | null = null;
  /** Spielstand der Bauphase (in der Aplatzolypse: vom letzten Rundenwechsel), sonst null. */
  stand(): SaveState | null { return captureState(this.game) ?? (this.game.phase === "kampf" ? this.wechsel : null); }

  command(cmd: Command): CommandResult { return this.game.command(cmd); }

  /** Echte vergangene Zeit in Sekunden. Gibt die Anzahl ausgeführter Ticks zurück. */
  advance(realSeconds: number): number {
    if (this.paused) { this.acc = 0; return 0; }
    const real = Math.min(0.25, Math.max(0, realSeconds));
    const slow = this.slowT > 0 ? this.slowF : 1;
    this.slowT = this.slowT - real > 1e-6 ? this.slowT - real : 0;
    this.acc += real * this.speed * slow;
    let n = 0;
    while (this.acc >= DT && n < MAX_TICKS_PER_STEP) {
      const t0 = performance.now();
      this.game.tick();
      const ms = performance.now() - t0;
      this.tickMs = this.tickMs ? this.tickMs * 0.95 + ms * 0.05 : ms;
      if (ms > this.tickPeakMs || this.peakAge > 60) { this.tickPeakMs = ms; this.peakAge = 0; }
      this.peakAge++;
      this.acc -= DT;
      n++;
    }
    if (n >= MAX_TICKS_PER_STEP) this.acc = Math.min(this.acc, DT); // Spirale vermeiden: Rest verwerfen
    return n;
  }

  /** Anteil des angebrochenen Ticks (für Interpolation). */
  get alpha(): number { return Math.min(1, this.acc / DT); }

  snapshot(): Snapshot {
    const s = makeSnapshot(this.game, this.towerVersion, this.puffer);
    this.towerVersion = this.game.towerVersion;
    return s;
  }

  forceTowers(): void { this.towerVersion = -1; }

  /** Zeitlupe für `realSeconds` Sekunden Echtzeit (nur Solo; der Koop-Server nutzt sie nicht). */
  slowmo(factor: number, realSeconds: number): void { this.slowF = factor; this.slowT = realSeconds; }

  /** Läuft gerade eine Zeitlupe? (Faktor für Darstellung und Ton) */
  get timeScale(): number { return this.slowT > 0 ? this.slowF : 1; }
}
