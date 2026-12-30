// Verwaltet alle Räume und Verbindungen: Einladungscodes, Beitreten, Wiederverbinden, Grenzen (12.1, 12.4).
import { randomInt } from "node:crypto";
import type { Content } from "@sim/content";
import { koopArt, passtSchnell, spielart, tagesId, type SchnellWahl } from "@sim/spielarten";
import { cleanName } from "@sim/net/names";
import {
  CODE_CHARS, CODE_LENGTH, FAIL_TEXT, INVALID_LIMIT, PROTOCOL_VERSION, isRoomCode, normalizeCode,
  type ClientMsg, type FailReason, type RoomSettings, type ServerMsg,
} from "@sim/net/protocol";
import { Freunde } from "./freunde";
import { Room, type Conn, type Member } from "./room";
import { mitbringsel, spielerKarte, validMessage } from "./validate";

export interface LobbyConfig {
  /** 12.4: höchstens so viele Räume gleichzeitig. */
  maxRooms: number;
  clock: () => number;
  /** Startwert einer neuen Partie (Zufall; der Last-Test gibt feste Werte vor). */
  seed: () => number;
  /** Uhrzeit für das Datum der Tagesaufgabe (Tests geben eine feste vor). */
  datum: () => number;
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
  readonly freunde = new Freunde((code) => { const r = this.rooms.get(code); return r?.frei ? { karte: r.settings.map, art: r.settings.art ?? r.settings.mode } : null; });

  constructor(readonly c: Content, cfg: Partial<LobbyConfig> = {}) {
    this.cfg = { maxRooms: 200, clock: Date.now, seed: () => randomInt(1, 2 ** 31 - 1), datum: Date.now, ...cfg };
  }

  private newCode(): string {
    for (;;) {
      let s = "";
      for (let i = 0; i < CODE_LENGTH; i++) s += CODE_CHARS[randomInt(CODE_CHARS.length)];
      if (!this.rooms.has(s)) return s;
    }
  }

  /** Einstellungen eines neuen Raums. Die Tagesaufgabe legt der Server selbst fest (sein Datum zählt), alles andere wird geprüft. */
  private einstellungen(s: RoomSettings): RoomSettings | null {
    if (s.art?.startsWith("tag-")) { const a = spielart(tagesId(this.cfg.datum()))!; return { map: a.karte!, mode: a.stufe, beute: s.beute, art: a.id, teilung: s.teilung ?? "ganz" }; }
    if (!this.c.map.has(s.map) || !this.c.mode.has(s.mode)) return null;
    return { map: s.map, mode: s.mode, beute: s.beute, art: koopArt(s.mode, s.art), teilung: s.teilung ?? "ganz" };
  }

  /** Schnelles Spiel: der öffentliche Raum mit den meisten Wartenden, der zum Wunsch passt. */
  private offener(s: RoomSettings, wunsch: SchnellWahl | "tag"): Room | undefined {
    const passt = (r: Room) => (wunsch === "tag" || r.tag ? wunsch === "tag" && r.settings.art === s.art : passtSchnell(wunsch, this.c.map.get(r.settings.map)!.schwierigkeit, r.settings.art ?? r.settings.mode));
    return [...this.rooms.values()].filter((r) => r.offen && r.frei && r.connected.length > 0 && passt(r))
      .sort((a, b) => b.connected.length - a.connected.length)[0];
  }

  connect(conn: Conn): Client {
    let freund: ReturnType<Freunde["verbinden"]> | null = null;
    let room: Room | null = null;
    let member: Member | null = null;
    let invalid = 0;
    const fail = (grund: FailReason) => conn.send(JSON.stringify({ t: "fail", grund, text: FAIL_TEXT[grund] } satisfies ServerMsg));
    const bad = () => { if (++invalid >= INVALID_LIMIT) conn.close(1008, "Zu viele ungültige Nachrichten"); };

    const enter = (msg: ClientMsg, now: number) => {
      if (msg.t !== "create" && msg.t !== "join" && msg.t !== "rejoin" && msg.t !== "quick") { bad(); fail("format"); return; }
      if (msg.v !== PROTOCOL_VERSION) { fail("version"); return; }
      if (msg.t === "create" || msg.t === "quick") {
        const s = this.einstellungen(msg.settings), quick = msg.t === "quick";
        if (!s) { fail("format"); return; }
        const da = quick ? this.offener(s, msg.wunsch) : undefined;
        if (da) {
          const m = da.add(conn, cleanName(msg.name), mitbringsel(msg), now, spielerKarte(msg.karte));
          if (typeof m === "string") { fail(m); return; }
          room = da; member = m;
          return;
        }
        if (this.rooms.size >= this.cfg.maxRooms) { fail("limit"); return; }
        const code = this.newCode();
        const r = new Room(code, this.c, s, now, this.cfg.seed, quick);
        this.rooms.set(code, r);
        const m = r.add(conn, cleanName(msg.name), mitbringsel(msg), now, spielerKarte(msg.karte));
        if (typeof m === "string") { fail(m); return; }
        room = r; member = m;
        return;
      }
      const code = normalizeCode(msg.code);
      const r = isRoomCode(code) ? this.rooms.get(code) : undefined;
      if (!r || r.closed) { fail("code"); return; }
      if (msg.t === "join") {
        const m = r.add(conn, cleanName(msg.name), mitbringsel(msg), now, spielerKarte(msg.karte));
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
        if (msg.t === "fr-stand" || msg.t === "fr-laden") {
          if (room) { bad(); return; }
          if (msg.t === "fr-stand" && msg.v !== PROTOCOL_VERSION) { fail("version"); return; }
          freund ??= this.freunde.verbinden(conn, this.cfg.clock);
          if (!freund.message(msg)) bad();
          return;
        }
        if (freund) { bad(); return; }
        if (!room || !member) { enter(msg, now); return; }
        if (room.closed || member.conn !== conn) return;
        room.onMessage(member, msg, now);
      },
      close: () => {
        freund?.close();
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

  stats(): { rooms: number; players: number; freunde: number; tickMs: number } {
    let players = 0;
    for (const r of this.rooms.values()) players += r.connected.length;
    const avg = this.tickMs.length ? this.tickMs.reduce((a, b) => a + b, 0) / this.tickMs.length : 0;
    return { rooms: this.rooms.size, players, freunde: this.freunde.anzahl, tickMs: Math.round(avg * 100) / 100 };
  }
}
