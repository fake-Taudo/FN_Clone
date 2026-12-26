// Katalogseite ?ballon-katalog: alle Ballons, Zusätze, Luftschiffe und Bosse in allen Schadensstufen, Maßstab 1×/2×,
// Graustufen- und Farbenblind-Schalter. Nicht im Menü verlinkt.
// Prüfhilfen für die Tests: window.__katalogLast (Lasttest mit dem echten Renderer, ?ballon-katalog=last&n=400 startet
// ihn sofort) und window.__katalogSzene (?ballon-katalog=szene bzw. =luftschiffe).
import type { Content, UnitDef } from "@sim/content";
import { MapRuntime } from "@sim/map";
import { EF, EN_STRIDE, EX_ACID_SHIFT, type Hud, type Snapshot, type TowerView } from "@sim/snapshot";
import { TEXTS, fill } from "@sim/texts";
import { CELL } from "../render/art";
import { MOD, balloonBox } from "../render/balloonArt";
import { luftschiffBox, luftschiffLive } from "../render/luftschiffArt";
import { drawEnemy, lookFor, type DrawOpts } from "../render/enemyArt";
import { Renderer, type SceneState } from "../render/renderer";
import { button, h } from "../ui/dom";
import { MOD_NAME } from "../ui/names";

const K = TEXTS.ui.katalog;

export function showBallonKatalog(app: HTMLElement, c: Content, mode: string | null, n: number): void {
  document.body.classList.add("katalog-page");
  let scale = 1, gray = false, cb = false;
  const root = h("main", { class: "katalog" });
  app.textContent = "";
  app.append(root);
  const style = document.createElement("style");
  style.textContent = `
    html:has(body.katalog-page), body.katalog-page { overflow: auto; height: auto; background: #F5EFE0; user-select: text; }
    body.katalog-page #app { position: static; }
    .katalog { font-family: Fredoka, system-ui, sans-serif; color: #2B2D42; padding: 24px 32px 64px; max-width: 1500px; margin: 0 auto; }
    .katalog h1 { margin: 0 0 4px; font-size: 30px; } .katalog h2 { margin: 28px 0 10px; font-size: 20px; }
    .katalog .sub { margin: 0 0 14px; opacity: .8; }
    .katalog .bar { display: flex; gap: 10px; flex-wrap: wrap; position: sticky; top: 0; background: #F5EFE0; padding: 8px 0; z-index: 2; }
    .katalog .bar button { font: inherit; padding: 6px 14px; border-radius: 999px; border: 2px solid #2B2D42; background: #fff; cursor: pointer; }
    .katalog .bar button[aria-pressed=true] { background: #2B2D42; color: #fff; }
    .katalog .grid { display: flex; flex-wrap: wrap; gap: 12px; }
    .katalog .grid.boss { margin-bottom: 18px; }
    .katalog .kcard { background: #7BB662; border: 2px solid #2B2D42; border-radius: 14px; padding: 8px; text-align: center; min-width: 120px; }
    .katalog .kcard canvas { display: block; margin: 0 auto; }
    .katalog .kcard b { display: block; font-size: 14px; } .katalog .kcard small { display: block; font-size: 11px; opacity: .85; }
    .katalog.gray .grid { filter: grayscale(1); }
    .katalog table { border-collapse: collapse; } .katalog td { padding: 2px 10px; border-bottom: 1px solid #0002; }
    .katalog .bad { color: #B0122B; font-weight: 700; } .katalog .good { color: #1C7C3F; }
    .katalog-last { position: fixed; inset: 0; background: #000; z-index: 10; }
    .katalog-last .stage { position: absolute; } .katalog-last .stage canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
    .katalog-last .res { position: absolute; left: 12px; top: 12px; background: #fffd; padding: 6px 12px; border-radius: 8px; font: 14px system-ui; z-index: 3; }
  `;
  document.head.append(style);

  const ball = c.unitList.filter((u) => u.kind === "ballon");
  const normal = ball.filter((u) => c.enemy.get(u.id)!.klasse === "ballon");
  const sonder = ball.filter((u) => c.enemy.get(u.id)!.klasse === "sonder");
  const schiffe = c.unitList.filter((u) => u.kind === "luftschiff");
  const bosse = c.unitList.filter((u) => u.kind === "boss");

  function figure(u: UnitDef, opts: DrawOpts, label?: string, sub?: string): HTMLElement {
    const L = lookFor(c, u), ballon = L.kind === "ballon";
    const box = ballon ? balloonBox(L) : luftschiffBox(L);
    const dpr = Math.min(2, window.devicePixelRatio || 1), k = scale * dpr;
    const cv = document.createElement("canvas");
    cv.width = Math.ceil(box.w * k); cv.height = Math.ceil(box.h * k);
    cv.style.width = box.w * scale + "px"; cv.style.height = box.h * scale + "px";
    const cc = cv.getContext("2d")!;
    cc.setTransform(k, 0, 0, k, box.ox * k, box.oy * k);
    cc.lineJoin = "round"; cc.lineCap = "round";
    drawEnemy(cc, L, { detail: true, cb, ...opts });
    if (!ballon) luftschiffLive(cc, L, { now: 0.35, spd: 1, id: 3, still: false, schild: (opts.mods ?? 0) & MOD.schale ? 0.8 : 0, stufe: opts.stufe ?? 1, hitze: 0 });
    const card = h("div", { class: "kcard", attrs: { "data-unit": u.id } }, cv);
    if (label) card.append(h("b", { text: label }));
    if (sub) card.append(h("small", { text: sub }));
    return card;
  }

  const desc = (u: UnitDef) => fill(K.leben, { hp: u.huelleHp });

  function render(): void {
    root.textContent = "";
    root.classList.toggle("gray", gray);
    const pressed = (b: HTMLButtonElement, on: boolean) => { b.setAttribute("aria-pressed", String(on)); return b; };
    root.append(
      h("h1", { text: K.titel }),
      h("p", { class: "sub", text: K.unterzeile }),
      h("div", { class: "bar" },
        pressed(button("", K.massstab + " 1×", () => { scale = 1; render(); }), scale === 1),
        pressed(button("", K.massstab + " 2×", () => { scale = 2; render(); }), scale === 2),
        pressed(button("", K.grau, () => { gray = !gray; render(); }), gray),
        pressed(button("", K.muster, () => { cb = !cb; render(); }), cb),
        button("", fill(K.lastStart, { n: 400 }), () => runLast(400)),
        button("", K.szene, () => runSzene()),
        button("", K.szeneLuft, () => runLuftschiffe()),
      ),
    );
    const section = (id: string, title: string, cards: HTMLElement[]) => root.append(h("section", { attrs: { "data-teil": id } }, h("h2", { text: title }), h("div", { class: "grid" }, ...cards)));
    const stufe = [K.stufe0, K.stufe1, K.stufe2, K.stufe3];
    section("ballons", K.basis, normal.map((u) => figure(u, {}, u.name, desc(u))));
    const mods: [string, number][] = [[MOD_NAME.camo, MOD.camo], [MOD_NAME.regrow, MOD.regen], [MOD_NAME.camo + " + " + MOD_NAME.regrow, MOD.camo | MOD.regen]];
    section("camo", K.zusaetze, normal.flatMap((u) => mods.map(([n, m]) => figure(u, { mods: m }, u.name, n))));
    section("fortified", MOD_NAME.fortified, ["blei", "keramik"].flatMap((id) => [MOD.fort, MOD.fort | MOD.camo, MOD.fort | MOD.regen].map((m) => figure(c.units.get(id)!, { mods: m }, c.units.get(id)!.name, MOD_NAME.fortified))));
    section("schaden", K.schaden, [0, 1, 2, 3].map((d) => figure(c.units.get("keramik")!, { dmg: d }, c.units.get("keramik")!.name, stufe[d])));
    section("sonder", K.spezial, sonder.filter((u) => u.id !== "glied").map((u) => figure(u, {}, u.name, desc(u))));
    section("luftschiffe", K.luftschiffe, schiffe.flatMap((u) => [...[0, 1, 2, 3].map((d) => figure(u, { dmg: d }, u.name, stufe[d])), figure(u, { mods: MOD.fort }, u.name, MOD_NAME.fortified), figure(u, { mods: MOD.zombie }, u.name, K.zombie)]));
    root.append(h("h2", { text: K.bosse }));
    for (const u of bosse) root.append(h("div", { class: "grid boss", attrs: { "data-boss": u.id } },
      figure(u, { stufe: 1, mods: MOD.schale }, u.name, fill(K.stufe, { n: 1 })), figure(u, { stufe: 3, dmg: 2 }, u.name, fill(K.stufe, { n: 3 }) + " · " + stufe[2]),
      figure(u, { stufe: 5, mods: MOD.elite, dmg: 1 }, u.name, fill(K.stufe, { n: 5 }) + " · Elite")));
    root.append(h("div", { class: "grid boss", attrs: { "data-boss": "glied" } }, figure(c.units.get("glied")!, {}, c.units.get("glied")!.name), figure(c.units.get("glied")!, { mods: MOD.schale }, c.units.get("glied")!.name)));
  }

  /** Lasttest: n Ballons gemischter Typen laufen über die echte Karte, gezeichnet vom Spiel-Renderer. */
  function runLast(count: number): void {
    const host = h("div", { class: "katalog-last" });
    const stage = h("div", { class: "stage" });
    const res = h("div", { class: "res", text: fill(K.lastStart, { n: count }) });
    host.append(stage, res);
    document.body.append(host);
    const map = new MapRuntime(c.map.get("M01")!);
    const R = new Renderer(stage, c, map);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = window.innerWidth, H = window.innerHeight;
    const aspect = 1600 / 900;
    const w = Math.min(W, H * aspect), hh = w / aspect;
    R.layout({ left: (W - w) / 2, top: (H - hh) / 2, width: w, height: hh }, dpr);
    const q = new URLSearchParams(location.search);
    const only = q.get("typen");
    const types = only === "alle" ? [...normal, ...schiffe] : normal;
    const pops = q.get("platzer") !== "0";
    R.swing = q.get("pendeln") !== "0";
    const en = new Float32Array(count * EN_STRIDE);
    const items = Array.from({ length: count }, (_, i) => ({ u: types[i % types.length], path: map.paths[i % map.paths.length], dist: (i / count) * 60, speed: 0.6 + (i % 7) * 0.12 }));
    const hud = { lives: 100, maxLives: 100, phase: "kampf", removed: [], clearing: [], boss: null } as unknown as Hud;
    const snap = { tick: 0, en, enN: count, pr: new Float32Array(0), prN: 0, tw: new Float32Array(0), twN: 0, zn: new Float32Array(0), znN: 0, dr: new Float32Array(0), drN: 0, bm: new Float32Array(0), bmN: 0, ev: [], hud, towers: null, towerVersion: 0, mapT: 0, alarmT: 0, pickups: [], saecke: [] } as Snapshot;
    const S: SceneState = { snap, recvAt: 0, alpha: 0, speed: 1, paused: false, towers: [], selected: null, selectedObstacle: null, ghost: null, placing: false, aim: null };
    const out = [0, 0, 0];
    const times: number[] = [], work: number[] = [];
    let last = performance.now(), frames = 0, popT = 0;
    // Einschwingen: Die ersten Frames bauen die Sprite-Caches (jede Art in allen Neigungen, Blickrichtungen und
    // Schadensstufen; ein Pendelzyklus dauert knapp 5 s, je Bild entstehen höchstens 6 neue Sprites). Gemessen wird
    // erst, wenn mindestens 30 Frames und 6 s vergangen sind und in den letzten 15 Frames höchstens 2 neue Sprites
    // entstanden (spätestens nach 40 s), dann 5 s, aber mindestens 40 Frames. So zeigt die Messung den Dauerzustand
    // einer vollen Runde; die Einschwingzeit steht im Ergebnis.
    let t0 = -1, warm = 0, made0 = 0, warmS = 0;
    const tStart = performance.now();
    const madeHist: number[] = [];
    const tick = (ts: number) => {
      const now = ts / 1000, dt = Math.min(0.1, (ts - last) / 1000);
      times.push(ts - last); last = ts; frames++;
      for (let i = 0; i < count; i++) {
        const it = items[i];
        it.dist = (it.dist + it.speed * dt) % Math.max(1, it.path.length - 0.5);
        it.path.sample(it.dist, out);
        const o = i * EN_STRIDE;
        en[o] = i + 1; en[o + 1] = it.u.index; en[o + 2] = out[0]; en[o + 3] = out[1]; en[o + 4] = out[2];
        en[o + 5] = (i % 11 === 0 ? EF.camo : 0) | (i % 7 === 0 ? EF.regen : 0); en[o + 6] = 0.2 + ((i * 37) % 80) / 100; en[o + 7] = it.speed; en[o + 8] = 0; en[o + 9] = 0;
      }
      S.recvAt = now;
      // Platzer wie in einer vollen Runde: Fetzen und Plopp
      popT += dt;
      while (pops && popT > 0.02) { popT -= 0.02; const j = Math.floor(Math.random() * count), o = j * EN_STRIDE; R.fx.fetzen(en[o + 2] * CELL, en[o + 3] * CELL - R.liftOf(en[o + 1]), "#FFD60A"); R.onPop(en[o], now); }
      const w0 = performance.now();
      R.render(S, now, dt);
      work.push(performance.now() - w0);
      if (t0 < 0) {
        madeHist.push(R.spritesMade);
        const settled = madeHist.length > 15 && R.spritesMade - madeHist[madeHist.length - 16] <= 2;
        if ((++warm >= 30 && ts - tStart >= 6000 && settled) || ts - tStart >= 40000) { t0 = ts; times.length = 0; work.length = 0; made0 = R.spritesMade; warmS = (ts - tStart) / 1000; }
        requestAnimationFrame(tick); return;
      }
      if (ts - t0 < 5000 || times.length < 40) { requestAnimationFrame(tick); return; }
      const sorted = times.slice(1).sort((a, b) => a - b);
      const avg = sorted.reduce((a, b) => a + b, 0) / Math.max(1, sorted.length);
      const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? avg;
      const ws = work.slice(1).sort((a, b) => a - b);
      const wavg = ws.reduce((a, b) => a + b, 0) / Math.max(1, ws.length);
      const r = { n: count, frames, fps: Math.round(1000 / avg), avg: +avg.toFixed(1), p95: +p95.toFixed(1), render: +wavg.toFixed(1), renderP95: +(ws[Math.floor(ws.length * 0.95)] ?? wavg).toFixed(1),
        neuJeBild: +((R.spritesMade - made0) / Math.max(1, times.length)).toFixed(2), sprites: R.spriteCount, spriteMB: +(R.spritePixels * 4 / 1048576).toFixed(1), einschwingen: +warmS.toFixed(1) };
      (window as unknown as { __katalogLast: unknown }).__katalogLast = r;
      res.textContent = fill(K.lastErgebnis, { n: count, fps: r.fps, avg: r.avg, spitze: r.p95 });
    };
    requestAnimationFrame(tick);
  }

  interface E { id: string; x: number; y: number; f?: number; ex?: number; hp?: number; dir?: number; spd?: number; schild?: number; boss?: { stufe: number; elite: boolean; hitze: number } }
  /** Feste Szene auf der echten Karte mit dem Spiel-Renderer. `je` läuft vor jedem Bild. */
  function buehne(list: E[], towers: TowerView[], je: (R: Renderer, en: Float32Array, dt: number, now: number) => void): void {
    const host = h("div", { class: "katalog-last" });
    const stage = h("div", { class: "stage" });
    host.append(stage);
    document.body.append(host);
    const map = new MapRuntime(c.map.get("M01")!);
    const R = new Renderer(stage, c, map);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = window.innerWidth, H = window.innerHeight, aspect = 1600 / 900;
    const w = Math.min(W, H * aspect), hh = w / aspect;
    R.layout({ left: (W - w) / 2, top: (H - hh) / 2, width: w, height: hh }, dpr);
    const en = new Float32Array(list.length * EN_STRIDE);
    list.forEach((e, i) => {
      const o = i * EN_STRIDE;
      en[o] = i + 1; en[o + 1] = c.units.get(e.id)!.index; en[o + 2] = e.x; en[o + 3] = e.y; en[o + 4] = e.dir ?? 0;
      en[o + 5] = e.f ?? 0; en[o + 6] = e.hp ?? 1; en[o + 7] = e.spd ?? 0; en[o + 8] = e.schild ?? 0; en[o + 9] = e.ex ?? 0;
    });
    R.bossVon = (id) => list[id - 1]?.boss ?? null;
    const hud = { lives: 100, maxLives: 100, phase: "kampf", removed: [], clearing: [], boss: null } as unknown as Hud;
    const snap = { tick: 0, en, enN: list.length, pr: new Float32Array(0), prN: 0, tw: new Float32Array(0), twN: 0, zn: new Float32Array(0), znN: 0, dr: new Float32Array(0), drN: 0, bm: new Float32Array(0), bmN: 0, ev: [], hud, pickups: [], saecke: [], mapT: 0 } as unknown as Snapshot;
    const S: SceneState = { snap, recvAt: 0, alpha: 0, speed: 1, paused: false, towers, selected: null, selectedObstacle: null, ghost: null, placing: false, aim: null };
    let last = performance.now(), frames = 0;
    const tick = (ts: number) => {
      const now = ts / 1000, dt = Math.min(0.1, (ts - last) / 1000);
      last = ts; frames++;
      S.recvAt = now;
      je(R, en, dt, now);
      R.render(S, now, dt);
      if (frames === 40) (window as unknown as { __katalogSzene: boolean }).__katalogSzene = true;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /** Alle Ballons in einer Reihe, dann Zusätze, jeder Status einzeln, Keramik in allen Schadensstufen. */
  function runSzene(): void {
    const list: E[] = normal.map((u, i) => ({ id: u.id, x: 2 + i * 2.5, y: 4.2 }));
    normal.forEach((u, i) => list.push({ id: u.id, x: 2 + i * 2.5, y: 7.2, f: i % 3 === 0 ? EF.camo : i % 3 === 1 ? EF.regen : EF.camo | EF.regen }));
    const keys = ["slowed", "frozen", "burning", "acid", "rooted", "hacked", "marked", "sticky", "weak", "reverse", "rust", "halt"] as const;
    keys.forEach((k, i) => list.push({ id: i % 2 ? "gruen" : "pink", x: 2 + i * 2.5, y: 10.6, f: EF[k], ex: k === "acid" ? 3 << EX_ACID_SHIFT : 0 }));
    ([["keramik", 1, 0], ["keramik", 0.7, 0], ["keramik", 0.45, 0], ["keramik", 0.2, 0], ["blei", 1, EF.fort], ["keramik", 1, EF.fort], ["keramik", 0.4, EF.fort | EF.camo], ["gold", 1, 0], ["gestein", 1, 0], ["diamant", 1, 0], ["seele", 1, 0], ["grabstein", 1, 0]] as const)
      .forEach(([id, hp, f], i) => list.push({ id, hp, f, x: 2 + i * 2.5, y: 14.4 }));
    buehne(list, [], () => undefined);
  }

  /** Alle Luftschiffe und Bosse mit Schild, Hitze, Druckwellen und Feuerball-Warnung. */
  function runLuftschiffe(): void {
    const list: E[] = [
      { id: "moab", x: 2.6, y: 3, spd: 1 }, { id: "bfb", x: 7, y: 3, spd: 0.4, hp: 0.6 }, { id: "zomg", x: 12.6, y: 3, spd: 0.3, hp: 0.3 }, { id: "ddt", x: 17.8, y: 3, spd: 2, f: EF.camo }, { id: "bad", x: 23.6, y: 3, spd: 0.2 }, { id: "moab", x: 29.4, y: 3, spd: 1, f: EF.fort },
      { id: "bloonarius", x: 4.4, y: 7.6, spd: 0.3, boss: { stufe: 1, elite: false, hitze: 0 } }, { id: "lych", x: 12, y: 7.6, spd: 0.4, boss: { stufe: 2, elite: false, hitze: 0 } }, { id: "vortex", x: 20, y: 7.6, spd: 0.8, boss: { stufe: 3, elite: false, hitze: 0 } }, { id: "dreadbloon", x: 27.6, y: 7.6, spd: 0.4, schild: 0.7, boss: { stufe: 2, elite: false, hitze: 0 } },
      { id: "phayze", x: 4.4, y: 12.6, spd: 0.6, schild: 0.8, boss: { stufe: 1, elite: false, hitze: 0 } }, { id: "blastapopoulos", x: 12.4, y: 12.6, spd: 0.4, boss: { stufe: 4, elite: false, hitze: 0.8 } }, { id: "bloonarius", x: 20.6, y: 12.6, spd: 0.3, hp: 0.4, boss: { stufe: 5, elite: true, hitze: 0 } }, { id: "zomg", x: 28, y: 12.4, dir: -0.7, spd: 0.4, f: EF.fort },
      { id: "diamondback", x: 9, y: 16.4, spd: 0.6, boss: { stufe: 1, elite: false, hitze: 0 } }, { id: "glied", x: 7.2, y: 16.4 }, { id: "glied", x: 5.95, y: 16.4 }, { id: "glied", x: 4.7, y: 16.4 }, { id: "glied", x: 3.45, y: 16.4, schild: 0.9 },
      { id: "bfb", x: 15, y: 16.3, f: EF.zombie, spd: 0.4 }, { id: "ddt", x: 20, y: 16.3, dir: Math.PI, hp: 0.4, spd: 2 }, { id: "bad", x: 26, y: 16.3, hp: 0.2, f: EF.slowed | EF.burning, spd: 0.2 },
    ];
    const tower = (id: number, x: number, y: number) => ({ id, typ: "T01", x, y, r: 0.42, owner: "", shared: false, levels: { A: 0, B: 0, C: 0 }, target: "erster", invested: 0, sell: 0, range: 3, minRange: 0, support: false }) as unknown as TowerView;
    let t = 99;
    buehne(list, [tower(901, 16.6, 10.4), tower(902, 8.4, 10.2)], (R, en, dt) => {
      t += dt;
      if (t < 3) return;
      t = 0;
      R.bossFx.warn([901, 902], "feuerball", 1.6, list.findIndex((e) => e.id === "blastapopoulos") + 1);
      R.bossFx.puls(en[EN_STRIDE * 8 + 2], en[EN_STRIDE * 8 + 3], 3.6, "vortex");
    });
  }

  render();
  if (mode === "last") runLast(n);
  if (mode === "szene") runSzene();
  if (mode === "luftschiffe") runLuftschiffe();
}
