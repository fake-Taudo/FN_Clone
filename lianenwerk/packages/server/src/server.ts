// Koop-Server: HTTP für den Wach-Check (/health) und WebSocket unter /ws (12.4).
// Speichert nichts auf der Platte; alle Räume leben nur im Arbeitsspeicher.
import type { Duplex } from "node:stream";
import { createServer, type IncomingMessage, type Server } from "node:http";
import { WebSocketServer, type WebSocket } from "ws";
import { loadContent } from "@sim/data";
import { PROTOCOL_VERSION, SNAPSHOT_HZ } from "@sim/net/protocol";
import { Lobby, type LobbyConfig } from "./lobby";
import type { Conn } from "./room";

export interface ServerOptions {
  port: number;
  /** Erlaubte Herkunft der Seiten (Origin-Header). Ohne Origin (z. B. Tests) wird immer angenommen. */
  origins: string[];
  lobby?: Partial<LobbyConfig>;
  /** Eigene Schrittsteuerung (Tests); sonst läuft ein Takt mit SNAPSHOT_HZ. */
  manualTick?: boolean;
}

export interface RunningServer {
  port: number;
  lobby: Lobby;
  http: Server;
  close(): Promise<void>;
}

const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

export function originAllowed(origin: string | undefined, allowed: string[]): boolean {
  if (!origin) return true;
  if (LOCAL.test(origin)) return true;
  return allowed.includes(origin);
}

export function startServer(o: ServerOptions): Promise<RunningServer> {
  const lobby = new Lobby(loadContent(), o.lobby);
  const started = Date.now();
  const http = createServer((req, res) => {
    const origin = req.headers.origin;
    if (origin && originAllowed(origin, o.origins)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
    }
    res.setHeader("Cache-Control", "no-store");
    if (req.method === "OPTIONS") { res.writeHead(204, { "Access-Control-Allow-Methods": "GET", "Access-Control-Max-Age": "600" }); res.end(); return; }
    const path = (req.url || "/").split("?")[0];
    if (req.method === "GET" && path === "/health") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: true, protokoll: PROTOCOL_VERSION, laufzeit: Math.round((Date.now() - started) / 1000), ...lobby.stats() }));
      return;
    }
    if (req.method === "GET" && path === "/") {
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Lianenwerk-Koopserver läuft. Gespielt wird im Browser auf der Spielseite.\n");
      return;
    }
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Nicht gefunden\n");
  });

  const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024, perMessageDeflate: false });
  http.on("upgrade", (req: IncomingMessage, socket, head) => {
    const path = (req.url || "/").split("?")[0];
    if (path !== "/ws" || !originAllowed(req.headers.origin, o.origins)) {
      socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => verbinden(ws, socket));
  });

  function verbinden(ws: WebSocket, socket: Duplex): void {
    const conn: Conn = {
      send: (d) => { if (ws.readyState === ws.OPEN) ws.send(d, { binary: typeof d !== "string" }); },
      // Ohne Kompression schreibt ws sofort und der Reihe nach, eigene Rahmen dazwischen sind daher sicher
      sendRahmen: (r) => { if (ws.readyState === ws.OPEN) socket.write(r); },
      close: (code, reason) => { try { ws.close(code, reason); } catch { ws.terminate(); } },
      get buffered() { return ws.bufferedAmount; },
    };
    const client = lobby.connect(conn);
    let alive = true;
    ws.on("pong", () => { alive = true; });
    const beat = setInterval(() => {
      if (!alive) { ws.terminate(); return; }
      alive = false;
      try { ws.ping(); } catch { /* Verbindung schon zu */ }
    }, 15000);
    ws.on("message", (data, isBinary) => {
      try { client.message(isBinary ? new Uint8Array(data as Buffer) : (data as Buffer).toString("utf8")); }
      catch (err) { console.error("Nachricht:", err); }
    });
    ws.on("close", () => { clearInterval(beat); client.close(); });
    ws.on("error", () => { /* close folgt */ });
  }

  let timer: ReturnType<typeof setInterval> | null = null;
  if (!o.manualTick) timer = setInterval(() => lobby.tick(), 1000 / SNAPSHOT_HZ);

  return new Promise((resolve) => {
    http.listen(o.port, () => {
      const addr = http.address();
      const port = typeof addr === "object" && addr ? addr.port : o.port;
      resolve({
        port, lobby, http,
        close: () => new Promise<void>((done) => {
          if (timer) clearInterval(timer);
          for (const r of lobby.rooms.values()) r.close();
          for (const ws of wss.clients) ws.terminate();
          wss.close();
          http.close(() => done());
        }),
      });
    });
  });
}
