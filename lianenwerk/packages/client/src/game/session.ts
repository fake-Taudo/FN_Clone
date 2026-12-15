// Eine laufende Partie im Browser: Simulation (Worker), Renderer, Eingabe, HUD.
import type { Content } from "@sim/content";
import { MapRuntime, snap as snapCoord, type PlaceReason } from "@sim/map";
import { towerPrice } from "@sim/balance";
import type { TargetMode } from "@sim/entities";
import type { Command, CommandResult, GameEvent } from "@sim/game";
import { TW_STRIDE, type Snapshot, type TowerView } from "@sim/snapshot";
import type { MapEffectType, ModeDef, PathId, TowerDef } from "@sim/types";
import { WorkerLink, type SimLink } from "../simClient";
import { Renderer, type Ghost, type SceneState } from "../render/renderer";
import { CELL } from "../render/art";
import { ART_COLOR } from "../render/effects";
import { HudView } from "../ui/hud";
import { BuildBar } from "../ui/buildBar";
import { TowerPanel } from "../ui/towerPanel";
import { Overlays } from "../ui/overlays";
import { button, fmtInt, h } from "../ui/dom";
import { icon } from "../ui/icons";
import { MAP_EVENT_TEXT } from "../ui/mapTexts";

export const ME = "p1";

/** Kurzgründe für den Geist-Turm (5.5). */
const GHOST_TEXT: Record<PlaceReason, string> = {
  weg: "Weg im Weg", turm: "Zu nah an anderem Turm", hindernis: "Hindernis im Weg", deko: "Hier wächst schon etwas",
  rand: "Zu nah am Rand", wasser: "Nur auf Wasser", land: "Nur an Land", herzbaum: "Platz des Herzbaums", kerne: "Nicht genug Kerne",
  gelaende: "Kein Baugrund",
};

export interface SessionOptions { mapId: string; modeId: string; seed: number; playerName: string }

interface Placing {
  def: TowerDef;
  pointerId: number;
  state: "pending" | "drag" | "tap";
  touch: boolean;
  sx: number; sy: number;
  multi: boolean;
}

export class GameSession implements SceneState {
  // SceneState
  snap: Snapshot | null = null;
  recvAt = 0;
  alpha = 0;
  speed = 1;
  paused = false;
  towers: TowerView[] = [];
  selected: number | null = null;
  selectedObstacle: string | null = null;
  ghost: Ghost | null = null;
  placing = false;
  aim: { x: number; y: number; tower: TowerView; r: number } | null = null;
  /** Zielpunkt-Wahl: Fähigkeit mit Zielpunkt oder manueller Zielpunkt (Mörser). */
  private aiming: { id: number; kind: "ability" | "manuell"; r: number } | null = null;
  private aimHint!: HTMLElement;

  readonly root: HTMLElement;
  private stage: HTMLElement;
  private link: SimLink;
  private renderer: Renderer;
  private map: MapRuntime;
  private mode: ModeDef;
  private hud: HudView;
  private bar: BuildBar;
  private panel: TowerPanel;
  private ov: Overlays;
  private abilBar: HTMLElement;
  private obstacleTip: HTMLElement;
  private place: Placing | null = null;
  private fieldDown: { id: number; x: number; y: number; t: number } | null = null;
  private raf = 0;
  private last = 0;
  private disposed = false;
  private towerById = new Map<number, TowerView>();
  private userPaused = false;
  private autoPaused = false;
  private ended = false;
  private dprCap = 3;
  private slowT = 0;
  private fpsAcc = { t: 0, n: 0 };
  private abilKey = "";
  private abilGroups: { typ: string; ids: number[]; ready: number[] }[] = [];
  private kerneSeen = 0;
  /** In dieser Runde schon angesagte Kartenereignisse (Typ + Zustand). */
  private announced = new Set<string>();
  private mouse = { x: -1, y: -1, inside: false };
  private onKey = (e: KeyboardEvent) => this.key(e);
  private onResize = () => this.layout();
  private onVis = () => { if (document.hidden && !this.ended) this.openPause(); };

  constructor(parent: HTMLElement, private c: Content, private opts: SessionOptions, private exit: (action: "restart" | "menu") => void) {
    this.map = new MapRuntime(c.map.get(opts.mapId)!);
    this.mode = c.mode.get(opts.modeId)!;
    this.stage = h("div", { class: "stage" });
    this.renderer = new Renderer(this.stage, c, this.map);
    this.hud = new HudView(c, {
      pause: () => (this.paused ? this.resume() : this.openPause()),
      speed: () => this.cycleSpeed(),
      auto: () => this.send({ c: "auto", p: ME, on: !(this.snap?.hud.autoStart) }),
      info: () => this.showInfo(),
      start: () => this.startOrSpeed(),
    });
    // Wasser-Türme nur auf Karten mit Wasserflächen anbieten
    const hasWater = this.map.def.wasser.length > 0;
    this.bar = new BuildBar(c, this.mode, { pick: (def, ev) => this.beginPlace(def, ev) }, (def) => hasWater || def.platzierung !== "wasser");
    this.panel = new TowerPanel(c, {
      upgrade: (id, p) => this.upgrade(id, p),
      sell: (id) => this.sell(id),
      target: (id, m) => this.setTarget(id, m),
      ability: (id) => this.ability(id),
      close: () => this.deselect(),
      toast: (t) => this.ov.toast(t),
    });
    this.ov = new Overlays();
    this.abilBar = h("div", { class: "abil-bar", attrs: { "aria-label": "Fähigkeiten" } });
    this.obstacleTip = h("div", { class: "obst-tip" });
    this.obstacleTip.hidden = true;
    this.obstacleTip.addEventListener("pointerdown", (e) => e.stopPropagation());
    this.aimHint = h("div", { class: "aim-hint", attrs: { hidden: "", role: "status" } });
    const rot = h("div", { class: "rotate-hint" }, h("div", { class: "rh-card" }, h("div", { class: "rh-phone" }), h("b", { text: "Bitte Gerät drehen" }), h("span", { text: "Lianenwerk spielt sich im Querformat." })));
    this.root = h("div", { class: "game" }, this.stage, this.hud.el, this.abilBar, this.obstacleTip, this.aimHint, this.bar.el, this.panel.el, this.ov.el, rot);
    parent.append(this.root);

    // Eingabe auf dem Spielfeld
    this.root.addEventListener("pointerdown", (e) => this.pointerDown(e));
    window.addEventListener("pointermove", this.pm);
    window.addEventListener("pointerup", this.pu);
    window.addEventListener("pointercancel", this.pc);
    this.root.addEventListener("contextmenu", (e) => { e.preventDefault(); if (this.aiming) this.stopAim(); else if (this.place) this.cancelPlace(); });
    window.addEventListener("keydown", this.onKey);
    window.addEventListener("resize", this.onResize);
    window.addEventListener("orientationchange", this.onResize);
    document.addEventListener("visibilitychange", this.onVis);

    this.link = new WorkerLink();
    this.link.onSnapshot = (s, a) => this.onSnap(s, a);
    this.link.onError = (m) => { console.error(m); this.ov.toast("Ups, da hat etwas gehakt. Lade die Seite neu, falls es nicht weitergeht."); };
    this.link.start({ mapId: opts.mapId, modeId: opts.modeId, runSeed: opts.seed, players: [{ id: ME, name: opts.playerName, farbe: "#19D3C5" }] });
    this.layout();
    this.hud.jumpKerne(this.mode.startKerne);
    this.raf = requestAnimationFrame(this.loop);
    // Ladebildschirm mit Ranka-Satz, danach die Kartenregeln (10.1: vor Spielstart erklärt)
    this.userPaused = true;
    this.setPaused(true);
    this.ov.mapLoading(this.map.def.name, this.map.def.rankaSatz, this.ov.reduceMotion ? 500 : 1100, () => this.showRules(true));
  }

  // ---------------- Ablauf ----------------

  private loop = (ts: number) => {
    if (this.disposed) return;
    const now = ts / 1000;
    const dt = this.last ? Math.min(0.1, now - this.last) : 1 / 60;
    this.last = now;
    this.link.frame(dt);
    this.renderer.render(this, now, dt);
    this.frameUi(now);
    this.watchFps(dt);
    this.raf = requestAnimationFrame(this.loop);
  };

  private onSnap(s: Snapshot, alpha: number): void {
    const old = this.towerById;
    const now = performance.now() / 1000;
    for (const ev of s.ev) this.onEvent(ev, old, now);
    this.snap = s;
    this.alpha = alpha;
    this.recvAt = now;
    if (s.towers) {
      this.towers = s.towers;
      this.towerById = new Map(s.towers.map((t) => [t.id, t]));
      if (this.selected !== null) {
        const v = this.towerById.get(this.selected);
        if (!v) this.deselect(); else this.panel.refresh(v, this.kerne);
      }
    }
  }

  get kerne(): number { return this.snap?.hud.players.find((p) => p.id === ME)?.kerne ?? this.mode.startKerne; }

  private onEvent(ev: GameEvent, old: Map<number, TowerView>, now: number): void {
    const R = this.renderer, fx = R.fx;
    switch (ev.k) {
      case "hit": fx.sparks(ev.x * CELL, ev.y * CELL - 10, 2, "#FFE066", ev.dx, ev.dy, 110); break;
      case "pop": {
        const u = this.c.units.get(ev.unit);
        const col = u && u.kind === "rostling" ? this.c.enemy.get(ev.unit)!.optik.farbe : "#8D99AE";
        fx.shard(ev.x * CELL, ev.y * CELL - 8, col);
        if (ev.owner === ME && ev.kerne > 0) fx.coins(ev.x * CELL, ev.y * CELL - 12, ev.kerne);
        break;
      }
      case "kill": fx.sparks(ev.x * CELL, ev.y * CELL - 10, 5, "#FFC93C"); fx.bits(ev.x * CELL, ev.y * CELL - 8); break;
      case "immun": fx.puff(ev.x * CELL, ev.y * CELL - 14); fx.text(ev.x * CELL, ev.y * CELL - 34, "Immun!", "#DDE3EE"); break;
      case "leak":
        if (ev.leben > 0) { R.onLeak(now, ev.leben); this.ov.hurt(); vibrate(30); }
        if (ev.schild) { const [hx, hy] = this.map.def.herzbaum; fx.ring(hx * CELL, hy * CELL - 40, "#8ECAE6", 90, 0.4, 6); fx.text(hx * CELL, hy * CELL - 120, "Schild −" + ev.schild, "#8ECAE6"); }
        break;
      case "shield": fx.ring(ev.x * CELL, ev.y * CELL - 12, "#8ECAE6", 40, 0.3, 4); break;
      case "heal": fx.text(ev.x * CELL, ev.y * CELL - 40, "+", "#2FBF71"); break;
      case "freeze": fx.ring(ev.x * CELL, ev.y * CELL, "#BDE8FF", 46, 0.3, 4); break;
      case "shatter": fx.shatter(ev.x * CELL, ev.y * CELL - 12); break;
      case "rust": fx.text(ev.x * CELL, ev.y * CELL - 40, "Rostfraß!", "#E0863C"); fx.sparks(ev.x * CELL, ev.y * CELL - 12, 4, "#C1693C"); break;
      case "push": fx.dust(ev.x * CELL, ev.y * CELL, 3); break;
      case "jump": fx.dust(ev.x * CELL, ev.y * CELL, 4, "#E8C98F", 18); break;
      case "deflect": fx.ring(ev.x * CELL, ev.y * CELL - 14, "#FFC93C", 36, 0.25, 4); fx.text(ev.x * CELL, ev.y * CELL - 40, "Abgelenkt", "#FFC93C"); break;
      case "immunWechsel": fx.ring(ev.x * CELL, ev.y * CELL - 16, ART_COLOR[ev.art] || "#fff", 70, 0.45, 6); fx.text(ev.x * CELL, ev.y * CELL - 60, "Panzer wechselt!", ART_COLOR[ev.art] || "#fff"); break;
      case "kokon": fx.text(ev.x * CELL, ev.y * CELL - 70, "Kokon!", "#E9ECEF", true); fx.ring(ev.x * CELL, ev.y * CELL - 16, "#E9ECEF", 80, 0.5, 6); break;
      case "drop": fx.dust(ev.x * CELL, ev.y * CELL, 6, "#8D99AE", 30); break;
      case "phase": {
        this.ov.banner(ev.name, "Phase " + (ev.phase + 1), "warn");
        fx.ring(ev.x * CELL, ev.y * CELL - 20, "#FF4D4F", 160, 0.6, 9);
        R.shake(5, 0.35);
        vibrate(40);
        break;
      }
      case "bossIn": {
        const u = this.c.units.get(ev.unit);
        if (u) this.ov.banner(u.name, u.kind === "boss" ? "Boss!" : "Wächter", "warn");
        R.shake(3, 0.3);
        break;
      }
      case "bossDown": {
        fx.boom(ev.x * CELL, ev.y * CELL, 2.4 * CELL, "#FFC93C");
        fx.confetti(ev.x * CELL, ev.y * CELL - 40, "#FFC93C", 30);
        this.ov.banner("Geschafft!", (this.c.units.get(ev.unit)?.name || "") + " ist hinüber.", "good");
        R.shake(6, 0.4);
        break;
      }
      case "kernschmelze": fx.boom(ev.x * CELL, ev.y * CELL, ev.r * CELL, "#FF7A3D"); fx.ring(ev.x * CELL, ev.y * CELL, "#FF4D4F", ev.r * CELL * 2, 0.6, 8); R.shake(6, 0.4); break;
      case "stun": {
        const t = this.towerById.get(ev.tower);
        if (t) fx.text(t.x * CELL, t.y * CELL - 90, "Betäubt!", "#FFE066");
        break;
      }
      case "stunBlocked": {
        const t = this.towerById.get(ev.tower);
        if (t) { fx.ring(t.x * CELL, t.y * CELL - 30, "#8ECAE6", 60, 0.35, 5); fx.text(t.x * CELL, t.y * CELL - 90, "Geschützt", "#8ECAE6"); }
        break;
      }
      case "zap": case "arcs": {
        const pts = ev.pts.map((v) => v * CELL);
        if (ev.k === "zap") { const t = this.towerById.get(ev.tower); if (t) { pts.unshift(t.x * CELL, t.y * CELL - 24); } }
        fx.bolt(pts, ART_COLOR[ev.art] || "#4CC9F0", ev.k === "zap" ? 0.16 : 0.12, ev.k === "zap" ? 3.5 : 2.4, ev.k === "zap" ? 1 : 0.6);
        break;
      }
      case "pulse": {
        const t = this.towerById.get(ev.tower);
        if (ev.r >= 90) { R.shake(5, 0.35); if (t) fx.ring(t.x * CELL, t.y * CELL, ART_COLOR[ev.art] || "#fff", 40 * CELL, 0.6, 10); break; }
        const px = ev.x ?? t?.x, py = ev.y ?? t?.y;
        if (px !== undefined && py !== undefined) fx.ring(px * CELL, py * CELL, ART_COLOR[ev.art] || "#fff", ev.r * CELL * 2, 0.32, 6);
        break;
      }
      case "boom": fx.boom(ev.x * CELL, ev.y * CELL, ev.r * CELL, ART_COLOR[ev.art] || "#FFB703"); break;
      case "blast": fx.boom(ev.x * CELL, ev.y * CELL, ev.r * CELL, ART_COLOR[ev.art] || "#9B5DE5"); R.shake(3, 0.2); break;
      case "kreisel": {
        const t = this.towerById.get(ev.tower);
        if (t) fx.ring(t.x * CELL, t.y * CELL, "#9B5DE5", ev.r * CELL * 2, 0.5, 5);
        break;
      }
      case "zoneGone": fx.puff(ev.x * CELL, ev.y * CELL - 4, "#C9B79C"); break;
      case "shot": {
        const t = old.get(ev.tower) || this.towerById.get(ev.tower);
        if (t) fx.flash(t.x * CELL + Math.cos(ev.angle) * t.r * CELL * 1.1, t.y * CELL - t.r * CELL * 1.25 + Math.sin(ev.angle) * t.r * CELL * 0.5, ev.angle, 11);
        break;
      }
      case "place": R.onPlace(ev.tower, ev.x, ev.y, now, false); if (ev.owner === ME) vibrate(10); break;
      case "upgrade": {
        const t = old.get(ev.tower);
        if (t) R.onUpgrade(ev.tower, ev.path, t.x, t.y, now);
        vibrate(15);
        break;
      }
      case "sell": {
        const t = old.get(ev.tower);
        if (t) R.onSell(t, now);
        if (ev.owner === ME) fx.coins(ev.x * CELL, ev.y * CELL - 30, ev.kerne);
        break;
      }
      case "ability": {
        const t = old.get(ev.tower) || this.towerById.get(ev.tower);
        if (t && Math.hypot(ev.x - t.x, ev.y - t.y) > 0.3) { fx.ring(ev.x * CELL, ev.y * CELL, "#9B5DE5", 2.4 * CELL, 0.5, 6); fx.ring(t.x * CELL, t.y * CELL, "#9B5DE5", 1.5 * CELL, 0.4, 5); }
        else if (t) fx.ring(t.x * CELL, t.y * CELL, "#9B5DE5", Math.min(t.range, 8) * CELL, 0.6, 7);
        this.ov.banner(ev.name + "!", "", "small");
        break;
      }
      case "cleared": {
        const o = this.map.def.hindernisse.find((x) => x.id === ev.obstacle);
        if (o) { fx.dust(o.position[0] * CELL, o.position[1] * CELL, 10, "#E8C98F", 40); fx.leaves(o.position[0] * CELL, o.position[1] * CELL + 40, 4); }
        if (this.selectedObstacle === ev.obstacle) this.closeObstacle();
        break;
      }
      case "roundStart": {
        this.announced.clear();
        const pv = this.snap?.hud.preview;
        const sub = pv?.boss ? "Boss im Anmarsch!" : pv?.waechter ? "Ein Wächter kommt!" : pv?.spezial ? "Spezialrunde" : "";
        this.ov.banner("Runde " + ev.round, sub, pv?.boss || pv?.waechter ? "warn" : "");
        this.hud.closePreview();
        break;
      }
      case "karte": this.mapEvent(ev.typ, ev.state); break;
      case "roundEnd": if (!this.ended) this.ov.banner("Runde geschafft!", ev.heal > 0 ? `Herzbaum +${ev.heal}` : "", "small good"); break;
      case "sieg": this.ended = true; setTimeout(() => this.endScreen(true), 1200); break;
      case "niederlage": this.ended = true; setTimeout(() => this.endScreen(false), 900); break;
      default: break;
    }
  }

  /** Kartenereignisse ankündigen (Warnung vorher, Beginn, bei Gezeiten auch die Ebbe). */
  private mapEvent(typ: MapEffectType, state: number): void {
    const t = MAP_EVENT_TEXT[typ];
    if (!t || state === 0) return;
    // Häufige Ereignisse (Zyklus unter 40 s) nur einmal pro Runde ansagen, das Bild zeigt sie ohnehin
    const e = this.map.def.karteneffekte.find((x) => x.typ === typ);
    if (e && "zyklus" in e && e.zyklus < 40) {
      if (this.announced.has(typ + state)) return;
      this.announced.add(typ + state);
    }
    if (state === 1 && t.warn) this.ov.banner(t.warn, t.warnSub || "", "small warn");
    else if (state === 2 && t.on) this.ov.banner(t.on, t.onSub || "", "small" + (t.bad === false ? " good" : " warn"));
    else if (state === 3 && t.end) this.ov.toast(t.end, 1800);
  }

  private frameUi(now: number): void {
    const s = this.snap;
    if (!s) return;
    const kerne = this.kerne;
    this.hud.update(s.hud, kerne, this.link.speed, this.paused, now);
    this.bar.update(kerne);
    if (kerne !== this.kerneSeen) { this.kerneSeen = kerne; if (this.panel.open) this.panel.refresh(this.towerById.get(this.selected!), kerne); if (this.selectedObstacle) this.renderObstacleTip(); }
    // Ghost bei Kerne-Änderung neu bewerten
    if (this.ghost) this.updateGhost(this.ghost.x, this.ghost.y);
    // Fähigkeiten-Leiste: ein Knopf je Turmart (eigene Türme mit freigeschalteter Fähigkeit)
    const groups = new Map<string, { typ: string; ids: number[]; ready: number[]; cd: number; max: number; act: boolean }>();
    for (const t of this.towers) {
      if (!t.abilityUnlocked || t.owner !== ME) continue;
      const o = this.twOffset(t.id);
      const cd = o >= 0 ? s.tw[o + 3] : 0, act = o >= 0 ? s.tw[o + 4] : 0;
      let g = groups.get(t.typ);
      if (!g) { g = { typ: t.typ, ids: [], ready: [], cd: Infinity, max: 1, act: false }; groups.set(t.typ, g); }
      g.ids.push(t.id);
      if (cd <= 0) g.ready.push(t.id);
      if (cd < g.cd) { g.cd = cd; g.max = Math.max(1, t.abilityMax); }
      if (act > 0) g.act = true;
    }
    const order = [...groups.values()].sort((a, b) => this.c.towers.findIndex((d) => d.id === a.typ) - this.c.towers.findIndex((d) => d.id === b.typ));
    this.abilGroups = order;
    const key = order.map((g) => g.typ + ":" + g.ids.length).join(",");
    if (key !== this.abilKey) {
      this.abilKey = key;
      this.abilBar.innerHTML = "";
      order.forEach((g, i) => {
        const def = this.c.tower.get(g.typ)!;
        const hk = i < 9 ? `<kbd>${i + 1}</kbd>` : "";
        const b = button("abil", `<i class="ab-ring"></i>${icon(def.aktiv.icon || "faehigkeit")}${hk}<em class="ab-n"></em>`, () => this.abilityGroup(i), `${def.aktiv.name} – ${def.name}${i < 9 ? ` (${i + 1})` : ""}`);
        b.dataset.typ = g.typ;
        this.abilBar.append(b);
      });
    }
    const btns = this.abilBar.children;
    for (let i = 0; i < order.length && i < btns.length; i++) {
      const b = btns[i] as HTMLElement, g = order[i];
      b.style.setProperty("--k", String(g.ready.length ? 0 : g.cd / g.max));
      b.classList.toggle("ready", g.ready.length > 0);
      b.classList.toggle("running", g.act);
      const n = b.querySelector(".ab-n") as HTMLElement;
      const txt = g.ids.length > 1 ? `${g.ready.length}/${g.ids.length}` : "";
      if (n.textContent !== txt) n.textContent = txt;
    }
    if (this.panel.open && this.selected !== null) {
      const o = this.twOffset(this.selected);
      if (o >= 0) this.panel.tickAbility(s.tw[o + 3], s.tw[o + 4]);
    }
  }

  private twOffset(id: number): number {
    const s = this.snap!;
    for (let i = 0; i < s.twN; i++) if (s.tw[i * TW_STRIDE] === id) return i * TW_STRIDE;
    return -1;
  }

  /** Automatische Qualitätsstufe: 3 s unter 40 FPS → Auflösung senken. */
  private watchFps(dt: number): void {
    this.fpsAcc.t += dt; this.fpsAcc.n++;
    if (this.fpsAcc.t < 0.5) return;
    const fps = this.fpsAcc.n / this.fpsAcc.t;
    this.fpsAcc = { t: 0, n: 0 };
    if (document.hidden) return;
    this.slowT = fps < 40 ? this.slowT + 0.5 : 0;
    if (this.slowT >= 3 && this.dprCap > 1) {
      this.slowT = 0;
      this.dprCap = this.dprCap > 2 ? 2 : this.dprCap > 1.5 ? 1.5 : 1;
      this.renderer.fx.density = Math.max(0.4, this.renderer.fx.density - 0.3);
      this.layout();
    }
  }

  layout(): void {
    const W = window.innerWidth, H = window.innerHeight;
    const ui = Math.max(0.72, Math.min(1.25, Math.min(H / 720, W / 1280)));
    document.documentElement.style.fontSize = (16 * ui).toFixed(2) + "px";
    const sl = this.safeLeft();
    const barW = this.bar.el.getBoundingClientRect().width || 0;
    const availL = sl, availR = W - barW;
    const s = Math.min((availR - availL) / 1600, H / 900);
    const w = 1600 * s, hh = 900 * s;
    const rect = { left: availL + (availR - availL - w) / 2, top: (H - hh) / 2, width: w, height: hh };
    const dpr = Math.min(window.devicePixelRatio || 1, this.dprCap);
    this.renderer.layout(rect, dpr);
    this.root.style.setProperty("--field-l", rect.left + "px");
    this.root.style.setProperty("--field-r", (W - rect.left - rect.width) + "px");
    this.root.style.setProperty("--field-t", rect.top + "px");
    this.root.style.setProperty("--field-b", (H - rect.top - rect.height) + "px");
    const portrait = H > W;
    this.root.classList.toggle("portrait", portrait);
    if (portrait && !this.paused) { this.autoPaused = true; this.setPaused(true); }
    else if (!portrait && this.autoPaused && !this.userPaused) { this.autoPaused = false; this.setPaused(false); }
    if (this.selectedObstacle) this.renderObstacleTip();
  }

  private probe: HTMLElement | null = null;
  private safeLeft(): number {
    if (!this.probe) {
      this.probe = h("div", { style: { position: "absolute", visibility: "hidden", paddingLeft: "env(safe-area-inset-left, 0px)" } });
      this.root.append(this.probe);
    }
    return parseFloat(getComputedStyle(this.probe).paddingLeft) || 0;
  }

  // ---------------- Befehle ----------------

  private async send(cmd: Command): Promise<CommandResult> {
    const r = await this.link.send(cmd);
    if (!r.ok && r.grund !== "laeuft") this.ov.toast(r.text);
    return r;
  }

  private startOrSpeed(): void {
    const ph = this.snap?.hud.phase;
    if (ph === "bau") {
      if (this.snap?.hud.autoStart && this.snap.hud.autoStartT > 0) { this.send({ c: "start", p: ME }); return; }
      this.send({ c: "start", p: ME });
      if (this.paused && !this.ended) this.resume();
    } else if (ph === "kampf") this.cycleSpeed();
  }

  private cycleSpeed(): void {
    const n = this.link.speed >= 3 ? 1 : this.link.speed + 1;
    this.link.setSpeed(n);
    this.speed = n;
  }

  private upgrade(id: number, p: PathId): void { this.send({ c: "upgrade", p: ME, id, path: p }); }
  private sell(id: number): void { this.send({ c: "sell", p: ME, id }); this.deselect(); }
  /** Knopf der Fähigkeiten-Leiste: löst den nächsten bereiten Turm dieser Art aus. */
  private abilityGroup(i: number): void {
    const g = this.abilGroups[i];
    if (!g) return;
    if (!g.ready.length) { this.ov.toast("Die Fähigkeit lädt noch."); return; }
    this.ability(g.ready[0]);
  }

  private ability(id: number): void {
    const t = this.towerById.get(id);
    if (t && t.abilityPoint) {
      const def = this.c.tower.get(t.typ)!;
      const w = def.aktiv.wirkung as { radius?: number; streuung?: number };
      this.startAim(id, "ability", Number(w.radius ?? w.streuung ?? 1.2), `${def.aktiv.name}: Zielpunkt auf dem Feld wählen`);
      return;
    }
    this.send({ c: "ability", p: ME, id });
  }

  private setTarget(id: number, mode: TargetMode): void {
    if (mode === "manuell") {
      const t = this.towerById.get(id);
      const def = t && this.c.tower.get(t.typ);
      this.startAim(id, "manuell", Math.max(0.6, def?.angriff.flaeche ?? 0.8), "Zielpunkt für den Turm wählen");
      return;
    }
    this.send({ c: "target", p: ME, id, mode });
  }

  private startAim(id: number, kind: "ability" | "manuell", r: number, text: string): void {
    if (this.place) this.cancelPlace();
    this.aiming = { id, kind, r };
    this.aimHint.textContent = text + " · Esc bricht ab";
    this.aimHint.hidden = false;
    this.root.classList.add("aiming");
    if (this.mouse.x >= 0) this.moveAim(this.mouse.x, this.mouse.y);
  }

  private stopAim(): void {
    this.aiming = null;
    this.aim = null;
    this.aimHint.hidden = true;
    this.root.classList.remove("aiming");
  }

  private moveAim(clientX: number, clientY: number): void {
    const a = this.aiming;
    const t = a && this.towerById.get(a.id);
    if (!a || !t) { this.aim = null; return; }
    let [x, y] = this.renderer.toCells(clientX, clientY);
    const d = Math.hypot(x - t.x, y - t.y);
    if (d > t.range && t.range < 900) { x = t.x + ((x - t.x) / d) * t.range; y = t.y + ((y - t.y) / d) * t.range; }
    this.aim = { x, y, tower: t, r: a.r };
  }

  private commitAim(clientX: number, clientY: number): void {
    const a = this.aiming;
    if (!a) return;
    this.moveAim(clientX, clientY);
    const p = this.aim;
    this.stopAim();
    if (!p) return;
    if (a.kind === "ability") this.send({ c: "ability", p: ME, id: a.id, x: p.x, y: p.y });
    else this.send({ c: "target", p: ME, id: a.id, mode: "manuell", x: p.x, y: p.y });
  }

  // ---------------- Auswahl ----------------

  private select(id: number): void {
    const v = this.towerById.get(id);
    if (!v) return;
    this.closeObstacle();
    this.selected = id;
    this.panel.show(v, v.x < 16 ? "right" : "left", this.kerne);
  }
  deselect(): void {
    if (this.aiming && this.aiming.kind === "manuell") this.stopAim();
    this.selected = null;
    this.panel.hide();
  }

  private openObstacle(id: string): void {
    this.deselect();
    this.selectedObstacle = id;
    this.renderObstacleTip();
  }
  private closeObstacle(): void { this.selectedObstacle = null; this.obstacleTip.hidden = true; }

  private renderObstacleTip(): void {
    const o = this.map.def.hindernisse.find((x) => x.id === this.selectedObstacle);
    if (!o) { this.closeObstacle(); return; }
    const price = Math.max(5, Math.round((o.preis * this.mode.kostenFaktor) / 5) * 5);
    const busy = this.snap?.hud.clearing.some((x) => x.id === o.id);
    this.obstacleTip.innerHTML = "";
    this.obstacleTip.append(
      h("b", { text: o.name }),
      h("span", { text: busy ? "Wird weggeräumt …" : "Blockiert einen Bauplatz." }),
    );
    if (!busy) {
      const b = button("obst-btn" + (this.kerne < price ? " poor" : ""), `<span>Wegräumen</span>${icon("kern")}<b>${fmtInt(price)}</b>`, () => { this.send({ c: "clear", p: ME, obstacle: o.id }).then((r) => { if (r.ok) this.closeObstacle(); }); }, "Hindernis wegräumen");
      this.obstacleTip.append(b);
    }
    this.obstacleTip.hidden = false;
    const [cx, cy] = this.renderer.toClient(o.position[0], o.position[1] - o.radius - 0.2);
    const r = this.obstacleTip.getBoundingClientRect();
    this.obstacleTip.style.left = Math.max(8, Math.min(window.innerWidth - r.width - 8, cx - r.width / 2)) + "px";
    this.obstacleTip.style.top = Math.max(8, cy - r.height - 8) + "px";
  }

  // ---------------- Eingabe ----------------

  private overBar(x: number, y: number): boolean {
    const r = this.bar.el.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }

  private beginPlace(def: TowerDef, ev: PointerEvent): void {
    this.deselect();
    this.closeObstacle();
    if (this.place && this.place.def.id === def.id && this.place.state === "tap") { this.cancelPlace(); return; }
    this.place = { def, pointerId: ev.pointerId, state: "pending", touch: ev.pointerType !== "mouse", sx: ev.clientX, sy: ev.clientY, multi: false };
    this.placing = true;
    this.bar.setActive(def.id);
    this.panel.lastPointer = ev.pointerType;
    // Langes Drücken auf Touch zeigt die Kurzinfo
    if (ev.pointerType !== "mouse") {
      const target = ev.currentTarget as HTMLElement;
      const id = ev.pointerId;
      setTimeout(() => { if (this.place && this.place.pointerId === id && this.place.state === "pending") this.bar.showTip(def, target); }, 450);
    }
  }

  private cancelPlace(): void {
    this.place = null;
    this.placing = false;
    this.ghost = null;
    this.bar.setActive(null);
    this.bar.hideTip();
  }

  private ghostAt(clientX: number, clientY: number, touch: boolean): [number, number] {
    const [x, y] = this.renderer.toCells(clientX, clientY);
    // Touch: Geist 60 Einheiten über dem Finger
    return [snapCoord(x), snapCoord(touch ? y - 60 / CELL : y)];
  }

  private updateGhost(x: number, y: number): void {
    const p = this.place;
    if (!p) { this.ghost = null; return; }
    const blockers = this.towers.map((t) => ({ x: t.x, y: t.y, r: t.r }));
    let reason: PlaceReason | null = this.map.checkPlacement(p.def, x, y, blockers, new Set(this.snap?.hud.removed || []));
    if (!reason && this.kerne < towerPrice(p.def, this.mode)) reason = "kerne";
    this.ghost = { def: p.def, x, y, ok: !reason, reason: reason ? GHOST_TEXT[reason] : null };
  }

  private pointerDown(e: PointerEvent): void {
    this.panel.lastPointer = e.pointerType;
    if (this.ov.modalOpen) return;
    const t = e.target as HTMLElement;
    if (t.closest(".buildbar, .hud .btn, .hud .chips, .chip-list, .abil-bar, .tpanel, .obst-tip")) return;
    this.hud.closePreview();
    if (this.aiming) { if (e.button === 2) this.stopAim(); else this.fieldDown = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; return; }
    if (e.button === 2) { if (this.place) this.cancelPlace(); else this.deselect(); return; }
    if (this.place && this.place.state === "tap") {
      // Tippen-Modus: Finger zeigt Geist, Loslassen setzt
      this.place.pointerId = e.pointerId;
      this.place.touch = e.pointerType !== "mouse";
      this.place.multi = e.shiftKey;
      const [gx, gy] = this.ghostAt(e.clientX, e.clientY, this.place.touch);
      this.updateGhost(gx, gy);
      return;
    }
    this.fieldDown = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
  }

  private pm = (e: PointerEvent) => {
    this.mouse.x = e.clientX; this.mouse.y = e.clientY;
    if (this.aiming) { this.moveAim(e.clientX, e.clientY); return; }
    const p = this.place;
    if (!p) return;
    if (p.state === "pending" && e.pointerId === p.pointerId) {
      if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 8) { p.state = "drag"; this.bar.hideTip(); }
      else return;
    }
    if (p.state === "drag" && e.pointerId !== p.pointerId) return;
    if (p.state === "tap" && p.touch && e.pointerId !== p.pointerId) return;
    if (p.state === "tap" && e.pointerType === "touch" && e.buttons === 0) return;
    if (this.overBar(e.clientX, e.clientY)) { this.ghost = null; return; }
    const [gx, gy] = this.ghostAt(e.clientX, e.clientY, p.state === "drag" ? p.touch : e.pointerType !== "mouse");
    this.updateGhost(gx, gy);
  };

  private pu = (e: PointerEvent) => {
    const p = this.place;
    if (p && e.pointerId === p.pointerId) {
      if (p.state === "pending") {
        // Kurz getippt: Tippen-Modus (Maus: Geist folgt, Klick setzt)
        p.state = "tap";
        this.bar.hideTip();
        if (!p.touch) this.ov.toast(`${p.def.name}: Klick aufs Feld setzt den Turm. Rechtsklick oder Esc bricht ab.`, 2200);
        else this.ov.toast(`${p.def.name}: Tipp aufs Feld, um den Turm zu setzen.`, 2200);
        return;
      }
      if (this.overBar(e.clientX, e.clientY)) { this.cancelPlace(); return; }
      const g = this.ghost;
      if (!g) { if (p.state === "drag") this.cancelPlace(); return; }
      if (!g.ok) {
        if (g.reason) this.ov.toast(g.reason === GHOST_TEXT.kerne ? `Noch ein paar Kerne fehlen: ${towerPrice(p.def, this.mode) - this.kerne} mehr, dann kann's losgehen.` : g.reason);
        if (p.state === "drag") this.cancelPlace(); else if (p.touch) this.ghost = null;
        return;
      }
      const keep = p.state === "tap" && (e.shiftKey || p.multi);
      this.send({ c: "place", p: ME, tower: g.def.id, x: g.x, y: g.y });
      if (keep) { this.ghost = null; this.updateGhost(g.x, g.y); }
      else this.cancelPlace();
      return;
    }
    const d = this.fieldDown;
    if (d && d.id === e.pointerId) {
      this.fieldDown = null;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return;
      if (this.aiming) { this.commitAim(e.clientX, e.clientY); return; }
      this.tapField(e.clientX, e.clientY);
    }
  };

  private pc = (e: PointerEvent) => {
    if (this.place && this.place.pointerId === e.pointerId && this.place.state !== "tap") this.cancelPlace();
    if (this.fieldDown && this.fieldDown.id === e.pointerId) this.fieldDown = null;
  };

  private tapField(clientX: number, clientY: number): void {
    const [x, y] = this.renderer.toCells(clientX, clientY);
    // Turm unter dem Finger? (großzügige Trefferfläche, auch der Körper oberhalb des Fußpunkts)
    let best: TowerView | null = null, bd = Infinity;
    for (const t of this.towers) {
      const d = Math.min(Math.hypot(x - t.x, y - t.y), Math.hypot(x - t.x, y - (t.y - t.r * 1.2)));
      if (d < Math.max(0.55, t.r + 0.2) && d < bd) { bd = d; best = t; }
    }
    if (best) { if (this.selected === best.id) this.deselect(); else this.select(best.id); return; }
    const removed = new Set(this.snap?.hud.removed || []);
    for (const o of this.map.def.hindernisse) {
      if (removed.has(o.id)) continue;
      if (Math.hypot(x - o.position[0], y - o.position[1]) < o.radius + 0.15 || Math.hypot(x - o.position[0], y - (o.position[1] - o.radius * 0.6)) < o.radius) {
        if (this.selectedObstacle === o.id) this.closeObstacle(); else this.openObstacle(o.id);
        return;
      }
    }
    this.deselect();
    this.closeObstacle();
  }

  private key(e: KeyboardEvent): void {
    if (e.repeat && e.key !== "Tab") return;
    const tgt = e.target as HTMLElement | null;
    if (tgt && (tgt.tagName === "INPUT" || tgt.tagName === "TEXTAREA")) return;
    const k = e.key;
    if (this.ov.modalOpen) {
      if (k === "Escape" || k === "p" || k === "P") { e.preventDefault(); if (!this.ended) this.resume(); }
      return;
    }
    const sel = this.selected !== null ? this.towerById.get(this.selected) : undefined;
    switch (k) {
      case " ": e.preventDefault(); this.startOrSpeed(); return;
      case "Escape":
        e.preventDefault();
        if (this.aiming) this.stopAim();
        else if (this.place) this.cancelPlace();
        else if (this.selected !== null || this.selectedObstacle) { this.deselect(); this.closeObstacle(); }
        else this.openPause();
        return;
      case "p": case "P": this.openPause(); return;
      case "f": case "F": this.cycleSpeed(); return;
      case "a": case "A": this.send({ c: "auto", p: ME, on: !(this.snap?.hud.autoStart) }); return;
      case "[": this.bar.cycleCategory(-1); return;
      case "]": this.bar.cycleCategory(1); return;
      case "Tab":
        if (sel) {
          e.preventDefault();
          const ms = sel.targetModes;
          if (ms.length) {
            const i = Math.max(0, ms.indexOf(sel.target));
            this.setTarget(sel.id, ms[(i + (e.shiftKey ? ms.length - 1 : 1)) % ms.length]);
          }
        }
        return;
      case "v": case "V": if (sel) this.ability(sel.id); return;
      case "Delete": case "Backspace": if (sel) { e.preventDefault(); this.panel.trySell(); } return;
    }
    const lower = k.toLowerCase();
    const zi = ["z", "x", "c"].indexOf(lower);
    if (zi >= 0 && sel) { const p = (["A", "B", "C"] as PathId[])[zi]; this.panel.tryUpgrade(p, sel.levels[p] + 1); return; }
    const ti = ["q", "w", "e", "r", "t", "y", "u", "i"].indexOf(lower);
    if (ti >= 0) {
      const def = this.bar.visible[ti];
      if (def) {
        this.deselect();
        this.place = { def, pointerId: -1, state: "tap", touch: false, sx: 0, sy: 0, multi: false };
        this.placing = true;
        this.bar.setActive(def.id);
        if (this.mouse.x >= 0 && !this.overBar(this.mouse.x, this.mouse.y)) { const [gx, gy] = this.ghostAt(this.mouse.x, this.mouse.y, false); this.updateGhost(gx, gy); }
      }
      return;
    }
    if (k >= "1" && k <= "9") this.abilityGroup(Number(k) - 1);
  }

  // ---------------- Pause, Info, Ende ----------------

  private setPaused(on: boolean): void {
    this.paused = on;
    this.link.setPaused(on);
  }

  openPause(): void {
    if (this.ended || this.ov.modalOpen) return;
    this.userPaused = true;
    this.setPaused(true);
    this.ov.menu("Pause", "Der Dschungel hält kurz die Luft an.", [
      { label: "Weiter", icon: "weiter", cls: "primary", on: () => this.resume() },
      { label: "Neu starten", icon: "neustart", on: () => this.confirmRestart() },
      { label: "Kartenwahl", icon: "menue", on: () => this.exit("menu") },
    ]);
  }

  private confirmRestart(): void {
    this.ov.menu("Neu starten?", "Die laufende Partie geht dabei verloren.", [
      { label: "Ja, neu starten", icon: "neustart", cls: "danger", on: () => this.exit("restart") },
      { label: "Zurück", icon: "weiter", on: () => { this.ov.closeModal(); this.openPause(); } },
    ]);
  }

  resume(): void {
    this.ov.closeModal();
    this.userPaused = false;
    if (!this.root.classList.contains("portrait")) this.setPaused(false);
  }

  /** Info-Knopf im HUD: zeigt die Kartenregeln erneut, das Spiel ruht so lange. */
  private showInfo(): void {
    if (this.ended || this.ov.modalOpen) return;
    this.userPaused = true;
    this.setPaused(true);
    this.showRules(false);
  }

  /** Box mit Kartenname, Beschreibung und Besonderheit (Regeln). */
  private showRules(first: boolean): void {
    const m = this.map.def;
    const diff = this.c.mapDifficulty.get(m.schwierigkeit);
    const body = h("div", { class: "rules" },
      h("div", { class: "rules-tags" }, h("span", { class: "ms-diff " + ({ anfaenger: "d1", mittel: "d2", fortgeschritten: "d3", experte: "d4" } as const)[m.schwierigkeit], text: diff?.name || "" }), h("span", { class: "ms-theme", text: m.thema })),
      h("p", { class: "rules-desc", text: m.beschreibung }),
      h("div", { class: "rules-box" }, h("b", { html: icon("info") + "<span>Besonderheit</span>" }), h("p", { text: m.besonderheit })),
    );
    this.ov.menu(m.name, body, [
      { label: first ? "Los geht's" : "Weiter", icon: "weiter", cls: "primary", on: () => this.resume() },
      ...(first ? [] : [{ label: "Kartenwahl", icon: "menue", on: () => this.exit("menu") }]),
    ], "rules-card");
  }

  private endScreen(win: boolean): void {
    const hud = this.snap?.hud;
    const r = hud ? (win ? hud.rounds : hud.round) : 0;
    const title = win ? "Geschafft!" : "Das war knapp!";
    const text = win
      ? "Der Herzbaum rauscht vor Freude."
      : `Der Herzbaum hat durchgehalten, so lange er konnte. Erreicht: Runde ${r}. Nächster Versuch?`;
    this.setPaused(true);
    this.ov.menu(title, text, [
      { label: "Nochmal", icon: "neustart", cls: "primary", on: () => this.exit("restart") },
      { label: "Kartenwahl", icon: "menue", on: () => this.exit("menu") },
    ], win ? "win" : "lose");
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.link.dispose();
    this.bar.dispose();
    window.removeEventListener("pointermove", this.pm);
    window.removeEventListener("pointerup", this.pu);
    window.removeEventListener("pointercancel", this.pc);
    window.removeEventListener("keydown", this.onKey);
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("orientationchange", this.onResize);
    document.removeEventListener("visibilitychange", this.onVis);
    this.root.remove();
  }
}

function vibrate(ms: number): void {
  try { if ("vibrate" in navigator) navigator.vibrate(ms); } catch { /* nicht unterstützt */ }
}

