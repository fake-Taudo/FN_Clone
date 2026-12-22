// Ranka in der Partie (17.2/Phase 9): situative Sprüche, Boss-Vorwarnung, Auftritte und einmalige Kontext-Hinweise.
// Reine Logik ohne DOM: Die Partie reicht Ereignisse und Snapshots herein, Ranka antwortet über `CoachIO`.
import type { Content } from "@sim/content";
import type { GameEvent } from "@sim/game";
import { EF, EN_STRIDE, type Snapshot } from "@sim/snapshot";
import { ERNTE } from "@sim/plantage";
import type { MapDef } from "@sim/types";
import { TEXTS, fill, type HinweisKey, type SpruchKey } from "@sim/texts";
import { LineDeck } from "./lineDeck";

/** Höchstens ein Kontext-Hinweis alle 20 s (17.2). */
export const HINT_GAP = 20;
/** Abstand zwischen gewöhnlichen Sprüchen; wichtige (Boss, Spezialrunde) dürfen immer. */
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

/**
 * Türme, die nur Boden-Ballons erwischen (Minen, Säurepfützen, Wurzeln): Wer einen davon baut, bekommt den
 * Hinweis „Boden-Ballons“ (Teil 2 Kapitel 9), warum Minen auf den Ballast wirken und Hochballons drüberfliegen.
 */
export const BALLAST_TOWERS = new Set(["T12", "T17", "T22"]);

/** Nach dem Rundenende wartet ein Hinweis, bis „Runde geschafft!“ wieder weg ist. */
const RUHE_NACH_RUNDE = 2.4;
/** Nach so vielen einzeln geholten Bananen kommt der Hinweis aufs Wischen. */
export const WISCH_NACH = 4;

/** Abschnittsarten mit eigener Hinweis-Karte (Bewegung der Ballons). */
const SECTION_HINTS = ["laufband", "eis", "treibsand", "stroemung", "seilbahn"];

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
  private dmgNames: Record<string, string>;

  constructor(private c: Content, private map: MapDef, private io: CoachIO, private opts: { coop: boolean; me: string; dmgName: Record<string, string>; ownerOf: (tower: number) => string | undefined; hatMarkt?: (tower: number) => boolean }) {
    this.dmgNames = opts.dmgName;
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
    if (m.hindernisse.length) this.want("hindernis");
    const sections = new Set(m.wege.flatMap((w) => (w.abschnitte || []).map((s) => s.art as string)));
    if (m.wege.some((w) => w.muendetIn?.portal)) this.want("karte_portal");
    if (m.wege.some((w) => (w.weichen || []).length)) this.want("karte_weiche");
    for (const s of SECTION_HINTS) if (sections.has(s)) this.want("karte_" + s);
    for (const p of new Set((m.sonderplatten || []).map((x) => x.art))) this.want("karte_" + p);
    for (const e of m.karteneffekte) this.want("karte_" + e.typ);
  }

  /** Jeder Frame (bzw. jeder Snapshot): Hinweis-Takt, Tarnung/Flieger auf dem Feld, knappe Leben. */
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
          this.say((TEXTS.ranka.bossAuftritt as Record<string, string>)[u.id] ?? this.pick("waechter"), true);
          this.want("boss", true);
        } else {
          this.say((TEXTS.ranka.waechterAuftritt as Record<string, string>)[u.id] ?? this.pick("waechter"), true);
          this.want("waechter", true);
        }
        break;
      }
      case "bossDown": {
        const u = this.c.units.get(ev.unit);
        this.line(u?.kind === "boss" ? "bossBesiegt" : "waechterBesiegt", true);
        break;
      }
      case "phase": this.line("phasenwechsel", true); break;
      case "roundStart": {
        this.leaked = false;
        // Die Vorschau im letzten Snapshot gehört zur Runde, die gerade beginnt; `nextPreview` zur folgenden.
        const cur = s?.hud.preview, next = s?.hud.nextPreview;
        if (next?.boss) this.say((TEXTS.ranka.bossVorwarnung as Record<string, string>)[next.boss] ?? "", true);
        else if (cur?.spezial) {
          const sr = TEXTS.ranka.spezialrunde as Record<string, string>;
          const art = cur.immun[0];
          this.say(fill(sr[cur.spezial] ?? "", { art: art ? this.dmgNames[art] ?? art : "" }), true);
          this.want("spezialrunde", true);
        } else if (!cur?.boss && !cur?.waechter && this.io.rand() < 0.3) this.line("rundeStart");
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
        if (BALLAST_TOWERS.has(ev.typ)) this.want("ballast", true);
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
    if (!deck) { deck = new LineDeck(TEXTS.ranka.sprueche[group] as string[], () => this.io.rand()); this.decks.set(group, deck); }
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
    const u = this.c.units.get(id);
    if (!u) return;
    if (u.fliegend) this.want("flieger", true);
    for (const a of u.immun) this.want("immun_" + a, true);
    const e = this.c.enemy.get(id);
    if (e?.aura) this.want("aura_" + e.aura.typ, true);
  }

  private scan(s: Snapshot): void {
    for (let i = 0; i < s.enN; i++) {
      const f = s.en[i * EN_STRIDE + 5];
      if (f & (EF.hidden | EF.camo)) { this.want("tarnung", true); break; }
    }
    const h = s.hud;
    if (!this.knapp && h.maxLives > 0 && h.lives > 0 && h.lives <= h.maxLives * 0.25 && h.phase === "kampf") { this.knapp = true; this.line("knapp", true); }
    if (!this.abilitySaid && s.towers?.some((t) => t.owner === this.opts.me && t.abilityUnlocked)) { this.abilitySaid = true; this.line("faehigkeit"); }
  }
}
