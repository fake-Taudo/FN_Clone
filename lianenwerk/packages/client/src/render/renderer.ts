// Renderer: statische Hintergrund-Ebene + dynamische Ebene (Türme, Ballons, Geschosse, Effekte).
// Ballon-Sprites werden einmal je Maßstab, Typ, Blickrichtung, Schadensstufe und Modifikatoren vorgerendert (Teil 2, 5.8);
// Schweben, Pendeln und das „Plopp“ beim Platzen laufen über Transformationen.
import type { Content } from "@sim/content";
import { zielOrt, type MapRuntime } from "@sim/map";
import { bereichMitte, bereichVon, grenzen, type Teilung } from "@sim/bereiche";
import { TEXTS } from "@sim/texts";
import { taktschein } from "./hilfeFx";
import { KraftFx, liegt } from "./kraftFx";
import { objektBlocker, type KraftDef } from "@sim/kraefte";
import { BM_STRIDE, DR_STRIDE, EF, EN_STRIDE, EX, PR_STRIDE, TW_STRIDE, ZN_STRIDE, type ObjektView, type Snapshot, type TowerView } from "@sim/snapshot";
import { DAMAGE_TYPES, type TowerDef, type PathId } from "@sim/types";
import { PK as SPK, ZK } from "@sim/entities";
import { DT } from "@sim/game";
import { CELL, INK, WORLD_H, WORLD_W, alpha as rgba, ellipse, rrect, type Ctx } from "./art";
import { drawEnemy, enemyLift, lookFor, type EnemyLook } from "./enemyArt";
import { MOD, balloonBox, balloonGeom, bodyLift } from "./balloonArt";
import { luftschiffBox, luftschiffGeom, luftschiffLive, type ZepG, type ZepLive } from "./luftschiffArt";
import { PATH_COLOR } from "../tokens";
import { feldbild } from "../kunst/feldbild";
import { drawPips, drawTower, drawShot, turmboden, type TowerPose } from "./towerArt";
import { trankschein } from "./zauberFx";
import { FigurenFeld, nachArt } from "./figurenFeld";
import { dauerstrahl, platzVon } from "./flieger";
import { hatFigur } from "../kunst/figuren";
import { schussTeile } from "@sim/optik";
import { ErnteView } from "./ernteArt";
import { drawHeartTree, drawSzene } from "./worldArt";
import { MapFxView, gondolaBasket } from "./map/mapFx";
import { maleVorne, szeneVon, szenenFiguren, type Szene } from "./map/szene";
import { torPlaetze } from "./map/szene/bewuchs";
import { neuerMaler, type Flaeche } from "./map/szene/malkasten";
import { malePfeile } from "./map/szene/pfeile";
import { ART_COLOR, Effects } from "./effects";
import { ANY_STATUS, drawBalloonStatus, type BalloonG } from "./status";
import { BossFx } from "./bossFx";
import { MARK_SECONDS, MARK_TEXT, type MarkKind, type PlayerShape } from "@sim/net/protocol";

/** Gemalte Szenen: So weit reicht die bewegte Ebene über das Feld hinaus (Welt-Einheiten), wenn dort Platz ist. */
const UEBERSTAND = 180;
/** Nach dem Drehen oder Ziehen am Fenster malt die Szene erst neu, wenn die Größe so lange steht (Sekunden). */
const MALPAUSE = 0.25;

/** Sprunghöhe in Welt-Pixeln (R23, W2). */
const ZONE_COLOR: Record<number, string> = {
  [ZK.pfuetze]: "#8BD450", [ZK.wolke]: "#B5E48C", [ZK.feuer]: "#FF7A3D", [ZK.harz]: "#F2C14E", [ZK.moos]: "#2FBF71",
  [ZK.absperr]: "#FFC93C", [ZK.leucht]: "#FFE066", [ZK.mine]: "#6C757D", [ZK.glut]: "#FF9F1C", [ZK.eis]: "#BDE8FF",
};

/** Feste Zufallsphase je Gegner-Id (Schweben, Blinzeln, Pendeln). */
const seedOf = (id: number): number => (((id * 2654435761) >>> 0) / 4294967296) * Math.PI * 2;

/** Pendeln in vorgerenderten Stufen (−2…2 × 0,025 rad): die Ballons bleiben achsparallel und schnell zu zeichnen. */
const TILT_STEP = 0.025, TILT_MID = 2, TILT_N = 5;

/**
 * Grenzen für vorgerenderte Gegner-Sprites (LRU): Anzahl und belegte Pixel (24 Mio. Pixel ≈ 96 MB). Bei
 * Pixeldichte 1 passen so alle Arten einer vollen Runde hinein (rund 700–900 Sprites, 16–20 MB), bei Pixeldichte 2
 * (iPad) ist jedes Sprite viermal so groß, und der Speicher bleibt trotzdem begrenzt.
 */
const SPRITE_CAP = 2000;
const SPRITE_PX_CAP = 24_000_000;
/** Höchstens so viele neue Gegner-Sprites je Bild; darüber nimmt eine Neigungs- oder Blinzel-Variante kurz das ungeneigte Sprite. */
const SPRITE_NEW_PER_FRAME = 6;

/** Figuren werden etwas größer gezeichnet als ihr Kollisionskreis, damit sie gut lesbar sind. */
export const TOWER_VIS = 1.25;

export interface Ghost { def: TowerDef; x: number; y: number; ok: boolean; reason: string | null }
/** Kraft, die gerade aufgestellt wird; `radius`: Wirkkreis (0 = keiner). */
export interface KraftGeist { kraft: KraftDef; x: number; y: number; ok: boolean; radius: number }
/** Koop: Farbe und Form eines Spielers (12.1). */
export interface OwnerLook { farbe: string; form: PlayerShape; name: string }
/** Koop: Ping-Marker auf der Karte (12.3); t0 in Sekunden (performance.now). */
export interface MapMark { x: number; y: number; kind: MarkKind; farbe: string; form: PlayerShape; name: string; t0: number }
/** Koop: gesendeter, vom Server noch nicht bestätigter Turm (12.4). */
export interface Wish { def: TowerDef; x: number; y: number }

/** Koop mit geteilter Karte: wem welcher Teil gehört, in der Reihenfolge der Bereiche. */
export interface BereichSicht {
  teilung: Teilung; n: number; ich: number;
  /** `frei`: Der Spieler ist weg, dort darf jeder bauen. */
  teile: { id: string; nr: string; name: string; farbe: string; frei: boolean }[];
  /** Bis dahin sind die Namen auch ohne Platzieren zu sehen (Beginn der Partie). */
  bis: number;
}
/** Gehört diese Stelle einem anderen Spieler? */
export function fremderBereich(b: BereichSicht, x: number, y: number): number {
  const i = bereichVon(b.teilung, b.n, x, y);
  return i < 0 || i === b.ich || b.teile[i]?.frei ? -1 : i;
}

/** Was der Renderer pro Frame wissen muss (die Sitzung stellt es bereit). */
export interface SceneState {
  snap: Snapshot | null;
  recvAt: number;      // performance.now()/1000 beim Empfang
  alpha: number;
  speed: number;
  paused: boolean;
  towers: TowerView[];
  selected: number | null;
  selectedObstacle: string | null;
  ghost: Ghost | null;
  kraftGeist?: KraftGeist | null;
  placing: boolean;
  /** Zielpunkt-Wahl (Fähigkeit/Manuell): Position, Turm, Wirkradius. */
  /** `fest`: Ziel eines Turms wird festgelegt (rote Marke zum Ziehen). */
  aim: { x: number; y: number; tower?: TowerView; r: number; fest?: boolean; leer?: boolean } | null;
  /** Koop: Besitzer der Türme (Ring in Spielerfarbe am Sockel). Fehlt im Solo. */
  owners?: Map<string, OwnerLook> | null;
  bereiche?: BereichSicht | null;
  marks?: MapMark[];
  wishes?: Wish[];
  /** Bananen und Geldsäcke, die der Spieler gerade geholt hat (bis zur Bestätigung ausgeblendet). */
  geholt?: ReadonlyMap<number, number>;
  saeckeGeholt?: ReadonlyMap<number, number>;
}

/**
 * Vorgerendertes Bild. Ballon-Sprites werden nach dem Zeichnen auf den sichtbaren Bereich zugeschnitten
 * (Quell-Rechteck in Gerätepixeln, Ziel in Welt-Pixeln relativ zur linken oberen Ecke): weniger Füllfläche je Frame.
 */
interface Sprite {
  cv: HTMLCanvasElement; w: number; h: number; ox: number; oy: number;
  sx: number; sy: number; sw: number; sh: number; dx: number; dy: number; dw: number; dh: number;
}
interface TowerAnim { placedAt: number; upAt: number; upPath: PathId | null; seed: number; blitzAt?: number }
interface Sold { def: TowerDef; x: number; y: number; r: number; levels: Record<PathId, number>; t0: number }

/** Färbt alles schon Gemalte ein und legt schräge Streifen darüber. */
function schraffur(z: Ctx, { width: b, height: h }: HTMLCanvasElement, grund: string, strich: string, schritt: number): void {
  z.globalCompositeOperation = "source-in"; z.fillStyle = grund; z.fillRect(0, 0, b, h);
  z.globalCompositeOperation = "source-atop"; z.strokeStyle = strich; z.lineWidth = 2.6; z.beginPath();
  for (let x = -h; x < b; x += schritt) { z.moveTo(x, h); z.lineTo(x + h, 0); }
  z.stroke(); z.globalCompositeOperation = "source-over";
}

const LEER_TUERME: ReadonlyMap<number, TowerView> = new Map();

export class Renderer {
  readonly stage: HTMLElement;
  readonly bg: HTMLCanvasElement;
  readonly main: HTMLCanvasElement;
  /** Landschaft rund um das Feld (Teil 4): liegt über den anderen Ebenen, das Feld selbst ist durchsichtig. */
  private bgc: CanvasRenderingContext2D;
  private mc: CanvasRenderingContext2D;
  readonly fx = new Effects();
  /** Kräfte: Fallen, aufgestellte Dinge, große Wirkungen. */
  readonly kraft = new KraftFx();
  /** Auren, Boss-Warnmarker, Kernschmelze-Ring (15.3). */
  readonly bossFx: BossFx;
  /** Bananen am Boden, Geldsäcke, Träger-Affen (Teil 3). */
  readonly ernte = new ErnteView();
  /** Zeitlupe der Darstellung (Boss-Tod): Faktor und Restzeit in Echtzeit-Sekunden. */
  private slowF = 1;
  private slowT = 0;
  /** CSS-Pixel pro Welt-Einheit und Gerätepixel pro Welt-Einheit. */
  ppu = 1;
  k = 1;
  dpr = 1;
  rect = { left: 0, top: 0, width: 1600, height: 900 };
  private looks: EnemyLook[] = [];
  /** Ballon-Maße je Typ (für Status, Düsenstoß). */
  private geoms: BalloonG[] = [];
  /** Luftschiff-Maße je Typ (auch Bosse), sonst null. */
  private zgeo: (ZepG | null)[] = [];
  /** Zuletzt geplatzte Luftschiffe: ihre Kinder fliegen aus dem Rumpf (5.7). */
  private bursts: { x: number; y: number; t: number; len: number; lift: number }[] = [];
  private fling = new Map<number, { t0: number; dx: number; dy: number }>();
  private hpOf: number[] = [];
  /** Letzter gezeichneter Snapshot (Positionssuche für Heil-Pflaster). */
  private lastSnap: Snapshot | null = null;
  /** Schichten bis zum letzten Kind (für die Schichten-Punkte, 5.2 Punkt 6). */
  private layersOf: number[] = [];
  private sprites = new Map<number, Sprite>();
  /** Zähler für die Leistungsanzeige: neu gezeichnete Gegner-Sprites seit Start. */
  spritesMade = 0;
  private spritePx = 0;
  private madeThisFrame = 0;
  get spriteCount(): number { return this.sprites.size; }
  /** Belegte Pixel aller Gegner-Sprites (Speicher ≈ 4 Byte je Pixel). */
  get spritePixels(): number { return this.spritePx; }
  /** Zeitpunkt des letzten Platzens je Ballon-Id (Kind „ploppt“ 0,12 s auf). */
  private popAt = new Map<number, number>();
  /** Einstellung „Schichten-Punkte“. */
  layerDots = false;
  /** Ids des letzten und des laufenden Frames (neue Ballons ploppen auf). */
  private seenPrev = new Set<number>();
  private seenNow = new Set<number>();
  /** Nur Katalog-Szene: Boss-Stufe je Id, wenn das HUD keinen Boss meldet. */
  bossVon: ((id: number) => { stufe: number; elite: boolean; hitze: number } | null) | null = null;
  /** Staub, Rauch und Funken nur in den Qualitätsstufen Hoch/Mittel. */
  dustOn = true;
  /** Pendeln der Ballons (gedrehte Sprites); in Qualität Niedrig aus. */
  swing = true;
  /** Windstärke 0–1 bei Schneesturm und Sturmwellen: Ballons neigen sich leicht mit dem Wind (nur Optik). */
  private wind = 0;
  private treeSprites: { x: number; y: number; sp: Sprite; id?: string }[] = [];
  /** Gemalte Szene dieser Karte (neuer Stil), sonst undefined. */
  private szene: Szene;
  /** Fertig gemaltes Bild: Größe, für die es gilt, und die Welt, die es zeigt. `ab` = Zeitpunkt für das Neumalen. */
  private bild: { key: string; A: Flaeche; dpr: number; ab: number } | null = null;
  private bildZiel: { key: string; A: Flaeche } | null = null;
  /** Blattwerk über den Eingängen. */
  private vorne: { sp: Sprite; x: number; y: number }[] = [];
  /** Verschiebung der bewegten Ebene in Gerätepixeln und ihr sichtbarer Ausschnitt der Welt. */
  private mx = 0;
  private my = 0;
  private sicht: Flaeche = { x0: 0, y0: 0, x1: WORLD_W, y1: WORLD_H };
  /** Pfeile vor der Runde: 0..1 eingeblendet. */
  private pfeilAn = 0;
  private mapFx: MapFxView;
  /** Nacht- oder Höhlenkarte: Reichweitenkreise kräftiger (M14). */
  private dark: boolean;
  /** Barrierefreiheit (4.7): hoher Kontrast und Muster statt nur Farben. */
  private hiContrast = false;
  private colorblind = false;
  private removedKey = "";
  private anims = new Map<number, TowerAnim>();
  /** Bewegliche Turm-Figuren mit ihren Geschossen und Nagelhaufen. */
  readonly figuren = new FigurenFeld();
  private tuermeNachNr = new Map<number, TowerView>();
  private turmarten = new Map<string, TowerView[]>();
  private bildDt = 0;
  private sold: Sold[] = [];
  private heartHitAt = -10;
  private shakeT = 0;
  private shakeAmp = 0;
  private twIndex = new Map<number, number>();
  private order: { y: number; kind: number; i: number }[] = [];
  shakeEnabled = true;

  constructor(stage: HTMLElement, private c: Content, private map: MapRuntime) {
    this.figuren.rauch = (x, y) => this.fx.puff(x, y, "#F2F5FB", 9);
    this.figuren.flieger.weg = (x, y) => { this.fx.smoke(x, y - 12, 4); this.fx.sparks(x, y - 14, 4, "#FFE27A"); };
    this.bossFx = new BossFx(c);
    // Alle Figuren vorab laden, damit beim ersten Bauen nichts fehlt
    for (const t of c.towers) feldbild(t.id);
    this.stage = stage;
    this.bg = document.createElement("canvas");
    this.main = document.createElement("canvas");
    this.bg.className = "layer layer-bg";
    this.main.className = "layer layer-main";
    stage.append(this.bg, this.main);
    this.bgc = this.bg.getContext("2d", { alpha: false })!;
    this.mc = this.main.getContext("2d")!;
    this.mapFx = new MapFxView(map.def, map);
    this.szene = szeneVon(map.def);
    this.dark = !!this.szene.nacht;
    for (const u of c.unitList) {
      const L = lookFor(c, u);
      this.looks[u.index] = L;
      const zg = L.kind === "ballon" ? null : luftschiffGeom(L);
      this.zgeo[u.index] = zg;
      // Statusbilder am Luftschiff sitzen auf der Rumpfmitte (rund, weil es sich mit dem Kurs dreht)
      this.geoms[u.index] = zg ? { s: zg.hh * 1.1, rx: zg.hh * 1.15, ry: zg.hh * 1.05, knot: zg.cy + zg.hh * 1.05, cy: zg.cy } : balloonGeom(L);
      this.hpOf[u.index] = u.huelleHp;
    }
    const depth = (id: string, seen: number): number => {
      const u = c.units.get(id);
      if (!u || seen > 12) return 0;
      return 1 + Math.max(0, ...u.kinder.map((k) => depth(k.id, seen + 1)));
    };
    for (const u of c.unitList) this.layersOf[u.index] = depth(u.id, 0);
  }

  /**
   * Spielfeld in ein Rechteck (CSS-Pixel) einpassen. `flaeche` ist die ganze verfügbare Fläche; was das Feld davon frei
   * lässt, füllt die weitergezeichnete Landschaft (ohne Angabe: nur das Feld).
   */
  layout(rect: { left: number; top: number; width: number; height: number }, dpr: number, flaeche = rect): void {
    this.rect = { ...rect };
    this.feldTop = rect.top;
    this.dpr = dpr;
    this.ppu = rect.width / WORLD_W;
    this.k = this.ppu * dpr;
    const s = this.stage.style;
    s.left = flaeche.left + "px"; s.top = flaeche.top + "px"; s.width = flaeche.width + "px"; s.height = flaeche.height + "px";
    const ox = rect.left - flaeche.left, oy = rect.top - flaeche.top;
    // Gemalte Szenen: Das feste Bild füllt die ganze Fläche, die bewegte Ebene ragt ein Stück über das Feld hinaus.
    const u = UEBERSTAND * this.ppu, ganz = (v: number) => Math.floor(Math.min(v, u) * dpr) / dpr; // negativ: Das herangeholte Feld ragt dort aus der Fläche
    const l = ganz(ox), o = ganz(oy), r = ganz(flaeche.width - ox - rect.width), un = ganz(flaeche.height - oy - rect.height);
    this.mx = l * dpr; this.my = o * dpr;
    this.main.dataset.feld = [l, o, rect.width, rect.height].join(" "); // Lage des Spielfelds auf der Ebene (für die Prüfwerkzeuge)
    this.sicht = { x0: -l / this.ppu, y0: -o / this.ppu, x1: WORLD_W + r / this.ppu, y1: WORLD_H + un / this.ppu };
    const ebene = (cv: HTMLCanvasElement, x: number, y: number, w: number, h: number, d: number) => {
      cv.width = Math.round(w * d); cv.height = Math.round(h * d);
      const cs = cv.style; cs.left = x + "px"; cs.top = y + "px"; cs.width = w + "px"; cs.height = h + "px";
    };
    ebene(this.main, ox - l, oy - o, rect.width + l + r, rect.height + o + un, dpr);
    this.szeneFlaeche(rect, flaeche, dpr);
    this.hub(this.hubY, true);
    this.clearSprites();
    this.ernte.setScale(this.k);
    this.treeSprites = [];
    this.vorne = [];
    this.removedKey = "\u0000";
  }

  /**
   * Leinwand der gemalten Szene an die Fläche anpassen. Das alte Bild bleibt gestreckt stehen, bis die Größe ruht; ändert
   * sich nur die Auflösung (automatische Qualitätsstufe), bleibt es ganz: Ein ruhendes Bild kostet keine Rechenzeit.
   */
  private szeneFlaeche(rect: { left: number; top: number; width: number; height: number }, fl: { left: number; top: number; width: number; height: number }, dpr: number): void {
    const ox = rect.left - fl.left, oy = rect.top - fl.top, key = [ox, oy, rect.width, fl.width, fl.height].map((v) => v.toFixed(1)).join(":");
    const A = { x0: -ox / this.ppu, y0: -oy / this.ppu, x1: (fl.width - ox) / this.ppu, y1: (fl.height - oy) / this.ppu };
    if (this.bildZiel?.key === key) return;
    const alt = this.bild, cv = this.bg;
    let kopie: HTMLCanvasElement | null = null;
    if (alt) { kopie = document.createElement("canvas"); kopie.width = cv.width; kopie.height = cv.height; kopie.getContext("2d")!.drawImage(cv, 0, 0); }
    const d = alt ? alt.dpr : dpr;
    cv.width = Math.round(fl.width * d); cv.height = Math.round(fl.height * d);
    cv.style.left = cv.style.top = "0"; cv.style.width = fl.width + "px"; cv.style.height = fl.height + "px";
    this.bildZiel = { key, A };
    if (alt && kopie) {
      const k = this.ppu * d, B = alt.A;
      this.bgc.setTransform(1, 0, 0, 1, 0, 0);
      this.bgc.fillStyle = this.map.def.palette.bodenDunkel; this.bgc.fillRect(0, 0, cv.width, cv.height);
      this.bgc.drawImage(kopie, (B.x0 - A.x0) * k, (B.y0 - A.y0) * k, (B.x1 - B.x0) * k, (B.y1 - B.y0) * k);
      alt.ab = performance.now() / 1000 + MALPAUSE;
    }
    this.bild = { key: "", A, dpr: d, ab: alt ? alt.ab : 0 };
  }

  /** Szene malen, falls das Bild noch fehlt oder zu einer alten Größe gehört. */
  private maleSzene(): void {
    const b = this.bild, z = this.bildZiel;
    if (!b || !z || b.key === z.key || performance.now() / 1000 < b.ab) return;
    const c = this.bgc, k = this.ppu * b.dpr;
    c.setTransform(k, 0, 0, k, -z.A.x0 * k, -z.A.y0 * k);
    drawSzene(c, this.map, k, z.A);
    b.key = z.key; b.A = z.A;
  }

  /** Hindernisse, schlanke Bäume und das Blattwerk über den Eingängen einmal vormalen. */
  private szeneFiguren(removed: readonly string[]): void {
    const def = this.map.def;
    if (!this.treeSprites.length) {
      for (const f of szenenFiguren(def)) {
        const sp = this.makeSprite(f.b, f.h, f.l, f.o, (cc) => { cc.lineJoin = cc.lineCap = "round"; cc.translate(-f.x, -f.y); f.male(cc, neuerMaler(cc, this.k, { x0: f.x - f.l, y0: f.y - f.o, x1: f.x - f.l + f.b, y1: f.y - f.o + f.h })); });
        this.treeSprites.push({ x: f.x, y: f.y, sp, id: f.id });
      }
      for (const id of this.map.spawns) {
        const p = this.map.pathById.get(id), x = p ? p.xs[0] * CELL : 0, y = p ? p.ys[0] * CELL : 0;
        const nah = torPlaetze(this.map).filter((t) => Math.hypot(t.x - x, t.y - y) < 260);
        const A = { x0: Math.min(...nah.map((t) => t.x)) - 130, y0: Math.min(...nah.map((t) => t.y)) - 190, x1: Math.max(...nah.map((t) => t.x)) + 130, y1: Math.max(...nah.map((t) => t.y)) + 130 }, S = this.sicht;
        // nur, was in der bewegten Ebene zu sehen ist
        const x0 = Math.max(A.x0, S.x0), y0 = Math.max(A.y0, S.y0), x1 = Math.min(A.x1, S.x1), y1 = Math.min(A.y1, S.y1);
        if (x1 - x0 < 2 || y1 - y0 < 2) continue;
        this.vorne.push({ x: x0, y: y0, sp: this.makeSprite(x1 - x0, y1 - y0, 0, 0, (cc) => { cc.lineJoin = cc.lineCap = "round"; cc.translate(-x0, -y0); maleVorne(neuerMaler(cc, this.k, { x0, y0, x1, y1 }), def, this.map); }) });
      }
    }
    if (removed.length) this.treeSprites = this.treeSprites.filter((t) => !t.id || !removed.includes(t.id));
  }

  /** Sichtbarer Teil des Spielfelds in Zellen (herangeholt fällt ringsum ein Streifen weg). */
  get sichtfeld(): { x0: number; y0: number; x1: number; y1: number } {
    const s = this.sicht;
    return { x0: Math.max(0, s.x0) / CELL, y0: Math.max(0, s.y0) / CELL, x1: Math.min(WORLD_W, s.x1) / CELL, y1: Math.min(WORLD_H, s.y1) / CELL };
  }

  /** Kamera (Teil 4, 6.3): hebt das Feld um `px` an, damit das Sheet den gewählten Turm nicht verdeckt. */
  private hubY = 0;
  private feldTop = 0;
  hub(px: number, sofort = false): void {
    this.hubY = px;
    this.rect.top = this.feldTop - px;
    for (const cv of [this.bg, this.main]) {
      cv.style.transition = sofort || this.fx.reduceMotion ? "none" : "transform .2s ease-out";
      cv.style.transform = px ? `translateY(${-px}px)` : "";
    }
  }
  /** Oberkante des Feldes ohne Kamera-Hub. */
  get ruheTop(): number { return this.feldTop; }

  /** Weltkoordinaten (Zellen) aus Client-Pixeln. */
  toCells(clientX: number, clientY: number): [number, number] {
    return [(clientX - this.rect.left) / this.ppu / CELL, (clientY - this.rect.top) / this.ppu / CELL];
  }
  toClient(cx: number, cy: number): [number, number] {
    return [this.rect.left + cx * CELL * this.ppu, this.rect.top + cy * CELL * this.ppu];
  }

  private ensureBackground(removed: readonly string[]): void {
    const key = removed.slice().sort().join(",");
    this.maleSzene();
    if (key === this.removedKey) return;
    // Kommt ein geräumtes Hindernis zurück (neuer Spielstand), alle Figuren neu aufstellen
    if (this.removedKey.split(",").some((q) => q && !removed.includes(q))) { this.treeSprites = []; this.vorne = []; }
    this.removedKey = key;
    this.szeneFiguren(removed);
  }

  private makeSprite(w: number, h: number, ox: number, oy: number, paint: (c: CanvasRenderingContext2D) => void): Sprite {
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.ceil(w * this.k));
    cv.height = Math.max(1, Math.ceil(h * this.k));
    const cc = cv.getContext("2d")!;
    cc.setTransform(this.k, 0, 0, this.k, ox * this.k, oy * this.k);
    paint(cc);
    return { cv, w, h, ox, oy, sx: 0, sy: 0, sw: cv.width, sh: cv.height, dx: 0, dy: 0, dw: w, dh: h };
  }

  /** Sprite auf die sichtbaren Pixel zuschneiden (einmal beim Erzeugen). */
  private trim(sp: Sprite): void {
    const W = sp.cv.width, H = sp.cv.height;
    const d = sp.cv.getContext("2d")!.getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) {
      const row = y * W * 4;
      let any = false;
      for (let x = 0; x < W; x++) {
        if (d[row + x * 4 + 3] === 0) continue;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        any = true;
      }
      if (any) { if (y < y0) y0 = y; y1 = y; }
    }
    if (x1 < 0) return;
    x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(W - 1, x1 + 1); y1 = Math.min(H - 1, y1 + 1);
    const kx = sp.w / W, ky = sp.h / H;
    sp.sx = x0; sp.sy = y0; sp.sw = x1 - x0 + 1; sp.sh = y1 - y0 + 1;
    sp.dx = x0 * kx; sp.dy = y0 * ky; sp.dw = sp.sw * kx; sp.dh = sp.sh * ky;
    // Große Sprites (Luftschiffe) auf die sichtbare Fläche umkopieren: spart Speicher im Cache
    if (sp.sw * sp.sh < W * H * 0.7 && W * H > 60000) {
      const cv = document.createElement("canvas");
      cv.width = sp.sw; cv.height = sp.sh;
      cv.getContext("2d")!.drawImage(sp.cv, sp.sx, sp.sy, sp.sw, sp.sh, 0, 0, sp.sw, sp.sh);
      sp.cv = cv; sp.sx = 0; sp.sy = 0;
    }
  }

  /**
   * Sprite eines Gegners. Schlüssel: Typ, Treffer-Blitz, Schadensstufe, Zusätze, Boss-Stufe, Neigung.
   * Höchstens SPRITE_CAP Einträge; der am längsten unbenutzte fällt heraus.
   */
  private enemySprite(unit: number, flash: boolean, dmg = 0, mods = 0, stufe = 0, tilt = 0): Sprite {
    const keyOf = (ti: number) => (((((unit * 2 + (flash ? 1 : 0)) * 4 + dmg) * 16 + mods) * 6) + stufe) * TILT_N + ti + TILT_MID;
    const key = keyOf(tilt);
    let sp = this.sprites.get(key);
    if (sp) { this.sprites.delete(key); this.sprites.set(key, sp); return sp; }
    // Kaltstart mit vielen neuen Arten: Zeichnen auf mehrere Bilder verteilen. Fehlt nur die Neigungs-Variante,
    // reicht für dieses Bild das ungeneigte Sprite.
    if (this.madeThisFrame >= SPRITE_NEW_PER_FRAME && tilt) {
      const alt = this.sprites.get(keyOf(0));
      if (alt) return alt;
    }
    this.madeThisFrame++;
    const L = this.looks[unit];
    let w: number, h: number, ox: number, oy: number;
    let pivot = 0;
    if (L.kind === "ballon") {
      ({ w, h, ox, oy } = balloonBox(L));
      // Platz für die vorgerenderte Neigung (Pendeln um den Knoten)
      if (tilt) { const m = Math.ceil(h * Math.abs(tilt) * TILT_STEP * 1.1); w += 2 * m; ox += m; }
      pivot = -bodyLift(L) * 0.35;
    } else ({ w, h, ox, oy } = luftschiffBox(L));
    // Feinheiten nur, wenn der Ballon auf dem Bildschirm groß genug ist (5.1)
    const detail = L.size * this.k >= 26;
    sp = this.makeSprite(w, h, ox, oy, (cc) => {
      if (tilt) { cc.translate(0, pivot); cc.rotate(tilt * TILT_STEP); cc.translate(0, -pivot); }
      drawEnemy(cc, L, { dmg, mods, detail, cb: this.colorblind, stufe });
      if (flash) {
        cc.setTransform(1, 0, 0, 1, 0, 0);
        cc.globalCompositeOperation = "source-atop";
        cc.fillStyle = L.kind === "ballon" ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.45)";
        cc.fillRect(0, 0, cc.canvas.width, cc.canvas.height);
        cc.globalCompositeOperation = "source-over";
      }
    });
    this.trim(sp);
    this.spritesMade++;
    this.sprites.set(key, sp);
    this.spritePx += sp.cv.width * sp.cv.height;
    while (this.sprites.size > SPRITE_CAP || (this.spritePx > SPRITE_PX_CAP && this.sprites.size > 1)) {
      const old = this.sprites.keys().next().value!;
      const o = this.sprites.get(old)!;
      this.spritePx -= o.cv.width * o.cv.height;
      this.sprites.delete(old);
    }
    return sp;
  }

  private clearSprites(): void {
    this.sprites.clear();
    this.spritePx = 0;
  }

  private blit(c: Ctx, sp: Sprite, x: number, y: number, flip = false, sx = 1, sy = 1, a = 1): void {
    if (flip || sx !== 1 || sy !== 1) {
      c.save();
      c.translate(x, y);
      c.scale(flip ? -sx : sx, sy);
      if (a !== 1) c.globalAlpha = a;
      c.drawImage(sp.cv, sp.sx, sp.sy, sp.sw, sp.sh, -sp.ox + sp.dx, -sp.oy + sp.dy, sp.dw, sp.dh);
      c.restore();
    } else {
      if (a !== 1) c.globalAlpha = a;
      c.drawImage(sp.cv, sp.sx, sp.sy, sp.sw, sp.sh, x - sp.ox + sp.dx, y - sp.oy + sp.dy, sp.dw, sp.dh);
      if (a !== 1) c.globalAlpha = 1;
    }
  }

  // ---------- Ereignisse aus der Simulation ----------

  onPlace(id: number, x: number, y: number, now: number, big: boolean): void {
    this.anims.set(id, { placedAt: now, upAt: -10, upPath: null, seed: Math.random() * 10 });
    setTimeout(() => this.fx.dust(x * CELL, y * CELL + 4, 7), 170);
    if (big) this.shake(3, 0.2);
  }
  /** Spielsekunden seit dem letzten Druck auf die Presse. */
  presseT = 9;
  /** Gespielte Sekunden ohne Pausen (Stoppuhr auf der Laufbahn). */
  private uhr = 0;

  onUpgrade(id: number, path: PathId, x: number, y: number, now: number, stufe = 1): void {
    const a = this.anims.get(id) || { placedAt: -10, upAt: -10, upPath: null, seed: 0 };
    a.upAt = now; a.upPath = path;
    this.anims.set(id, a);
    this.fx.ring(x * CELL, y * CELL - 6, "#FFC93C", 70, 0.5, 6);
    this.fx.confetti(x * CELL, y * CELL - 30, PATH_COLOR[path]);
    // Stufe 5: größerer Kranz in Gold und Pfadfarbe, kurzes Wackeln (Teil 4, 7.6)
    if (stufe >= 5) {
      this.fx.important(() => {
        this.fx.ring(x * CELL, y * CELL - 14, PATH_COLOR[path], 150, 0.7, 9);
        this.fx.ring(x * CELL, y * CELL - 14, "#FFE28A", 100, 0.5, 6);
        this.fx.confetti(x * CELL, y * CELL - 40, "#FFC93C", 26);
      });
      this.shake(4, 0.3);
    }
  }
  /** Fähigkeit ausgelöst: Der Turm blitzt kurz auf (Teil 4, Kapitel 8). */
  onAbility(id: number, now: number): void {
    const a = this.anims.get(id) || { placedAt: -10, upAt: -10, upPath: null, seed: id % 7 };
    a.blitzAt = now;
    this.anims.set(id, a);
  }
  onSell(t: TowerView, now: number): void {
    const def = this.c.tower.get(t.typ);
    if (def) this.sold.push({ def, x: t.x, y: t.y, r: t.r, levels: t.levels, t0: now });
    this.anims.delete(t.id);
    this.fx.smoke(t.x * CELL, t.y * CELL - 10, 8);
  }
  onLeak(now: number, amount: number): void {
    this.heartHitAt = now;
    const [hx, hy] = zielOrt(this.map.def), baum = !!this.map.def.herzbaum;
    if (baum) this.fx.leaves(hx * CELL, hy * CELL - 40, 6);
    this.fx.text(hx * CELL, hy * CELL - (baum ? 120 : 34), "−" + amount, "#FF5C8A", true);
    this.shake(Math.min(6, 2 + amount * 0.5), 0.25);
  }
  /** Zeitlupe der Effekte (15.3: Boss-Tod 0,6 s auf ×0,4); die Simulation verlangsamt der Worker selbst. */
  slowmo(factor: number, seconds: number): void { this.slowF = factor; this.slowT = seconds; }

  shake(amp: number, dur: number): void {
    if (!this.shakeEnabled) return;
    this.shakeAmp = Math.max(this.shakeAmp, amp);
    this.shakeT = Math.max(this.shakeT, dur);
  }

  // ---------- Frame ----------

  render(S: SceneState, now: number, dt: number): void {
    this.madeThisFrame = 0;
    const snap = S.snap;
    this.bildDt = S.paused ? 0 : dt;
    this.figuren.ruhig = this.fx.reduceMotion;
    this.figuren.beginne();
    this.lastSnap = snap ?? null;
    const hud = snap?.hud;
    this.ensureBackground(hud ? hud.removed : []);
    const slow = this.slowT > 0 ? this.slowF : 1;
    this.slowT = Math.max(0, this.slowT - dt);
    this.fx.update(S.paused ? 0 : dt * Math.max(1, S.speed * 0.75) * slow, now);
    this.bossFx.update(S.paused ? 0 : dt * S.speed * slow);

    // Bildschirmwackeln (max. 6 Einheiten)
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const a = this.shakeT > 0 ? this.shakeAmp * this.ppu : 0;
      this.stage.style.transform = a ? `translate(${(Math.random() - 0.5) * 2 * a}px, ${(Math.random() - 0.5) * 2 * a}px)` : "";
      if (this.shakeT <= 0) this.shakeAmp = 0;
    }

    const c = this.mc;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.main.width, this.main.height);
    c.setTransform(this.k, 0, 0, this.k, this.mx, this.my);
    c.lineJoin = "round";
    c.lineCap = "round";
    if (this.presseT < 9 && !S.paused) this.presseT += dt * S.speed;
    if (!S.paused) this.uhr += dt;
    const leben = { c, t: this.fx.reduceMotion ? 2.6 : now, uhr: this.uhr, def: this.map.def, A: this.sicht, ...(this.map.def.presse ? { presse: { t: this.presseT, bereit: !hud?.presseWeg, an: hud?.phase === "kampf" } } : {}) };
    this.szene.boden?.(leben);
    // Pfeile zeigen vor der Runde, wo es hineingeht und wohin
    const bau = !hud || hud.phase === "bau";
    this.pfeilAn = Math.max(0, Math.min(1, this.pfeilAn + (bau ? dt * 2.4 : -dt * 3)));
    if (this.pfeilAn > 0) malePfeile(c, this.map, now, this.pfeilAn, this.fx.reduceMotion);
    c.lineJoin = "round";
    c.lineCap = "round";
    const mapT = snap && snap.hud.phase === "kampf" ? snap.mapT : -1;
    this.wind = this.mapFx.wind(mapT);
    this.mapFx.drawLow(c, mapT, now);
    c.lineJoin = "round";
    c.lineCap = "round";

    // Zeit seit Snapshot (für flüssige Bewegung zwischen Ticks)
    const ext = S.paused || !snap ? 0 : Math.min(3 * DT, S.alpha * DT + Math.max(0, now - S.recvAt)) * S.speed;

    // Turm-Tick-Werte indizieren
    this.twIndex.clear();
    if (snap) for (let i = 0; i < snap.twN; i++) this.twIndex.set(snap.tw[i * TW_STRIDE], i * TW_STRIDE);

    // Reichweitenkreis des gewählten Turms und Räumfortschritt
    const sel = S.selected !== null ? S.towers.find((t) => t.id === S.selected) : undefined;
    if (sel) {
      // Koop: Reichweitenring in der Farbe des Besitzers (im Farbenblind-Modus bleibt das Zeichen der Kreisart)
      const own = S.owners && !this.colorblind ? S.owners.get(sel.owner)?.farbe : undefined;
      if (sel.support) this.drawRange(c, sel.x, sel.y, sel.aura, 0, "#FFD23F", 0.2);
      else {
        this.drawRange(c, sel.x, sel.y, sel.range, sel.minRange, own || "#FFFFFF", 0.16);
        if (sel.aura > 0) this.drawRange(c, sel.x, sel.y, sel.aura, 0, "#FFD23F", 0.07);
      }
    }
    if (hud) for (const cl of hud.clearing) this.drawClearing(c, cl.id, 1 - cl.t / 1.5);
    if (S.selectedObstacle) {
      const o = this.map.def.hindernisse.find((x) => x.id === S.selectedObstacle);
      if (o) { c.strokeStyle = "#FFC93C"; c.lineWidth = 4; c.setLineDash([8, 6]); ellipse(c, o.position[0] * CELL, o.position[1] * CELL, o.radius * CELL + 6, (o.radius * CELL + 6) * 0.8); c.stroke(); c.setLineDash([]); }
    }
    if (S.placing) {
      if (S.ghost) this.drawSperre(c, S.ghost.def, S.towers, hud ? hud.removed : [], S.bereiche, hud?.objekte);
      this.drawFootprints(c, S.towers);
    }
    if (S.bereiche) this.drawGrenzen(c, S.bereiche, S.placing || now < S.bereiche.bis);

    // Schatten
    if (snap) {
      for (let i = 0; i < snap.enN; i++) {
        const o = i * EN_STRIDE;
        const u = snap.en[o + 1], f = snap.en[o + 5];
        if (snap.en[o + 9] & (EX.portal | EX.tunnel)) continue;
        const L = this.looks[u];
        const [x, y] = this.extrap(snap.en, o, ext);
        const fly = (f & EF.flying) !== 0;
        // Ballons schweben: weicher Schatten unter dem Körper, in der Gondel kleiner und blasser (5.1)
        const zg = this.zgeo[u];
        c.fillStyle = fly ? "rgba(0,0,0,0.15)" : zg ? "rgba(0,0,0,0.22)" : "rgba(0,0,0,0.2)";
        // Luftschiffe werfen einen langen Schatten in Flugrichtung, etwas nach unten versetzt
        const G = this.geoms[u];
        if (zg) { c.beginPath(); c.ellipse(x + zg.hh * 0.18, y + zg.hh * 0.5, zg.len * 0.47, zg.hh * 0.95, this.kursVon(snap.en[o], snap.en[o + 4], now), 0, Math.PI * 2); }
        else ellipse(c, x, y + (fly ? 6 : G.knot + L.size * 0.06), G.rx * (fly ? 0.75 : 0.9), L.size * (fly ? 0.2 : 0.22));
        c.fill();
      }
      this.kraft.ruhig = this.fx.reduceMotion;
      for (const o of snap.hud.objekte) if (liegt(o.art)) this.kraft.objekt(c, o, now);
      this.figuren.boden(c, S.towers, this.map.def.wasser);
      this.drawZones(c, snap, now);
      this.bossFx.drawLow(c, snap, now, (i) => this.extrap(snap.en, i * EN_STRIDE, ext));
    }
    const tuerme = this.tuermeNachNr;
    tuerme.clear();
    for (const t of S.towers) tuerme.set(t.id, t);
    this.figuren.flieger.ruhig = this.fx.reduceMotion;
    if (snap) { this.figuren.flieger.schatten(c, snap, tuerme, now, S.paused ? 0 : dt); this.figuren.flieger.richte(snap); }
    for (const t of S.towers) {
      if (platzVon(t.typ, t.levels)) continue;
      c.fillStyle = "rgba(0,0,0,0.25)";
      ellipse(c, t.x * CELL + 3, t.y * CELL + 4, t.r * CELL * TOWER_VIS * 1.15, t.r * CELL * TOWER_VIS * 0.5);
      c.fill();
    }
    this.fx.drawLow(c);

    // Sortierte Figuren: 0 = Turm, 1 = Ballon, 2 = Baum, 3 = Herzbaum, 4 = Begleiter am Boden
    const order = this.order;
    order.length = 0;
    for (let i = 0; i < S.towers.length; i++) order.push({ y: S.towers[i].y * CELL, kind: 0, i });
    // Ballons sortiert zwischen Türmen und Bäumen, Luftschiffe schweben darüber
    if (snap) for (let i = 0; i < snap.enN; i++) {
      const o = i * EN_STRIDE, yy = snap.en[o + 3] * CELL;
      order.push({ y: this.zgeo[snap.en[o + 1]] ? yy + 34 : yy, kind: 1, i });
    }
    for (let i = 0; i < this.treeSprites.length; i++) order.push({ y: this.treeSprites[i].y, kind: 2, i });
    const baum = this.map.def.herzbaum;
    if (baum) order.push({ y: baum[1] * CELL, kind: 3, i: 0 });
    const boden = this.figuren.flieger.boden();
    for (let i = 0; i < boden.length; i++) order.push({ y: boden[i].y, kind: 4, i });
    if (hud) for (let i = 0; i < hud.objekte.length; i++) if (!liegt(hud.objekte[i].art)) order.push({ y: hud.objekte[i].y * CELL, kind: 5, i });
    order.sort((a, b) => a.y - b.y);

    { const t = this.seenPrev; this.seenPrev = this.seenNow; this.seenNow = t; t.clear(); }
    for (const it of order) {
      if (it.kind === 0) this.drawTowerAt(c, S.towers[it.i], snap, now, ext, S.speed, S.owners);
      else if (it.kind === 1 && snap) this.drawEnemyAt(c, snap, it.i, now, ext);
      else if (it.kind === 2) { const t = this.treeSprites[it.i]; this.blit(c, t.sp, t.x, t.y); }
      else if (it.kind === 4) this.figuren.flieger.einen(c, boden[it.i], tuerme.get(boden[it.i].turm), now, CELL * 0.6 * TOWER_VIS);
      else if (it.kind === 5) this.kraft.objekt(c, hud!.objekte[it.i], now);
      else if (it.kind === 3 && baum) {
        const [hx, hy] = baum;
        const hit = Math.max(0, 1 - (now - this.heartHitAt) / 0.5);
        drawHeartTree(c, hx * CELL, hy * CELL, now, hit, hud ? hud.lives / Math.max(1, hud.maxLives) : 1);
      }
    }
    // Bananen liegen über den Figuren am Boden, damit keine hinter Stauden oder Türmen verschwindet
    const farmen = snap && (snap.pickups.length || snap.saecke.length) ? new Map(S.towers.map((t) => [t.id, t])) : LEER_TUERME;
    if (snap) {
      this.ernte.ruhig = this.fx.reduceMotion;
      const laeuft = snap.hud.phase === "kampf";
      this.ernte.draw(c, snap.pickups, farmen, S.geholt, snap.mapT + (laeuft ? ext : 0), now, this.c.bananen.ueberreifAb, S.paused ? 0 : dt * S.speed);
    }

    for (const v of this.vorne) this.blit(c, v.sp, v.x, v.y);
    if (snap) this.drawBeams(c, snap, now);
    this.figuren.flieger.male(c, tuerme, now, CELL * 0.6 * TOWER_VIS);
    if (sel) this.drawMarker(c, sel, now);
    if (sel && sel.aimAt) this.drawCrosshair(c, sel.aimAt[0] * CELL, sel.aimAt[1] * CELL, now);

    // Verkaufte Türme schrumpfen in einer Rauchwolke
    for (let i = this.sold.length - 1; i >= 0; i--) {
      const s = this.sold[i];
      const k = (now - s.t0) / 0.45;
      if (k >= 1) { this.sold.splice(i, 1); continue; }
      c.save();
      c.translate(s.x * CELL, s.y * CELL);
      c.globalAlpha = 1 - k;
      const sc = 1 - k * k;
      c.scale(sc, sc);
      drawTower(c, s.def, s.r * CELL * TOWER_VIS, { t: now, aim: -Math.PI / 2 + Math.sin(now * 18) * 0.6, shotAge: 9, levels: s.levels, happy: 1 });
      c.restore();
    }

    // Geschosse
    this.figuren.kraenze(c, S.towers, now);
    if (snap) {
      const arten = nachArt(S.towers, this.turmarten);
      for (let i = 0; i < snap.prN; i++) {
        const o = i * PR_STRIDE;
        if (this.figuren.geschoss(c, snap, o, ext, now, arten)) continue;
        const a = snap.pr[o + 4], sp = snap.pr[o + 5], kind = snap.pr[o + 1], z = snap.pr[o + 6];
        const x = (snap.pr[o + 2] + Math.cos(a) * sp * ext) * CELL;
        const y = (snap.pr[o + 3] + Math.sin(a) * sp * ext) * CELL;
        const def = this.lookDef(snap.pr[o + 7]);
        const col = def ? ART_COLOR[def.angriff.art] || "#B8C0CC" : "#B8C0CC";
        if (kind === SPK.wurf) {
          c.fillStyle = "rgba(0,0,0,0.22)";
          ellipse(c, x, y + 2, 7 - z, 3 - z * 0.4); c.fill();
          c.save(); c.translate(x, y - 14 - z * CELL); c.rotate(now * 9);
          drawShot(c, def, kind, col, now);
          c.restore();
          continue;
        }
        c.save();
        c.translate(x, y - 14);
        c.rotate(a);
        drawShot(c, def, kind, col, now);
        c.restore();
      }
      this.figuren.fertigMitGeschossen();
      this.figuren.fertigMitZonen(snap);
      this.figuren.loch(c, now);
      this.figuren.zauber.ruhig = this.fx.reduceMotion;
      this.figuren.zauber.male(c, snap, now, (id) => this.enemyWorld(id), (id) => { const t = tuerme.get(id); return t ? this.figuren.mund(t) : null; });
      this.figuren.hilfe.male(c, now, (id) => { const t = tuerme.get(id); return t ? this.figuren.mund(t) : null; });
      this.figuren.flieger.effekte(c, now, (id) => this.enemyWorld(id), (id) => { const t = tuerme.get(id); return t ? this.figuren.mund(t) : null; });
    }

    if (snap && snap.saecke.length) this.ernte.drawSaecke(c, snap.saecke, farmen, S.saeckeGeholt, now, Math.max(1, 0.62 / this.ppu));
    this.fx.draw(c, this.ppu);
    this.figuren.flieger.bombe(c, now);
    if (this.bossFx.warnCount) this.bossFx.drawHigh(c, new Map(S.towers.map((t) => [t.id, t])), now, (id) => this.enemyWorld(id));
    this.szene.oben?.(leben);
    this.mapFx.drawHigh(c, mapT, snap ? snap.alarmT : 0, now);

    this.kraft.oben(c, now);
    if (S.wishes) for (const w of S.wishes) this.drawWish(c, w, now);
    if (S.bereiche) this.drawBereichMarken(c, S.bereiche, S.placing, now);
    if (S.ghost) this.drawGhost(c, S.ghost, now);
    if (S.kraftGeist) this.kraft.geist(c, S.kraftGeist.kraft, S.kraftGeist.x, S.kraftGeist.y, S.kraftGeist.ok, S.kraftGeist.radius, now);
    if (S.marks) for (const m of S.marks) this.drawMark(c, m, now);
    if (S.aim) {
      const A = S.aim;
      if (A.tower && A.tower.range < 30) this.drawRange(c, A.tower.x, A.tower.y, A.tower.range, 0, "#9B5DE5", 0.1);
      c.fillStyle = rgba("#FF4D4F", 0.18); ellipse(c, A.x * CELL, A.y * CELL, A.r * CELL, A.r * CELL * 0.7); c.fill();
      c.strokeStyle = rgba("#FF4D4F", 0.8); c.lineWidth = 2.5; c.stroke();
      if (A.fest && A.tower) { c.strokeStyle = "rgba(255,59,48,.75)"; c.lineWidth = 3; c.setLineDash([10, 9]); c.lineDashOffset = -now * 30; c.beginPath(); c.moveTo(A.tower.x * CELL, A.tower.y * CELL - 14); c.lineTo(A.x * CELL, A.y * CELL); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0; }
      this.drawCrosshair(c, A.x * CELL, A.y * CELL, now, A.fest);
    }
  }

  /** Große Ziele unter Dauerfeuer flackern, statt durchgehend weiß zu bleiben: kurz weiß, dann Pause. */
  private blitzSeit = new Map<number, number>();
  private darfBlitzen(id: number, now: number, gross: boolean): boolean {
    if (!gross) return true;
    const t = now - (this.blitzSeit.get(id) ?? -9);
    if (t < 0.05) return true;
    if (t < 0.3) return false;
    if (this.blitzSeit.size > 60) this.blitzSeit.clear();
    this.blitzSeit.set(id, now);
    return true;
  }
  private lookDefs = new Map<number, TowerDef | undefined>();
  /** Turm-Definition zu einer Geschoss-Optik (Turmnummer, Helden ab 101). */
  private lookDef(look: number): TowerDef | undefined {
    if (!this.lookDefs.has(look)) this.lookDefs.set(look, this.c.tower.get(schussTeile(look).id));
    return this.lookDefs.get(look);
  }

  private drawZones(c: Ctx, snap: Snapshot, now: number): void {
    for (let i = 0; i < snap.znN; i++) {
      const o = i * ZN_STRIDE;
      const id = snap.zn[o], kind = snap.zn[o + 1], x = snap.zn[o + 2] * CELL, y = snap.zn[o + 3] * CELL, r = snap.zn[o + 4] * CELL, rest = snap.zn[o + 5];
      if (FigurenFeld.istHaufen(kind)) { this.figuren.haufen(c, snap, o, now); continue; }
      if (kind === ZK.dornen) { this.figuren.zauber.dornen(c, id, x, y, rest); continue; }
      if (kind === ZK.riss) { this.drawRiss(c, x, y, r, now); continue; }
      if (kind === ZK.feuerwand) { this.figuren.zauber.feuerwand(c, id, x, y, r, rest, now); continue; }
      if (this.figuren.hilfe.zone(c, kind, id, x, y, r, rest, now, this.fx.reduceMotion)) continue;
      if (this.kraft.zone(c, kind, id, x, y, r, rest, now)) continue;
      const art = DAMAGE_TYPES[snap.zn[o + 6]] || "saeure";
      const col = kind === ZK.mine ? ART_COLOR[art] || "#FFB703" : ZONE_COLOR[kind] || ART_COLOR[art] || "#8BD450";
      const fade = kind === ZK.mine ? 1 : Math.min(1, rest * 4);
      if (kind === ZK.mine) {
        const armed = rest < 0.5;
        ellipse(c, x, y, 9, 6); c.fillStyle = "#4A4E69"; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
        ellipse(c, x, y - 2, 4, 3); c.fillStyle = armed && Math.sin(now * 8 + id) > 0 ? col : "#2B2D42"; c.fill();
        continue;
      }
      c.globalAlpha = 0.55 * fade;
      if (kind === ZK.wolke) {
        for (let k = 0; k < 5; k++) {
          const a = now * 0.6 + k * 1.26 + id;
          ellipse(c, x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.28 - 8, r * 0.55, r * 0.38);
          c.fillStyle = col; c.fill();
        }
      } else if (kind === ZK.absperr) {
        c.globalAlpha = 0.85 * fade;
        c.strokeStyle = col; c.lineWidth = 5; c.setLineDash([10, 8]); c.lineDashOffset = -now * 30;
        ellipse(c, x, y, r, r * 0.6); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
      } else {
        ellipse(c, x, y, r, r * 0.62); c.fillStyle = col; c.fill();
        c.globalAlpha = 0.9 * fade; c.strokeStyle = col; c.lineWidth = 2.5; c.stroke();
        if (kind === ZK.feuer || kind === ZK.glut) {
          for (let k = 0; k < 3; k++) {
            const fx = x + Math.sin(id * 3 + k * 2.1) * r * 0.5, fy = y + Math.cos(id + k * 1.7) * r * 0.25;
            const h = 9 + 4 * Math.sin(now * 12 + k + id);
            c.beginPath(); c.moveTo(fx - 4, fy); c.quadraticCurveTo(fx, fy - h * 1.6, fx + 4, fy); c.closePath(); c.fillStyle = "#FFE066"; c.fill();
          }
        } else if (kind === ZK.pfuetze || kind === ZK.harz) {
          const b = (now * 1.5 + id) % 1;
          c.globalAlpha = (1 - b) * fade; ellipse(c, x + r * 0.3, y - r * 0.1, 3 + b * 5, (3 + b * 5) * 0.6); c.strokeStyle = "#FFF6E5"; c.lineWidth = 1.5; c.stroke();
        } else if (kind === ZK.eis) {
          c.strokeStyle = "#FFFFFF"; c.lineWidth = 1.5;
          for (let k = 0; k < 3; k++) { const a = k * 2.1 + id; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.5); c.stroke(); }
        }
      }
      c.globalAlpha = 1;
    }
  }

  /** Raumriss von Phayze: violetter Wirbel, aus dem er und seine Ballons weiter vorn auftauchen. */
  private drawRiss(c: Ctx, x: number, y: number, r: number, now: number): void {
    const g = c.createRadialGradient(x, y, r * 0.1, x, y, r * 1.1);
    g.addColorStop(0, "#0C0720"); g.addColorStop(0.55, "#4A1FB0"); g.addColorStop(0.85, "rgba(140,92,255,.8)"); g.addColorStop(1, "rgba(140,92,255,0)");
    ellipse(c, x, y, r * 1.1, r * 0.72); c.fillStyle = g; c.fill();
    c.lineCap = "round";
    for (let i = 0; i < 5; i++) { const a = now * 2.4 + i * 1.257, k = 0.35 + 0.13 * i; c.beginPath(); c.ellipse(x, y, r * k, r * k * 0.64, 0, a, a + 1.7); c.strokeStyle = i % 2 ? "rgba(92,242,255,.85)" : "rgba(208,180,255,.85)"; c.lineWidth = 2.6; c.stroke(); }
  }

  private drawBeams(c: Ctx, snap: Snapshot, now: number): void {
    for (let i = 0; i < snap.bmN; i++) {
      const o = i * BM_STRIDE;
      const t = this.twIndex.get(snap.bm[o]);
      const focus = t !== undefined ? Math.min(1, snap.tw[t + 6] / 3) : 0;
      const turm = this.tuermeNachNr.get(snap.bm[o]), mund = turm?.typ === "T11" ? this.figuren.mund(turm) : null;
      if (turm && mund) { dauerstrahl(c, mund[0], mund[1], snap.bm[o + 3] * CELL, snap.bm[o + 4] * CELL - 12, turm.levels.A, now); continue; }
      const x1 = snap.bm[o + 1] * CELL, y1 = snap.bm[o + 2] * CELL - 34, x2 = snap.bm[o + 3] * CELL, y2 = snap.bm[o + 4] * CELL - 14;
      const col = ART_COLOR[DAMAGE_TYPES[snap.bm[o + 5]]] || "#4CC9F0";
      const w = 5 + focus * 6 + Math.sin(now * 40 + i) * 1.2;
      c.strokeStyle = rgba(col, 0.45); c.lineWidth = w * 2;
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      c.strokeStyle = col; c.lineWidth = w;
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      c.strokeStyle = "#FFFFFF"; c.lineWidth = w * 0.35;
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      ellipse(c, x2, y2, w * 1.1, w * 1.1); c.fillStyle = "#FFFFFF"; c.fill();
    }
  }

  private drawCrosshair(c: Ctx, x: number, y: number, now: number, gross = false): void {
    const r = (gross ? 30 : 19) + Math.sin(now * 4) * 1.6;
    c.save(); c.lineCap = "round";
    if (gross) { c.fillStyle = "rgba(255,60,50,.22)"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    for (const [f, w] of [["#2C1407", 9], ["#FF3B30", 4.6]] as const) {
      c.strokeStyle = f; c.lineWidth = w;
      c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
      c.beginPath(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(x + dx * r * 0.52, y + dy * r * 0.52); c.lineTo(x + dx * r * 1.42, y + dy * r * 1.42); } c.stroke();
    }
    c.fillStyle = "#2C1407"; c.beginPath(); c.arc(x, y, 5.4, 0, 7); c.fill(); c.fillStyle = "#FF3B30"; c.beginPath(); c.arc(x, y, 3.2, 0, 7); c.fill();
    c.restore();
  }

  private extrap(en: Float32Array, o: number, ext: number): [number, number] {
    const f = en[o + 5];
    const sp = f & EF.frozen ? 0 : en[o + 7];
    const d = en[o + 4];
    return [(en[o + 2] + Math.cos(d) * sp * ext) * CELL, (en[o + 3] + Math.sin(d) * sp * ext) * CELL];
  }

  /** Körpermitte über dem Bodenpunkt (Pixel) – für Info-Blase, Treffer und Fetzen. */
  liftOf(unit: number): number { const L = this.looks[unit]; return L ? enemyLift(L) : 0; }

  /** Weicher Kurs der Luftschiffe: in Kurven drehen sie sich in etwa 0,3 s mit. */
  private kurs = new Map<number, { a: number; t: number }>();
  private kursVon(id: number, dir: number, now: number): number {
    let k = this.kurs.get(id);
    if (!k) { if (this.kurs.size > 200) this.kurs.clear(); this.kurs.set(id, (k = { a: dir, t: now })); }
    let d = (dir - k.a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
    k.a += d * (1 - Math.exp(-7 * Math.min(0.2, Math.max(0, now - k.t)))); k.t = now;
    return k.a;
  }

  private drawEnemyAt(c: Ctx, snap: Snapshot, i: number, now: number, ext: number): void {
    const o = i * EN_STRIDE;
    const ex = snap.en[o + 9];
    if (ex & EX.portal) return; // gerade im Portal unterwegs
    const id = snap.en[o], u = snap.en[o + 1], dir = snap.en[o + 4], f = snap.en[o + 5], hp = snap.en[o + 6], spd = snap.en[o + 7], schild = snap.en[o + 8];
    const L = this.looks[u];
    const ball = L.kind === "ballon";
    const [x0, y0] = this.extrap(snap.en, o, ext);
    const cable = (ex & EX.cable) !== 0;
    const frozen = (f & EF.frozen) !== 0;
    const seed = seedOf(id);
    this.seenNow.add(id);
    if (!this.seenPrev.has(id)) {
      if (!this.popAt.has(id)) this.popAt.set(id, now);
      if (this.bursts.length) this.flingFrom(id, x0, y0, now);
    }
    // Im hohlen Stamm verschwindet er, auch wenn er größer ist als der Stamm
    const sicht = this.tunnelSicht(id, (ex & EX.tunnel) !== 0, now);
    if (sicht <= 0) return;
    // Schweben mit zufälliger Phase (5.1): Ballons kaum merklich, Luftschiffe träge
    const bob = frozen || cable ? 0 : ball ? Math.sin(now * 2.4 + seed) * 1.3 : Math.sin(now * 1.1 + seed) * 1.8;
    let y = y0 + bob;
    let x = x0;
    // Kinder eines geplatzten Luftschiffs fliegen aus dem Rumpf an ihren Platz (0,4 s Bogen)
    const fl = this.fling.get(id);
    if (fl) {
      const k = (now - fl.t0) / 0.4;
      if (k >= 1 || k < 0) this.fling.delete(id);
      else { const e = 1 - (1 - k) * (1 - k); x += fl.dx * (1 - e); y += fl.dy * (1 - e) - Math.sin(k * Math.PI) * 26; }
    }
    let yCable = 0;
    if (cable) {
      // Ballon hängt in einer Gondel unter dem Seil; leichtes Pendeln
      yCable = y0 - this.mapFx.cableHeight(x0, y0);
      const G = this.geoms[u];
      y = yCable + 22 - G.cy + G.ry + Math.sin(now * 2.2 + id) * 1.5;
      gondolaBasket(c, x, yCable, y + G.knot, L.size * 0.8, this.map.def, true);
    }
    const flash = (f & EF.flash) !== 0 && this.darfBlitzen(snap.en[o], now, !!this.zgeo[u]);
    const hidden = (f & EF.hidden) !== 0;
    const inv = (f & EF.invuln) !== 0 && Math.sin(now * 40) > 0;
    const maxHp = this.hpOf[u];
    const lift = enemyLift(L);
    const dmg = maxHp < 2 ? 0 : hp > 0.75 ? 0 : hp > 0.5 ? 1 : hp > 0.25 ? 2 : 3;
    let sq = flash ? 1.08 : 1, sy = flash ? 0.93 : 1;
    if (ex & EX.sog) { const k = this.sogKlein(id, now); sq *= k; sy *= k; } else if (this.sogSeit.size) this.sogSeit.delete(id);
    // „Plopp“: neuer Ballon (Kind nach dem Platzen) wächst in 0,12 s von 80 auf 100 % mit Überschwingen
    const pt = this.popAt.get(id);
    if (pt !== undefined) {
      const k = (now - pt) / 0.12;
      if (k >= 1 || k < 0) this.popAt.delete(id);
      else { const q = k - 1, e = 1 + 2.7 * q * q * q + 1.7 * q * q; sq *= 0.8 + 0.2 * e; sy *= 0.8 + 0.2 * e; }
    }
    // Camo-Ballons ohne Tarnerkennung in der Nähe bleiben gut sichtbar, wirken aber leicht durchscheinend
    const alpha = (hidden && ball ? 0.8 : 1) * sicht;
    let kurs = 0;
    if (ball) {
      const mods = (f & EF.regen ? MOD.regen : 0) | (f & EF.fort ? MOD.fort : 0) | (f & EF.super ? MOD.super : 0) | (f & EF.camo ? MOD.camo : 0);
      // Pendeln um den Knoten, eingefroren steht er still
      let tilt = 0;
      if (this.swing && !frozen && !cable && !flash && !inv) {
        // Wind (Schneesturm, Sturmwellen) drückt sie nach rechts
        const rot = Math.sin(now * 1.3 + seed * 1.9) * 0.05 - Math.cos(dir) * Math.min(1, spd) * 0.025 + this.wind * 0.035;
        tilt = Math.max(-TILT_MID, Math.min(TILT_MID, Math.round(rot / TILT_STEP)));
      }
      const sp = this.enemySprite(u, flash || inv, dmg, mods, 0, tilt);
      if (sq !== 1 || sy !== 1) {
        // Plopp und Treffer: um die Körpermitte skalieren
        c.save();
        c.translate(x, y - lift);
        c.scale(sq, sy);
        if (alpha !== 1) c.globalAlpha = alpha;
        c.drawImage(sp.cv, sp.sx, sp.sy, sp.sw, sp.sh, -sp.ox + sp.dx, -sp.oy + lift + sp.dy, sp.dw, sp.dh);
        c.restore();
      } else this.blit(c, sp, x, y, false, 1, 1, alpha);
    } else {
      // Luftschiff: ein Sprite je Schadensstufe, gedreht mit dem Kurs; Propeller und Flammen kommen live dazu
      const boss = L.kind === "boss" ? (snap.hud.boss?.id === id ? snap.hud.boss : this.bossVon?.(id) ?? null) : null;
      const mods = (f & EF.fort ? MOD.fort : 0) | (f & EF.zombie ? MOD.zombie : 0) | (boss?.elite ? MOD.elite : 0) | (schild > 0 ? MOD.schale : 0);
      kurs = this.kursVon(id, dir, now);
      if (sicht < 1) { const k = 0.7 + 0.3 * sicht; sq *= k; sy *= k; }
      const live: ZepLive = { now, spd, id, still: frozen, schild, stufe: boss?.stufe ?? 1, hitze: Math.max(0, boss?.hitze ?? 0) };
      this.drawLuftschiffAt(c, this.zgeo[u]!, L, this.enemySprite(u, flash || inv, dmg, mods, boss?.stufe ?? 0, 0), x, y, kurs, sq, sy, live, hp, sicht);
    }
    if (sicht < 1) return; // Statusbilder und Leiste erst wieder, wenn er ganz draußen ist
    if (cable) gondolaBasket(c, x, yCable, y + this.geoms[u].knot, L.size * 0.8, this.map.def, false);
    // Statusbilder sitzen am Ballon (5.6), bei Luftschiffen auf der Rumpfmitte; den Schild zeichnet das Luftschiff selbst
    const st = ball ? f : f & ~EF.shield;
    if (st & ANY_STATUS) drawBalloonStatus(c, st, ex, x, y, this.geoms[u], Math.cos(dir) < -0.1 ? -1 : 1, cable, now, id);
    const zg = this.zgeo[u];
    const top = zg ? y + zg.cy - Math.abs(Math.sin(kurs)) * zg.len * 0.5 - Math.abs(Math.cos(kurs)) * zg.hh * 1.5 : y - lift - this.geoms[u].ry;
    // Lebensleiste: Luftschiffe und Bosse immer, dicke Ballons nur angeschlagen
    let barTop = top;
    if ((!ball && L.form !== "glied") || (maxHp >= 3 && hp < 0.999) || (zg && schild > 0)) {
      const w = zg ? Math.max(44, zg.len * 0.5) : Math.max(28, L.size * 1.6), hh = ball ? 5 : 8;
      const by = top - hh - 4;
      barTop = by;
      const leiste = (yy: number, k: number, col: string): void => {
        rrect(c, x - w / 2, yy, w, hh, hh / 2); c.fillStyle = INK; c.fill();
        if (k > 0) { rrect(c, x - w / 2 + 1.5, yy + 1.5, Math.max(1, (w - 3) * k), hh - 3, (hh - 3) / 2); c.fillStyle = col; c.fill(); }
      };
      leiste(by, hp, L.kind === "boss" ? "#FF4D4F" : zg ? "#F2C14E" : "#8BD450");
      if (zg && schild > 0) { leiste(by - hh - 1, schild, "#7BD8FF"); barTop -= hh + 1; }
    }
    if (this.layerDots && ball) this.drawLayerDots(c, x, barTop - 5, this.layersOf[u]);
  }

  /** Luftschiff auf Kurs, mit leichtem Schlingern um die Rumpfmitte; darunter bzw. darüber die Live-Teile. */
  private drawLuftschiffAt(c: Ctx, zg: ZepG, L: EnemyLook, sp: Sprite, x: number, y: number, kurs: number, sq: number, sy: number, live: ZepLive, hp: number, sicht = 1): void {
    const seed = seedOf(live.id), links = Math.cos(kurs) < -0.01;
    c.save();
    if (sicht < 1) c.globalAlpha = sicht;
    c.translate(x, y + zg.cy);
    c.rotate(kurs + (live.still ? 0 : Math.sin(live.now * 0.9 + seed * 2.3) * 0.02));
    c.scale(sq, links ? -sy : sy); // Licht bleibt oben, auch wenn es nach links fliegt
    c.drawImage(sp.cv, sp.sx, sp.sy, sp.sw, sp.sh, -sp.ox + sp.dx, -sp.oy + sp.dy, sp.dw, sp.dh);
    luftschiffLive(c, L, live);
    c.restore();
    // Schaden: Rauch aus dem Riss, bei starkem Schaden Funken (5.7)
    if (this.dustOn && !live.still && hp <= 0.5) {
      const rx = x - Math.cos(kurs) * zg.len * 0.12, ry = y + zg.cy - Math.sin(kurs) * zg.len * 0.12 - zg.hh * 0.3;
      if (Math.random() < (hp > 0.25 ? 0.05 : 0.12)) this.fx.smoke(rx, ry, 1);
      if (hp <= 0.25 && Math.random() < 0.06) this.fx.sparks(rx, ry + zg.hh * 0.3, 2, "#FFC93C", 0, 30, 90);
    }
  }

  private tunnelSeit = new Map<number, { a: number; t: number }>();
  /** Sichtbarkeit am Tunnel: taucht in 0,2 s ab und in 0,25 s wieder auf (1 = ganz zu sehen). */
  private tunnelSicht(id: number, drin: boolean, now: number): number {
    let k = this.tunnelSeit.get(id);
    if (!k) { if (!drin) return 1; if (this.tunnelSeit.size > 400) this.tunnelSeit.clear(); this.tunnelSeit.set(id, (k = { a: 1, t: now })); }
    const d = Math.min(0.1, Math.max(0, now - k.t)); k.t = now; k.a = drin ? Math.max(0, k.a - d / 0.2) : Math.min(1, k.a + d / 0.25);
    if (!drin && k.a >= 1) this.tunnelSeit.delete(id);
    return k.a;
  }

  private sogSeit = new Map<number, number>();
  /** Im Trichter eines Verschrotters schrumpft ein Ballon in 0,35 s auf 55 % und zappelt. */
  private sogKlein(id: number, now: number): number {
    let t0 = this.sogSeit.get(id);
    if (t0 === undefined) { if (this.sogSeit.size > 200) this.sogSeit.clear(); this.sogSeit.set(id, (t0 = now)); }
    return 1 - 0.45 * Math.min(1, (now - t0) / 0.35) + (this.fx.reduceMotion ? 0 : Math.sin(now * 30 + id) * 0.04);
  }

  /** Luftschiff-Maße eines Typs (null bei Ballons). */
  zepGeom(unit: number): ZepG | null { return this.zgeo[unit] ?? null; }

  /** Ein Luftschiff ist geplatzt: neue Ballons in seiner Nähe kommen aus dem Rumpf geflogen. */
  onBurst(x: number, y: number, unit: number, now: number): void {
    const zg = this.zgeo[unit];
    if (!zg) return;
    this.bursts.push({ x, y, t: now, len: zg.len, lift: -zg.cy });
    if (this.bursts.length > 8) this.bursts.shift();
  }

  private flingFrom(id: number, x: number, y: number, now: number): void {
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      if (now - b.t > 0.35) { this.bursts.splice(i, 1); continue; }
      if (Math.abs(x - b.x) > CELL * 1.2 || Math.abs(y - b.y) > CELL * 1.2) continue;
      // Startpunkt im Rumpf: entlang der Länge gestreut, auf Höhe der Rumpfmitte
      const sx = b.x + (seedOf(id) / (Math.PI * 2) - 0.5) * b.len * 0.7;
      this.fling.set(id, { t0: now, dx: sx - x, dy: b.y - b.lift - y });
      return;
    }
  }

  /** Weltposition (Pixel) und Körperhöhe eines Gegners nach Id im zuletzt gezeichneten Snapshot. */
  enemyWorld(id: number): [number, number, number] | null {
    const snap = this.lastSnap;
    if (!snap) return null;
    for (let i = 0; i < snap.enN; i++) {
      const o = i * EN_STRIDE;
      if (snap.en[o] === id) return [snap.en[o + 2] * CELL, snap.en[o + 3] * CELL, this.liftOf(snap.en[o + 1])];
    }
    return null;
  }

  /** Schichten-Punkte über dem Ballon: einer je verbleibender Schicht, ab 7 „6+“ (5.2 Punkt 6). */
  private drawLayerDots(c: Ctx, x: number, y: number, n: number): void {
    c.lineWidth = 1.4; c.strokeStyle = INK;
    if (n > 6) {
      rrect(c, x - 11, y - 6, 22, 11, 5.5); c.fillStyle = "#FFFFFF"; c.fill(); c.stroke();
      c.fillStyle = INK; c.font = "bold 9px system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText("6+", x, y);
      return;
    }
    const gap = 6.4, x0 = x - ((n - 1) * gap) / 2;
    c.fillStyle = "#FFFFFF";
    for (let k = 0; k < n; k++) { c.beginPath(); c.arc(x0 + k * gap, y, 2.4, 0, Math.PI * 2); c.fill(); c.stroke(); }
  }

  private drawTowerAt(c: Ctx, t: TowerView, snap: Snapshot | null, now: number, ext: number, speed: number, owners?: Map<string, OwnerLook> | null): void {
    const def = this.c.tower.get(t.typ);
    if (!def) return;
    const o = this.twIndex.get(t.id);
    let aim = -0.35, shotAge = 9;
    if (snap && o !== undefined) { aim = snap.tw[o + 1]; shotAge = snap.tw[o + 2] * DT + ext / Math.max(1, speed); }
    const a = this.anims.get(t.id);
    let sx = 1, sy = 1, dy = 0, happy = 0;
    if (a) {
      const pk = (now - a.placedAt) / 0.35;
      if (pk >= 0 && pk < 1) {
        if (pk < 0.45) { const q = pk / 0.45; dy = -(1 - q * q) * 70; sy = 1.05; sx = 0.95; }
        else { const q = (pk - 0.45) / 0.55; sy = q < 0.35 ? 0.75 + (q / 0.35) * 0.37 : 1.12 - ((q - 0.35) / 0.65) * 0.12; sx = 2 - sy; }
      }
      const uk = (now - a.upAt) / 0.5;
      if (uk >= 0 && uk < 1) {
        const s = 1 + 0.25 * Math.pow(1 - uk, 2) * Math.cos(uk * 9);
        sx *= s; sy *= s; happy = 1 - uk;
        dy += -Math.abs(Math.sin(uk * Math.PI * 2)) * 10 * (1 - uk);
      }
    }
    const stun = snap && o !== undefined ? snap.tw[o + 5] : 0;
    const act = snap && o !== undefined ? snap.tw[o + 4] : 0;
    const R = t.r * CELL * TOWER_VIS;
    if (owners) this.drawOwnerRing(c, t, R, owners.get(t.owner));
    if (act > 0) {
      c.strokeStyle = rgba("#9B5DE5", 0.55 + 0.25 * Math.sin(now * 10)); c.lineWidth = 4;
      ellipse(c, t.x * CELL, t.y * CELL + 4, R * 1.15, R * 0.5); c.stroke();
    }
    // Aufblitzen beim Auslösen der Fähigkeit: heller Schein hinter der Figur, klingt in 0,35 s aus
    const bk = a?.blitzAt !== undefined ? (now - a.blitzAt) / 0.35 : 1;
    if (bk >= 0 && bk < 1) {
      const gx = t.x * CELL, gy = t.y * CELL - R * 0.7, gr = R * (1.5 + bk * 0.5), g = c.createRadialGradient(gx, gy, 0, gx, gy, gr);
      g.addColorStop(0, `rgba(255,255,255,${0.95 * (1 - bk)})`); g.addColorStop(0.45, `rgba(214,190,255,${0.7 * (1 - bk)})`); g.addColorStop(1, "rgba(155,93,229,0)");
      c.fillStyle = g; c.beginPath(); c.arc(gx, gy, gr, 0, Math.PI * 2); c.fill();
    }
    c.save();
    c.translate(t.x * CELL, t.y * CELL + dy);
    const pose: TowerPose = { t: now, aim, shotAge: stun > 0 ? 9 : shotAge, levels: t.levels, scaleX: sx, scaleY: sy, happy, blinkSeed: a ? a.seed : t.id };
    if (hatFigur(def.id)) {
      if (t.target !== "tauchen" && !platzVon(def.id, t.levels)) turmboden(c, def.platzierung === "wasser" || (def.platzierung === "beides" && this.map.isWater(t.x, t.y)), R, now);
      if (snap && o !== undefined && !def.held && snap.tw[o + 7] & 1) trankschein(c, R, now, t.id % 7);
      if (this.figuren.turm(c, t, def, R, now, this.bildDt, aim, pose.shotAge, pose.blinkSeed ?? 0, sx, sy)) drawPips(c, R * 0.98, R * 0.34, R * 0.1, t.levels);
      if (snap && o !== undefined && !def.held && snap.tw[o + 7] & 2) taktschein(c, R, now, t.id % 7, this.fx.reduceMotion);
    } else drawTower(c, def, R, pose);
    c.restore();
    if (stun > 0) {
      for (let i = 0; i < 3; i++) {
        const ang = now * 3 + (i * Math.PI * 2) / 3;
        const sx2 = t.x * CELL + Math.cos(ang) * R * 0.7, sy2 = t.y * CELL - R * 1.9 + Math.sin(ang) * R * 0.2;
        c.fillStyle = "#FFE066"; c.strokeStyle = INK; c.lineWidth = 1.5;
        c.beginPath();
        for (let k = 0; k < 10; k++) { const rr = k % 2 ? 2.6 : 6; const aa = (k * Math.PI) / 5 - Math.PI / 2; c.lineTo(sx2 + Math.cos(aa) * rr, sy2 + Math.sin(aa) * rr); }
        c.closePath(); c.fill(); c.stroke();
      }
    }
  }

  /** Koop: Ring in Spielerfarbe am Sockel, vorn die Form des Spielers; herrenlose Türme grau gestrichelt (12.1, 3.2). */
  private drawOwnerRing(c: Ctx, t: TowerView, R: number, look: OwnerLook | undefined): void {
    const x = t.x * CELL, y = t.y * CELL + 4, rx = R * 1.12, ry = R * 0.48;
    c.lineWidth = 7; c.strokeStyle = rgba(INK, 0.55);
    ellipse(c, x, y, rx, ry); c.stroke();
    if (!look) {
      c.lineWidth = 3.5; c.strokeStyle = "#B8C0CC"; c.setLineDash([7, 6]);
      ellipse(c, x, y, rx, ry); c.stroke(); c.setLineDash([]);
      return;
    }
    c.lineWidth = 3.5; c.strokeStyle = look.farbe;
    ellipse(c, x, y, rx, ry); c.stroke();
    drawShape(c, look.form, x, y + ry, 6.5, look.farbe);
    if (t.shared) {
      // Mitspieler dürfen helfen: kleine Hand-Markierung als zweiter Punkt am Ring
      c.fillStyle = "#FFF6E5"; c.strokeStyle = INK; c.lineWidth = 2;
      c.beginPath(); c.arc(x + rx * 0.82, y + ry * 0.58, 5, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(x + rx * 0.82 - 2.5, y + ry * 0.58); c.lineTo(x + rx * 0.82 + 2.5, y + ry * 0.58); c.moveTo(x + rx * 0.82, y + ry * 0.58 - 2.5); c.lineTo(x + rx * 0.82, y + ry * 0.58 + 2.5); c.stroke();
    }
  }

  /** Wunsch-Geist: halbtransparent, bis der Server den Turm bestätigt (12.4). */
  private drawWish(c: Ctx, w: Wish, now: number): void {
    const r = { klein: 0.45, mittel: 0.6, gross: 0.8 }[w.def.fussabdruck] * CELL;
    c.strokeStyle = rgba("#FFFFFF", 0.8); c.lineWidth = 2.5; c.setLineDash([6, 5]);
    ellipse(c, w.x * CELL, w.y * CELL, r, r * 0.75); c.stroke(); c.setLineDash([]);
    c.save();
    c.translate(w.x * CELL, w.y * CELL);
    c.globalAlpha = 0.45 + 0.1 * Math.sin(now * 8);
    drawTower(c, w.def, r * TOWER_VIS, { t: now, aim: -0.4, shotAge: 9, levels: { A: 0, B: 0, C: 0 }, ghost: true });
    c.restore();
  }

  /** Ping-Marker (12.3): Stecknadel in Spielerfarbe mit Zeichen, pulsierender Ring, Beschriftung; 3 s sichtbar. */
  private drawMark(c: Ctx, m: MapMark, now: number): void {
    const age = now - m.t0;
    if (age < 0 || age > MARK_SECONDS) return;
    const x = m.x * CELL, y = m.y * CELL;
    const fade = Math.min(1, (MARK_SECONDS - age) / 0.5);
    const pop = Math.min(1, age / 0.18);
    c.save();
    c.globalAlpha = fade;
    for (let i = 0; i < 2; i++) {
      const k = ((age * 1.4 + i * 0.5) % 1);
      c.strokeStyle = rgba(m.farbe, 1 - k); c.lineWidth = 4;
      ellipse(c, x, y, 18 + k * 60, (18 + k * 60) * 0.55); c.stroke();
    }
    const by = y - 34 * pop - 8 * Math.abs(Math.sin(age * 5)) * (1 - age / MARK_SECONDS);
    // Nadel
    c.fillStyle = m.farbe; c.strokeStyle = INK; c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(x - 6, by + 18, x - 22, by + 8, x - 22, by - 8);
    c.arc(x, by - 8, 22, Math.PI, 0);
    c.bezierCurveTo(x + 22, by + 8, x + 6, by + 18, x, y);
    c.closePath(); c.fill(); c.stroke();
    // Zeichen
    c.fillStyle = INK; c.strokeStyle = INK; c.lineWidth = 4.5; c.lineCap = "round";
    const cy = by - 8;
    if (m.kind === "achtung") {
      c.beginPath(); c.moveTo(x, cy - 11); c.lineTo(x, cy + 3); c.stroke();
      c.beginPath(); c.arc(x, cy + 10, 2.8, 0, Math.PI * 2); c.fill();
    } else if (m.kind === "bauen") {
      c.beginPath(); c.moveTo(x - 10, cy); c.lineTo(x + 10, cy); c.moveTo(x, cy - 10); c.lineTo(x, cy + 10); c.stroke();
    } else {
      c.beginPath(); c.arc(x, cy - 4, 7, Math.PI * 1.1, Math.PI * 0.45); c.stroke();
      c.beginPath(); c.moveTo(x + 1, cy + 3); c.lineTo(x, cy + 5); c.stroke();
      c.beginPath(); c.arc(x, cy + 11, 2.8, 0, Math.PI * 2); c.fill();
    }
    // Beschriftung
    const label = `${MARK_TEXT[m.kind]} · ${m.name}`;
    const fs = Math.max(16, 14 / this.ppu);
    c.font = `600 ${fs}px Fredoka, system-ui, sans-serif`;
    const tw = c.measureText(label).width;
    const w = tw + fs * 1.9;
    let lx = x - w / 2;
    lx = Math.max(this.sicht.x0 + 6, Math.min(this.sicht.x1 - w - 6, lx));
    const ly = Math.max(Math.max(0, this.sicht.y0) + 6, by - 40 - fs * 1.7);
    rrect(c, lx, ly, w, fs * 1.6, fs * 0.5);
    c.fillStyle = "#FFF6E5"; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
    drawShape(c, m.form, lx + fs * 0.7, ly + fs * 0.8, fs * 0.3, m.farbe);
    c.fillStyle = INK; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(label, lx + fs * 1.4 + tw / 2, ly + fs * 0.82);
    c.restore();
  }

  setAccess(contrast: boolean, colorblind: boolean): void {
    if (colorblind !== this.colorblind) this.clearSprites(); // Muster werden kräftiger gezeichnet
    this.hiContrast = contrast; this.colorblind = colorblind;
  }

  /** Eine Schicht ist geplatzt: das Kind „ploppt“ an derselben Stelle auf (5.2 Punkt 2). */
  onPop(id: number, now: number): void {
    this.popAt.set(id, now);
    if (this.popAt.size > 600) for (const [k, t] of this.popAt) if (now - t > 1) this.popAt.delete(k);
  }

  private drawRange(c: Ctx, x: number, y: number, r: number, minR: number, color: string, fillA: number): void {
    const px = x * CELL, py = y * CELL, pr = r * CELL;
    const strong = this.dark || this.hiContrast;
    c.fillStyle = rgba(color, strong ? Math.min(0.3, fillA * 1.6) : fillA);
    ellipse(c, px, py, pr, pr); c.fill();
    if (this.colorblind) this.rangePattern(c, px, py, pr, color);
    if (strong) {
      // Höhle/Nacht: dunkler Saum und durchgehende helle Linie, damit der Kreis klar lesbar bleibt
      c.strokeStyle = rgba(INK, 0.9); c.lineWidth = 7; c.stroke();
      c.strokeStyle = color; c.lineWidth = 3.5; c.stroke();
      c.strokeStyle = rgba("#FFFFFF", 0.9); c.lineWidth = 1.5; c.setLineDash([12, 8]); c.stroke(); c.setLineDash([]);
    } else {
      c.strokeStyle = rgba(color, 0.85); c.lineWidth = 3; c.setLineDash([12, 8]);
      c.stroke(); c.setLineDash([]);
    }
    if (minR > 0) { c.fillStyle = "rgba(20,20,40,0.25)"; ellipse(c, px, py, minR * CELL, minR * CELL); c.fill(); }
  }

  /** Farbenblind-Modus: jede Kreisart trägt ein eigenes Zeichen am Rand (Reichweite: Striche, Aura: Rauten, Zielen: Kreuze, ungültig: Balken). */
  private rangePattern(c: Ctx, px: number, py: number, pr: number, color: string): void {
    const kind = color === "#FFD23F" ? 1 : color === "#9B5DE5" ? 2 : color === "#FFFFFF" ? 0 : 3;
    const n = Math.max(8, Math.round(pr / 22));
    c.save();
    c.lineWidth = 3; c.strokeStyle = INK; c.fillStyle = "#FFFFFF";
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, cx = px + Math.cos(a) * pr, cy = py + Math.sin(a) * pr;
      c.save(); c.translate(cx, cy); c.rotate(a);
      c.beginPath();
      if (kind === 0) { c.rect(-7, -2, 14, 4); }
      else if (kind === 1) { c.moveTo(0, -6); c.lineTo(6, 0); c.lineTo(0, 6); c.lineTo(-6, 0); c.closePath(); }
      else if (kind === 2) { c.rect(-6, -1.5, 12, 3); c.rect(-1.5, -6, 3, 12); }
      else { c.rect(-2, -7, 4, 14); }
      c.stroke(); c.fill();
      c.restore();
    }
    c.restore();
  }

  /** Auswahlmarker: cremefarbener Pfeil, der über dem gewählten Turm wippt. */
  private drawMarker(c: Ctx, t: TowerView, now: number): void {
    const hub = this.fx.reduceMotion ? 0 : Math.sin(now * 5) * 4;
    const x = t.x * CELL, y = Math.max(34, t.y * CELL - t.r * CELL * TOWER_VIS * 4 - 10 + hub), s = 15;
    c.beginPath(); c.moveTo(x - s, y - s); c.quadraticCurveTo(x, y - s * 0.55, x + s, y - s); c.quadraticCurveTo(x + s * 0.45, y - s * 0.1, x, y + s * 0.75); c.quadraticCurveTo(x - s * 0.45, y - s * 0.1, x - s, y - s); c.closePath();
    c.lineJoin = "round"; c.lineWidth = 7; c.strokeStyle = INK; c.stroke();
    c.fillStyle = "#FFF6E5"; c.fill();
  }

  private sperre: { key: string; bild: HTMLCanvasElement } | null = null;
  /** Beim Platzieren: Flächen, auf die dieser Turm nicht darf, dezent rot schraffiert (Teil 4, 7.5). Neu berechnet nur bei Änderungen. */
  private drawSperre(c: Ctx, def: TowerDef, towers: readonly TowerView[], removed: readonly string[], teil?: BereichSicht | null, objekte: readonly ObjektView[] = []): void {
    const key = `${def.id}|${towers.map((t) => t.id).join(",")}|${objekte.map((o) => o.id).join(",")}|${removed.join(",")}|${teil ? teil.teile.map((t) => +t.frei).join("") : ""}`;
    if (this.sperre?.key !== key) {
      const R = 0.5, w = 32 / R, hh = 18 / R, weg = new Set(removed), block = [...towers.map((t) => ({ x: t.x, y: t.y, r: t.r })), ...objektBlocker(objekte)];
      const bild = this.sperre?.bild ?? document.createElement("canvas"); bild.width = WORLD_W / 2; bild.height = WORLD_H / 2;
      const b = bild.getContext("2d")!;
      const maske = document.createElement("canvas"); maske.width = w; maske.height = hh;
      const m = maske.getContext("2d")!; m.fillStyle = "#000";
      for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) {
        const x = (i + 0.5) * R, y = (j + 0.5) * R;
        if (!(teil && fremderBereich(teil, x, y) >= 0) && this.map.checkPlacement(def, x, y, block, weg)) m.fillRect(i, j, 1, 1);
      }
      b.imageSmoothingEnabled = true; b.drawImage(maske, 0, 0, bild.width, bild.height);
      schraffur(b, bild, "rgba(200,30,30,0.3)", "rgba(255,60,50,0.9)", 13);
      this.sperre = { key, bild };
    }
    c.save(); c.globalAlpha = 0.55; c.imageSmoothingEnabled = true; c.drawImage(this.sperre.bild, 0, 0, WORLD_W, WORLD_H); c.restore();
    if (teil) this.drawFremd(c, teil);
  }

  private fremd: { key: string; bild: HTMLCanvasElement } | null = null;
  /** Geteilte Karte, beim Bauen: Teile der Mitspieler dunkel, mit Streifen in ihrer Farbe, bis in die Landschaft neben dem Feld. */
  private drawFremd(c: Ctx, teil: BereichSicht): void {
    const rand = 7, z = 24, key = teil.teile.map((t) => +t.frei).join("");
    if (this.fremd?.key !== key) {
      const bild = this.fremd?.bild ?? document.createElement("canvas"), k = 4; bild.width = (WORLD_W / CELL + rand * 2) * z; bild.height = (WORLD_H / CELL + rand * 2) * z;
      const b = bild.getContext("2d")!, feld = document.createElement("canvas");
      for (const [nr, t] of teil.teile.entries()) {
        if (nr === teil.ich || t.frei) continue;
        feld.width = bild.width; feld.height = bild.height;
        const f = feld.getContext("2d")!; f.fillStyle = "#000";
        for (let j = 0; j < bild.height; j += k) for (let i = 0; i < bild.width; i += k) if (bereichVon(teil.teilung, teil.n, (i + k / 2) / z - rand, (j + k / 2) / z - rand) === nr) f.fillRect(i, j, k, k);
        schraffur(f, feld, "rgba(8,20,38,0.43)", rgba(t.farbe, 0.42), 26); b.drawImage(feld, 0, 0);
      }
      this.fremd = { key, bild };
    }
    c.drawImage(this.fremd.bild, -rand * CELL, -rand * CELL, WORLD_W + rand * 2 * CELL, WORLD_H + rand * 2 * CELL);
  }

  /** Trennlinien der geteilten Karte: beim Bauen und am Anfang kräftig, sonst nur ein Hauch. */
  private drawGrenzen(c: Ctx, b: BereichSicht, stark: boolean): void {
    c.save(); c.lineCap = "round"; c.beginPath();
    // Am Rand des Felds laufen die Linien in die Landschaft weiter
    const lang = (x: number, y: number, vx: number, vy: number): [number, number] => { const d = Math.hypot(x - vx, y - vy) || 1, k = x % 32 && y % 18 ? 0 : 8 / d; return [(x + (x - vx) * k) * CELL, (y + (y - vy) * k) * CELL]; };
    for (const [x1, y1, x2, y2] of grenzen(b.teilung, b.n)) { c.moveTo(...lang(x1, y1, x2, y2)); c.lineTo(...lang(x2, y2, x1, y1)); }
    c.globalAlpha = stark ? 0.95 : 0.62; c.strokeStyle = "rgba(20,30,20,0.55)"; c.lineWidth = stark ? 9 : 6; c.stroke();
    c.strokeStyle = "#FFFFFF"; c.lineWidth = stark ? 5 : 3; if (!stark) c.setLineDash([14, 12]); c.stroke();
    c.restore();
  }

  /** Beim Bauen und am Anfang steht in jedem Teil, wem er gehört. */
  private drawBereichMarken(c: Ctx, b: BereichSicht, placing: boolean, now: number): void {
    const k = placing ? 1 : Math.min(1, (b.bis - now) / 0.6);
    if (k <= 0) return;
    this.marken ??= b.teile.map((_, i) => bereichMitte(b.teilung, b.n, i));
    const fs = Math.max(26, 15 / this.ppu);
    c.save(); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.font = `400 ${fs}px "Lilita One", Fredoka, system-ui, sans-serif`;
    for (const [i, t] of b.teile.entries()) {
      const [mx, my] = this.marken[i], x = mx * CELL, y = my * CELL - fs * 0.6, r = fs * 0.95, ich = i === b.ich, wort = t.frei ? TEXTS.ui.koop.bereichFrei : ich ? TEXTS.ui.koop.bereichDein : t.name;
      c.globalAlpha = k * (ich && placing ? 0.62 : 0.96);
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = t.frei ? "#8A96A3" : t.farbe; c.fill(); c.lineWidth = fs * 0.14; c.strokeStyle = "#FFFFFF"; c.stroke();
      for (const [w, wy] of [[t.nr, y], [wort, y + r + fs * 0.75]] as const) { c.lineWidth = fs * 0.24; c.strokeStyle = INK; c.strokeText(w, x, wy); c.fillStyle = "#FFFFFF"; c.fillText(w, x, wy); }
    }
    c.restore();
  }
  private marken: [number, number][] | null = null;

  private tint: HTMLCanvasElement | null = null;
  private drawFootprints(c: Ctx, towers: TowerView[]): void {
    c.strokeStyle = "rgba(255,255,255,0.55)"; c.lineWidth = 2; c.setLineDash([5, 5]);
    for (const t of towers) { ellipse(c, t.x * CELL, t.y * CELL, t.r * CELL, t.r * CELL * 0.75); c.stroke(); }
    c.setLineDash([]);
  }

  private drawClearing(c: Ctx, id: string, k: number): void {
    const o = this.map.def.hindernisse.find((x) => x.id === id);
    if (!o) return;
    const x = o.position[0] * CELL, y = o.position[1] * CELL - o.radius * CELL * 0.4, r = o.radius * CELL * 0.75;
    c.lineWidth = 9; c.strokeStyle = "rgba(43,45,66,0.75)";
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
    c.lineWidth = 5.5; c.strokeStyle = "#FFC93C";
    c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); c.stroke();
    if (Math.random() < 0.3) this.fx.sparks(x + (Math.random() - 0.5) * r, y + r * 0.5, 1, "#C79B5C");
  }

  private drawGhost(c: Ctx, g: Ghost, now: number): void {
    const col = g.ok ? "#2FBF71" : "#FF4D4F";
    const support = g.def.angriff.typ === "aura" || g.def.angriff.typ === "keiner";
    this.drawRange(c, g.x, g.y, support ? g.def.angriff.auraRadius ?? g.def.reichweite : g.def.reichweite, 0, support && g.ok ? "#FFD23F" : col, 0.2);
    const r = { klein: 0.45, mittel: 0.6, gross: 0.8 }[g.def.fussabdruck] * CELL;
    c.fillStyle = rgba(col, 0.35);
    ellipse(c, g.x * CELL, g.y * CELL, r, r * 0.75); c.fill();
    c.strokeStyle = col; c.lineWidth = 3; c.stroke();
    c.save();
    c.translate(g.x * CELL, g.y * CELL);
    const wie = { t: now, aim: -0.4, shotAge: 9, levels: { A: 0, B: 0, C: 0 }, ghost: true };
    if (g.ok) { c.globalAlpha = 0.9; drawTower(c, g.def, r * TOWER_VIS, wie); }
    else {
      // Ungültig: Turm auf eigener Fläche zeichnen und rot tönen
      const px = Math.ceil(r * TOWER_VIS * 7 * this.k), t = (this.tint ??= document.createElement("canvas"));
      if (t.width !== px) t.width = t.height = px;
      const x = t.getContext("2d")!;
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, px, px);
      x.setTransform(this.k, 0, 0, this.k, px / 2, px * 0.7);
      drawTower(x, g.def, r * TOWER_VIS, wie);
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(255,40,40,0.5)"; x.fillRect(0, 0, px, px);
      const e = px / this.k;
      c.globalAlpha = 0.8; c.drawImage(t, -e / 2, -e * 0.7, e, e);
    }
    c.restore();
    if (!g.ok && g.reason) {
      const fs = Math.max(16, 14 / this.ppu);
      c.font = `600 ${fs}px Fredoka, system-ui, sans-serif`;
      const w = c.measureText(g.reason).width + fs * 1.2;
      let bx = g.x * CELL - w / 2, by = g.y * CELL - r - fs * 4.2;
      const S = this.sichtfeld;
      bx = Math.max(S.x0 * CELL + 6, Math.min(S.x1 * CELL - w - 6, bx));
      by = Math.max(S.y0 * CELL + 6, Math.min(S.y1 * CELL - fs * 2 - 6, by));
      rrect(c, bx, by, w, fs * 1.9, fs * 0.6);
      c.fillStyle = "#FFF6E5"; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      c.fillStyle = "#C03A3C"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(g.reason, bx + w / 2, by + fs * 0.98);
    }
  }
}

/** Form eines Spielers (Kreis, Quadrat, Dreieck, Stern) mit dunkler Kontur. */
export function drawShape(c: Ctx, form: PlayerShape, x: number, y: number, r: number, color: string): void {
  c.fillStyle = color; c.strokeStyle = INK; c.lineWidth = 2.2;
  c.beginPath();
  if (form === "kreis") c.arc(x, y, r, 0, Math.PI * 2);
  else if (form === "quadrat") c.rect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8);
  else if (form === "dreieck") { c.moveTo(x, y - r * 1.15); c.lineTo(x + r * 1.1, y + r * 0.8); c.lineTo(x - r * 1.1, y + r * 0.8); c.closePath(); }
  else for (let k = 0; k < 10; k++) { const rr = k % 2 ? r * 0.5 : r * 1.2; const a = (k * Math.PI) / 5 - Math.PI / 2; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath(); c.fill(); c.stroke();
}
