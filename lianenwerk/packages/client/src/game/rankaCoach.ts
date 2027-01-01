// Ranka in der Partie (17.2/Phase 9): situative Sprüche, Ansage der Boss-Runden, Auftritte und einmalige Kontext-Hinweise.
// Reine Logik ohne DOM: Die Partie reicht Ereignisse und Snapshots herein, Ranka antwortet über `CoachIO`.
import type { Content } from "@sim/content";
import type { GameEvent } from "@sim/game";
import { BOSS_RUNDEN, bossStufe } from "@sim/waves";
import { EF, EN_STRIDE, type Snapshot } from "@sim/snapshot";
import { ERNTE } from "@sim/plantage";
import type { MapDef, ModeDef } from "@sim/types";
import { TEXTS, fill, sprueche, type HinweisKey, type SpruchKey } from "@sim/texts";
import { LineDeck } from "./lineDeck";

/** Höchstens ein Kontext-Hinweis alle 20 s (17.2). */
export const HINT_GAP = 20;
/** Abstand zwischen gewöhnlichen Sprüchen; wichtige (Boss, Luftschiff) dürfen immer. */
export const LINE_GAP = 14;
/** Erster Hinweis frühestens so lange nach dem Start (Ladebildschirm und Regel-Box sind dann weg). */
const FIRST_HINT_DELAY = 3;

export interface CoachIO {
  /** Sprechblase zeigen. `prio`: ersetzt eine laufende Blase. */
  say(text: string, prio: boolean): void;
  /** Hinweis-Karte zeigen; die Partie meldet `hintClosed`, sobald „Verstanden“ gedrückt wurde. */
  hint(key: HinweisKey): void;
  hintSeen(key: string): boolean;
  markHint(key: string): void;
  /** Ranka-Tipps eingeschaltet (Einstellungen → Spiel)? */
  enabled(): boolean;
  rand(): number;
}

type HintKey = HinweisKey;
const HINTS = TEXTS.hinweise as Record<string, { titel: string; text: string; icon: string; art?: string }>;
const has = (k: string): k is HintKey => k in HINTS;

/** Türme, die Nägel auf den Weg streuen: Wer einen davon baut, bekommt den Hinweis, wo sie am besten liegen. */
export const NAGEL_TOWERS = new Set(["T12"]);
/** Ballons mit eigener Hinweis-Karte: Beim ersten Mal erklärt Ranka, was gegen sie hilft. */
const BALLON_HINTS = new Set(["schwarz", "weiss", "lila", "zebra", "blei", "keramik", "gold", "ddt"]);
/** So viele Runden vor einer Boss-Runde warnt Ranka. */
const BOSS_VORLAUF = 3;

/** Nach dem Rundenende wartet ein Hinweis, bis „Runde geschafft!“ wieder weg ist. */
const RUHE_NACH_RUNDE = 2.4;
/** Nach so vielen einzeln geholten Bananen kommt der Hinweis aufs Wischen. */
export const WISCH_NACH = 4;

/** Abschnittsarten mit eigener Hinweis-Karte (Bewegung der Ballons). */
const SECTION_HINTS = ["laufband", "eis", "treibsand", "stroemung", "seilbahn", "tunnel"];

export class RankaCoach {
  private queue: HintKey[] = [];
  private lastHint = -Infinity;
  private lastLine = -Infinity;
  private open: HintKey | null = null;
  private started = -1;
  private ruheBis = 0;
  private now = 0;
  private decks = new Map<string, LineDeck>();
  private leaked = false;
  private knapp = false;
  private abilitySaid = false;
  /** Einzeln angetippte Bananen in dieser Partie: Nach ein paar davon zeigt Ranka das Wischen. */
  private getippt = 0;
  /** Vorlauf-Stufe, die gerade läuft. */
  tempo = 1;
  private unitsSeen = new Set<string>();

  constructor(private c: Content, private map: MapDef, private io: CoachIO, private opts: { coop: boolean; me: string; mode: ModeDef; ownerOf: (tower: number) => string | undefined; hatMarkt?: (tower: number) => boolean }) {
  }

  /** Partie läuft (Ladebildschirm und Regel-Box sind zu). */
  start(now: number): void {
    if (this.started >= 0) return;
    this.started = now;
    this.now = now;
    this.line(this.opts.coop ? "koop" : "partieStart", true);
    if (this.opts.coop) this.want("koopStart");
    // Karteneigenheiten, die von Anfang an da sind, in sinnvoller Reihenfolge
    const m = this.map;
    if (m.wasser.length) this.want("wasserplatz");
    if (m.presse) this.want("karte_presse");
    if (m.hindernisse.some((o) => o.runde)) this.want("karte_rundenbaum");
    if (m.hindernisse.some((o) => !o.runde)) this.want("hindernis");
    const sections = new Set(m.wege.flatMap((w) => (w.abschnitte || []).map((s) => s.art as string)));
    if (m.wege.some((w) => w.muendetIn?.portal)) this.want("karte_portal");
    if (m.wege.some((w) => (w.weichen || []).length)) this.want("karte_weiche");
    for (const s of SECTION_HINTS) if (sections.has(s)) this.want("karte_" + s);
    for (const p of new Set((m.sonderplatten || []).map((x) => x.art))) this.want("karte_" + p);
    for (const e of m.karteneffekte) this.want("karte_" + e.typ);
  }

  /** Jeder Frame (bzw. jeder Snapshot): Hinweis-Takt, Camo, Regrow und Fortified auf dem Feld, knappe Leben. */
  update(now: number, s: Snapshot | null, blocked: boolean): void {
    this.now = now;
    if (this.started < 0) return;
    if (s) this.scan(s);
    if (blocked || this.open || !this.io.enabled()) return;
    if (now - this.started < FIRST_HINT_DELAY || now - this.lastHint < HINT_GAP || now < this.ruheBis) return;
    while (this.queue.length && this.io.hintSeen(this.queue[0])) this.queue.shift();
    const k = this.queue.shift();
    if (!k) return;
    this.open = k;
    this.lastHint = now;
    this.io.markHint(k);
    this.io.hint(k);
  }

  /** „Verstanden“ gedrückt. */
  hintClosed(): void { this.open = null; }

  get hintOpen(): boolean { return this.open !== null; }
  get pending(): readonly string[] { return this.queue; }

  event(ev: GameEvent, s: Snapshot | null): void {
    switch (ev.k) {
      case "spawn": this.unit(ev.unit); break;
      case "bossIn": {
        const u = this.c.units.get(ev.unit);
        if (!u) break;
        if (u.kind === "boss") {
          this.say((TEXTS.ranka.bossAuftritt as Record<string, string>)[u.id] ?? this.pick("luftschiff"), true);
          this.want("boss", true);
        } else {
          this.say((TEXTS.ranka.luftschiffAuftritt as Record<string, string>)[u.id] ?? this.pick("luftschiff"), true);
          if (u.id !== "ddt") this.want("luftschiff", true);
        }
        break;
      }
      case "bossDown": {
        const u = this.c.units.get(ev.unit), stufe = this.opts.mode.boss && s ? bossStufe(this.opts.mode, s.hud.round) : 0;
        if (u?.kind === "boss") this.line("bossBesiegt", true);
        else if (!stufe) this.line("luftschiffBesiegt");
        break;
      }
      case "phase": this.line("phasenwechsel", true); break;
      case "roundStart": {
        this.leaked = false;
        const m = this.opts.mode, stufe = bossStufe(m, ev.round), bald = bossStufe(m, ev.round + BOSS_VORLAUF), T = TEXTS.ranka.bossRunde;
        if (stufe) this.say(stufe === BOSS_RUNDEN.length ? T.letzte : fill(T.stufe, { name: this.c.units.get(m.boss!.id)?.name ?? "", n: stufe }), true);
        else if (bald) this.say(fill(T.vorher, { name: this.c.units.get(m.boss!.id)?.name ?? "" }), true);
        else if (!s?.hud.preview?.luftschiff && this.io.rand() < 0.3) this.line("rundeStart");
        break;
      }
      case "roundEnd":
        this.ruheBis = this.now + RUHE_NACH_RUNDE;
        if (!this.leaked && this.io.rand() < 0.4) this.line("rundeOhneVerlust");
        break;
      case "leak":
        if (ev.leben > 0 && !this.leaked) { this.leaked = true; this.line("durchbruch"); }
        break;
      case "upgrade":
        if (ev.stufe === 5 && this.opts.ownerOf(ev.tower) === this.opts.me) this.line("stufe5");
        break;
      case "cleared": if (this.io.rand() < 0.6) this.line("hindernisWeg"); break;
      case "place":
        if (ev.owner !== this.opts.me) break;
        if (NAGEL_TOWERS.has(ev.typ)) this.want("nagelhaufen", true);
        if (ev.typ === "T28") this.want("plantage", true);
        break;
      // Bananenplantage (Teil 3, Kapitel 6): eigene Bananen, jeder Hinweis einmal
      case "banane": if (this.tempo >= 3 && this.mine(ev.tower) && !this.opts.hatMarkt?.(ev.tower)) this.want("plantage_tempo"); break;
      case "reife": if (this.mine(ev.tower)) { if (ev.stufe === 1) this.want("plantage_ueberreif"); else if (ev.stufe === 2) this.want("plantage_faul", true); } break;
      case "ernte": if (ev.by === this.opts.me && ev.art === ERNTE.tippen && ++this.getippt >= WISCH_NACH) this.want("plantage_wischen"); break;
      case "sack": if (ev.owner === this.opts.me) this.want("plantage_bank", true); break;
      case "karte": if (ev.state > 0) this.want("karte_" + ev.typ, true); break;
      case "sieg": this.line("sieg", true); break;
      case "niederlage": this.line("niederlage", true); break;
      default: break;
    }
  }

  /** Ein Wisch hat mehrere Bananen geholt: Die Geste ist bekannt, der Hinweis entfällt. */
  gewischt(): void {
    if (this.io.hintSeen("plantage_wischen")) return;
    this.queue = this.queue.filter((k) => k !== "plantage_wischen");
    this.io.markHint("plantage_wischen");
  }

  private mine(tower: number): boolean { return this.opts.ownerOf(tower) === this.opts.me; }

  /** Spruch aus einer Gruppe, gemischt und ohne direkte Wiederholung. */
  pick(group: SpruchKey): string {
    let deck = this.decks.get(group);
    if (!deck) { deck = new LineDeck(sprueche(group, !!this.map.herzbaum), () => this.io.rand()); this.decks.set(group, deck); }
    return deck.next();
  }

  private line(group: SpruchKey, prio = false): void { this.say(this.pick(group), prio); }

  private say(text: string, prio: boolean): void {
    if (!text || !this.io.enabled()) return;
    if (!prio && this.now - this.lastLine < LINE_GAP) return;
    this.lastLine = this.now;
    this.io.say(text, prio);
  }

  /** Hinweis vormerken (nur einmal je Profil). `vorn`: kommt vor die Karteneigenheiten. */
  private want(key: string, vorn = false): void {
    if (!has(key) || this.io.hintSeen(key) || this.queue.includes(key) || this.open === key) return;
    if (vorn) this.queue.unshift(key); else this.queue.push(key);
  }

  private unit(id: string): void {
    if (this.unitsSeen.has(id)) return;
    this.unitsSeen.add(id);
    if (BALLON_HINTS.has(id)) this.want(id, true);
  }

  private scan(s: Snapshot): void {
    let alle = 0;
    for (let i = 0; i < s.enN; i++) alle |= s.en[i * EN_STRIDE + 5];
    if (alle & (EF.hidden | EF.camo)) this.want("camo", true);
    if (alle & EF.regen) this.want("regrow", true);
    if (alle & EF.fort) this.want("fortified", true);
    const h = s.hud;
    if (!this.knapp && h.maxLives > 0 && h.lives > 0 && h.lives <= h.maxLives * 0.25 && h.phase === "kampf") { this.knapp = true; this.line("knapp", true); }
    if (!this.abilitySaid && s.towers?.some((t) => t.owner === this.opts.me && t.abilityUnlocked)) { this.abilitySaid = true; this.line("faehigkeit"); }
  }
}
