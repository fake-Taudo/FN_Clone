// Koop-Server (Kapitel 12): Räume, Codes, Lobby, Rechte, Wiederverbinden, Host-Wechsel, Grenzen – über echte WebSockets.
import { afterEach, describe, expect, it } from "vitest";
import { CODE_CHARS, HOLD_SECONDS, normalizeCode, isRoomCode } from "@sim/net/protocol";
import { cleanName, isBlockedName } from "@sim/net/names";
import { originAllowed } from "../packages/server/src/server";
import { Bot, losMitAllen, testServer, until } from "./netbot";
import { content, goodSpots } from "./helpers";

type TS = Awaited<ReturnType<typeof testServer>>;
let ts: TS | null = null;
const bots: Bot[] = [];
async function setup(maxRooms = 200) { ts = await testServer(maxRooms); return ts; }
async function bot(): Promise<Bot> { const b = await Bot.connect(ts!.srv.port); bots.push(b); return b; }
afterEach(async () => { for (const b of bots.splice(0)) b.kill(); if (ts) await ts.srv.close(); ts = null; });

/** Host erstellt einen Raum, n−1 Gäste treten bei. */
async function room(n: number, settings = {}) {
  const t = ts!;
  const host = await bot();
  host.create("Anna", settings);
  await until(() => !!host.code, () => t.step());
  const all = [host];
  for (let i = 1; i < n; i++) {
    const g = await bot();
    g.join(host.code, ["Ben", "Cleo", "Dino"][i - 1]);
    await until(() => !!g.id, () => t.step());
    all.push(g);
  }
  await until(() => all.every((b) => b.room?.players.length === n), () => t.step());
  return all;
}

async function begin(all: Bot[]) {
  await losMitAllen(all, ts!);
}

describe("Koop-Server: Räume und Lobby", () => {
  it("Codes haben 6 Zeichen ohne I, O, 0, 1; Eingaben und Links werden verstanden", () => {
    expect(CODE_CHARS).toHaveLength(32);
    for (const ch of "IO01") expect(CODE_CHARS.includes(ch)).toBe(false);
    expect(normalizeCode(" k7m-2qd ")).toBe("K7M2QD");
    expect(normalizeCode("https://lianenwerk.onrender.com/?raum=K7M2QD")).toBe("K7M2QD");
    expect(isRoomCode("K7M2QD")).toBe(true);
    expect(isRoomCode("K7M2Q0")).toBe(false);
    expect(originAllowed("http://localhost:5173", [])).toBe(true);
    expect(originAllowed("https://lianenwerk.onrender.com", ["https://lianenwerk.onrender.com"])).toBe(true);
    expect(originAllowed("https://fremd.example", ["https://lianenwerk.onrender.com"])).toBe(false);
  });

  it("Raum erstellen, per Code oder Link beitreten, freundliche Fehler (ungültig, voll, läuft schon, Version)", async () => {
    const t = await setup();
    const [host, b2, b3, b4] = await room(4);
    expect(isRoomCode(host.code)).toBe(true);
    expect(host.room!.players.map((p) => [p.id, p.slot, p.host])).toEqual([["p1", 0, true], ["p2", 1, false], ["p3", 2, false], ["p4", 3, false]]);
    expect(b4.room!.players.map((p) => p.name)).toEqual(["Anna", "Ben", "Cleo", "Dino"]);
    const five = await bot();
    five.join(`https://lianenwerk.onrender.com/?raum=${host.code.toLowerCase()}`, "Emil");
    const wrong = await bot();
    wrong.join("ZZZZZZ", "Emil");
    const old = await bot();
    old.send({ t: "join", v: 999, code: host.code, name: "Alt", towers: [] });
    await until(() => five.fails.length > 0 && wrong.fails.length > 0 && old.fails.length > 0, () => t.step());
    expect(five.fails).toEqual(["voll"]);
    expect(wrong.fails).toEqual(["code"]);
    expect(old.fails).toEqual(["version"]);
    // Link-Beitritt klappt, solange Platz ist
    b4.send({ t: "leave" });
    await until(() => host.room!.players.length === 3, () => t.step());
    const late = await bot();
    late.join(`?raum=${host.code}`, "Emil");
    await until(() => !!late.id, () => t.step());
    expect(late.id).toBe("p4");
    await begin([host, b2, b3, late]);
    const after = await bot();
    after.join(host.code, "Zu spät");
    await until(() => after.fails.length > 0, () => t.step());
    expect(after.fails).toEqual(["laeuft"]);
  });

  it("höchstens so viele Räume wie eingestellt", async () => {
    const t = await setup(1);
    await room(1);
    const b = await bot();
    b.create("Noch einer");
    await until(() => b.fails.length > 0, () => t.step());
    expect(b.fails).toEqual(["limit"]);
  });

  it("Host stellt Karte, Modus und Beute ein und entfernt Spieler; Gäste dürfen das nicht", async () => {
    const t = await setup();
    const [host, guest, third] = await room(3);
    guest.send({ t: "settings", settings: { map: "M05" } });
    guest.send({ t: "plaetze", n: 3 });
    guest.send({ t: "offen", on: true });
    await t.step(3);
    expect([host.room!.plaetze, host.room!.offen]).toEqual([4, undefined]);
    expect(host.room!.settings.map).toBe("M01");
    expect(host.room!.phase).toBe("lobby");
    guest.send({ t: "ready", on: true });
    await until(() => host.room!.players[1].ready, () => t.step());
    host.send({ t: "settings", settings: { map: "M05", mode: "leicht", beute: "geteilt", teilung: "schraeg" } });
    await until(() => guest.room!.settings.map === "M05", () => t.step());
    expect(guest.room!.settings).toEqual({ map: "M05", mode: "leicht", beute: "geteilt", art: "leicht", teilung: "schraeg" });
    expect(guest.room!.players[1].ready).toBe(false); // Änderung setzt Bereit zurück
    host.send({ t: "settings", settings: { map: "M99" } });
    await t.step(2);
    expect(guest.room!.settings.map).toBe("M05");
    host.send({ t: "kick", id: third.id });
    await until(() => !third.open && host.room!.players.length === 2, () => t.step());
    expect(third.last("kicked")?.text).toMatch(/entfernt/);
  });

  it("Namen werden gekürzt und grob gefiltert", () => {
    expect(cleanName("  Kiwi   Tüftler  ")).toBe("Kiwi Tüftler");
    expect(cleanName("Superlangername1234")).toHaveLength(12);
    expect(cleanName("Arschgeige")).toMatch(/^Affenfreund \d+$/);
    expect(cleanName("W1chs3r")).toMatch(/^Affenfreund/);
    expect(cleanName("DuArsch")).toMatch(/^Affenfreund/);
    expect(cleanName("")).toMatch(/^Affenfreund/);
    expect(cleanName(42)).toMatch(/^Affenfreund/);
    for (const ok of ["Marschall", "Barsch", "Ignazio", "Kiwi", "Rankas Fan", "Dumbo", "Scunthorpe"]) expect(isBlockedName(ok)).toBe(false);
  });
});

describe("Koop-Server: Partie", () => {
  it("eigene Kerne, Host-Rechte, Kerne senden, Pause und Vorlauf nur durch den Host", async () => {
    const t = await setup();
    const all = await room(2);
    const [host, guest] = all;
    await begin(all);
    const info = guest.last("start")!.info;
    expect(info.players.map((p) => p.farbe)).toEqual(["#F2452B", "#2B84F5"]);
    expect(guest.dec.m.hud!.players.map((p) => p.kerne)).toEqual([650, 650]);
    const g = t.room(host.code).sim!.game;
    const spot = goodSpots(g, "T01", 1)[0];
    const s1 = guest.cmd({ c: "place", tower: "T01", x: spot.x, y: spot.y });
    const s2 = guest.cmd({ c: "start" });
    const s3 = guest.cmd({ c: "transfer", to: "p1", n: 100 });
    await until(() => guest.results.has(s3), () => t.step());
    expect(guest.results.get(s1)!.ok).toBe(true);
    expect(guest.results.get(s2)).toMatchObject({ ok: false, grund: "host" });
    expect(guest.results.get(s3)!.ok).toBe(true);
    await until(() => host.dec.m.towers.size === 1 && host.dec.m.hud!.players[0].kerne === 750, () => t.step());
    expect(host.dec.m.towers.get(g.towers[0].id)!.owner).toBe("p2");
    expect(g.player("p2")!.kerne).toBe(650 - content.tower.get("T01")!.kosten - 100);
    // Gast darf weder pausieren noch beschleunigen
    guest.send({ t: "pause", on: true });
    guest.send({ t: "speed", n: 3 });
    await t.step(3);
    expect(host.room!.paused).toBe(false);
    expect(host.room!.speed).toBe(1);
    host.send({ t: "pause", on: true });
    host.send({ t: "speed", n: 2 });
    await until(() => guest.room!.paused && guest.room!.speed === 2, () => t.step());
    const tick = g.tickCount;
    await t.step(10);
    expect(g.tickCount).toBe(tick); // pausiert: die Simulation steht
    host.send({ t: "pause", on: false });
    host.cmd({ c: "start" });
    await t.step(10);
    expect(g.phase).toBe("kampf");
    expect(g.tickCount).toBeGreaterThan(tick + 30); // Vorlauf ×2
    // Schnell-Chat, Emote, Ping-Marker gehen an alle
    guest.send({ t: "chat", i: 1 });
    guest.send({ t: "emote", i: 7 });
    guest.send({ t: "mark", x: 10.123, y: 5, kind: "hilfe" });
    guest.send({ t: "chat", i: 99 });
    await until(() => !!host.last("mark"), () => t.step());
    expect(host.last("chat")).toEqual({ t: "chat", from: "p2", i: 1 });
    expect(host.last("emote")).toEqual({ t: "emote", from: "p2", i: 7 });
    expect(host.last("mark")).toEqual({ t: "mark", from: "p2", x: 10.12, y: 5, kind: "hilfe" });
    expect(host.msgs.filter((m) => m.t === "chat")).toHaveLength(1);
    // Aufgeben darf nur der Host; die Partie endet für alle als Niederlage
    guest.send({ t: "giveup" });
    await t.step(3);
    expect(t.room(host.code).phase).toBe("spiel");
    host.send({ t: "giveup" });
    await until(() => !!guest.last("end") && !!host.last("end"), () => t.step());
    expect(guest.last("end")!.report).toMatchObject({ ergebnis: "niederlage", aufgegeben: true });
    expect(host.room!.phase).toBe("ende");
  });

  it("doppelte Befehle werden nur einmal ausgeführt", async () => {
    const t = await setup();
    const all = await room(2);
    const [host] = all;
    await begin(all);
    const g = t.room(host.code).sim!.game;
    const spot = goodSpots(g, "T01", 1)[0];
    host.cmd({ c: "place", tower: "T01", x: spot.x, y: spot.y }, 5);
    host.cmd({ c: "place", tower: "T01", x: spot.x + 3, y: spot.y }, 5);
    host.cmd({ c: "place", tower: "T01", x: spot.x, y: spot.y }, 4);
    await t.step(4);
    expect(g.towers).toHaveLength(1);
    expect(host.msgs.filter((m) => m.t === "res" && m.s === 5)).toHaveLength(2);
  });

  it("Wiederverbinden übernimmt alles; Host wechselt; nach 120 s werden Türme herrenlos und der Host übernimmt", async () => {
    const t = await setup();
    const all = await room(3);
    const [host, guest, third] = all;
    await begin(all);
    const g = t.room(host.code).sim!.game;
    const spots = goodSpots(g, "T01", 2);
    host.cmd({ c: "place", tower: "T01", x: spots[0].x, y: spots[0].y });
    guest.cmd({ c: "place", tower: "T01", x: spots[1].x, y: spots[1].y });
    await until(() => g.towers.length === 2, () => t.step());
    // Host bricht weg: der Dienstälteste wird Host
    host.kill();
    await until(() => guest.room!.players[0].status === "getrennt", () => t.step());
    expect(guest.room!.players.find((p) => p.host)!.id).toBe("p2");
    expect(guest.msgs.some((m) => m.t === "notice" && /Ben ist jetzt Host/.test(m.text))).toBe(true);
    expect(guest.room!.players[0].hold).toBeLessThanOrEqual(HOLD_SECONDS);
    // Zurück mit Token: gleiche Id, Schlüsselbild, Türme gehören weiter ihm
    const back = new Bot();
    bots.push(back);
    back.code = host.code; back.token = host.token; back.seq = host.seq; // Befehlsnummern laufen über das Wiederverbinden weiter
    await back.reconnectRaw(t.srv.port);
    back.rejoin();
    await until(() => back.dec.ready && back.id === "p1", () => t.step());
    expect(back.keys).toBe(1);
    expect(back.dec.m.towers.size).toBe(2);
    expect(g.towers.find((x) => x.owner === "p1")).toBeDefined();
    // Gast verschwindet länger als 120 s: seine Türme werden herrenlos
    guest.kill();
    await until(() => third.room!.players[1].status === "getrennt", () => t.step());
    t.clock.now += (HOLD_SECONDS + 1) * 1000;
    await t.step(2);
    expect(third.room!.players[1].status).toBe("weg");
    expect(g.towers.find((x) => x.placer === "p2")!.owner).toBe("");
    expect(third.msgs.some((m) => m.t === "notice" && /herrenlos/.test(m.text))).toBe(true);
    // Rückkehr nach Ablauf geht nicht mehr; der Host übernimmt den Turm
    const lost = new Bot(); bots.push(lost);
    lost.code = guest.code; lost.token = guest.token;
    await lost.reconnectRaw(t.srv.port);
    lost.rejoin();
    await until(() => lost.fails.length > 0, () => t.step());
    expect(lost.fails).toEqual(["token"]);
    const hostNow = third.room!.players.find((p) => p.host)!.id;
    const hostBot = hostNow === "p1" ? back : third;
    const orphan = g.towers.find((x) => x.owner === "")!.id;
    const other = hostBot === back ? third : back;
    // Eine alte Befehlsnummer wird nicht noch einmal ausgeführt, sondern mit der alten Antwort beantwortet
    const old = back.cmd({ c: "adopt", id: orphan }, 1);
    await until(() => back.results.has(old), () => t.step());
    expect(g.towerById(orphan)!.owner).toBe("");
    const sx = other.cmd({ c: "adopt", id: orphan });
    const sh = hostBot.cmd({ c: "adopt", id: orphan });
    await until(() => hostBot.results.has(sh) && other.results.has(sx), () => t.step());
    expect(other.results.get(sx)).toMatchObject({ ok: false, grund: "host" });
    expect(hostBot.results.get(sh)!.ok).toBe(true);
    expect(g.towerById(orphan)!.owner).toBe(hostNow);
  });

  it("Grenzen: 20 Befehle pro Sekunde, nach 100 ungültigen Nachrichten wird getrennt", async () => {
    const t = await setup();
    const all = await room(2);
    await begin(all);
    const [host, guest] = all;
    const seqs: number[] = [];
    for (let i = 0; i < 40; i++) seqs.push(host.cmd({ c: "auto", on: i % 2 === 0 }));
    await until(() => seqs.every((s) => host.results.has(s)), () => t.flush().then(() => undefined), 200);
    const limited = seqs.filter((s) => (host.results.get(s) as { grund?: string }).grund === "limit").length;
    expect(limited).toBeGreaterThanOrEqual(19);
    expect(limited).toBeLessThanOrEqual(21);
    for (let i = 0; i < 120; i++) guest.raw(i % 2 ? "kein json" : JSON.stringify({ t: "quatsch" }));
    await until(() => !guest.open, () => t.step());
    expect(guest.closedCode).toBe(1008);
  });
});
