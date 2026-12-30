// Ein Koop-Raum (Kapitel 12): Lobby, Partie auf dem Server (server-autoritativ, 3.2), Snapshots, Wiederverbinden.
// Die Klasse kennt keine WebSockets, nur `Conn`. So laufen dieselben Abläufe im Server und in den Tests.
import { randomBytes } from "node:crypto";
import type { Content } from "@sim/content";
import { TAG_SPIELER, koopArt, spielart } from "@sim/spielarten";
import { teilungFuer } from "@sim/bereiche";
import type { CommandResult } from "@sim/game";
import { SimHost } from "@sim/host";
import { matchReport, type MatchReport } from "@sim/report";
import { SnapEncoder } from "@sim/net/snapcodec";
import {
  BEREIT_START, CMD_PER_SECOND, EMOTES, HOLD_SECONDS, HOST_COMMANDS, INVALID_LIMIT, MAX_PLAYERS, MIN_PLAYERS, OFFEN_KURZ, OFFEN_START, PLAYER_LOOKS, QUICK_CHAT, ROOM_IDLE_SECONDS,
  type ClientMsg, type LobbyPlayer, type PlayerStatus, type RoomSettings, type RoomView, type ServerMsg, type SpielerKarte, type StartInfo,
  type Mitbringsel,
} from "@sim/net/protocol";
import { mitbringsel, spielerKarte, validCommand } from "./validate";

/**
 * WebSocket-Rahmen (RFC 6455) für eine unmaskierte Binärnachricht vom Server: Kopf und Daten in einem Stück.
 * Alle im Raum bekommen dieselben Bytes. So wird der Rahmen einmal gebaut und je Spieler mit einem einzigen Schreibaufruf verschickt.
 */
export function binaerRahmen(d: Uint8Array): Uint8Array {
  const n = d.length, kopf = n < 126 ? 2 : n < 65536 ? 4 : 10;
  const r = new Uint8Array(kopf + n);
  r[0] = 0x82;
  if (kopf === 2) r[1] = n;
  else if (kopf === 4) { r[1] = 126; r[2] = n >> 8; r[3] = n & 255; }
  else { r[1] = 127; new DataView(r.buffer).setBigUint64(2, BigInt(n)); }
  r.set(d, kopf);
  return r;
}

export interface Conn {
  send(data: string | Uint8Array): void;
  /** Fertig gerahmte Binärnachricht direkt schreiben (ein Rahmen für alle im Raum); fehlt sie, geht es über `send`. */
  sendRahmen?(rahmen: Uint8Array): void;
  close(code: number, reason: string): void;
  /** Noch nicht gesendete Bytes (Gegendruck). */
  readonly buffered: number;
}

export interface Member {
  id: string;
  slot: number;
  name: string;
  mit: Required<Mitbringsel>;
  karte: SpielerKarte;
  token: string;
  conn: Conn | null;
  joinedAt: number;
  status: PlayerStatus;
  ready: boolean;
  ping: number;
  goneAt: number;
  kicked: boolean;
  /** Hat das Schlüsselbild der laufenden Partie bekommen. */
  synced: boolean;
  bucket: number;
  bucketAt: number;
  invalid: number;
  lastSeq: number;
  results: Map<number, CommandResult>;
}

/** Wer zu langsam liest, wird getrennt (er kann sofort wieder einsteigen und bekommt ein Schlüsselbild). */
const MAX_BUFFERED = 2 * 1024 * 1024;
const PING_EVERY = 2000;

export class Room {
  readonly members: Member[] = [];
  hostId = "";
  phase: RoomView["phase"] = "lobby";
  settings: RoomSettings;
  sim: SimHost | null = null;
  private enc: SnapEncoder | null = null;
  private report: MatchReport | null = null;
  private start: StartInfo | null = null;
  private lastStep: number;
  private lastPing = 0;
  private idleSince = 0;
  private lastPhase = "bau";
  closed = false;
  /** Offene Plätze (2–4). */
  plaetze = MAX_PLAYERS;
  /** Öffentlich: über „Schnelles Spiel“ kann jeder dazukommen. */
  offen: boolean;
  /** Wann es losgeht (0 = noch nicht): weil alle bereit sind, und weil ein öffentlicher Raum nicht ewig wartet. */
  private bereitUm = 0;
  private offenUm = 0;
  private startZeigt = -1;
  /** Gesendete Snapshot-Bytes (für Messungen). */
  bytesOut = 0;
  /** Zeit des letzten Aufrufs (Server-Uhr oder Test-Uhr). */
  private t: number;

  constructor(readonly code: string, readonly c: Content, settings: RoomSettings, now: number, /** Entstanden aus „Schnelles Spiel“: Die Uhr läuft ab dem zweiten Spieler. */ private seed: () => number, private schnell = false) {
    this.offen = schnell;
    this.settings = { ...settings };
    this.lastStep = now;
    this.t = now;
  }

  // ---------------- Mitglieder ----------------

  get connected(): Member[] { return this.members.filter((m) => m.conn && m.status === "da"); }
  member(id: string): Member | undefined { return this.members.find((m) => m.id === id); }
  byToken(token: string): Member | undefined { return this.members.find((m) => m.token === token && !m.kicked); }

  /** Raum mit der Tagesaufgabe. */
  get tag(): boolean { return !!spielart(this.settings.art ?? "")?.tag; }
  /** Kann hier noch jemand dazukommen? */
  get frei(): boolean { return !this.closed && this.phase === "lobby" && this.members.length < this.plaetze; }

  /** Neuer Spieler (nur in der Lobby). Gibt das Mitglied oder einen Grund zurück. */
  add(conn: Conn, name: string, mit: Required<Mitbringsel>, now: number, karte = spielerKarte(null)): Member | "voll" | "laeuft" {
    this.t = now;
    if (this.phase !== "lobby") return "laeuft";
    if (this.members.length >= this.plaetze) return "voll";
    let slot = 0;
    while (this.members.some((m) => m.slot === slot)) slot++;
    const m: Member = {
      id: "p" + (slot + 1), slot, name, mit, karte, token: randomBytes(16).toString("hex"), conn, joinedAt: now, status: "da",
      ready: false, ping: 0, goneAt: 0, kicked: false, synced: false, bucket: CMD_PER_SECOND, bucketAt: now, invalid: 0, lastSeq: -1, results: new Map(),
    };
    this.members.push(m);
    this.members.sort((a, b) => a.slot - b.slot);
    if (!this.hostId || !this.member(this.hostId)) this.hostId = m.id;
    this.idleSince = 0;
    this.uhr(now, true);
    this.send(m, { t: "welcome", code: this.code, id: m.id, token: m.token });
    this.broadcastRoom();
    return m;
  }

  /** Wiederverbinden mit Token (3.2): übernimmt alles wieder, bekommt ein Schlüsselbild. */
  rejoin(m: Member, conn: Conn, now: number): void {
    this.t = now;
    if (m.conn && m.conn !== conn) m.conn.close(4000, "Neue Verbindung");
    m.conn = conn;
    m.status = "da";
    m.goneAt = 0;
    m.synced = false;
    m.bucket = CMD_PER_SECOND;
    m.bucketAt = now;
    this.idleSince = 0;
    this.sim?.game.setActive(m.id, true);
    if (!this.connected.some((x) => x.id === this.hostId)) this.hostId = m.id;
    this.send(m, { t: "welcome", code: this.code, id: m.id, token: m.token });
    this.broadcastRoom();
    if (this.phase !== "lobby" && this.start) this.send(m, { t: "start", info: this.start });
    if (this.phase === "spiel") this.sync(m);
    if (this.phase === "ende" && this.report) { this.sync(m); this.send(m, { t: "end", report: this.report }); }
  }

  private sync(m: Member): void {
    if (!this.enc || !m.conn) return;
    m.conn.send(this.enc.keyframe());
    m.synced = true;
  }

  /** Verbindung weg: Türme bleiben 120 s geschützt (3.2). */
  disconnected(m: Member, conn: Conn, now: number): void {
    this.t = now;
    if (m.conn !== conn) return; // schon ersetzt
    m.conn = null;
    m.synced = false;
    if (m.status === "weg") return;
    m.status = "getrennt";
    m.goneAt = now;
    m.ready = false;
    this.sim?.game.setActive(m.id, false);
    this.handOverHost(m.id);
    this.broadcastRoom();
  }

  /** Spieler geht (Verlassen, Entfernen oder Haltezeit abgelaufen). */
  private drop(m: Member, why: "leave" | "kick" | "hold"): void {
    if (this.phase === "lobby") {
      this.members.splice(this.members.indexOf(m), 1);
    } else {
      m.status = "weg";
      m.ready = false;
      const n = this.sim?.game.freezePlayer(m.id) ?? 0;
      const who = m.name;
      if (n) this.notice(why === "hold" ? `${who} ist nicht zurückgekommen. ${n} Türme sind jetzt herrenlos; der Host kann sie übernehmen.` : `${who} hat den Raum verlassen. ${n} Türme sind jetzt herrenlos; der Host kann sie übernehmen.`);
      else this.notice(`${who} hat den Raum verlassen.`);
    }
    if (why === "kick") m.kicked = true;
    const conn = m.conn;
    m.conn = null;
    m.synced = false;
    if (conn && why !== "kick") conn.close(1000, "Raum verlassen");
    this.handOverHost(m.id);
    this.broadcastRoom();
  }

  /** 12.4: Geht der Host, wird der verbundene Spieler mit der längsten Verweildauer Host. */
  private handOverHost(leaving: string): void {
    if (this.hostId !== leaving) return;
    const next = this.connected.filter((m) => m.id !== leaving).sort((a, b) => a.joinedAt - b.joinedAt)[0];
    if (!next) return;
    this.hostId = next.id;
    this.notice(`${next.name} ist jetzt Host.`);
  }

  // ---------------- Nachrichten ----------------

  onMessage(m: Member, msg: ClientMsg, now: number): void {
    this.t = now;
    const host = m.id === this.hostId;
    switch (msg.t) {
      case "cmd": this.command(m, msg.s, msg.cmd, now); return;
      case "pong": { const rtt = now - msg.ts; if (rtt >= 0 && rtt < 60000) m.ping = m.ping ? Math.round(m.ping * 0.6 + rtt * 0.4) : Math.round(rtt); return; }
      case "leave": this.drop(m, "leave"); return;
    }
    if (!this.spend(m, now)) { this.invalid(m); return; }
    switch (msg.t) {
      case "ready":
        m.ready = !!msg.on;
        this.uhr(now);
        this.broadcastRoom();
        return;
      case "ich":
        if (this.phase !== "lobby") return;
        m.mit = mitbringsel(msg);
        m.karte = spielerKarte(msg.karte);
        this.broadcastRoom();
        return;
      case "chat": if (msg.i >= 0 && msg.i < QUICK_CHAT.length) this.broadcast({ t: "chat", from: m.id, i: msg.i }); else this.invalid(m); return;
      case "emote": if (msg.i >= 0 && msg.i < EMOTES.length) this.broadcast({ t: "emote", from: m.id, i: msg.i }); else this.invalid(m); return;
      case "mark":
        if (this.phase === "spiel" && msg.x >= 0 && msg.x <= 32 && msg.y >= 0 && msg.y <= 18) this.broadcast({ t: "mark", from: m.id, x: Math.round(msg.x * 100) / 100, y: Math.round(msg.y * 100) / 100, kind: msg.kind });
        return;
    }
    if (!host) { this.invalid(m); return; }
    switch (msg.t) {
      case "settings": {
        if (this.phase !== "lobby") return;
        const s = msg.settings;
        if (s.teilung) this.settings.teilung = s.teilung;
        // Tagesaufgabe: Karte und Regeln stehen fest
        if (!this.tag) {
          if (s.map !== undefined && this.c.map.has(s.map)) this.settings.map = s.map;
          if (s.mode !== undefined && this.c.mode.has(s.mode)) this.settings.mode = s.mode;
          if (s.mode !== undefined || s.art !== undefined) this.settings.art = koopArt(this.settings.mode, s.art);
        }
        if (s.beute === "verursacher" || s.beute === "geteilt") this.settings.beute = s.beute;
        for (const x of this.members) x.ready = false;
        this.uhr(now, true);
        this.broadcastRoom();
        return;
      }
      case "plaetze":
        if (this.phase !== "lobby") return;
        this.plaetze = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, this.members.length, msg.n));
        this.uhr(now);
        this.broadcastRoom();
        return;
      case "offen":
        if (this.phase !== "lobby") return;
        this.offen = !!msg.on;
        this.uhr(now);
        this.broadcastRoom();
        return;
      case "kick": {
        const t = this.member(msg.id);
        if (!t || t.id === m.id || t.status === "weg") return;
        if (t.conn) { this.send(t, { t: "kicked", text: "Der Host hat dich aus dem Raum entfernt." }); t.conn.close(4001, "Entfernt"); }
        this.drop(t, "kick");
        return;
      }
      case "again": if (this.phase === "ende") { if (this.zuWenige()) return; this.prune(); this.begin(now); } return;
      case "lobby":
        if (this.phase === "ende") {
          this.prune();
          this.phase = "lobby"; this.bereitUm = this.offenUm = 0; this.sim = null; this.enc = null; this.report = null; this.start = null;
          for (const x of this.members) { x.ready = false; x.synced = false; }
          this.broadcastRoom();
        }
        return;
      case "giveup":
        if (this.phase === "spiel" && this.sim) {
          this.report = { ...matchReport(this.sim.game), ergebnis: "niederlage", aufgegeben: true };
          this.phase = "ende";
          this.broadcast({ t: "end", report: this.report });
          this.broadcastRoom();
        }
        return;
      case "speed": if (this.sim && msg.n >= 1 && msg.n <= 3) { this.sim.speed = msg.n; this.broadcastRoom(); } return;
      case "pause": if (this.sim) { this.sim.paused = !!msg.on; this.broadcastRoom(); } return;
    }
  }

  /** Spieler, die weg sind, verlassen nach der Partie den Raum. */
  private prune(): void {
    for (let i = this.members.length - 1; i >= 0; i--) if (this.members[i].status === "weg") this.members.splice(i, 1);
    if (!this.member(this.hostId) && this.connected.length) this.hostId = this.connected.sort((a, b) => a.joinedAt - b.joinedAt)[0].id;
  }

  /** 12.4: höchstens 20 Befehle pro Sekunde und Spieler (Eimer mit Nachfüllung). */
  private spend(m: Member, now: number): boolean {
    m.bucket = Math.min(CMD_PER_SECOND, m.bucket + ((now - m.bucketAt) / 1000) * CMD_PER_SECOND);
    m.bucketAt = now;
    if (m.bucket < 1) return false;
    m.bucket -= 1;
    return true;
  }

  invalid(m: Member): void {
    m.invalid++;
    if (m.invalid >= INVALID_LIMIT && m.conn) {
      const conn = m.conn;
      this.disconnected(m, conn, this.t);
      conn.close(1008, "Zu viele ungültige Nachrichten");
    }
  }

  private command(m: Member, seq: number, raw: unknown, now: number): void {
    // Doppelt gesendet (z. B. nach Wiederverbinden): alte Antwort wiederholen, nicht noch einmal ausführen
    if (seq <= m.lastSeq) { const r = m.results.get(seq); if (r) this.send(m, { t: "res", s: seq, res: r }); return; }
    const reply = (res: CommandResult) => {
      m.lastSeq = seq;
      m.results.set(seq, res);
      if (m.results.size > 64) m.results.delete(m.results.keys().next().value!);
      this.send(m, { t: "res", s: seq, res });
    };
    if (!this.spend(m, now)) { this.invalid(m); reply({ ok: false, grund: "limit", text: "Langsam, langsam: zu viele Befehle auf einmal." }); return; }
    const cmd = validCommand(raw);
    if (!cmd) { this.invalid(m); reply({ ok: false, grund: "format", text: "Unbekannter Befehl." }); return; }
    if (!this.sim || this.phase !== "spiel") { reply({ ok: false, grund: "ende", text: "Gerade läuft keine Partie." }); return; }
    if (HOST_COMMANDS.has(cmd.c) && m.id !== this.hostId) { this.invalid(m); reply({ ok: false, grund: "host", text: "Das darf nur der Host." }); return; }
    cmd.p = m.id;
    reply(this.sim.command(cmd));
  }

  // ---------------- Partie ----------------

  /** Die Tagesaufgabe ist eine Aufgabe für mehrere. */
  private zuWenige(): boolean {
    if (!this.tag || this.connected.length >= TAG_SPIELER) return false;
    this.notice("Die Tagesaufgabe spielt man gemeinsam: Es fehlt noch ein Mitspieler.");
    return true;
  }

  /** Zeitpunkt des Starts, 0 = noch keiner. */
  private get startUm(): number { return this.bereitUm && this.offenUm ? Math.min(this.bereitUm, this.offenUm) : this.bereitUm || this.offenUm; }

  /**
   * Start der Partie: Sind mindestens zwei da und alle bereit, geht es nach kurzer Zeit los.
   * Ein öffentlicher Raum wartet nicht ewig auf den Letzten; kommt jemand dazu oder ändert sich etwas (`neu`), bleibt Zeit zum Ankommen.
   */
  private uhr(now: number, neu = false): void {
    if (this.phase !== "lobby") return;
    const da = this.connected, genug = da.length >= MIN_PLAYERS;
    if (!genug || !da.every((m) => m.ready)) this.bereitUm = 0;
    else if (!this.bereitUm) this.bereitUm = now + BEREIT_START * 1000;
    if (!genug || !this.offen || !(this.schnell || da.some((m) => m.ready))) this.offenUm = 0;
    else {
      if (!this.offenUm) this.offenUm = now + OFFEN_START * 1000;
      if (neu) this.offenUm = Math.max(this.offenUm, now + OFFEN_KURZ * 2000);
      else if (da.length >= MAX_PLAYERS) this.offenUm = Math.min(this.offenUm, now + OFFEN_KURZ * 2000);
    }
    if (this.startUm && now >= this.startUm) this.begin(now);
  }

  /** Sekunden bis zum Start, −1 = steht noch nicht fest. */
  private get startIn(): number { return this.phase === "lobby" && this.startUm ? Math.max(0, Math.ceil((this.startUm - this.t) / 1000)) : -1; }

  private begin(now: number): void {
    if (this.zuWenige()) return;
    const players = this.members.filter((m) => m.status !== "weg").map((m) => ({ id: m.id, name: m.name, farbe: PLAYER_LOOKS[m.slot].farbe, ...m.mit }));
    if (!players.length) return;
    const info: StartInfo = { mapId: this.settings.map, modeId: this.settings.mode, artId: this.settings.art, runSeed: this.seed(), beute: this.settings.beute, teilung: teilungFuer(this.settings.teilung, players.length), players: players.map(({ id, name, farbe }) => ({ id, name, farbe })) };
    this.sim = new SimHost(this.c, { mapId: info.mapId, modeId: info.modeId, artId: info.artId, runSeed: info.runSeed, beute: info.beute, teilung: info.teilung, players });
    this.sim.puffer = {}; // jedes Bild wird sofort kodiert
    for (const m of this.members) if (m.status !== "da") this.sim.game.setActive(m.id, false);
    this.enc = new SnapEncoder(this.c);
    this.enc.encode(this.sim.snapshot());
    this.start = info;
    this.report = null;
    this.phase = "spiel";
    this.lastStep = now;
    this.lastPhase = "bau";
    for (const m of this.members) { m.ready = false; m.lastSeq = -1; m.results.clear(); }
    this.broadcastRoom();
    for (const m of this.connected) { this.send(m, { t: "start", info }); this.sync(m); }
  }

  /** Ein Server-Schritt (alle 50 ms): Simulation, Snapshot, Haltezeiten, Latenz. */
  step(now: number): void {
    this.t = now;
    const dt = Math.min(0.25, Math.max(0, (now - this.lastStep) / 1000));
    this.lastStep = now;
    // Haltezeit abgelaufen: Türme werden herrenlos (bzw. Platz in der Lobby frei)
    for (const m of [...this.members]) if (m.status === "getrennt" && now - m.goneAt >= HOLD_SECONDS * 1000) this.drop(m, "hold");
    this.uhr(now);
    if (this.startIn !== this.startZeigt) { this.startZeigt = this.startIn; this.broadcastRoom(); }
    if (this.phase === "spiel" && this.sim && this.enc) {
      this.sim.advance(dt);
      const g = this.sim.game;
      if (g.phase === "kampf" && this.lastPhase !== "kampf") { for (const m of this.members) m.ready = false; this.broadcastRoom(); }
      this.lastPhase = g.phase;
      const bytes = this.enc.encode(this.sim.snapshot());
      let rahmen: Uint8Array | null = null;
      for (const m of this.members) {
        if (!m.conn || !m.synced) continue;
        if (m.conn.buffered > MAX_BUFFERED) { const c = m.conn; this.disconnected(m, c, now); c.close(1013, "Zu langsam"); continue; }
        if (m.conn.sendRahmen) m.conn.sendRahmen((rahmen ??= binaerRahmen(bytes)));
        else m.conn.send(bytes);
        this.bytesOut += bytes.length;
      }
      if (g.phase === "sieg" || g.phase === "niederlage") {
        this.report = matchReport(g);
        this.phase = "ende";
        this.broadcast({ t: "end", report: this.report });
        this.broadcastRoom();
      }
    }
    if (now - this.lastPing >= PING_EVERY) {
      this.lastPing = now;
      for (const m of this.connected) this.send(m, { t: "ping", ts: now });
      if (this.members.length) this.broadcastRoom();
    }
    // Leere Räume aufräumen (3.2: 30 Minuten ohne aktive Spieler)
    if (!this.members.length) this.closed = true;
    else if (!this.connected.length) {
      if (!this.idleSince) this.idleSince = now;
      if (now - this.idleSince >= ROOM_IDLE_SECONDS * 1000) this.closed = true;
    } else this.idleSince = 0;
  }

  /** Schlüsselbild des Server-Spiegels (für Tests: muss dem Stand jedes Clients entsprechen). */
  mirrorKey(): Uint8Array | null { return this.enc ? this.enc.keyframe() : null; }

  // ---------------- Senden ----------------

  view(): RoomView {
    const now = this.t, startIn = this.startIn;
    return {
      code: this.code,
      phase: this.phase,
      settings: { ...this.settings },
      paused: this.sim?.paused ?? false,
      speed: this.sim?.speed ?? 1,
      plaetze: this.plaetze,
      ...(this.offen ? { offen: true } : {}),
      ...(startIn >= 0 ? { startIn } : {}),
      players: this.members.map((m): LobbyPlayer => ({
        id: m.id, name: m.name, slot: m.slot, host: m.id === this.hostId, ready: m.ready, ping: m.ping, status: m.status, karte: m.karte,
        ...(m.status === "getrennt" ? { hold: Math.max(0, Math.ceil(HOLD_SECONDS - (now - m.goneAt) / 1000)) } : {}),
      })),
    };
  }

  private send(m: Member, msg: ServerMsg): void { if (m.conn) m.conn.send(JSON.stringify(msg)); }
  broadcast(msg: ServerMsg): void { const s = JSON.stringify(msg); for (const m of this.members) if (m.conn) m.conn.send(s); }
  broadcastRoom(): void { this.broadcast({ t: "room", room: this.view() }); }
  notice(text: string): void { this.broadcast({ t: "notice", text }); }

  close(): void {
    for (const m of this.members) if (m.conn) { this.send(m, { t: "fail", grund: "raum", text: "Der Raum wurde geschlossen." }); m.conn.close(4002, "Raum geschlossen"); m.conn = null; }
    this.closed = true;
  }
}
