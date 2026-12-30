// Verbindung zum Koop-Server (12.4): Server wecken, verbinden, bei Abbruch mit Backoff 1/2/4/8 s wiederverbinden,
// Befehle mit laufender Nummer (der Server führt jede Nummer nur einmal aus), Snapshots in den Decoder.
// Die Verbindung lebt über Lobby, Partie und Statistik hinweg; Bildschirme melden sich nur an und ab.
import type { Content } from "@sim/content";
import type { Command, CommandResult } from "@sim/game";
import type { MatchReport } from "@sim/report";
import {
  FAIL_TEXT, HOLD_SECONDS, PROTOCOL_VERSION,
  type ClientMsg, type FailReason, type Mitbringsel, type RoomSettings, type RoomView, type ServerMsg, type SpielerKarte, type StartInfo,
} from "@sim/net/protocol";
import type { SchnellWahl } from "@sim/spielarten";
import { SnapDecoder } from "@sim/net/snapcodec";
import { healthUrl } from "../appInfo";

export type CoopState = "aus" | "wecken" | "verbinden" | "offen" | "getrennt" | "beendet";

export interface CoopStatus {
  state: CoopState;
  text: string;
  /** Fortschritt beim Wecken (0–1). */
  progress?: number;
}

/** Wartezeiten zwischen den Wiederverbindungs-Versuchen (12.4). */
export const RETRY_SECONDS = [1, 2, 4, 8];
/** Wie lange der Weckversuch höchstens dauert. */
const WAKE_LIMIT_MS = 90_000;
/** Antwortet der Server so lange nicht auf einen Befehl, gilt er als verloren. */
const COMMAND_TIMEOUT_MS = 8000;

/** Womit ein Spieler in einen Raum kommt. */
export interface Ausweis extends Mitbringsel { name: string; karte: SpielerKarte }

type Hello = Extract<ClientMsg, { t: "create" | "join" | "quick" }>;
type Pending = { msg: ClientMsg; res: (r: CommandResult) => void; at: number };

/** Hat der Browser WebSockets? (17: sonst ist Koop mit Meldung abgeschaltet.) */
export function hasWebSocket(): boolean { return typeof WebSocket === "function"; }

export class CoopClient {
  status: CoopStatus = { state: "aus", text: "" };
  id = "";
  token = "";
  code = "";
  room: RoomView | null = null;
  startInfo: StartInfo | null = null;
  report: MatchReport | null = null;
  dec: SnapDecoder;
  /** Letzter Server-Tick und Ankunftszeit (performance.now, ms), für die Zeitschätzung beim Zeichnen. */
  lastTick = 0;
  lastAt = 0;
  /** Empfangene Snapshot-Bytes (für die Anzeige im Leistungs-Overlay). */
  bytesIn = 0;
  private ws: WebSocket | null = null;
  private seq = 0;
  private pending = new Map<number, Pending>();
  private listeners = new Set<(m: ServerMsg) => void>();
  private statusListeners = new Set<(s: CoopStatus) => void>();
  private hello: Hello | null = null;
  private retry = 0;
  private retryTimer = 0;
  private lostAt = 0;
  private woke = false;
  private waking = false;
  private stopped = false;
  private sweep: number;

  constructor(private c: Content, readonly url: string) {
    this.dec = new SnapDecoder(c);
    this.sweep = window.setInterval(() => this.sweepCommands(), 1000);
  }

  // ---------------- Abos ----------------

  on(fn: (m: ServerMsg) => void): () => void { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  onStatus(fn: (s: CoopStatus) => void): () => void { this.statusListeners.add(fn); return () => this.statusListeners.delete(fn); }

  get isHost(): boolean { return !!this.room?.players.find((p) => p.id === this.id)?.host; }
  get open(): boolean { return this.status.state === "offen"; }

  private setStatus(s: CoopStatus): void {
    this.status = s;
    for (const fn of this.statusListeners) fn(s);
  }

  // ---------------- Raum ----------------

  create(wer: Ausweis, settings: RoomSettings): void {
    this.enter({ t: "create", v: PROTOCOL_VERSION, ...wer, settings });
  }

  /** Schnelles Spiel: in einen passenden öffentlichen Raum oder, wenn keiner wartet, einen neuen aufmachen. */
  quick(wer: Ausweis, settings: RoomSettings, wunsch: SchnellWahl | "tag"): void {
    this.enter({ t: "quick", v: PROTOCOL_VERSION, ...wer, settings, wunsch });
  }

  join(code: string, wer: Ausweis): void {
    this.enter({ t: "join", v: PROTOCOL_VERSION, code, ...wer });
  }

  private enter(hello: Hello): void {
    this.hello = hello;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) { this.raw(hello); return; }
    if (!this.waking && !this.ws) void this.connectFirst();
  }

  /** Steuer-Nachricht an den Server (Lobby, Chat, Pause …). */
  msg(m: ClientMsg): void { this.raw(m); }

  /** Befehl an die Simulation; die Antwort kommt mit derselben Nummer zurück. */
  command(cmd: Command): Promise<CommandResult> {
    const s = ++this.seq;
    const msg: ClientMsg = { t: "cmd", s, cmd };
    return new Promise((res) => {
      this.pending.set(s, { msg, res, at: performance.now() });
      if (this.open) this.raw(msg);
    });
  }

  /** Raum verlassen und Verbindung schließen. */
  leave(): void {
    if (this.stopped) return;
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.id) this.raw({ t: "leave" });
    this.stop("aus", "");
  }

  dispose(): void { this.leave(); }

  // ---------------- Verbindung ----------------

  private async connectFirst(): Promise<void> {
    if (!this.woke && !(await this.wake())) return;
    this.connect();
  }

  /** Render-Gratis-Dienste schlafen: /health abfragen, bis der Server antwortet (12.4 „Server wird geweckt …“). */
  private async wake(): Promise<boolean> {
    this.waking = true;
    const url = healthUrl(this.url);
    const t0 = performance.now();
    this.setStatus({ state: "verbinden", text: "Verbinde mit dem Koop-Server …" });
    const tick = window.setInterval(() => {
      const ms = performance.now() - t0;
      if (ms < 1500 || this.stopped) return;
      this.setStatus({ state: "wecken", text: "Server wird geweckt … das kann bis zu einer Minute dauern.", progress: Math.min(0.97, ms / 60_000) });
    }, 250);
    try {
      while (!this.stopped && performance.now() - t0 < WAKE_LIMIT_MS) {
        const ctrl = new AbortController();
        const to = window.setTimeout(() => ctrl.abort(), 15_000);
        try {
          // „no-cors“: Es zählt nur, dass überhaupt eine Antwort kommt; so stört keine Herkunftsprüfung.
          await fetch(url, { mode: "no-cors", cache: "no-store", signal: ctrl.signal });
          this.woke = true;
          return true;
        } catch { /* schläft noch oder ist nicht erreichbar */ }
        finally { clearTimeout(to); }
        await sleep(2000);
      }
      if (!this.stopped) this.stop("beendet", "Der Koop-Server antwortet gerade nicht. Versuch es später noch einmal. Solo geht jederzeit.");
      return false;
    } finally {
      clearInterval(tick);
      this.waking = false;
    }
  }

  private connect(): void {
    if (this.stopped) return;
    let ws: WebSocket;
    try { ws = new WebSocket(this.url); } catch { this.closed(1006); return; }
    ws.binaryType = "arraybuffer";
    this.ws = ws;
    ws.onopen = () => {
      if (this.ws !== ws) return;
      if (this.token) this.raw({ t: "rejoin", v: PROTOCOL_VERSION, code: this.code, token: this.token });
      else if (this.hello) { this.raw(this.hello); this.setStatus({ state: "offen", text: "" }); }
      else this.setStatus({ state: "offen", text: "" });
    };
    ws.onmessage = (ev) => { if (this.ws === ws) this.receive(ev.data); };
    ws.onclose = (ev) => { if (this.ws !== ws) return; this.ws = null; this.closed(ev.code); };
    ws.onerror = () => { /* onclose folgt */ };
  }

  private closed(code: number): void {
    if (this.stopped) return;
    // Endgültig: entfernt, Raum zu, zu viele ungültige Nachrichten, in einem anderen Tab neu verbunden
    if (code === 4001) { this.stop("beendet", "Der Host hat dich aus dem Raum entfernt."); return; }
    if (code === 4002) { this.stop("beendet", FAIL_TEXT.raum); return; }
    if (code === 4000) { this.stop("beendet", "Du bist in einem anderen Fenster mit diesem Raum verbunden."); return; }
    if (code === 1008) { this.stop("beendet", "Die Verbindung wurde getrennt (zu viele ungültige Nachrichten)."); return; }
    if (!this.lostAt) this.lostAt = performance.now();
    const away = performance.now() - this.lostAt;
    const limit = this.token ? HOLD_SECONDS * 1000 : 20_000;
    if (away > limit) {
      this.stop("beendet", this.token ? "Die Verbindung ist zu lange weg. Deine Türme sind jetzt herrenlos." : "Keine Verbindung zum Koop-Server.");
      return;
    }
    const wait = RETRY_SECONDS[Math.min(this.retry, RETRY_SECONDS.length - 1)];
    this.retry++;
    this.setStatus({ state: "getrennt", text: `Verbindung verloren. Versuche, wieder zu verbinden … (Versuch ${this.retry})` });
    clearTimeout(this.retryTimer);
    this.retryTimer = window.setTimeout(() => this.connect(), wait * 1000);
  }

  private stop(state: CoopState, text: string): void {
    this.stopped = true;
    clearTimeout(this.retryTimer);
    clearInterval(this.sweep);
    const ws = this.ws;
    this.ws = null;
    if (ws) { ws.onclose = null; ws.onmessage = null; try { ws.close(1000); } catch { /* schon zu */ } }
    for (const p of this.pending.values()) p.res({ ok: false, grund: "netz", text: "Keine Verbindung zum Server." });
    this.pending.clear();
    this.setStatus({ state, text });
  }

  private raw(m: ClientMsg): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m));
  }

  private receive(data: unknown): void {
    if (data instanceof ArrayBuffer) {
      const u8 = new Uint8Array(data);
      this.bytesIn += u8.length;
      try {
        const r = this.dec.apply(u8);
        this.lastTick = r.tick;
        this.lastAt = performance.now();
      } catch (err) {
        // Kaputtes Paket: neu verbinden, das Wiederverbinden bringt ein frisches Schlüsselbild
        console.error("Snapshot nicht lesbar", err);
        this.ws?.close(4003);
      }
      return;
    }
    let m: ServerMsg;
    try { m = JSON.parse(String(data)) as ServerMsg; } catch { return; }
    switch (m.t) {
      case "welcome": {
        this.id = m.id; this.token = m.token; this.code = m.code;
        this.retry = 0; this.lostAt = 0;
        this.setStatus({ state: "offen", text: "" });
        // Unbeantwortete Befehle noch einmal schicken; doppelte Nummern führt der Server nicht erneut aus
        for (const p of this.pending.values()) { p.at = performance.now(); this.raw(p.msg); }
        break;
      }
      case "room": this.room = m.room; break;
      // Neue Partie (oder Wiederverbinden): frischer Decoder, das Schlüsselbild folgt direkt danach
      case "start": this.startInfo = m.info; this.report = null; this.dec = new SnapDecoder(this.c); break;
      case "res": { const p = this.pending.get(m.s); if (p) { this.pending.delete(m.s); p.res(m.res); } break; }
      case "ping": this.raw({ t: "pong", ts: m.ts }); break;
      case "end": this.report = m.report; break;
      case "fail":
        if (m.grund === "token") { this.stop("beendet", m.text); return; }
        if (!this.id) this.hello = null;
        break;
      default: break;
    }
    for (const fn of this.listeners) fn(m);
  }

  private sweepCommands(): void {
    if (!this.open) return;
    const now = performance.now();
    for (const [s, p] of this.pending) {
      if (now - p.at < COMMAND_TIMEOUT_MS) continue;
      this.pending.delete(s);
      p.res({ ok: false, grund: "netz", text: "Der Server hat nicht geantwortet. Versuch es noch einmal." });
    }
  }
}

/** Freundlicher Text zu einem Fehlergrund beim Beitreten. */
export function failText(grund: FailReason, text?: string): string { return text || FAIL_TEXT[grund] || "Das hat nicht geklappt."; }

function sleep(ms: number): Promise<void> { return new Promise((r) => setTimeout(r, ms)); }
