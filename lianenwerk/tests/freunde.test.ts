// Freunde ohne Konto, Schnelles Spiel und Koop-Tagesaufgabe – über echte WebSockets.
import { createHash } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { BEREIT_START, CODE_CHARS, OFFEN_KURZ, OFFEN_START, PROTOCOL_VERSION, type ServerMsg } from "@sim/net/protocol";
import { codeZu, freundCode, istFreundCode, sha256, zeigeFreundCode, type FreundBild, type FreundStand, type ProfilKarte } from "@sim/net/freunde";
import { TEILEN_MAX } from "@sim/belohnungen";
import { SCHNELL, SPIELARTEN, koopArt, partieModus, passtSchnell, spielart, tagRest, tagesId, tagesLohn, type SchnellWahl } from "@sim/spielarten";
import { ALL_TOWERS, Bot, losMitAllen, testServer, until } from "./netbot";
import { content, newGame } from "./helpers";

type TS = Awaited<ReturnType<typeof testServer>>;
let ts: TS | null = null;
const bots: Bot[] = [];
const HEUTE = Date.UTC(2026, 11, 25, 12);
async function setup() { ts = await testServer(200, { datum: () => HEUTE }); return ts; }
async function bot(): Promise<Bot> { const b = await Bot.connect(ts!.srv.port); bots.push(b); return b; }
afterEach(async () => { for (const b of bots.splice(0)) b.kill(); if (ts) await ts.srv.close(); ts = null; });

describe("Freundschaftscode", () => {
  it("sha256 stimmt mit der Bibliothek überein, auch über Blockgrenzen", () => {
    for (const s of ["", "abc", "Lianenwerk äöü", "x".repeat(55), "x".repeat(56), "x".repeat(64), "x".repeat(200)]) {
      expect(Buffer.from(sha256(s)).toString("hex"), s).toBe(createHash("sha256").update(s).digest("hex"));
    }
  });
  it("aus demselben Geheimnis folgt immer derselbe Code; Eingaben und Links werden verstanden", () => {
    const a = codeZu("0".repeat(32)), b = codeZu("1" + "0".repeat(31));
    expect([istFreundCode(a), istFreundCode(b), a === b, codeZu("0".repeat(32)) === a]).toEqual([true, true, false, true]);
    expect([...a].every((ch) => CODE_CHARS.includes(ch))).toBe(true);
    expect(freundCode(` ${zeigeFreundCode(a).toLowerCase()} `)).toBe(a);
    expect(freundCode(`https://lianenwerk.onrender.com/?freund=${zeigeFreundCode(a)}`)).toBe(a);
    expect(istFreundCode("K7M2Q-DXR4")).toBe(false);
  });
});

/** Gerät mit eigener Liste, wie der Browser sie führt. */
class Geraet {
  bot!: Bot;
  code: string;
  stand: FreundStand;
  constructor(n: number, name: string) {
    this.stand = { geheim: String(n).padStart(32, "0"), karte: { name, bild: "H02", stufe: 7, medaillen: 3, siege: 5 }, ort: "menue", raum: null, sichtbar: true, anfragen: true, freunde: [], offen: [], zu: [] };
    this.code = codeZu(this.stand.geheim);
  }
  async da(): Promise<this> { this.bot = await bot(); this.sende(); await warte(() => !!this.bild); return this; }
  sende(x: Partial<FreundStand> = {}): void { Object.assign(this.stand, x); this.bot.send({ t: "fr-stand", v: PROTOCOL_VERSION, stand: this.stand }); }
  get bild(): FreundBild | undefined { return this.bot.last("fr-bild")?.bild; }
  get wer(): string[] { return this.bild!.freunde.map((f) => `${f.karte?.name ?? "?"}:${f.status}`); }
}
const warte = (ok: () => boolean) => until(ok, () => ts!.step());

describe("Freunde auf dem Server", () => {
  it("reicht Bild, Banner und Profil an Freunde weiter, aber nur geprüfte Werte; ohne Freigabe kommt nichts davon an", async () => {
    await setup();
    const a = await new Geraet(1, "Anna").da(), b = new Geraet(2, "Ben");
    const profil: ProfilKarte = { x: 900, f: 1, m: [["leicht", 3], ["k-mittel", 1]], h: [["H02", 4]], t: [["T01", 9], ["T02", 5]], w: [["partien", 12], ["siege", 7]] };
    a.sende({ freunde: [b.code], karte: { ...a.stand.karte, avatar: "A13", banner: "B05", profil } });
    b.stand.freunde = [a.code];
    await b.da();
    await warte(() => !!b.bild!.freunde[0]?.karte?.profil);
    expect(b.bild!.freunde[0].karte).toEqual({ ...a.stand.karte });
    // Unsinn wird unterwegs aussortiert
    a.sende({ karte: { ...a.stand.karte, avatar: "../x", profil: { ...profil, t: [["<b>", 1], ["T01", -4]], w: Array.from({ length: 30 }, (_, i) => ["wert" + i, i]) } } as never });
    await warte(() => b.bild!.freunde[0].karte!.avatar === undefined);
    expect([b.bild!.freunde[0].karte!.profil!.t, b.bild!.freunde[0].karte!.profil!.w.length]).toEqual([[["T01", 0]], TEILEN_MAX]);
    // Schalter aus: nur noch die einfache Karte
    a.sende({ karte: { name: "Anna", bild: "H02", stufe: 7, medaillen: 3, siege: 5 } });
    await warte(() => !b.bild!.freunde[0].karte!.profil);
    expect(b.bild!.freunde[0].karte).toEqual(a.stand.karte);
  });

  it("Anfrage kommt an, wenn beide da sind; nach dem Annehmen sehen sich beide", async () => {
    await setup();
    const a = await new Geraet(1, "Anna").da(), b = new Geraet(2, "Ben");
    a.sende({ offen: [b.code] });
    await b.da();
    await warte(() => b.bild!.anfragen.length === 1);
    expect(b.bild!.anfragen[0]).toEqual({ code: a.code, karte: a.stand.karte });
    expect(a.bild).toEqual({ freunde: [], anfragen: [], neu: [], weg: [] }); // Anna erfährt nicht, dass es Ben gibt
    b.sende({ freunde: [a.code] });
    await warte(() => a.bild!.neu.length === 1);
    expect(a.bild!.neu[0].karte.name).toBe("Ben");
    a.sende({ offen: [], freunde: [b.code] });
    await warte(() => a.bild!.freunde.length === 1);
    expect([a.wer, b.wer]).toEqual([["Ben:menue"], ["Anna:menue"]]);
    b.sende({ ort: "spiel" });
    await warte(() => a.wer[0] === "Ben:spiel");
    b.sende({ sichtbar: false });
    await warte(() => a.wer[0] === "Ben:versteckt");
    b.bot.kill();
    await warte(() => a.wer[0] === "?:offline");
  });

  it("wer annimmt, während der andere weg ist, findet ihn beim nächsten Mal", async () => {
    await setup();
    const a = new Geraet(1, "Anna"), b = await new Geraet(2, "Ben").da();
    b.sende({ freunde: [a.code] });
    a.stand.offen = [b.code];
    await a.da();
    expect(a.bild!.neu.map((x) => x.code)).toEqual([b.code]);
  });

  it("Löschen und Ablehnen räumen auf der anderen Seite auf; Abgelehnte und ausgeschaltete Anfragen bleiben draußen", async () => {
    await setup();
    const a = await new Geraet(1, "Anna").da(), b = await new Geraet(2, "Ben").da(), c = await new Geraet(3, "Cleo").da();
    a.sende({ freunde: [b.code] }); b.sende({ freunde: [a.code] });
    await warte(() => a.bild!.freunde.length === 1 && b.bild!.freunde.length === 1);
    b.sende({ freunde: [] });
    await warte(() => a.bild!.weg.length === 1);
    expect(a.bild!.weg).toEqual([b.code]);
    c.sende({ offen: [b.code] });
    await warte(() => b.bild!.anfragen.length === 1);
    b.sende({ zu: [c.code] });
    await warte(() => c.bild!.weg.length === 1);
    expect(b.bild!.anfragen).toEqual([]);
    b.sende({ zu: [], anfragen: false });
    await warte(() => c.bild!.weg.length === 0);
    expect(b.bild!.anfragen).toEqual([]);
  });

  it("Einladung nur an Freunde und nur in einen Raum, in dem noch Platz ist", async () => {
    await setup();
    const a = await new Geraet(1, "Anna").da(), b = await new Geraet(2, "Ben").da(), c = await new Geraet(3, "Cleo").da();
    a.sende({ freunde: [b.code] }); b.sende({ freunde: [a.code] });
    const raum = await bot();
    raum.create("Anna", { map: "M03" });
    await warte(() => !!raum.code);
    a.sende({ ort: "koop", raum: raum.code });
    await warte(() => b.bild!.freunde[0]?.raum === raum.code);
    a.bot.send({ t: "fr-laden", an: b.code, raum: raum.code });
    await warte(() => !!b.bot.last("fr-einladung"));
    expect(b.bot.last("fr-einladung")!.einladung).toEqual({ von: a.code, name: "Anna", bild: "H02", raum: raum.code, karte: "M03", art: "mittel" });
    expect(a.bot.last("fr-geladen")).toEqual({ t: "fr-geladen", an: b.code, ok: true });
    // Zu schnell hintereinander, nicht befreundet, Raum gibt es nicht
    const nein = (g: Geraet) => g.bot.msgs.filter((m): m is Extract<ServerMsg, { t: "fr-geladen" }> => m.t === "fr-geladen" && !m.ok).length;
    a.bot.send({ t: "fr-laden", an: b.code, raum: raum.code });
    a.bot.send({ t: "fr-laden", an: c.code, raum: raum.code });
    c.bot.send({ t: "fr-laden", an: a.code, raum: raum.code });
    b.bot.send({ t: "fr-laden", an: a.code, raum: "ZZZZZZ" });
    await warte(() => nein(a) === 2 && nein(b) === 1 && nein(c) === 1);
    expect(b.bot.msgs.filter((m) => m.t === "fr-einladung")).toHaveLength(1);
    expect(c.bot.last("fr-einladung")).toBeUndefined();
  });

  it("zweites Fenster löst das erste ab; ohne passendes Geheimnis kein Zugang; Fluten wird getrennt", async () => {
    const t = await setup();
    const a = await new Geraet(1, "Anna").da(), a2 = await new Geraet(1, "Anna").da();
    await warte(() => !a.bot.open);
    expect([a.bot.closedCode, a2.bot.open, t.srv.lobby.freunde.anzahl]).toEqual([4000, true, 1]);
    const x = await bot();
    for (let i = 0; i < 130; i++) x.send({ t: "fr-stand", v: PROTOCOL_VERSION, stand: { geheim: a.code } as never });
    await warte(() => !x.open);
    expect([x.closedCode, t.srv.lobby.freunde.anzahl]).toEqual([1008, 1]);
    const alt = await bot();
    alt.send({ t: "fr-stand", v: 1, stand: a.stand });
    await warte(() => alt.fails.length === 1);
    expect(alt.fails).toEqual(["version"]);
  });
});

const quick = (b: Bot, name: string, s: Record<string, unknown> = {}, wunsch: SchnellWahl | "tag" = "egal") => b.send({ t: "quick", v: PROTOCOL_VERSION, name, towers: ALL_TOWERS, settings: { map: "M02", mode: "leicht", beute: "verursacher", ...s }, wunsch });

describe("Schnelles Spiel", () => {
  it("„Mittellang“ und „Lang“ passen zu ihren Karten, Schwierigkeiten und Spielarten; „Jedes“ nimmt alles außer der Tagesaufgabe", () => {
    expect([passtSchnell("egal", "experte", "schimpansen"), passtSchnell("mittel", "experte", "leicht"), passtSchnell("mittel", "anfaenger", "primaer"), passtSchnell("mittel", "mittel", "schimpansen")]).toEqual([true, false, true, false]);
    expect([passtSchnell("lang", "anfaenger", "schwer"), passtSchnell("lang", "mittel", "schwer"), passtSchnell("lang", "mittel", "mittel"), passtSchnell("lang", "fortgeschritten", "schimpansen")]).toEqual([false, true, false, true]);
    expect([passtSchnell("egal", "mittel", "boss-lych"), passtSchnell("mittel", "mittel", "boss-lych"), passtSchnell("egal", "mittel", "tag-2026-12-25")]).toEqual([true, false, false]);
    // Jede genannte Spielart gibt es, sie gehört zu einer der genannten Schwierigkeiten und ist im Koop spielbar
    for (const w of [SCHNELL.mittel, SCHNELL.lang]) for (const id of w.arten) { const a = spielart(id)!; expect(w.stufen, id).toContain(a.stufe); expect(koopArt(a.stufe, id), id).toBe(id); }
  });

  it("bringt Suchende zusammen, startet von selbst; ändert der Host etwas, bleibt Zeit zum Ansehen", async () => {
    const t = await setup();
    const zu = await bot(); zu.create("Privat", { map: "M02", mode: "leicht" });
    await warte(() => !!zu.code);
    const a = await bot(), b = await bot(), c = await bot(), d = await bot();
    quick(a, "Anna"); await warte(() => !!a.id);
    expect([a.code === zu.code, a.room?.offen, a.room?.startIn]).toEqual([false, true, undefined]);
    quick(b, "Ben", { mode: "schwer", map: "M05" }, "lang"); await warte(() => !!b.id);
    expect(b.code).not.toBe(a.code); // Annas Karte und Schwierigkeit passen nicht zu „Lang“
    b.send({ t: "leave" }); await warte(() => !b.open);
    quick(c, "Cleo", { mode: "schwer" }, "lang"); await warte(() => !!c.id);
    expect(c.code).not.toBe(a.code);
    quick(d, "Dino", {}, "mittel"); await warte(() => !!d.id && (d.room?.players.length ?? 0) >= 2);
    expect(d.code).toBe(a.code);
    expect(d.room!.startIn).toBeGreaterThan(OFFEN_KURZ * 2);
    expect(d.room!.startIn).toBeLessThanOrEqual(OFFEN_START);
    t.clock.now += (OFFEN_START - 3) * 1000;
    await warte(() => d.room!.startIn! <= 3);
    a.send({ t: "settings", settings: { map: "M05" } });
    await warte(() => d.room!.settings.map === "M05");
    expect(d.room!.startIn).toBe(OFFEN_KURZ * 2);
    a.send({ t: "ready", on: true });
    await warte(() => d.room!.players[0].ready);
    expect(d.room!.startIn).toBeGreaterThan(BEREIT_START); // Dino lässt sich Zeit
    t.clock.now += OFFEN_KURZ * 2000;
    await warte(() => !!a.last("start") && !!d.last("start"));
    expect(a.room!.phase).toBe("spiel");
  });

  it("geht der Zweite wieder, hält die Uhr an", async () => {
    await setup();
    const a = await bot(), b = await bot();
    quick(a, "Anna"); await warte(() => !!a.id);
    quick(b, "Ben"); await warte(() => a.room?.startIn !== undefined);
    b.send({ t: "leave" });
    await warte(() => a.room?.startIn === undefined && a.room?.players.length === 1);
    expect(a.room!.phase).toBe("lobby");
  });
});

describe("Lobby", () => {
  it("startet erst, wenn alle bereit sind; allein, nach „Doch nicht“ und nach einem Neuzugang nicht", async () => {
    const t = await setup();
    const a = await bot(), b = await bot(), c = await bot();
    a.create("Anna"); await warte(() => !!a.code);
    a.send({ t: "ready", on: true });
    await warte(() => a.room!.players[0].ready);
    t.clock.now += 60_000;
    await t.step(3);
    expect([a.room!.phase, a.room!.startIn]).toEqual(["lobby", undefined]); // allein geht es nicht los
    b.join(a.code, "Ben"); await warte(() => a.room!.players.length === 2);
    b.send({ t: "ready", on: true });
    await warte(() => a.room!.startIn !== undefined);
    expect(a.room!.startIn).toBeLessThanOrEqual(BEREIT_START);
    b.send({ t: "ready", on: false });
    await warte(() => a.room!.startIn === undefined);
    b.send({ t: "ready", on: true });
    await warte(() => a.room!.startIn !== undefined);
    c.join(a.code, "Cleo"); await warte(() => a.room!.players.length === 3);
    expect(a.room!.startIn).toBeUndefined();
    t.clock.now += 60_000;
    await t.step(3);
    expect(a.room!.phase).toBe("lobby"); // ein privater Raum wartet auf alle
    c.send({ t: "ready", on: true });
    await warte(() => a.room!.startIn !== undefined);
    t.clock.now += BEREIT_START * 1000;
    await warte(() => !!c.last("start"));
    expect(a.room!.phase).toBe("spiel");
  });

  it("der Host schließt Plätze und macht den Raum öffentlich; dann wartet er nicht ewig auf den Letzten", async () => {
    const t = await setup();
    const a = await bot(), b = await bot(), c = await bot(), d = await bot();
    a.create("Anna", { map: "M05", mode: "schwer" }); await warte(() => !!a.code);
    a.send({ t: "plaetze", n: 1 }); await warte(() => a.room!.plaetze === 2);
    a.send({ t: "offen", on: true }); await warte(() => !!a.room!.offen);
    quick(b, "Ben", {}, "lang"); await warte(() => !!b.id);
    expect(b.code).toBe(a.code);
    c.join(a.code, "Cleo"); await warte(() => c.fails.length === 1);
    expect(c.fails).toEqual(["voll"]);
    a.send({ t: "plaetze", n: 4 }); await warte(() => a.room!.plaetze === 4);
    a.send({ t: "offen", on: false }); await warte(() => !a.room!.offen);
    quick(d, "Dino", {}, "egal"); await warte(() => !!d.id);
    expect(d.code).not.toBe(a.code); // wieder privat
    a.send({ t: "offen", on: true }); await warte(() => !!a.room!.offen);
    expect(a.room!.startIn).toBeUndefined(); // noch ist keiner bereit
    b.send({ t: "ready", on: true }); await warte(() => a.room!.startIn !== undefined);
    expect(a.room!.startIn).toBe(OFFEN_START);
    t.clock.now += OFFEN_START * 1000;
    await warte(() => !!a.last("start") && !!b.last("start"));
  });

  it("zeigt Stufe, Medaillen und Held; ein Heldenwechsel gilt auch für die Partie", async () => {
    const t = await setup();
    const a = await bot(), b = await bot();
    a.send({ t: "create", v: PROTOCOL_VERSION, name: "Anna", towers: ["T01", "H01"], karte: { bild: "H01", stufe: 84, medaillen: 3, siege: 9 }, settings: { map: "M01", mode: "leicht", beute: "verursacher" } });
    await warte(() => !!a.code);
    b.send({ t: "join", v: PROTOCOL_VERSION, code: a.code, name: "Ben", towers: ["T01"], karte: { bild: "../x", stufe: -4, medaillen: "viele" } as never });
    await warte(() => a.room!.players.length === 2);
    expect(b.room!.players.map((p) => p.karte)).toEqual([{ bild: "H01", stufe: 84, medaillen: 3, siege: 9 }, { bild: "H01", stufe: 1, medaillen: 0, siege: 0 }]);
    a.send({ t: "ich", towers: ["T01", "H02"], karte: { bild: "H02", stufe: 84, medaillen: 3, siege: 9 } });
    await warte(() => b.room!.players[0].karte.bild === "H02");
    await losMitAllen([a, b], t);
    expect(t.room(a.code).sim!.game.players[0].towers).toContain("H02");
  });
});

describe("Koop-Tagesaufgabe", () => {
  it("aus dem Datum folgen Karte und Regel; alle Regeln und Karten kommen vor, zwei Tage sind nie gleich", () => {
    const ids = Array.from({ length: 208 }, (_, i) => tagesId(HEUTE + i * 864e5)), alle = ids.map((id) => spielart(id)!);
    expect(ids[0]).toBe("tag-2026-12-25");
    expect(new Set(alle.map((a) => a.motto)).size).toBe(13);
    expect(new Set(alle.map((a) => a.karte)).size).toBe(16);
    expect(new Set(alle.map((a) => a.motto! + a.karte)).size).toBe(208);
    for (let i = 1; i < alle.length; i++) { expect(alle[i].motto).not.toBe(alle[i - 1].motto); expect(alle[i].karte).not.toBe(alle[i - 1].karte); }
    for (const id of ["tag-2026-02-30", "tag-26-1-1", "tag-"]) expect(spielart(id)).toBeUndefined();
    expect(SPIELARTEN.some((a) => a.tag)).toBe(false);
  });
  it("wechselt um Mitternacht deutscher Zeit", () => {
    expect(tagesId(Date.UTC(2026, 11, 25, 22, 59))).toBe("tag-2026-12-25");
    expect(tagesId(Date.UTC(2026, 11, 25, 23, 0))).toBe("tag-2026-12-26");
    expect(tagesId(Date.UTC(2026, 6, 1, 22, 0))).toBe("tag-2026-07-02");
    expect(tagRest(Date.UTC(2026, 11, 25, 22, 59))).toBe(60);
    expect(tagesLohn("anfaenger")).toBeGreaterThan(0);
  });
  it("jede Regel gilt in der Partie", () => {
    for (let i = 0; i < 13; i++) {
      const id = tagesId(HEUTE + i * 864e5), a = spielart(id)!, m = partieModus(content, a.stufe, id), g = newGame({ mapId: a.karte!, modeId: a.stufe, artId: id });
      expect(m).toMatchObject({ ...a.regeln, art: id, startRunde: a.runden[0], runden: a.runden[1] });
      expect([g.round, g.lives]).toEqual([a.runden[0], m.leben]);
      expect(koopArt(a.stufe, id)).toBe(a.stufe); // nur der Server legt sie fest
    }
  });
  it("der Server bestimmt den Tag, startet erst zu zweit und sucht auf Wunsch Mitspieler", async () => {
    const t = await setup(), heute = spielart("tag-2026-12-25")!;
    const a = await bot(), b = await bot(), c = await bot();
    a.create("Anna", { map: "M20", mode: "schwer", art: "tag-2030-01-01" });
    await warte(() => !!a.room);
    expect(a.room!.settings).toEqual({ map: heute.karte, mode: heute.stufe, beute: "verursacher", art: heute.id, teilung: "ganz" });
    a.send({ t: "settings", settings: { map: "M20", art: "leicht", teilung: "waagerecht" } }); a.send({ t: "ready", on: true });
    await t.step(4);
    expect(a.room).toMatchObject({ phase: "lobby", settings: { map: heute.karte, art: heute.id, teilung: "waagerecht" } });
    b.join(a.code, "Ben");
    await warte(() => a.room!.players.length === 2);
    await losMitAllen([a, b], t);
    expect(b.last("start")!.info).toMatchObject({ mapId: heute.karte, artId: heute.id });
    expect(t.room(a.code).sim!.game.mode.art).toBe(heute.id);
    quick(c, "Cleo", { art: "tag-2026-12-25" }, "tag");
    await warte(() => !!c.room);
    expect(c.room).toMatchObject({ offen: true, settings: { art: heute.id, map: heute.karte } });
    const d = await bot(); quick(d, "Dino", {}, "egal");
    await warte(() => !!d.id);
    expect(d.code).not.toBe(c.code); // „Egal“ meint die Schwierigkeit, nicht die Tagesaufgabe
  });
});
