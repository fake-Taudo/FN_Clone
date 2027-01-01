// Koop-Netz (3.2): Binär-Werkzeuge, Ereignis-Schema, Delta-Snapshots mit Vorhersage, Schlüsselbilder, Datenrate.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { SimHost } from "@sim/host";
import type { GameEvent } from "@sim/game";
import { EN_STRIDE, EF, TW_STRIDE, type Snapshot } from "@sim/snapshot";
import { ByteReader, ByteWriter, q2 } from "@sim/net/bytes";
import { EVENT_KINDS, EVENT_SCHEMA, EventCodec } from "@sim/net/events";
import { PROTOCOL_VERSION } from "@sim/net/protocol";
import { SnapDecoder, SnapEncoder, writeKeyframe } from "@sim/net/snapcodec";
import { content, goodSpots } from "./helpers";

const PLAYERS = [
  { id: "p1", name: "Anna", farbe: "#3D7BFF" },
  { id: "p2", name: "Ben", farbe: "#A8E05F" },
  { id: "p3", name: "Cleo", farbe: "#FFFFFF" },
  { id: "p4", name: "Dino", farbe: "#FF6FB5" },
];

describe("Koop-Netz: Bytes und Ereignisse", () => {
  // Gegner, Türme und Ereignisse gehen als Nummer über das Netz. Ändert sich eine der Listen, versteht eine noch offene
  // alte Seite den neuen Server falsch. Dann PROTOCOL_VERSION erhöhen und den Fingerabdruck hier neu eintragen.
  it("Protokoll-Version passt zu den Listen, die als Nummer übertragen werden", () => {
    const listen = [content.unitList.map((u) => u.id), content.towers.map((t) => t.id), EVENT_SCHEMA, EN_STRIDE, TW_STRIDE, EF];
    expect({ v: PROTOCOL_VERSION, abdruck: createHash("sha256").update(JSON.stringify(listen)).digest("hex").slice(0, 12) }).toEqual({ v: 10, abdruck: "f45c1f914bf3" });
  });

  it("Varints, Zickzack, Kommazahlen, Fließkomma und Texte kommen unverändert an", () => {
    const w = new ByteWriter(4);
    const nums = [0, 1, 127, 128, 300, 16383, 16384, 2 ** 31 + 5, 2 ** 40];
    const ints = [0, -1, 1, -64, 64, -100000, 123456789, -(2 ** 33)];
    for (const v of nums) w.uv(v);
    for (const v of ints) w.iv(v);
    w.c(3.14159); w.c(-12.345); w.f32(0.1); w.str("Kerne für Ben 🐒"); w.u8(300);
    const r = new ByteReader(w.bytes());
    expect(nums.map(() => r.uv())).toEqual(nums);
    expect(ints.map(() => r.iv())).toEqual(ints);
    expect(r.c()).toBe(3.14);
    expect(r.c()).toBe(q2(-12.345));
    expect(r.f32()).toBeCloseTo(0.1, 6);
    expect(r.str()).toBe("Kerne für Ben 🐒");
    expect(r.u8()).toBe(300 & 255);
    expect(r.done).toBe(true);
    expect(() => r.u8()).toThrow();
  });

  it("jede Ereignisart hat ein Schema und übersteht den Weg durchs Netz", () => {
    const codec = new EventCodec(content);
    const unit = content.unitList[5].id, unit2 = content.unitList[content.unitList.length - 1].id, tower = content.towers[7].id;
    const sample = (f: string, i: number): unknown => {
      switch (f) {
        case "u": case "u?": return 3 + i;
        case "c": case "c?": return 1.234 * (i + 1) * (i % 2 ? -1 : 1);
        case "s": return "Text " + i + " – Kürbis";
        case "A": return "frost";
        case "U": return unit;
        case "U?": return i % 2 ? null : unit2;
        case "T": return tower;
        case "P": return "C";
        case "C": return [0.5, -1.25, 31.99];
      }
      return null;
    };
    const w = new ByteWriter();
    const evs: GameEvent[] = [];
    for (const k of EVENT_KINDS) {
      const ev: Record<string, unknown> = { k };
      EVENT_SCHEMA[k].forEach(([name, f], i) => { ev[name] = sample(f, i); });
      evs.push(ev as unknown as GameEvent);
      // optionale Felder dürfen auch fehlen
      if (EVENT_SCHEMA[k].some(([, f]) => f.endsWith("?") && f !== "U?")) {
        const lean: Record<string, unknown> = { k };
        for (const [name, f] of EVENT_SCHEMA[k]) if (!f.endsWith("?")) lean[name] = sample(f, 0);
        evs.push(lean as unknown as GameEvent);
      }
    }
    for (const e of evs) codec.write(w, e);
    const r = new ByteReader(w.bytes());
    for (const e of evs) {
      const got = codec.read(r) as unknown as Record<string, unknown>;
      const want = e as unknown as Record<string, unknown>;
      for (const key of Object.keys(want)) {
        const v = want[key];
        if (typeof v === "number") expect(got[key]).toBe(q2(v));
        else if (Array.isArray(v)) expect(got[key]).toEqual(v.map(q2));
        else expect(got[key]).toEqual(v);
      }
      expect(Object.keys(got).sort()).toEqual(Object.keys(want).sort());
    }
    expect(r.done).toBe(true);
    expect(EVENT_KINDS.length).toBe(Object.keys(EVENT_SCHEMA).length);
  });
});

describe("Koop-Netz: Delta-Snapshots", () => {
  /** 4 Spieler bauen, mehrere Runden laufen; je 3 Ticks ein Snapshot (20 Hz bei Vorlauf 1). */
  function play(rounds: number, onSnap: (s: Snapshot, bytes: Uint8Array, host: SimHost, enc: SnapEncoder) => void) {
    const host = new SimHost(content, { mapId: "M01", modeId: "mittel", runSeed: 77, players: PLAYERS, debug: true });
    const g = host.game;
    for (const p of PLAYERS) g.command({ c: "debug", p: p.id, op: "kerne", n: 6000 });
    const types = ["T01", "T05", "T03", "T04", "T02", "T06", "T09", "T07"];
    types.forEach((t, i) => {
      for (const s of goodSpots(g, t, 2)) g.command({ c: "place", p: PLAYERS[i % 4].id, tower: t, x: s.x, y: s.y });
    });
    for (const t of g.towers.slice(0, 8)) { g.command({ c: "upgrade", p: t.owner, id: t.id, path: "A" }); g.command({ c: "upgrade", p: t.owner, id: t.id, path: "A" }); }
    const enc = new SnapEncoder(content);
    const first = host.snapshot();
    onSnap(first, enc.encode(first), host, enc);
    let guard = 0;
    while (g.round <= rounds && g.phase !== "niederlage" && guard++ < 200000) {
      if (g.phase === "bau") g.command({ c: "start", p: "p1" });
      for (let k = 0; k < 3; k++) g.tick();
      const s = host.snapshot();
      onSnap(s, enc.encode(s), host, enc);
    }
    return { enc, host };
  }

  it("Client-Spiegel = Server-Spiegel, Vorhersage nah an der Wahrheit, späte Spieler steigen per Schlüsselbild ein", () => {
    const client = new SnapDecoder(content);
    const late = new SnapDecoder(content);
    let n = 0, maxErr = 0, checked = 0, evIn = 0, evOut = 0;
    let lateJoined = false;
    const { enc, host } = play(8, (s, bytes, h, encoder) => {
      n++;
      client.apply(bytes);
      // Die Vergleichstabelle des Servers hält Zeile für Zeile dasselbe wie sein Spiegel
      expect(encoder.tafel.n).toBe(encoder.mirror.en.size);
      if (n % 5 === 0) for (const [id, x, y, , , spd, t0, , , flags, hp, z, ex, unit] of encoder.tafel.zeilen()) {
        const e = encoder.mirror.en.get(id)!;
        expect([e.x + 0, e.y + 0, e.spd + 0, e.t0, e.flags, Math.round(e.hp * 255), Math.round(e.z * 100) + 0, e.ex, e.unit]).toEqual([x + 0, y + 0, spd + 0, t0, flags, hp, z + 0, ex, unit]);
      }
      evIn += s.ev.length;
      if (lateJoined) late.apply(bytes);
      if (!lateJoined && h.game.round === 4 && h.game.phase === "kampf") {
        late.apply(encoder.keyframe());
        lateJoined = true;
      }
      const built = client.build(s.tick)!;
      evOut += built.ev.length;
      // Ballons: gleiche Menge, Position innerhalb der Toleranz, Status und Hülle gleich
      expect(built.enN).toBe(s.enN);
      const pos = new Map<number, number>();
      for (let i = 0; i < built.enN; i++) pos.set(built.en[i * EN_STRIDE], i * EN_STRIDE);
      for (let i = 0; i < s.enN; i++) {
        const o = i * EN_STRIDE, b = pos.get(s.en[o]);
        expect(b).toBeDefined();
        const err = Math.hypot(built.en[b! + 2] - s.en[o + 2], built.en[b! + 3] - s.en[o + 3]);
        maxErr = Math.max(maxErr, err);
        expect(built.en[b! + 1]).toBe(s.en[o + 1]);
        expect(built.en[b! + 5]).toBe(s.en[o + 5]);
        expect(Math.abs(built.en[b! + 6] - s.en[o + 6])).toBeLessThan(0.003);
        checked++;
      }
      // Türme: Abklingzeit der Fähigkeit und Zielwinkel
      for (let i = 0; i < s.twN; i++) {
        const o = i * TW_STRIDE;
        const j = [...Array(built.twN).keys()].find((k) => built.tw[k * TW_STRIDE] === s.tw[o]);
        expect(j).toBeDefined();
        expect(Math.abs(built.tw[j! * TW_STRIDE + 3] - s.tw[o + 3])).toBeLessThanOrEqual(0.11);
      }
      expect(client.m.towers.size).toBe(h.game.towers.length);
      expect(built.hud.players.map((p) => p.kerne)).toEqual(h.game.players.map((p) => p.kerne));
      expect(built.hud.round).toBe(h.game.round);
      expect(built.hud.lives).toBe(h.game.lives);
    });
    expect(n).toBeGreaterThan(1000);
    expect(checked).toBeGreaterThan(20000);
    expect(maxErr).toBeLessThan(0.06);
    expect(evOut).toBe(evIn);
    expect(lateJoined).toBe(true);
    // bitgleich: Server-Spiegel, Client von Anfang an, später Eingestiegener
    const ref = writeKeyframe(enc.mirror);
    expect(Buffer.from(writeKeyframe(client.m)).equals(Buffer.from(ref))).toBe(true);
    expect(Buffer.from(writeKeyframe(late.m)).equals(Buffer.from(ref))).toBe(true);
    // Türme stimmen mit der Simulation überein
    const views = host.game.towers.map((t) => t.id).sort();
    expect([...client.m.towers.keys()].sort()).toEqual(views);
    // Ein falsches Paket wird abgelehnt statt den Spiegel still zu verderben
    expect(() => new SnapDecoder(content).apply(new Uint8Array([9, 1, 0]))).toThrow();
  });

  it("Datenrate bleibt unter 20 KB/s je Spieler (4 Spieler, volle Runden)", () => {
    let bytes = 0, maxPacket = 0, snaps = 0, peakEn = 0;
    play(22, (s, b) => { bytes += b.length; snaps++; maxPacket = Math.max(maxPacket, b.length); peakEn = Math.max(peakEn, s.enN); });
    const seconds = snaps / 20;
    const kbps = bytes / seconds / 1024;
    console.info(`Koop-Datenrate: ${kbps.toFixed(1)} KB/s, größtes Paket ${maxPacket} B, bis zu ${peakEn} Ballons gleichzeitig`);
    expect(peakEn).toBeGreaterThan(25);
    expect(kbps).toBeLessThan(20);
  });

  it("eingefrorene Ballons bleiben stehen, Vorhersage ohne Sprünge", () => {
    const dec = new SnapDecoder(content);
    const host = new SimHost(content, { mapId: "M01", modeId: "mittel", runSeed: 5, players: PLAYERS.slice(0, 1) });
    host.game.command({ c: "start", p: "p1" });
    const enc = new SnapEncoder(content);
    for (let i = 0; i < 400; i++) { host.game.tick(); if (i % 3 === 2) dec.apply(enc.encode(host.snapshot())); }
    const e = [...dec.m.en.values()][0];
    expect(e).toBeDefined();
    const a = dec.build(dec.m.tick)!, b = dec.build(dec.m.tick + 3)!;
    const moved = Math.hypot(b.en[2] - a.en[2], b.en[3] - a.en[3]);
    expect(moved).toBeGreaterThan(0);
    e.flags |= EF.frozen;
    const c2 = dec.build(dec.m.tick + 3)!, c3 = dec.build(dec.m.tick + 40)!;
    expect(Math.hypot(c2.en[2] - c3.en[2], c2.en[3] - c3.en[3])).toBeLessThan(1e-6);
  });
});
