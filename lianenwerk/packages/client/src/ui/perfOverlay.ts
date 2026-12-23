// Leistungsanzeige (18): Schalter in den Einstellungen unter „Grafik“ oder ?perf=1 in der Adresse. FPS, Frame-Zeit (Mittel und 95. Perzentil),
// Entitäten, Partikel, Sim-Tick-Zeit, Auflösungsstufe und (wo der Browser es verrät) Speicher.
import { TEXTS, fill } from "@sim/texts";
import type { Settings } from "../store/settings";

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

/** ?perf=1 gilt, bis der Schalter in den Einstellungen das erste Mal betätigt wird. */
let perAdresse: boolean | null = null;
/** Soll die Anzeige zu sehen sein? */
export const leistungAn = (s: Readonly<Settings>): boolean => (perAdresse ??= perfRequested()) || s.grafik.leistungsanzeige;
export function adresseVergessen(): void { perAdresse = false; }

/** Mittel und 95. Perzentil einer Liste von Frame-Zeiten in ms. */
export function frameStats(ms: readonly number[]): { avg: number; p95: number } {
  if (!ms.length) return { avg: 0, p95: 0 };
  const s = [...ms].sort((a, b) => a - b);
  return { avg: ms.reduce((a, x) => a + x, 0) / ms.length, p95: s[Math.min(s.length - 1, Math.ceil(0.95 * s.length) - 1)] };
}

const WINDOW = 120;
const zahl = (n: number, stellen: number): string => n.toFixed(stellen).replace(".", ",");

export class PerfOverlay {
  readonly el: HTMLDivElement;
  private haupt = document.createElement("div");
  /** Nebenwerte: auf dem Handy ausgeblendet (style.css). */
  private neben = document.createElement("div");
  private frames: number[] = [];
  private nextAt = 0;
  private frameCount = 0;
  private windowStart = 0;

  constructor(parent: HTMLElement) {
    this.el = document.createElement("div");
    this.el.className = "perf-overlay";
    this.el.setAttribute("aria-hidden", "true");
    this.neben.className = "neben";
    this.el.append(this.haupt, this.neben);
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
    // Kurze Zeilen: Die Anzeige steht unter Leben und Bananen und soll dort schmal bleiben
    const lines = [
      `FPS ${fps.toFixed(0)} · Tempo ×${info.speed}`,
      `Frame Ø ${zahl(st.avg, 1)} ms · P95 ${zahl(st.p95, 1)} ms`,
      info.tickMs < 0 ? "Tick: Server" : `Tick Ø ${zahl(info.tickMs, 2)} ms · Spitze ${zahl(info.tickPeakMs, 2)} ms`,
      fill(TEXTS.ui.perf.zeile, { ballons: info.enemies, geschosse: info.projectiles, tuerme: info.towers, zonen: info.zones }),
    ];
    const neben = [
      `Entitäten ${info.enemies + info.projectiles + info.towers + info.zones} · Partikel ${info.particles}`,
      `Auflösung ≤ ${zahl(info.dprCap, info.dprCap % 1 ? 1 : 0)}× · Qualität ${info.quality}`,
      ...(mem ? [`Speicher ${(mem.usedJSHeapSize / 1048576).toFixed(0)} MB`] : []),
    ];
    this.haupt.textContent = lines.join("\n") + "\n";
    this.neben.textContent = neben.join("\n");
  }

  dispose(): void { this.el.remove(); }
}
