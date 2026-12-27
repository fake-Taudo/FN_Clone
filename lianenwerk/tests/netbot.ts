// Test-Spieler für den Koop-Server: echte WebSocket-Verbindung, eigener Snapshot-Decoder.
import WebSocket from "ws";
import type { Command, CommandResult } from "@sim/game";
import type { MatchReport } from "@sim/report";
import { BEREIT_START, PROTOCOL_VERSION, type ClientMsg, type RoomSettings, type RoomView, type ServerMsg } from "@sim/net/protocol";
import { MSG_KEY, SnapDecoder } from "@sim/net/snapcodec";
import { startServer, type RunningServer } from "../packages/server/src/server";
import type { LobbyConfig } from "../packages/server/src/lobby";
import { content } from "./helpers";

export const ALL_TOWERS = content.towers.map((t) => t.id);

/** Server mit Test-Uhr: Schritte laufen nur, wenn der Test `step` aufruft. */
export async function testServer(maxRooms = 200, lobby: Partial<LobbyConfig> = {}) {
  const clock = { now: 1_000_000 };
  const srv: RunningServer = await startServer({ port: 0, origins: [], manualTick: true, lobby: { maxRooms, clock: () => clock.now, ...lobby } });
  const flush = () => new Promise<void>((r) => setTimeout(r, 2));
  return {
    srv, clock, flush,
    /** n Schritte à 50 ms; zwischendurch dürfen die Nachrichten fließen. */
    async step(n = 1) { for (let i = 0; i < n; i++) { clock.now += 50; srv.lobby.tick(); await flush(); } },
    room(code: string) { return srv.lobby.rooms.get(code)!; },
  };
}

/** Alle melden „Bereit!“; nach kurzer Zeit startet die Partie. */
export async function losMitAllen(all: Bot[], t: { clock: { now: number }; step(): Promise<void>; room(code: string): { phase: string; members: { ready: boolean; conn: unknown }[] } }): Promise<void> {
  const r = t.room(all[0].code);
  for (const b of all) b.send({ t: "ready", on: true });
  await until(() => r.phase !== "lobby" || r.members.every((m) => m.ready || !m.conn), () => t.step());
  if (r.phase === "lobby") t.clock.now += BEREIT_START * 1000;
  await until(() => all.every((b) => b.dec.ready && !!b.last("start")), () => t.step());
}

export class Bot {
  ws!: WebSocket;
  msgs: ServerMsg[] = [];
  dec = new SnapDecoder(content);
  id = "";
  token = "";
  code = "";
  room: RoomView | null = null;
  results = new Map<number, CommandResult>();
  report: MatchReport | null = null;
  seq = 0;
  keys = 0;
  bytes = 0;
  closedCode = 0;
  fails: string[] = [];
  /** Verbindung offen und noch nicht beendet. */
  open = false;

  static async connect(port: number): Promise<Bot> {
    const b = new Bot();
    await b.reconnectRaw(port);
    return b;
  }

  async reconnectRaw(port: number): Promise<void> {
    this.ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
    this.ws.binaryType = "nodebuffer";
    this.ws.on("message", (data, isBinary) => {
      if (isBinary) {
        const u8 = new Uint8Array(data as Buffer);
        this.bytes += u8.length;
        if (u8[0] === MSG_KEY) this.keys++;
        this.dec.apply(u8);
        return;
      }
      const m = JSON.parse((data as Buffer).toString()) as ServerMsg;
      this.msgs.push(m);
      if (m.t === "welcome") { this.id = m.id; this.token = m.token; this.code = m.code; }
      else if (m.t === "room") this.room = m.room;
      else if (m.t === "res") this.results.set(m.s, m.res);
      else if (m.t === "end") this.report = m.report;
      else if (m.t === "ping") this.send({ t: "pong", ts: m.ts });
      else if (m.t === "fail") this.fails.push(m.grund);
    });
    this.ws.on("close", (code) => { this.open = false; this.closedCode = code; });
    await new Promise<void>((res, rej) => { this.ws.once("open", () => { this.open = true; res(); }); this.ws.once("error", rej); });
  }

  send(m: ClientMsg | Record<string, unknown>): void { if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m)); }
  raw(s: string): void { if (this.ws.readyState === WebSocket.OPEN) this.ws.send(s); }

  create(name: string, settings: Partial<RoomSettings> = {}, towers = ALL_TOWERS): void {
    this.send({ t: "create", v: PROTOCOL_VERSION, name, towers, settings: { map: "M01", mode: "mittel", beute: "verursacher", ...settings } });
  }
  join(code: string, name: string, towers = ALL_TOWERS): void { this.send({ t: "join", v: PROTOCOL_VERSION, code, name, towers }); }
  rejoin(): void { this.send({ t: "rejoin", v: PROTOCOL_VERSION, code: this.code, token: this.token }); }

  cmd(c: Record<string, unknown> & { c: Command["c"] }, seq = ++this.seq): number {
    this.send({ t: "cmd", s: seq, cmd: { ...c, p: "egal" } as unknown as Command });
    return seq;
  }

  last<K extends ServerMsg["t"]>(t: K): Extract<ServerMsg, { t: K }> | undefined {
    for (let i = this.msgs.length - 1; i >= 0; i--) if (this.msgs[i].t === t) return this.msgs[i] as Extract<ServerMsg, { t: K }>;
    return undefined;
  }

  close(): void { try { this.ws.close(); } catch { /* schon zu */ } }
  kill(): void { this.ws.terminate(); }
}

/** Wartet (mit Server-Schritten), bis die Bedingung gilt. */
export async function until(cond: () => boolean, pump: () => Promise<void>, max = 400): Promise<void> {
  for (let i = 0; i < max && !cond(); i++) await pump();
  if (!cond()) throw new Error("Bedingung nicht erreicht");
}
