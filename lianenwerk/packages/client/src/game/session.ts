// Eine laufende Partie im Browser: Simulation (Worker), Renderer, Eingabe, HUD.
import type { Content } from "@sim/content";
import { MapRuntime, snap as snapCoord, type PlaceReason } from "@sim/map";
import { towerPrice } from "@sim/balance";
import { TARGET_MODES, type TargetMode } from "@sim/entities";
import type { Command, CommandResult, GameEvent } from "@sim/game";
import { TW_STRIDE, type Snapshot, type TowerView } from "@sim/snapshot";
import type { ModeDef, PathId, TowerDef } from "@sim/types";
import { WorkerLink, type SimLink } from "../simClient";
import { Renderer, type Ghost, type SceneState } from "../render/renderer";
import { CELL } from "../render/art";
import { HudView } from "../ui/hud";
import { BuildBar } from "../ui/buildBar";
import { TowerPanel } from "../ui/towerPanel";
import { Overlays } from "../ui/overlays";
import { button, fmtInt, h } from "../ui/dom";
import { icon } from "../ui/icons";

export const ME = "p1";

/** Kurzgründe für den Geist-Turm (5.5). */
const GHOST_TEXT: Record<PlaceReason, string> = {
  weg: "Weg im Weg", turm: "Zu nah an anderem Turm", hindernis: "Hindernis im Weg", deko: "Hier wächst schon etwas",
  rand: "Zu nah am Rand", wasser: "Nur auf Wasser", land: "Nur an Land", herzbaum: "Platz des Herzbaums", kerne: "Nicht genug Kerne",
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
  private kerneSeen = 0;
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
    this.bar = new BuildBar(c, this.mode, { pick: (def, ev) => this.beginPlace(def, ev) });
    this.panel = new TowerPanel(c, {
      upgrade: (id, p) => this.upgrade(id, p),
      sell: (id) => this.sell(id),
      target: (id, m) => this.send({ c: "target", p: ME, id, mode: m }),
      ability: (id) => this.ability(id),
      close: () => this.deselect(),
      toast: (t) => this.ov.toast(t),
    });
    this.ov = new Overlays();
    this.abilBar = h("div", { class: "abil-bar", attrs: { "aria-label": "Fähigkeiten" } });
    this.obstacleTip = h("div", { class: "obst-tip" });
    this.obstacleTip.hidden = true;
    this.obstacleTip.addEventListener("pointerdown", (e) => e.stopPropagation());
    const rot = h("div", { class: "rotate-hint" }, h("div", { class: "rh-card" }, h("div", { class: "rh-phone" }), h("b", { text: "Bitte Gerät drehen" }), h("span", { text: "Lianenwerk spielt sich im Querformat." })));
    this.root = h("div", { class: "game" }, this.stage, this.hud.el, this.abilBar, this.obstacleTip, this.bar.el, this.panel.el, this.ov.el, rot);
    parent.append(this.root);

    // Eingabe auf dem Spielfeld
    this.root.addEventListener("pointerdown", (e) => this.pointerDown(e));
    window.addEventListener("pointermove", this.pm);
    window.addEventListener("pointerup", this.pu);
    window.addEventListener("pointercancel", this.pc);
    this.root.addEventListener("contextmenu", (e) => { e.preventDefault(); if (this.place) this.cancelPlace(); });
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
      case "leak": R.onLeak(now, ev.leben); this.ov.hurt(); vibrate(30); break;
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
        if (t) fx.ring(t.x * CELL, t.y * CELL, "#9B5DE5", t.range * CELL, 0.6, 7);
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
        const pv = this.snap?.hud.preview;
        const sub = pv?.boss ? "Boss im Anmarsch!" : pv?.waechter ? "Ein Wächter kommt!" : pv?.spezial ? "Spezialrunde" : "";
        this.ov.banner("Runde " + ev.round, sub, pv?.boss || pv?.waechter ? "warn" : "");
        this.hud.closePreview();
        break;
      }
      case "roundEnd": if (!this.ended) this.ov.banner("Runde geschafft!", "", "small good"); break;
      case "sieg": this.ended = true; setTimeout(() => this.endScreen(true), 1200); break;
      case "niederlage": this.ended = true; setTimeout(() => this.endScreen(false), 900); break;
      default: break;
    }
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
    // Fähigkeiten
    const ready: { t: TowerView; cd: number; act: number }[] = [];
    for (const t of this.towers) {
      if (!t.abilityUnlocked || t.owner !== ME) continue;
      const o = this.twOffset(t.id);
      ready.push({ t, cd: o >= 0 ? s.tw[o + 3] : 0, act: o >= 0 ? s.tw[o + 4] : 0 });
    }
    const key = ready.map((r) => r.t.id).join(",");
    if (key !== this.abilKey) {
      this.abilKey = key;
      this.abilBar.innerHTML = "";
      ready.forEach((r, i) => {
        const def = this.c.tower.get(r.t.typ)!;
        const b = button("abil", `<i class="ab-ring"></i>${icon("faehigkeit")}<kbd>${i + 1}</kbd>`, () => this.ability(r.t.id), `${def.aktiv.name} (${i + 1})`);
        b.dataset.id = String(r.t.id);
        this.abilBar.append(b);
      });
    }
    const btns = this.abilBar.children;
    for (let i = 0; i < ready.length && i < btns.length; i++) {
      const b = btns[i] as HTMLElement, r = ready[i];
      b.style.setProperty("--k", String(r.cd > 0 ? r.cd / Math.max(1, r.t.abilityMax) : 0));
      b.classList.toggle("ready", r.cd <= 0);
      b.classList.toggle("running", r.act > 0);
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
  private ability(id: number): void { this.send({ c: "ability", p: ME, id }); }

  // ---------------- Auswahl ----------------

  private select(id: number): void {
    const v = this.towerById.get(id);
    if (!v) return;
    this.closeObstacle();
    this.selected = id;
    this.panel.show(v, v.x < 16 ? "right" : "left", this.kerne);
  }
  deselect(): void {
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
        if (this.place) this.cancelPlace();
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
          const i = TARGET_MODES.indexOf(sel.target);
          this.send({ c: "target", p: ME, id: sel.id, mode: TARGET_MODES[(i + (e.shiftKey ? 3 : 1)) % 4] as TargetMode });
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
    if (k >= "1" && k <= "9") {
      const b = this.abilBar.children[Number(k) - 1] as HTMLElement | undefined;
      if (b?.dataset.id) this.ability(Number(b.dataset.id));
    }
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

  private showInfo(): void {
    const m = this.map.def;
    this.ov.toast(`${m.name}: ${m.besonderheit}`, 4200);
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

