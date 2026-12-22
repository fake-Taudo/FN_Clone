// Katalogseite ?ballon-katalog (Teil 2, 5.3): alle Ballons, Modifikatoren, Zeppeline und Luftschiffe in allen Phasen,
// drei Schadensstufen, Maßstab 1×/2×, Graustufen- und Farbenblind-Schalter. Nicht im Menü verlinkt.
// Prüfhilfen für die Tests: window.__katalogCheck (Graustufentest) und window.__katalogLast (Lasttest mit dem echten
// Renderer, ?ballon-katalog=last&n=400 startet ihn sofort).
import type { Content, UnitDef } from "@sim/content";
import { MapRuntime } from "@sim/map";
import { EF, EN_STRIDE, EX_ACID_SHIFT, type Hud, type Snapshot, type TowerView } from "@sim/snapshot";
import { TEXTS, fill } from "@sim/texts";
import { CELL } from "../render/art";
import { MOD, balloonBox } from "../render/balloonArt";
import { zeppelinBox, zeppelinOverlay } from "../render/zeppelinArt";
import { drawEnemy, lookFor, type DrawOpts } from "../render/enemyArt";
import { ENEMY_VIS, Renderer, type SceneState } from "../render/renderer";
import { button, h } from "../ui/dom";
import { MOD_NAME } from "../ui/names";

const K = TEXTS.ui.katalog;

/** Wahrgenommene Helligkeit (OKLab L × 100). */
export function lightness(hex: string): number {
  const lin = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const r = lin(parseInt(hex.slice(1, 3), 16)), g = lin(parseInt(hex.slice(3, 5), 16)), b = lin(parseInt(hex.slice(5, 7), 16));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return 100 * (0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s);
}

/** Mindestabstand der Helligkeit zwischen benachbarten Basistypen (Nummer und Kette). */
export const GRAY_MIN = 6;

interface GrayPair { a: string; b: string; la: number; lb: number; d: number; ok: boolean }

/** Graustufentest: R01–R08 der Reihe nach und jeder Basistyp gegen sein Kind. */
export function grayPairs(c: Content): GrayPair[] {
  const base = c.unitList.filter((u) => u.kind === "rostling" && /^R0[1-8]$/.test(u.id));
  const pairs: [UnitDef, UnitDef][] = [];
  for (let i = 1; i < base.length; i++) pairs.push([base[i - 1], base[i]]);
  for (const u of base) for (const k of u.kinder) { const kd = c.units.get(k.id); if (kd && !pairs.some(([a, b]) => (a === kd && b === u) || (a === u && b === kd))) pairs.push([u, kd]); }
  return pairs.map(([a, b]) => {
    const la = lightness(c.enemy.get(a.id)!.optik.farbe), lb = lightness(c.enemy.get(b.id)!.optik.farbe);
    const d = Math.abs(la - lb);
    return { a: a.id, b: b.id, la, lb, d, ok: d >= GRAY_MIN };
  });
}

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
    .katalog .kcard.dark { background: #3C4A3A; color: #F5EFE0; }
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

  const units = c.unitList;
  const ball = units.filter((u) => u.kind === "rostling");
  const basis = ball.filter((u) => /^R0[1-8]$/.test(u.id));
  const spezial = ball.filter((u) => !/^R0[1-8]$/.test(u.id));
  const guards = units.filter((u) => u.kind === "waechter");
  const bosses = units.filter((u) => u.kind === "boss");

  function figure(u: UnitDef, opts: DrawOpts, label?: string, sub?: string): HTMLElement {
    const L = lookFor(c, u, u.radius * CELL * ENEMY_VIS);
    const box = L.kind === "rostling" ? balloonBox(L) : zeppelinBox(L);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cv = document.createElement("canvas");
    const k = scale * dpr;
    cv.width = Math.ceil(box.w * k); cv.height = Math.ceil(box.h * k);
    cv.style.width = box.w * scale + "px"; cv.style.height = box.h * scale + "px";
    const cc = cv.getContext("2d")!;
    cc.setTransform(k, 0, 0, k, box.ox * k, box.oy * k);
    cc.lineJoin = "round"; cc.lineCap = "round";
    drawEnemy(cc, L, opts.frame ?? 0, { detail: true, cb, ...opts });
    // Zeppeline: Propeller, Lichter, Radar und Immunitäts-Anzeige wie im Spiel (Standbild)
    if (L.kind !== "rostling") {
      const ph = opts.phase ?? 0;
      const immun = L.form === "zeppelin-schalt" ? "energie" : L.form === "aufseher" ? ["stich", "energie", "hitze", "frost"][ph] : undefined;
      zeppelinOverlay(cc, L, opts.face ?? 1, { now: 0.35 + ph * 0.21, spd: 1, phase: ph, id: 3, still: false, immun });
    }
    const card = h("div", { class: "kcard" + (L.flying ? " dark" : ""), attrs: { "data-unit": u.id } }, cv);
    if (label) card.append(h("b", { text: label }));
    if (sub) card.append(h("small", { text: sub }));
    return card;
  }

  const layers = (u: UnitDef, seen = 0): number => (seen > 12 ? 0 : 1 + Math.max(0, ...u.kinder.map((k) => { const kd = c.units.get(k.id); return kd ? layers(kd, seen + 1) : 0; })));
  const desc = (u: UnitDef) => fill(K.schichten, { n: layers(u), hp: u.huelleHp }) + (u.fliegend ? " · " + K.fliegt : "");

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
    const section = (title: string, cards: HTMLElement[]) => root.append(h("h2", { text: title }), h("div", { class: "grid" }, ...cards));
    section(K.basis, basis.map((u) => figure(u, {}, u.name, u.id + " · " + desc(u))));
    section(K.spezial, spezial.map((u) => figure(u, {}, u.name, u.id + " · " + desc(u))));
    const r05 = c.units.get("R05")!, r14 = c.units.get("R14")!;
    const mn = (id: string) => MOD_NAME[id] ?? id;
    const mods: [string, number][] = [["", 0], [mn("elite"), MOD.elite], [mn("regenerierend"), MOD.regen], [mn("gedaempft"), MOD.damped], [mn("getarnt"), MOD.camo], [mn("elite") + " + " + mn("gedaempft"), MOD.elite | MOD.damped]];
    section(K.modifikatoren, [...mods.map(([n, m]) => figure(r05, { mods: m }, n || r05.name)), ...mods.slice(1).map(([n, m]) => figure(r14, { mods: m }, n))]);
    const dmgUnits = [c.units.get("R06")!, c.units.get("R12")!, c.units.get("R25")!, c.units.get("R26")!];
    section(K.schaden, dmgUnits.flatMap((u) => [0, 1, 2].map((d) => figure(u, { dmg: d }, u.name, [K.stufe0, K.stufe1, K.stufe2][d]))));
    const stufe = [K.stufe0, K.stufe1, K.stufe2];
    section(K.zeppeline, guards.flatMap((u) => [0, 1, 2].map((d) => figure(u, { dmg: d }, u.name, u.id + " · " + stufe[d]))));
    // Luftschiffe: je Boss alle vier Phasen in drei Schadensstufen (eigene Zeile je Boss)
    root.append(h("h2", { text: K.luftschiffe }));
    for (const u of bosses) root.append(h("div", { class: "grid boss", attrs: { "data-boss": u.id } },
      ...[0, 1, 2, 3].flatMap((p) => [0, 1, 2].map((d) => figure(u, { phase: p, dmg: d }, u.name + " · " + fill(K.phase, { n: p + 1 }), (u.phasen[p]?.name ?? "") + " · " + stufe[d])))));
    // Graustufentest
    const pairs = grayPairs(c);
    (window as unknown as { __katalogCheck: unknown }).__katalogCheck = { pairs, ok: pairs.every((p) => p.ok), min: GRAY_MIN };
    root.append(h("h2", { text: K.grauTest }), h("table", {}, ...pairs.map((p) => h("tr", {},
      h("td", { text: fill(K.grauPaar, { a: c.units.get(p.a)!.name, b: c.units.get(p.b)!.name, la: p.la.toFixed(1), lb: p.lb.toFixed(1), d: p.d.toFixed(1) }) }),
      h("td", { class: p.ok ? "good" : "bad", text: p.ok ? K.grauOk : K.grauFehler }),
    ))));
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
    const types = ball.filter((u) => u.id !== "R26" && (only !== "basis" || /^R0[1-8]$/.test(u.id)));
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
        en[o + 5] = (it.u.fliegend ? EF.flying : 0) | (i % 11 === 0 ? EF.elite : 0); en[o + 6] = 0.2 + ((i * 37) % 80) / 100; en[o + 7] = it.speed; en[o + 8] = 0; en[o + 9] = 0;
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

  /**
   * Feste Szene mit dem echten Renderer (Teil 2, 5.5 und 5.6): Auren mit betroffenen Ballons, jeder Status einzeln,
   * Schwergewichte, Sprungballon im Sprung, Flieger. Für Sichtprüfung und Screenshots.
   */
  function runSzene(): void {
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
    type E = { id: string; x: number; y: number; f?: number; ex?: number; z?: number; hp?: number; dir?: number };
    const list: E[] = [
      { id: "R20", x: 3.5, y: 4.2 }, { id: "R05", x: 5, y: 4.9, f: EF.shield }, { id: "R04", x: 2.3, y: 5.1, f: EF.shield },
      { id: "R21", x: 10.5, y: 4.2 }, { id: "R05", x: 11.9, y: 4.8, f: EF.hidden | EF.camo }, { id: "R03", x: 9.2, y: 5, f: EF.hidden },
      { id: "R19", x: 17.5, y: 4.2 }, { id: "R06", x: 18.9, y: 4.9, hp: 0.5 },
      { id: "R22", x: 24.5, y: 4.2 }, { id: "R04", x: 25.9, y: 4.9 },
    ];
    const keys = ["slowed", "frozen", "burning", "acid", "rooted", "hacked", "marked", "sticky", "weak", "reverse", "rust", "halt"] as const;
    keys.forEach((k, i) => list.push({ id: i % 2 ? "R06" : "R05", x: 2 + i * 2.5, y: 10.2, f: EF[k], ex: k === "acid" ? 3 << EX_ACID_SHIFT : 0 }));
    list.push(
      { id: "R23", x: 2, y: 15.8, z: 0.7 }, { id: "R24", x: 4.6, y: 15.8 }, { id: "R25", x: 7.4, y: 15.8, hp: 0.5 }, { id: "R26", x: 11, y: 15.8, hp: 0.25 },
      { id: "R27", x: 14.6, y: 15.8, f: EF.elite }, { id: "R18", x: 17.6, y: 15.8 }, { id: "R17", x: 20.2, y: 15.8, dir: Math.PI },
      { id: "R06", x: 22.6, y: 15.8, f: EF.slowed | EF.burning | EF.acid | EF.marked }, { id: "R05", x: 25, y: 15.8, f: EF.kokon }, { id: "R04", x: 27.4, y: 15.8, f: EF.revealed | EF.regen | EF.damped },
      { id: "R09", x: 30, y: 15.8, f: EF.frozen },
    );
    const count = list.length;
    const en = new Float32Array(count * EN_STRIDE);
    list.forEach((e, i) => {
      const u = c.units.get(e.id)!, o = i * EN_STRIDE;
      en[o] = i + 1; en[o + 1] = u.index; en[o + 2] = e.x; en[o + 3] = e.y; en[o + 4] = e.dir ?? 0;
      en[o + 5] = (u.fliegend ? EF.flying : 0) | (e.f ?? 0); en[o + 6] = e.hp ?? 1; en[o + 7] = 0; en[o + 8] = e.z ?? 0; en[o + 9] = e.ex ?? 0;
    });
    const hud = { lives: 100, maxLives: 100, phase: "kampf", removed: [], clearing: [], boss: null } as unknown as Hud;
    const snap = { tick: 0, en, enN: count, pr: new Float32Array(0), prN: 0, tw: new Float32Array(0), twN: 0, zn: new Float32Array(0), znN: 0, dr: new Float32Array(0), drN: 0, bm: new Float32Array(0), bmN: 0, ev: [], hud, towers: null, towerVersion: 0, mapT: 0, alarmT: 0, pickups: [], saecke: [] } as Snapshot;
    const S: SceneState = { snap, recvAt: 0, alpha: 0, speed: 1, paused: false, towers: [], selected: null, selectedObstacle: null, ghost: null, placing: false, aim: null };
    let last = performance.now(), frames = 0, healT = 0;
    const tick = (ts: number) => {
      const now = ts / 1000, dt = Math.min(0.1, (ts - last) / 1000);
      last = ts; frames++;
      S.recvAt = now;
      // Flickballon heilt alle 1,5 s den Ballon neben sich
      healT += dt;
      if (healT > 1.5) {
        healT = 0;
        const a = list.findIndex((e) => e.id === "R19"), b = a + 1;
        R.fx.pflaster(list[a].x * CELL, list[a].y * CELL - R.liftOf(en[a * EN_STRIDE + 1]), list[b].x * CELL, list[b].y * CELL - R.liftOf(en[b * EN_STRIDE + 1]));
      }
      R.render(S, now, dt);
      if (frames === 40) (window as unknown as { __katalogSzene: boolean }).__katalogSzene = true;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /**
   * Zeppelin-Szene mit dem echten Renderer (Teil 2, 4.7, 4.8, 5.7): alle Wächter-Zeppeline in drei Schadensstufen, alle
   * Luftschiffe in verschiedenen Phasen, Warnmarker mit Netzkegel, Brennerstrahl und Sperr-Blitz; alle 3 s platzt der
   * Torwächter-Zeppelin und seine Kinder fliegen aus dem Rumpf.
   */
  function runLuftschiffe(): void {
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
    type E = { id: string; x: number; y: number; f?: number; hp?: number; dir?: number; ph?: number; spd?: number };
    const list: E[] = [
      { id: "W1", x: 3.2, y: 4.6, spd: 1 }, { id: "W2", x: 10, y: 4.6, hp: 0.6, f: EF.hidden | EF.camo, spd: 1.2 }, { id: "W3", x: 17.5, y: 4.6, hp: 0.3, spd: 0.8 },
      { id: "W4", x: 25.5, y: 4.6, f: EF.shield, dir: Math.PI, spd: 1 },
      { id: "B1", x: 5, y: 10.4, ph: 0, spd: 0.6 }, { id: "B2", x: 16, y: 10.4, ph: 1, hp: 0.6, spd: 0.8 }, { id: "B3", x: 27, y: 10.4, ph: 2, hp: 0.35, dir: Math.PI, spd: 0.6 },
      { id: "B4", x: 7, y: 16.2, ph: 3, hp: 0.12, f: EF.shield, spd: 1.4 }, { id: "B1", x: 23, y: 16.2, ph: 3, hp: 0.1, f: EF.slowed | EF.burning, spd: 1.6 },
    ];
    const KIDS = 6, count = list.length + KIDS;
    const en = new Float32Array(count * EN_STRIDE);
    const phase = new Map<number, number>();
    const put = (i: number, id: number, e: E) => {
      const u = c.units.get(e.id)!, o = i * EN_STRIDE;
      en[o] = id; en[o + 1] = u.index; en[o + 2] = e.x; en[o + 3] = e.y; en[o + 4] = e.dir ?? 0;
      en[o + 5] = (u.fliegend ? EF.flying : 0) | (e.f ?? 0); en[o + 6] = e.hp ?? 1; en[o + 7] = e.spd ?? 0; en[o + 8] = 0; en[o + 9] = 0;
      if (e.ph !== undefined) phase.set(id, e.ph);
    };
    list.forEach((e, i) => put(i, i + 1, e));
    R.phaseOf = (id) => phase.get(id) ?? 0;
    R.onImmun(4, "hitze");
    // Türme als Ziele der Warnmarker
    const tower = (id: number, x: number, y: number) => ({ id, typ: "T01", x, y, r: 0.42, owner: "", shared: false, levels: { a: 0, b: 0, c: 0 }, target: "erster", invested: 0, sell: 0, range: 3, minRange: 0, support: false }) as unknown as TowerView;
    const towers = [tower(901, 13.2, 14.2), tower(902, 30.2, 14.6), tower(903, 12.6, 17.2)];
    const hud = { lives: 100, maxLives: 100, phase: "kampf", removed: [], clearing: [], boss: null } as unknown as Hud;
    const snap = { tick: 0, en, enN: list.length, pr: new Float32Array(0), prN: 0, tw: new Float32Array(0), twN: 0, zn: new Float32Array(0), znN: 0, dr: new Float32Array(0), drN: 0, bm: new Float32Array(0), bmN: 0, ev: [], hud, towers: null, towerVersion: 0, mapT: 0, alarmT: 0, pickups: [], saecke: [] } as Snapshot;
    const S: SceneState = { snap, recvAt: 0, alpha: 0, speed: 1, paused: false, towers, selected: null, selectedObstacle: null, ghost: null, placing: false, aim: null };
    let last = performance.now(), frames = 0, warnT = 99, burstT = 0, nextId = 100, w1Back = -1;
    const w1 = list[0], w1u = c.units.get("W1")!;
    const tick = (ts: number) => {
      const now = ts / 1000, dt = Math.min(0.1, (ts - last) / 1000);
      last = ts; frames++;
      S.recvAt = now;
      warnT += dt;
      if (warnT > 3) { warnT = 0; R.bossFx.warn([901], "netz", 3, 6); R.bossFx.warn([902], "zuendung", 3, 7); R.bossFx.warn([903], "sperre", 3, 8); }
      // Torwächter platzt: Fetzen, Segmente, Kinder fliegen aus dem Rumpf; nach 1 s kommt ein neuer
      burstT += dt;
      if (burstT > 3 && snap.enN === list.length && w1Back < 0) {
        burstT = 0;
        const x = w1.x * CELL, y = w1.y * CELL, G = R.zepGeom(w1u.index)!;
        R.fx.fetzen(x, y + G.cy, c.guardians.find((g) => g.id === "W1")!.optik.farbe, 1.6);
        R.fx.segmente(x, y, -G.cy, G.len, G.hh, c.guardians.find((g) => g.id === "W1")!.optik.farbe, 4);
        R.onBurst(x, y, w1u.index, now);
        en[1] = c.units.get("R06")!.index; // Platz 0 wird kurz frei: der Wächter ist weg
        en[0] = -1;
        for (let k = 0; k < KIDS; k++) put(list.length + k, ++nextId, { id: "R06", x: w1.x - 0.75 + k * 0.3, y: w1.y + (k % 2) * 0.25 });
        // Platz 0 leeren: Kinder belegen die Plätze hinter der Liste, der Wächter fehlt bis w1Back
        put(0, -1, { id: "R06", x: -50, y: -50 });
        snap.enN = count;
        w1Back = now + 1.6;
      }
      if (w1Back > 0 && now > w1Back) { w1Back = -1; put(0, ++nextId, w1); snap.enN = list.length; burstT = 0; }
      R.render(S, now, dt);
      if (frames === 40) (window as unknown as { __katalogSzene: boolean }).__katalogSzene = true;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  render();
  if (mode === "last") runLast(n);
  if (mode === "szene") runSzene();
  if (mode === "luftschiffe") runLuftschiffe();
}
