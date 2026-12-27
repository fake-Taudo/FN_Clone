// Eigener Prozess für die Bots des Last-Tests (12.5): echte Clients laufen auch nicht im Server. Im selben Prozess würden 200
// Decoder den Cache des Servers leeren und dessen Speicherbereinigung mitten im gemessenen Tick auslösen.
// Der Test baut diese Datei mit esbuild und spricht über IPC mit ihr.
import { PROTOCOL_VERSION } from "@sim/net/protocol";
import { writeKeyframe } from "@sim/net/snapcodec";
import { ALL_TOWERS, Bot } from "./netbot";

export type LastAuftrag =
  | { k: "oeffnen"; port: number; raeume: number; spieler: number; mode: string }
  | { k: "bauen"; raum: number; spots: { x: number; y: number }[] }
  | { k: "start" }
  | { k: "spiegel"; raum: number }
  | { k: "ende" };
export type LastAntwort =
  | { k: "bereit" }
  | { k: "offen"; codes: string[] }
  | { k: "spiegel"; raum: number; bilder: string[] }
  | { k: "fehler"; text: string };

const raeume: Bot[][] = [];
const antwort = (a: LastAntwort) => process.send!(a);
async function warte(cond: () => boolean): Promise<void> {
  for (let i = 0; i < 2000 && !cond(); i++) await new Promise((r) => setTimeout(r, 2));
  if (!cond()) throw new Error("Bedingung nicht erreicht");
}

async function oeffnen(port: number, n: number, spieler: number, mode: string): Promise<void> {
  for (let i = 0; i < n; i++) {
    const host = await Bot.connect(port);
    host.create("Host", { mode: mode as never });
    await warte(() => !!host.code);
    const all = [host];
    for (let k = 1; k < spieler; k++) {
      const g = await Bot.connect(port);
      g.send({ t: "join", v: PROTOCOL_VERSION, code: host.code, name: "Gast" + k, towers: ALL_TOWERS });
      all.push(g);
    }
    await warte(() => all.every((b) => !!b.id && b.room?.players.length === spieler));
    for (const b of all) b.send({ t: "ready", on: true });
    await warte(() => host.room!.players.every((p) => p.ready));
    raeume.push(all);
  }
}

process.on("message", (m: LastAuftrag) => {
  void (async () => {
    if (m.k === "oeffnen") { await oeffnen(m.port, m.raeume, m.spieler, m.mode); antwort({ k: "offen", codes: raeume.map((a) => a[0].code) }); }
    else if (m.k === "bauen") raeume[m.raum].forEach((b, i) => {
      b.cmd({ c: "place", tower: "T01", ...m.spots[i * 2] });
      b.cmd({ c: "place", tower: "T02", ...m.spots[i * 2 + 1] });
    });
    else if (m.k === "start") for (const all of raeume) { all[0].cmd({ c: "auto", on: true }); all[0].cmd({ c: "start" }); }
    else if (m.k === "spiegel") antwort({ k: "spiegel", raum: m.raum, bilder: raeume[m.raum].map((b) => Buffer.from(writeKeyframe(b.dec.m)).toString("base64")) });
    else process.exit(0);
  })().catch((e: unknown) => antwort({ k: "fehler", text: String(e) }));
});
// Endet der Test, endet auch dieser Prozess
process.on("disconnect", () => process.exit(0));
antwort({ k: "bereit" });
