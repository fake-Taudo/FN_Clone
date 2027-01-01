// Tutorial (17.1): 9 Schritte, Abschluss mit Level-2-Belohnung, Fähigkeit vorab geschenkt (nur im Tutorial).
import { describe, expect, it } from "vitest";
import { PROGRESSION, loadUnlocks } from "@sim/data";
import { captureState, restoreGame } from "@sim/save";
import { TEXTS } from "@sim/texts";
import { MemoryKV, Store } from "../packages/client/src/store/storage";
import { ProfileStore, defaultProfile } from "../packages/client/src/store/profile";
import { STEP_IDS, TutorialFlow, type TutCtx } from "../packages/client/src/game/tutorial";
import { content, goodSpots, newGame } from "./helpers";

const ctx = (o: Partial<TutCtx> = {}): TutCtx => ({ phase: "bau", selected: false, enemies: 0, abilityReady: false, ...o });

describe("Tutorial", () => {
  it("hat genau die 9 Schritte aus 17.1, passend zu den Texten", () => {
    expect(STEP_IDS.length).toBe(9);
    expect(TEXTS.tutorial.schritte.map((s) => s.id)).toEqual([...STEP_IDS]);
  });

  it("geht nur mit der passenden Handlung weiter", () => {
    const f = new TutorialFlow();
    f.tick(0);
    expect(f.id).toBe("begruessung");
    expect(f.target(ctx())).toBe("herz");
    f.signal("weiter");
    expect(f.id).toBe("platzieren");
    expect(f.canWeiter()).toBe(false);
    expect(f.signal("weiter")).toBe(false);
    expect(f.signal("roundStart")).toBe(false);
    f.signal("place");
    expect(f.id).toBe("los");
    expect(f.target(ctx())).toBe("go");
    f.signal("roundStart", ctx({ phase: "kampf" }));
    expect(f.id).toBe("kerne");
    f.tick(0.5);
    expect(f.signal("weiter")).toBe(false); // kurz lesen lassen
    f.tick(2);
    f.signal("weiter");
    expect(f.id).toBe("upgrade");
    expect(f.target(ctx())).toBe("tower");
    expect(f.target(ctx({ selected: true }))).toBe("paths");
    f.signal("upgrade");
    expect(f.id).toBe("ziel");
    expect(f.target(ctx({ selected: true }))).toBe("targets");
    f.signal("target");
    expect(f.id).toBe("vorlauf");
    f.signal("weiter");
    expect(f.id).toBe("ballon");
    expect(f.target(ctx())).toBe("go");
    expect(f.target(ctx({ phase: "kampf", enemies: 3 }))).toBe(null);
    expect(f.canWeiter()).toBe(false);
    f.signal("enemyTip");
    expect(f.id).toBe("faehigkeit");
    expect(f.target(ctx())).toBe(null);
    expect(f.target(ctx({ abilityReady: true }))).toBe("abil");
    f.signal("ability");
    expect(f.id).toBe("abschluss");
    expect(f.active).toBe(true);
    f.end();
    expect(f.active).toBe(false);
  });

  it("überspringt „Los!“, wenn die Runde schon läuft, und hängt bei Ballon-Info nie fest", () => {
    const f = new TutorialFlow();
    f.tick(0);
    f.signal("weiter");
    f.signal("place", ctx({ phase: "kampf" }));
    expect(f.id).toBe("kerne");
    const g = new TutorialFlow();
    g.step = 7;
    g.tick(100);
    g.signal("enemyTip"); // gleich: Schritt wechselt
    expect(g.id).toBe("faehigkeit");
    const h = new TutorialFlow();
    h.tick(0);
    h.step = 7;
    h.tick(20);
    expect(h.canWeiter()).toBe(true);
  });

  it("Abschluss bucht einmalig XP bis Level 2 und merkt sich das Tutorial", () => {
    const p = new ProfileStore(new Store(new MemoryKV()), () => defaultProfile(() => 0.5), PROGRESSION, loadUnlocks());
    expect(p.value.tutorialErledigt).toBe(false);
    const r = p.finishTutorial()!;
    expect(r.nachher.level).toBe(2);
    expect(p.value.level).toBe(2);
    expect(p.value.tutorialErledigt).toBe(true);
    // Gleich danach darf man sich den zweiten Affen aussuchen
    expect(p.offeneWahlen).toMatchObject([{ gruppe: "Primär", level: 2, nr: 1, von: 5 }]);
    expect(p.finishTutorial()).toBeNull();
    expect(p.value.level).toBe(2);
  });

  it("Kontext-Hinweise: merken, zurücksetzen, ungültige Schlüssel ablehnen", () => {
    const p = new ProfileStore(new Store(new MemoryKV()), () => defaultProfile(() => 0.5), PROGRESSION, loadUnlocks());
    p.markHint("tarnung");
    p.markHint("tarnung");
    p.markHint("Böse Taste!");
    expect(p.value.hinweise).toEqual(["tarnung"]);
    expect(p.hintSeen("tarnung")).toBe(true);
    p.resetHints();
    expect(p.hintSeen("tarnung")).toBe(false);
  });

  it("Fähigkeit vorab: nur im Tutorial, nur für den eigenen Turm, bleibt im Spielstand", () => {
    const normal = newGame({ modeId: "leicht" });
    const [s] = goodSpots(normal, "T01", 1);
    const id = (normal.command({ c: "place", p: "p1", tower: "T01", x: s.x, y: s.y }) as { id: number }).id;
    expect(normal.command({ c: "geschenk", p: "p1", id }).ok).toBe(false);

    const g = newGame({ modeId: "leicht", tutorial: true });
    const t = (g.command({ c: "place", p: "p1", tower: "T01", x: s.x, y: s.y }) as { id: number }).id;
    const tw = g.towers.find((x) => x.id === t)!;
    expect(tw.abilityUnlocked).toBe(false);
    expect(g.command({ c: "ability", p: "p1", id: t }).ok).toBe(false);
    expect(g.command({ c: "geschenk", p: "p1", id: t }).ok).toBe(true);
    expect(tw.abilityUnlocked).toBe(true);
    const save = captureState(g);
    expect(save).not.toBeNull();
    const back = restoreGame(content, JSON.parse(JSON.stringify(save)), { tutorial: true });
    expect(back.towers[0].abilityUnlocked).toBe(true);
    expect(g.command({ c: "ability", p: "p1", id: t }).ok).toBe(true);
  });
});
