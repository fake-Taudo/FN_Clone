// Ranka in der Partie (17.2): Hinweise einmalig, höchstens einer alle 20 s, Sprüche mit Abstand, Boss-Vorwarnung.
import { describe, expect, it } from "vitest";
import type { GameEvent } from "@sim/game";
import type { Snapshot } from "@sim/snapshot";
import { EF, EN_STRIDE } from "@sim/snapshot";
import type { RoundPreview } from "@sim/waves";
import { TEXTS } from "@sim/texts";
import { ERNTE } from "@sim/plantage";
import { HINT_GAP, LINE_GAP, RankaCoach, WISCH_NACH, type CoachIO } from "../packages/client/src/game/rankaCoach";
import { LineDeck } from "../packages/client/src/game/lineDeck";
import { bossArtId, partieModus } from "@sim/spielarten";
import { fixtureContent } from "./fixtures";

function setup(mapId = "M01", opts: { coop?: boolean; enabled?: boolean; art?: string } = {}) {
  const c = fixtureContent();
  const seen = new Set<string>();
  const said: string[] = [];
  const hints: string[] = [];
  let on = opts.enabled ?? true;
  const io: CoachIO = {
    say: (t) => said.push(t),
    hint: (k) => hints.push(k),
    hintSeen: (k) => seen.has(k),
    markHint: (k) => seen.add(k),
    enabled: () => on,
    rand: () => 0.1,
  };
  const coach = new RankaCoach(c, c.map.get(mapId)!, io, { coop: !!opts.coop, me: "p1", mode: partieModus(c, "mittel", opts.art), ownerOf: () => "p1" });
  return { c, coach, said, hints, seen, setOn: (v: boolean) => { on = v; } };
}

const pv = (o: Partial<RoundPreview> = {}): RoundPreview => ({ count: 10, typen: [], immun: [], modifikatoren: [], luftschiff: null, boss: null, ...o });
function snap(o: { preview?: RoundPreview; next?: RoundPreview; flags?: number[]; lives?: number } = {}): Snapshot {
  const flags = o.flags ?? [];
  const en = new Float32Array(Math.max(1, flags.length) * EN_STRIDE);
  flags.forEach((f, i) => { en[i * EN_STRIDE + 5] = f; });
  return {
    tick: 0, en, enN: flags.length, pr: new Float32Array(1), prN: 0, tw: new Float32Array(1), twN: 0, ev: [], towers: null,
    hud: { lives: o.lives ?? 100, maxLives: 100, round: 1, rounds: 40, phase: "kampf", players: [], autoStart: false, autoStartT: 0, roundProgress: 0,
      preview: o.preview ?? pv(), nextPreview: o.next ?? pv(), clearing: [], removed: [], enemies: flags.length, boss: null },
  } as unknown as Snapshot;
}

describe("Ranka", () => {
  it("begrüßt beim Start und zeigt höchstens einen Hinweis alle 20 s, jeden nur einmal", () => {
    const { coach, said, hints, seen } = setup("M15");
    coach.start(0);
    expect(TEXTS.ranka.sprueche.partieStart).toContain(said[0]);
    expect(coach.pending.length).toBeGreaterThan(1);
    coach.update(1, null, false);
    expect(hints).toEqual([]); // noch im Startfenster
    coach.update(4, null, false);
    expect(hints.length).toBe(1);
    expect(seen.has(hints[0])).toBe(true);
    coach.hintClosed();
    coach.update(10, null, false);
    expect(hints.length).toBe(1); // 20-s-Abstand
    coach.update(4 + HINT_GAP, null, false);
    expect(hints.length).toBe(2);
    expect(new Set(hints).size).toBe(2);
    // Solange eine Karte offen ist, kommt keine weitere
    coach.update(4 + 3 * HINT_GAP, null, false);
    expect(hints.length).toBe(2);
    coach.hintClosed();
    // Blockiert (Pause, Fenster) → wartet
    coach.update(5 + 3 * HINT_GAP, null, true);
    expect(hints.length).toBe(2);
  });

  it("ein schon gesehener Hinweis erscheint in einer neuen Partie nicht wieder", () => {
    const a = setup("M15");
    a.coach.start(0);
    a.coach.update(4, null, false);
    const first = a.hints[0];
    const b = setup("M15");
    for (const k of a.seen) b.seen.add(k);
    b.coach.start(0);
    b.coach.update(4, null, false);
    expect(b.hints[0]).not.toBe(first);
  });

  it("erklärt immune Ballons und die drei Zusätze beim ersten Auftreten vorrangig", () => {
    const { coach, hints } = setup("M01");
    coach.start(0);
    coach.event({ k: "spawn", id: 1, unit: "pink" } as GameEvent, null); // ohne Eigenheit: kein Hinweis
    coach.event({ k: "spawn", id: 2, unit: "blei" } as GameEvent, null);
    coach.update(4, null, false);
    expect(hints).toEqual(["blei"]);
    [[EF.camo, "camo"], [EF.regen, "regrow"], [EF.fort, "fortified"]].forEach(([f, k], i) => {
      coach.hintClosed();
      coach.update(4 + (i + 1) * HINT_GAP, snap({ flags: [f as number] }), false);
      expect(hints.at(-1)).toBe(k);
    });
  });

  it("jeder Hinweis zu einem immunen Ballon nennt nur Schadensarten, die auch wirken", () => {
    const { c } = setup(), WORT: Record<string, RegExp> = { stich: /Pfeile/, explosion: /Explosionen/, frost: /Eis|Kälte/, energie: /Energie/, hitze: /Feuer/ };
    for (const id of ["schwarz", "weiss", "lila", "zebra", "blei", "ddt"] as const) {
      const immun = c.units.get(id)!.immun, [wirkt] = TEXTS.hinweise[id].text.split(/(?<=\.) /).filter((x) => /Nimm|knacken|helfen/.test(x));
      if (!wirkt) continue;
      for (const [art, wort] of Object.entries(WORT)) if (immun.includes(art as never)) expect(wirkt, `${id}/${art}`).not.toMatch(wort);
    }
  });

  it("erklärt die Nägel, sobald eine eigene Nagelfabrik steht", () => {
    const { coach, hints } = setup("M01");
    coach.start(0);
    coach.event({ k: "place", tower: 1, typ: "T01", x: 3, y: 3, owner: "p1" } as GameEvent, null);
    coach.event({ k: "place", tower: 2, typ: "T12", x: 4, y: 3, owner: "p2" } as GameEvent, null); // fremder Turm zählt nicht
    expect(coach.pending).not.toContain("nagelhaufen");
    coach.event({ k: "place", tower: 3, typ: "T12", x: 5, y: 3, owner: "p1" } as GameEvent, null);
    coach.update(4, null, false);
    expect(hints[0]).toBe("nagelhaufen");
  });

  it("kündigt Luftschiffe an, jedes mit eigenem Spruch, und erklärt sie einmal", () => {
    const { c, coach, said, hints } = setup();
    coach.start(0);
    for (const u of c.unitList.filter((x) => x.kind === "luftschiff")) {
      coach.event({ k: "bossIn", id: 1, unit: u.id }, null);
      expect(said.at(-1), u.id).toBe((TEXTS.ranka.luftschiffAuftritt as Record<string, string>)[u.id]);
    }
    coach.update(4, null, false);
    expect(hints[0]).toBe("luftschiff");
  });

  it("Bananenplantage: erste Plantage, überreif, faul, Bank und Vorlauf ×3 je einmal, nur für eigene Plantagen", () => {
    const c = fixtureContent(), hints: string[] = [], seen = new Set<string>();
    const coach = new RankaCoach(c, c.map.get("M01")!, { say: () => {}, hint: (k) => hints.push(k), hintSeen: (k) => seen.has(k), markHint: (k) => seen.add(k), enabled: () => true, rand: () => 0.9 },
      { coop: true, me: "p1", mode: c.mode.get("mittel")!, ownerOf: (id) => (id === 9 ? "p2" : "p1"), hatMarkt: (id) => id === 3 });
    coach.start(0);
    for (const k of coach.pending) seen.add(k);
    const ev = (e: object) => coach.event(e as GameEvent, null);
    // Fremde Plantage: kein Hinweis
    ev({ k: "place", tower: 9, typ: "T28", x: 3, y: 3, owner: "p2" });
    ev({ k: "reife", id: 1, tower: 9, x: 3, y: 3, stufe: 1 }); ev({ k: "reife", id: 1, tower: 9, x: 3, y: 3, stufe: 2 });
    ev({ k: "sack", tower: 9, x: 3, y: 3, n: 25, owner: "p2" });
    const plan = () => coach.pending.filter((k) => k.startsWith("plantage"));
    expect(plan()).toEqual([]);
    ev({ k: "place", tower: 1, typ: "T28", x: 5, y: 3, owner: "p1" });
    expect(plan()).toEqual(["plantage"]);
    coach.update(4, null, false);
    expect(hints).toEqual(["plantage"]);
    expect(TEXTS.hinweise.plantage.text).toBe("Tipp die Bananen an, bevor sie faul werden!");
    ev({ k: "reife", id: 2, tower: 1, x: 5, y: 3, stufe: 1 });
    ev({ k: "reife", id: 2, tower: 1, x: 5, y: 3, stufe: 2 });
    ev({ k: "sack", tower: 1, x: 5, y: 3, n: 25, owner: "p1" });
    expect(plan()).toEqual(["plantage_bank", "plantage_faul", "plantage_ueberreif"]);
    // Vorlauf ×3: nur mit Plantage ohne Markt und nicht bei ×2
    coach.tempo = 2; ev({ k: "banane", id: 3, tower: 1, x: 5, y: 3, wert: 8, kiste: 0 });
    coach.tempo = 3; ev({ k: "banane", id: 4, tower: 3, x: 5, y: 3, wert: 8, kiste: 0 });
    expect(plan()).not.toContain("plantage_tempo");
    ev({ k: "banane", id: 5, tower: 1, x: 5, y: 3, wert: 8, kiste: 0 });
    expect(plan()).toContain("plantage_tempo");
    let t = 4;
    for (let i = 0; i < 6; i++) { coach.hintClosed(); coach.update((t += HINT_GAP), null, false); }
    expect(hints).toEqual(["plantage", "plantage_bank", "plantage_faul", "plantage_ueberreif", "plantage_tempo"]);
  });

  it("wartet nach dem Rundenende, bis der Schriftzug „Runde geschafft!“ weg ist", () => {
    const { coach, hints } = setup("M01");
    coach.start(0);
    coach.update(30, null, true);
    coach.event({ k: "roundEnd", round: 1 } as GameEvent, null);
    coach.event({ k: "sack", tower: 1, x: 1, y: 1, n: 15, owner: "p1" } as GameEvent, null);
    coach.update(31, null, false);
    expect(hints).toEqual([]);
    coach.update(32.5, null, false);
    expect(hints).toEqual(["plantage_bank"]);
  });

  it("Bananenplantage: zeigt das Wischen nach vier einzeln geholten Bananen; wer schon wischt, bekommt den Hinweis nicht", () => {
    const ernte = (coach: RankaCoach, n: number, by = "p1", art: number = ERNTE.tippen) => { for (let i = 0; i < n; i++) coach.event({ k: "ernte", id: i, tower: 1, x: 1, y: 1, wert: 8, kiste: 0, art, owner: "p1", by } as GameEvent, null); };
    const a = setup("M01"); a.coach.start(0);
    ernte(a.coach, 10, "", ERNTE.markt); ernte(a.coach, 10, "p2"); ernte(a.coach, WISCH_NACH - 1);
    expect(a.coach.pending).not.toContain("plantage_wischen");
    ernte(a.coach, 1);
    expect(a.coach.pending).toContain("plantage_wischen");
    expect((TEXTS.hinweise.plantage_wischen as { geste?: string }).geste).toBe("wischen");
    const b = setup("M01"); b.coach.start(0);
    b.coach.gewischt(); ernte(b.coach, 10);
    expect(b.coach.pending).not.toContain("plantage_wischen");
    a.coach.gewischt();
    expect(a.coach.pending).not.toContain("plantage_wischen");
  });

  it("Boss-Kampf: warnt drei Runden vorher, sagt die Stufe an und stellt jeden Boss vor", () => {
    const { c, coach, said, hints } = setup("M01", { art: bossArtId("vortex", false) });
    coach.start(0);
    const T = TEXTS.ranka.bossRunde;
    coach.event({ k: "roundStart", round: 37 }, snap());
    expect(said.at(-1)).toBe(T.vorher.replace("{name}", "Vortex"));
    coach.event({ k: "roundStart", round: 60 }, snap());
    expect(said.at(-1)).toBe(T.stufe.replace("{name}", "Vortex").replace("{n}", "2"));
    coach.event({ k: "roundStart", round: 120 }, snap());
    expect(said.at(-1)).toBe(T.letzte);
    for (const b of c.bosses) {
      coach.event({ k: "bossIn", id: 9, unit: b.id }, null);
      expect(said.at(-1), b.id).toBe((TEXTS.ranka.bossAuftritt as Record<string, string>)[b.id]);
    }
    coach.update(4, null, false);
    expect(hints[0]).toBe("boss");
  });

  it("hält Abstand zwischen gewöhnlichen Sprüchen und schweigt, wenn die Tipps aus sind", () => {
    const { coach, said, hints, setOn } = setup();
    coach.start(0);
    const n = said.length;
    coach.update(2, null, false);
    coach.event({ k: "leak", id: 1, unit: "rot", leben: 1 }, null);
    expect(said.length).toBe(n); // zu kurz nach der Begrüßung
    coach.update(2 + LINE_GAP, null, false);
    coach.event({ k: "roundEnd", round: 1 }, null); // Runde hatte einen Durchbruch → kein Lob
    coach.event({ k: "roundStart", round: 2 }, snap());
    expect(TEXTS.ranka.sprueche.rundeStart).toContain(said.at(-1));
    coach.event({ k: "leak", id: 1, unit: "rot", leben: 1 }, null);
    expect(TEXTS.ranka.sprueche.rundeStart).toContain(said.at(-1)); // Abstand: der Durchbruch wartet nicht, er entfällt
    coach.update(2 + 3 * LINE_GAP, null, false);
    coach.event({ k: "roundStart", round: 3 }, snap({ preview: pv({ luftschiff: "moab" }) }));
    coach.event({ k: "leak", id: 1, unit: "rot", leben: 1 }, null);
    expect(TEXTS.ranka.sprueche.durchbruch).toContain(said.at(-1));
    setOn(false);
    const m = said.length, hm = hints.length;
    coach.update(100, snap({ lives: 10 }), false);
    coach.event({ k: "bossIn", id: 9, unit: "lych" }, null);
    expect(said.length).toBe(m);
    coach.hintClosed();
    coach.update(500, null, false);
    expect(hints.length).toBe(hm);
  });

  it("knappe Leben: einmal je Partie", () => {
    const { coach, said } = setup();
    coach.start(0);
    coach.update(30, snap({ lives: 20 }), false);
    expect(TEXTS.ranka.sprueche.knapp).toContain(said.at(-1));
    const n = said.length;
    coach.update(60, snap({ lives: 10 }), false);
    expect(said.length).toBe(n);
  });

  it("mischt Sprüche ohne direkte Wiederholung", () => {
    const { coach } = setup();
    const group = TEXTS.ranka.sprueche.menue;
    const got = Array.from({ length: group.length }, () => coach.pick("menue"));
    expect(new Set(got).size).toBe(group.length);
  });
});

describe("Spruch-Stapel (Menü und Partie)", () => {
  /** Kleiner deterministischer Zufall (LCG), damit der Test jedes Mal gleich mischt. */
  function lcg(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }

  it("jeder Spruch kommt pro Durchgang genau einmal, nie zweimal direkt hintereinander", () => {
    const lines = TEXTS.ranka.sprueche.menue;
    expect(lines.length).toBeGreaterThan(2);
    for (const seed of [1, 7, 42, 1709, 99991]) {
      const deck = new LineDeck(lines, lcg(seed));
      const seq = Array.from({ length: lines.length * 6 }, () => deck.next());
      for (let round = 0; round < 6; round++) {
        const part = seq.slice(round * lines.length, (round + 1) * lines.length);
        expect(new Set(part).size).toBe(lines.length);
      }
      for (let i = 1; i < seq.length; i++) expect(seq[i]).not.toBe(seq[i - 1]);
    }
  });

  it("liegt der zuletzt gesagte Spruch nach dem Mischen oben, wandert er nach unten", () => {
    // Zwei Sprüche, ein Zufallswert pro Mischung: 0,9 lässt [a, b] stehen (gezogen: b, a),
    // 0,0 tauscht zu [b, a] – dann käme a sofort wieder. Ohne Umlegen hieße die Folge b, a, a, b.
    const vals = [0.9, 0.0];
    let k = 0;
    const deck = new LineDeck(["a", "b"], () => vals[k++ % vals.length]);
    expect(Array.from({ length: 6 }, () => deck.next())).toEqual(["b", "a", "b", "a", "b", "a"]);
  });

  it("ein einzelner Spruch und eine leere Liste brechen nicht", () => {
    expect(new LineDeck(["nur"]).next()).toBe("nur");
    expect(new LineDeck([]).next()).toBe("");
  });
});
