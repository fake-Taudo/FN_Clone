// Verwaltet alle Räume und Verbindungen: Einladungscodes, Beitreten, Wiederverbinden, Grenzen (12.1, 12.4).
import { randomInt } from "node:crypto";
import type { Content } from "@sim/content";
import { koopArt } from "@sim/spielarten";
import { cleanName } from "@sim/net/names";
import {
  CODE_CHARS, CODE_LENGTH, FAIL_TEXT, INVALID_LIMIT, PROTOCOL_VERSION, isRoomCode, normalizeCode,
  type ClientMsg, type FailReason, type ServerMsg,
} from "@sim/net/protocol";
import { Room, type Conn, type Member } from "./room";
import { validMessage } from "./validate";

export interface LobbyConfig {
  /** 12.4: höchstens so viele Räume gleichzeitig. */
  maxRooms: number;
  clock: () => number;
  /** Startwert einer neuen Partie (Zufall; der Last-Test gibt feste Werte vor). */
  seed: () => number;
}

/** Eine Verbindung vor und nach dem Beitritt. */
export interface Client {
  message(data: string | Uint8Array): void;
  close(): void;
}

export class Lobby {
  readonly rooms = new Map<string, Room>();
  readonly cfg: LobbyConfig;
  /** Dauer der letzten Schritte (ms), für /health und den Last-Test. */
  tickMs: number[] = [];

  constructor(readonly c: Content, cfg: Partial<LobbyConfig> = {}) {
    this.cfg = { maxRooms: 200, clock: Date.now, seed: () => randomInt(1, 2 ** 31 - 1), ...cfg };
  }

  private newCode(): string {
    for (;;) {
      let s = "";
      for (let i = 0; i < CODE_LENGTH; i++) s += CODE_CHARS[randomInt(CODE_CHARS.length)];
      if (!this.rooms.has(s)) return s;
    }
  }

  connect(conn: Conn): Client {
    let room: Room | null = null;
    let member: Member | null = null;
    let invalid = 0;
    const fail = (grund: FailReason) => conn.send(JSON.stringify({ t: "fail", grund, text: FAIL_TEXT[grund] } satisfies ServerMsg));
    const bad = () => { if (++invalid >= INVALID_LIMIT) conn.close(1008, "Zu viele ungültige Nachrichten"); };

    const enter = (msg: ClientMsg, now: number) => {
      if (msg.t !== "create" && msg.t !== "join" && msg.t !== "rejoin") { bad(); fail("format"); return; }
      if (msg.v !== PROTOCOL_VERSION) { fail("version"); return; }
      if (msg.t === "create") {
        if (this.rooms.size >= this.cfg.maxRooms) { fail("limit"); return; }
        const s = msg.settings;
        if (!this.c.map.has(s.map) || !this.c.mode.has(s.mode)) { fail("format"); return; }
        const code = this.newCode();
        const r = new Room(code, this.c, { map: s.map, mode: s.mode, beute: s.beute, art: koopArt(s.mode, s.art) }, now, this.cfg.seed);
        this.rooms.set(code, r);
        const m = r.add(conn, cleanName(msg.name), msg.towers, now);
        if (typeof m === "string") { fail(m); return; }
        room = r; member = m;
        return;
      }
      const code = normalizeCode(msg.code);
      const r = isRoomCode(code) ? this.rooms.get(code) : undefined;
      if (!r || r.closed) { fail("code"); return; }
      if (msg.t === "join") {
        const m = r.add(conn, cleanName(msg.name), msg.towers, now);
        if (typeof m === "string") { fail(m); return; }
        room = r; member = m;
        return;
      }
      const m = r.byToken(msg.token);
      if (!m || m.status === "weg") { fail("token"); return; }
      r.rejoin(m, conn, now);
      room = r; member = m;
    };

    return {
      message: (data) => {
        const now = this.cfg.clock();
        let msg: ClientMsg | null = null;
        if (typeof data === "string") { try { msg = validMessage(JSON.parse(data)); } catch { msg = null; } }
        if (!msg) { if (room && member) room.invalid(member); else bad(); return; }
        if (!room || !member) { enter(msg, now); return; }
        if (room.closed || member.conn !== conn) return;
        room.onMessage(member, msg, now);
      },
      close: () => {
        if (room && member) room.disconnected(member, conn, this.cfg.clock());
      },
    };
  }

  /** Ein Schritt für alle Räume (alle 50 ms). */
  tick(): number {
    const t0 = performance.now();
    const now = this.cfg.clock();
    for (const [code, r] of this.rooms) {
      if (r.closed) { this.rooms.delete(code); continue; }
      try { r.step(now); }
      catch (err) {
        // Ein kaputter Raum darf den Server nicht mitreißen
        console.error(`Raum ${code}:`, err);
        r.close();
        this.rooms.delete(code);
      }
      if (r.closed) this.rooms.delete(code);
    }
    const ms = performance.now() - t0;
    this.tickMs.push(ms);
    if (this.tickMs.length > 200) this.tickMs.shift();
    return ms;
  }

  stats(): { rooms: number; players: number; tickMs: number } {
    let players = 0;
    for (const r of this.rooms.values()) players += r.connected.length;
    const avg = this.tickMs.length ? this.tickMs.reduce((a, b) => a + b, 0) / this.tickMs.length : 0;
    return { rooms: this.rooms.size, players, tickMs: Math.round(avg * 100) / 100 };
  }
}
