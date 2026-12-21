// Performance-Overlay (18): mit ?perf=1 in der Adresse. FPS, Frame-Zeit (Mittel und 95. Perzentil),
// Entitäten, Partikel, Sim-Tick-Zeit, Auflösungsstufe und (wo der Browser es verrät) Speicher.
import { TEXTS, fill } from "@sim/texts";

export interface PerfInfo {
  enemies: number;
  projectiles: number;
  towers: number;
  zones: number;
  particles: number;
  /** ms je Sim-Tick (Mittel, Spitze); -1 = Sim läuft auf dem Server. */
  tickMs: number;
  tickPeakMs: number;
  dprCap: number;
  quality: string;
  speed: number;
}

/** Ist das Overlay per Adresse angefordert? */
export function perfRequested(search = typeof location !== "undefined" ? location.search : ""): boolean {
  return new URLSearchParams(search).get("perf") === "1";
}

/** Mittel und 95. Perzentil einer Liste von Frame-Zeiten in ms. */
export function frameStats(ms: readonly number[]): { avg: number; p95: number } {
  if (!ms.length) return { avg: 0, p95: 0 };
  const s = [...ms].sort((a, b) => a - b);
  return { avg: ms.reduce((a, x) => a + x, 0) / ms.length, p95: s[Math.min(s.length - 1, Math.ceil(0.95 * s.length) - 1)] };
}

const WINDOW = 120;

export class PerfOverlay {
  readonly el: HTMLDivElement;
  private frames: number[] = [];
  private nextAt = 0;
  private frameCount = 0;
  private windowStart = 0;

  constructor(parent: HTMLElement) {
    this.el = document.createElement("div");
    this.el.className = "perf-overlay";
    this.el.setAttribute("aria-hidden", "true");
    parent.appendChild(this.el);
  }

  /** Jeden Frame aufrufen; aktualisiert den Text zweimal pro Sekunde. */
  frame(now: number, dt: number, info: PerfInfo): void {
    this.frames.push(dt * 1000);
    if (this.frames.length > WINDOW) this.frames.shift();
    this.frameCount++;
    if (!this.windowStart) this.windowStart = now;
    if (now < this.nextAt) return;
    const span = Math.max(1e-3, now - this.windowStart);
    const fps = this.frameCount / span;
    this.frameCount = 0;
    this.windowStart = now;
    this.nextAt = now + 0.5;
    const st = frameStats(this.frames);
    const mem = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
    const lines = [
      `FPS ${fps.toFixed(0)} · Frame Ø ${st.avg.toFixed(1)} ms · P95 ${st.p95.toFixed(1)} ms`,
      info.tickMs < 0 ? "Tick: Server" : `Tick Ø ${info.tickMs.toFixed(2)} ms · Spitze ${info.tickPeakMs.toFixed(2)} ms · ×${info.speed}`,
      fill(TEXTS.ui.perf.zeile, { ballons: info.enemies, geschosse: info.projectiles, tuerme: info.towers, zonen: info.zones }),
      `Entitäten ${info.enemies + info.projectiles + info.towers + info.zones} · Partikel ${info.particles}`,
      `Auflösung ≤ ${info.dprCap}× · Qualität ${info.quality}${mem ? ` · Speicher ${(mem.usedJSHeapSize / 1048576).toFixed(0)} MB` : ""}`,
    ];
    this.el.textContent = lines.join("\n");
  }

  dispose(): void { this.el.remove(); }
}
