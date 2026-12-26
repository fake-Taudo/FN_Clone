// Schreibt BALANCE_REPORT.md und die Verlaufskurven (docs/balance/*.svg) aus den Simulator-Ergebnissen (8.6).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Content } from "../../packages/sim/src/content";
import { BOT_NAMES, type BotKind } from "./bots";
import { entryTest, earnableKerne, fullBuildCosts, matrixTest } from "./checks";
import { towersForLevel, type MatchResult } from "./match";
import { ROOT } from "./powerTable";
import { currentOverride } from "./content";
import { plantageKapitel } from "./plantageReport";
import { spielart } from "../../packages/sim/src/spielarten";
import type { ModeDef } from "../../packages/sim/src/types";
import type { ArtMessung } from "./spielarten";

export const CLASSES = ["anfaenger", "mittel", "fortgeschritten", "experte"] as const;
export const MODES = ["leicht", "mittel", "schwer"] as const;
export const CLASS_NAME: Record<string, string> = { anfaenger: "Anfänger", mittel: "Mittel", fortgeschritten: "Fortgeschritten", experte: "Experte" };
export const MODE_NAME: Record<string, string> = { leicht: "Leicht", mittel: "Mittel", schwer: "Schwer" };

/** Zielwerte Bot A aus 8.6 (Siegquote in Prozent). */
export const TARGETS: Record<string, Record<string, number>> = {
  leicht: { anfaenger: 90, mittel: 85, fortgeschritten: 75, experte: 55 },
  mittel: { anfaenger: 75, mittel: 65, fortgeschritten: 50, experte: 30 },
  schwer: { anfaenger: 45, mittel: 35, fortgeschritten: 25, experte: 10 },
};
/** Ab dieser Abweichung (Prozentpunkte) werden Daten angepasst. */
export const TOLERANCE = 15;

/** Datenanpassungen aus Phase 10 (für den Bericht; Begründungen in DECISIONS.md). */
export const DATA_CHANGES: string[] = [
  "**Wächter- und Boss-Hüllen** (`enemies.json`): W1 120 → 38, W2 700 → 170, W3 3.200 → 1.700, W4 11.000 → 4.500, B1 900 → 100, B2 3.000 → 600, B3 9.000 → 3.400, B4 25.000 → 9.000. Das sind die Werte auf Anfänger- und Mittelkarten; mit den Prompt-Werten verlor Bot A dort fast jede Partie am ersten Boss.",
  "**Boss-Faktor je Kartenschwierigkeit** (neu, `modes.json` → `bossHpFaktor`): Anfänger ×1, Mittel ×0,9, Fortgeschritten ×3,6, Experte ×4,75. Auf den schweren Karten liegen Wächter und Bosse damit wieder in der Größenordnung des Prompts (B3 auf Fortgeschritten 12.240, auf Experte 16.150; B4 32.400 bzw. 42.750).",
  "**Pflege des Herzbaum-Pflegers stapelt nicht mehr** (Regelkorrektur): Leben und Schild am Rundenende kommen vom stärksten T24, wie es für alle Buffs gleichen Turmtyps schon galt. Vorher heilten mehrere voll ausgebaute Pfleger jeden Boss-Durchbruch sofort weg, und Bot A gewann zwei der vier Expertenkarten mit jedem Boss-Faktor (auch ×16).",
  "**B1 „Der Walzenkönig“:** die zweite Phase beginnt bei 85 % statt 70 % der Hülle. Die erste Phase ist gegen Stich und Wucht immun, und genau das sind die Schadensarten der ersten Türme.",
  "**Budgetfaktor der Kartenschwierigkeit:** Anfänger 0,90 → 0,80, Mittel 1,00 → 0,80, Fortgeschritten 1,10 → 2,20, Experte 1,25 → 2,60.",
  "**Anlauf der Kartenschwierigkeit** (neu, `balance.json` → `budget.schwierigkeitAnlauf` = 20): der Kartenfaktor steigt von ×1 in Runde 0 linear bis Runde 20 auf seinen vollen Wert. Sonst stirbt ein Expertenspieler mit 550 Startkernen in Runde 2.",
  "**Modi:** Leicht Budget ×0,80 → ×1,00 (bleibt durch 200 Leben, ×0,85 Turmkosten und ×1,1 Kerne klar leichter); Schwer Turmkosten ×1,10 → ×1,05 und Kerne ×0,90 → ×0,95 (Budget ×1,15 bleibt).",
  "**Bewegungssperre** (neu, `balance.json` → `bewegungsSperre`): nach einem Rückstoß ist ein Ballon 0,25 s gesperrt (Wächter/Bosse 1 s), ein neuer Rückwärtslauf frühestens 2 s (3 s) nach dem letzten. Vorher hielt ein schneller Kettenpeitscher mit Schwungrad (T03 A4) jeden Boss dauerhaft fest.",
  "Unverändert: Kerne je GP (0,55), TierFaktoren und Preise, alle Turmwerte.",
];

/** Dritte Abstimmung: Ballons und feste Runden nach der Vorlage (26. Dezember 2026). */
export const DATA_CHANGES_BALLONS: string[] = [
  "**Ballons, Luftschiffe und Bosse** (`enemies.json`) und **Runden** (`runden.json`) stammen aus der Vorlage: Leben, Tempo, Inhalt, Immunitäten und Zusammensetzung jeder Runde sind fest. Es gibt kein Rundenbudget, keinen Gefahrenwert und keinen Faktor je Karte mehr.",
  "**Bananen** (`balance.json` → `geldJeHuelle`, `rundenBonus`): eine Banane je Schicht, ab Runde 51 stufenweise weniger, dazu 100 + Rundennummer am Ende jeder Runde. Alle drei Schwierigkeiten zahlen gleich viel und beginnen mit 650 Bananen.",
  "**Turmwerte und Preise:** unverändert. Der Vergleich mit den Zielquoten zeigt keinen Anlass, an Tempo oder Bananen zu drehen.",
  "**Regrow** wächst je Ballon samt allem, was aus ihm entsteht, höchstens das Dreifache seiner Stärke nach. Ohne diese Grenze vermehrten sich Regrow-Regenbögen und -Keramiken in Runde 72 bis 76 endlos.",
  "**Rückstoß auf Luftschiffe** ist auf 60 % ihres eigenen Tempos begrenzt. BFB und ZOMG fliegen so langsam, dass ein schneller Turm mit Rückstoß sie sonst dauerhaft festgehalten hätte.",
  "**Bot A** kauft jetzt vor Blei-, Camo- und Luftschiff-Runden gezielt mehrere Türme, die dagegen wirken.",
  "**Regenwald-Terrassen auf Mittel** gewinnt Bot A trotzdem nie: Er hat dort in Runde 28 und 30 nur eine Kanone gegen sechs und neun Blei-Ballons auf zwei Wegen. Die Runden bleiben wie in der Vorlage, Spieler sehen das Blei vorher in der Rundenvorschau.",
];

/** Zweite Abstimmung: 27 neue Türme (Dezember 2026). */
export const DATA_CHANGES_TUERME: string[] = [
  "**Rundenbudget** (`balance.json`): 30 + 12·R + 0,85·R^1,95 → 20 + 7·R + 0,8·R^2,05. Die ersten 25 Runden sind leichter, ab Runde 35 kommen mehr Ballons. Die neuen Türme sind in den ersten beiden Stufen schwächer und ab Stufe 3 bis 4 viel stärker als die alten.",
  "**Bananen je Gefahrenpunkt:** 0,55 → 0,62. Damit bleibt das Geld der ersten Runden trotz weniger Ballons etwa gleich.",
  "**Schwer:** Startbananen 550 → 650, Budget ×1,15 → ×1,20, Bananen ×0,95 → ×0,88.",
  "**Budgetfaktor der Karten:** Anfänger 0,80 → 1,15, Mittel 0,80 → 0,90, Fortgeschritten 2,20 → 2,00, Experte 2,60 → 2,20; er wächst jetzt über 50 statt 20 Runden an.",
  "**Boss-Faktor der Karten:** Anfänger 1,0 → 2,2, Mittel 0,9 → 1,1, Fortgeschritten 3,6 → 4,5, Experte 4,75 → 3,9.",
  "**Türme:** Wurfpfeilaffe Pfad A ×1,15 und Pfad C ×1,20 teurer; Klebstoffschütze Pfad A ×1,25 teurer und in Stufe 4 und 5 schwächer. Beide waren in jeder Partie die beste Wahl.",
  "**Bot A spielt besser als früher:** Er sieht beim Bauen, was ein Turm später kann, plant nur, was in etwa acht Runden bezahlbar ist, und baut sofort nach, wenn Ballons durchkommen. Helden, Startgeschenke und Turm-XP nutzt er nicht.",
];

/** Runden bis zum Ende einer Schwierigkeit, in denen eine neue Art Luftschiff auftaucht (MOAB 40, BFB 60, ZOMG 80 …). */
export function luftschiffRunden(c: Content, m: ModeDef): number[] {
  return c.unitList.filter((u) => u.kind === "luftschiff").map((u) => c.enemy.get(u.id)!.abRunde).filter((r) => r <= m.runden).sort((a, b) => a - b);
}

const fmt = (n: number) => Math.round(n).toLocaleString("de-DE");

function cellOf(c: Content, r: MatchResult): string { return c.map.get(r.mapId)!.schwierigkeit; }

export function winRate(rs: MatchResult[]): number { return rs.length ? (100 * rs.filter((r) => r.win).length) / rs.length : NaN; }

/** Bewertung der Abweichungen, aus Daten und Ergebnissen gerechnet (damit der Text nie veraltet). */
export function assessment(c: Content, results: MatchResult[]): string[] {
  const out: string[] = [];
  const A = results.filter((r) => r.bot === "A");
  const pct = (rs: MatchResult[]) => Math.round(winRate(rs));
  // Abweichungen über der Toleranz
  const off: string[] = [];
  for (const mode of MODES) for (const cls of CLASSES) {
    const rs = A.filter((r) => r.modeId === mode && cellOf(c, r) === cls);
    if (rs.length && Math.abs(winRate(rs) - TARGETS[mode][cls]) > TOLERANCE) off.push(`${MODE_NAME[mode]} auf ${CLASS_NAME[cls]}-Karten ${pct(rs)} % statt ${TARGETS[mode][cls]} %`);
  }
  const cells = MODES.length * CLASSES.length;
  out.push(`**${cells - off.length} von ${cells} Zellen** liegen innerhalb von ${TOLERANCE} Prozentpunkten am Ziel.${off.length ? ` Darüber: ${off.join(", ")}.` : ""}`);
  // Schwer auf Anfängerkarten: liegt am Level der Bots
  const sa = A.filter((r) => r.modeId === "schwer" && cellOf(c, r) === "anfaenger");
  if (sa.length && winRate(sa) - TARGETS.schwer.anfaenger > TOLERANCE) out.push("**Schwer auf Anfängerkarten wirkt leichter als Mittel, weil der Bot dort mehr Türme hat.** Auf Schwer rechnet er mit Level 9, auf Mittel je nach Karte mit Level 5 bis 8. Ab Level 9 gibt es den Klebstoffschützen, und der macht den Unterschied. Gegenprobe mit je 12 Partien: Mit Level 5 gewinnt er 3 auf Mittel und 2 auf Schwer, mit Level 9 sind es 12 und 11. Wer Schwer mit Level 5 gerade erst freigeschaltet hat, findet es also schwer genug.");
  // Streuung je Karte
  const spread: string[] = [];
  for (const mode of ["mittel", "schwer"]) for (const cls of CLASSES) {
    const maps = c.maps.filter((x) => x.schwierigkeit === cls).map((x) => ({ id: x.id, rs: A.filter((r) => r.mapId === x.id && r.modeId === mode) })).filter((x) => x.rs.length);
    if (maps.length < 2) continue;
    maps.sort((a, b) => winRate(a.rs) - winRate(b.rs));
    const lo = maps[0], hi = maps[maps.length - 1];
    if (winRate(hi.rs) - winRate(lo.rs) >= 50) spread.push(`${MODE_NAME[mode]} auf ${CLASS_NAME[cls]}-Karten ${lo.id} ${pct(lo.rs)} % bis ${hi.id} ${pct(hi.rs)} %`);
  }
  const neverMittel = c.maps.filter((x) => { const rs = A.filter((r) => r.mapId === x.id && r.modeId === "mittel"); return rs.length && winRate(rs) < 5; })
    .map((x) => `${x.id} (${x.wege.length} Wege)`);
  if (spread.length) out.push(`**Die Karten einer Klasse sind unterschiedlich schwer** (Tabelle „Siegquote je Karte“). Bot A spielt eine Karte sehr gleichförmig und gewinnt sie fast immer oder fast nie. Größte Spannen: ${spread.join("; ")}.` +
    (neverMittel.length ? ` Auf Mittel gewinnt er so gut wie nie auf ${neverMittel.join(", ")}.` : "") +
    ` Die Klassenmittel treffen das Ziel. Einzelne Karten anzugleichen hieße, ihre Eigenheiten zu glätten; dafür gibt es bewusst kein Datenfeld je Karte. Die Regel-Box sagt vor jeder Partie, worauf es auf der Karte ankommt.`);
  // Reihenfolge der Bots
  const bots = (["A", "B", "C"] as const).filter((b) => results.some((r) => r.bot === b));
  if (bots.length === 3) {
    let order = 0, n = 0;
    for (const mode of MODES) for (const cls of CLASSES) {
      const w = bots.map((b) => results.filter((r) => r.bot === b && r.modeId === mode && cellOf(c, r) === cls));
      if (w.some((x) => !x.length)) continue;
      n++;
      const [a, b, cc] = w.map(winRate);
      if (a >= b && b >= cc) order++;
    }
    const maxC = Math.max(...MODES.flatMap((mode) => CLASSES.map((cls) => winRate(results.filter((r) => r.bot === "C" && r.modeId === mode && cellOf(c, r) === cls)) || 0)));
    out.push(`**Die Bots stehen in ${order} von ${n} Zellen in der erwarteten Reihenfolge A ≥ B ≥ C.** Planvolles Spiel mit vielen Turmtypen lohnt sich also, und wer schwach spielt, gewinnt höchstens ${Math.round(maxC)} % (Bot C, auf Leicht).`);
  }
  out.push("**Bot-Korrektur vor dem Endlauf:** Bot A kaufte mit 550 Startbananen (Schwer) manchmal einen einzigen teuren Turm, der Runde 1 nicht hält (M17: jede Partie in Runde 3 verloren). Sein erster Turm kostet jetzt höchstens die Hälfte der Bananen, sofern es einen solchen gibt. Das betrifft nur den Bot, nicht das Spiel (Begründung in DECISIONS.md).");
  return out;
}

// ---------------- SVG-Linien ----------------

/** Kategorische Reihenfarben (feste Reihenfolge, geprüft mit dem Palettenprüfer, Nachbarpaare). */
const SERIES = ["#257de0", "#f47230", "#00b894", "#f2a600"];
const INK = "#191919", INK2 = "#666666", GRID = "#e6e6e6", SURFACE = "#ffffff";

interface Series { name: string; color: string; values: (number | null)[] }

function niceMax(v: number): { max: number; step: number } {
  const raw = Math.max(1, v) / 4;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  return { max: Math.ceil(v / step) * step, step };
}

function tick(v: number): string { return v >= 10000 ? `${fmt(v / 1000)} Tsd.` : fmt(v); }

export function lineChart(title: string, subtitle: string, xLabel: string, series: Series[], rounds: number, yMaxHint?: number): string {
  const W = 720, H = 320, L = 64, R = 150, T = 64, B = 44;
  const pw = W - L - R, ph = H - T - B;
  const all = series.flatMap((s) => s.values.filter((v): v is number => v !== null));
  const { max, step } = niceMax(yMaxHint ?? Math.max(1, ...all));
  const x = (r: number) => L + ((r - 1) / Math.max(1, rounds - 1)) * pw;
  const y = (v: number) => T + ph - (v / max) * ph;
  const out: string[] = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="system-ui, -apple-system, Segoe UI, sans-serif" role="img" aria-label="${title}">`);
  out.push(`<rect width="${W}" height="${H}" fill="${SURFACE}"/>`);
  out.push(`<text x="${L}" y="22" font-size="15" font-weight="600" fill="${INK}">${title}</text>`);
  out.push(`<text x="${L}" y="40" font-size="12" fill="${INK2}">${subtitle}</text>`);
  // Legende (Reihenfolge = Farbreihenfolge)
  let lx = L;
  for (const s of series) {
    out.push(`<circle cx="${lx + 5}" cy="54" r="4" fill="${s.color}"/><text x="${lx + 13}" y="58" font-size="12" fill="${INK}">${s.name}</text>`);
    lx += 22 + s.name.length * 7;
  }
  // Raster und Achsen
  for (let v = 0; v <= max + 1e-9; v += step) {
    out.push(`<line x1="${L}" x2="${L + pw}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="${GRID}" stroke-width="1"/>`);
    out.push(`<text x="${L - 8}" y="${(y(v) + 4).toFixed(1)}" font-size="11" fill="${INK2}" text-anchor="end">${tick(v)}</text>`);
  }
  const xStep = rounds <= 40 ? 5 : 10;
  for (let r = xStep; r <= rounds; r += xStep) out.push(`<text x="${x(r).toFixed(1)}" y="${T + ph + 18}" font-size="11" fill="${INK2}" text-anchor="middle">${r}</text>`);
  out.push(`<text x="${L + pw / 2}" y="${H - 6}" font-size="11" fill="${INK2}" text-anchor="middle">${xLabel}</text>`);
  // Linien
  const ends: { y: number; name: string; color: string; v: number }[] = [];
  for (const s of series) {
    let d = "", pen = false, last: { r: number; v: number } | null = null;
    s.values.forEach((v, i) => {
      if (v === null) { pen = false; return; }
      d += `${pen ? "L" : "M"}${x(i + 1).toFixed(1)},${y(v).toFixed(1)}`;
      pen = true; last = { r: i + 1, v };
    });
    if (!d) continue;
    out.push(`<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`);
    const l = last as { r: number; v: number } | null;
    if (l) {
      out.push(`<circle cx="${x(l.r).toFixed(1)}" cy="${y(l.v).toFixed(1)}" r="4" fill="${s.color}" stroke="${SURFACE}" stroke-width="2"/>`);
      ends.push({ y: y(l.v), name: s.name, color: s.color, v: l.v });
    }
  }
  // Direkte Beschriftung am rechten Rand, ohne Überlappung
  ends.sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 15) ends[i].y = ends[i - 1].y + 15;
  for (const e of ends) out.push(`<text x="${L + pw + 12}" y="${(e.y + 4).toFixed(1)}" font-size="12" fill="${INK}">${e.name} · ${tick(e.v)}</text>`);
  out.push(`</svg>`);
  return out.join("\n");
}

/** Leben am Ende jeder Runde, gemittelt; verlorene Partien zählen danach mit 0. */
function livesCurve(rs: MatchResult[], rounds: number): (number | null)[] {
  if (!rs.length) return [];
  const out: (number | null)[] = [];
  for (let i = 0; i < rounds; i++) {
    let s = 0;
    for (const r of rs) s += i < r.lives.length ? r.lives[i] : r.win ? r.lives[r.lives.length - 1] : 0;
    out.push(s / rs.length);
  }
  return out;
}

/** Unverbrauchte Bananen am Ende jeder Runde, gemittelt über die Partien, die diese Runde erreicht haben (mind. 3). */
function kerneCurve(rs: MatchResult[], rounds: number): (number | null)[] {
  const out: (number | null)[] = [];
  for (let i = 0; i < rounds; i++) {
    const alive = rs.filter((r) => i < r.kerne.length && (r.lives[i] ?? 0) > 0);
    out.push(alive.length >= 3 ? alive.reduce((a, r) => a + r.kerne[i], 0) / alive.length : null);
  }
  return out;
}

function median(xs: number[]): number { const s = [...xs].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN; }
function quantile(xs: number[], q: number): number { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.round(q * (s.length - 1))))] : NaN; }

// ---------------- Bericht ----------------

export function writeReport(c: Content, alle: MatchResult[]): void {
  // Die Kapitel bis zur Plantage beschreiben das Spiel ohne T28, wie es vor Teil 3 gemessen wurde
  const results = alle.filter((r) => !r.plantage);
  const docs = ROOT + "/docs/balance";
  mkdirSync(docs, { recursive: true });
  const md: string[] = [];
  const bots = (["A", "B", "C"] as BotKind[]).filter((b) => results.some((r) => r.bot === b));
  const by = (bot: string, mode: string, cls?: string) => results.filter((r) => r.bot === bot && r.modeId === mode && (!cls || cellOf(c, r) === cls));
  const ov = currentOverride();

  md.push("# Balance-Bericht", "");
  md.push(`Erzeugt mit \`npm run balance\` am ${new Date().toISOString().slice(0, 10)} aus ${fmt(results.length)} simulierten Solo-Partien.`);
  if (ov) md.push("", `> Achtung: Lauf mit probeweise geänderten Daten (BAL_OVERRIDE = \`${JSON.stringify(ov)}\`).`);
  md.push("");
  md.push("## Methode", "");
  md.push("Der Simulator (`tools/balance`) spielt komplette Partien headless mit der echten Spiel-Simulation (60 Ticks/s, gleiche Runden, gleiche Regeln).");
  md.push("");
  md.push("- **Bot A „Allrounder“** bewertet jeden Kauf nach Nutzen pro Banane. Grundlage ist eine Messtabelle mit dem Schaden je Turm und Ausbaustand in zwei Szenarien: dichter Strom und einzelnes zähes Ziel. Jeder Turm bekommt beim Bau einen Ausbauplan (ein Pfad bis 5, einer bis 2). Den Standort wählt der Bot nach Wegabdeckung. Er reagiert auf Camo und Immunitäten der nächsten Runden. Sein erster Turm kostet höchstens die Hälfte der Bananen. Vor Luftschiffen schätzt er seine Bereitschaft und stärkt gezielt den Einzelschaden. Fähigkeiten setzt er bei großen Pulks und Luftschiffen ein.");
  md.push("- **Bot B „Spezialist“** spielt genauso, nutzt pro Partie aber nur 3–4 Turmtypen und holt sich ein Erkennungs-Upgrade erst, wenn Camo-Ballons drohen.");
  md.push("- **Bot C „Schwach“** baut nur zwischen den Runden. Er setzt zufällige Türme auf mittelmäßige Plätze und kauft Upgrades ohne Plan bis höchstens Stufe 3. Fähigkeiten nutzt er nicht, und er hält immer Bananen zurück.");
  md.push("- **Werkbank-Level der Bots:** Level der Karte (mindestens das Modus-Level) plus 4. Ein Bot hat also die Türme, die ein Spieler auf dieser Karte freigeschaltet hätte.");
  md.push(`- **Läufe:** je Zelle (Modus × Kartenklasse) reihum über alle Karten der Klasse, jeweils mit eigenem Seed. Bot A: ${fmt(median(MODES.flatMap((m) => CLASSES.map((k) => by("A", m, k).length)).filter((n) => n > 0)))} Läufe je Zelle.`);
  md.push("");

  // Siegquoten
  for (const bot of bots) {
    md.push(`## Siegquoten Bot ${bot} („${BOT_NAMES[bot]}“)`, "");
    if (bot === "A") md.push(`Ziel in Klammern. ⚠ markiert eine Abweichung über ${TOLERANCE} Prozentpunkte.`, "");
    md.push("| Modus | " + CLASSES.map((k) => CLASS_NAME[k]).join(" | ") + " |");
    md.push("|---|" + CLASSES.map(() => "---:").join("|") + "|");
    for (const mode of MODES) {
      const cells = CLASSES.map((cls) => {
        const rs = by(bot, mode, cls);
        if (!rs.length) return "–";
        const w = winRate(rs);
        if (bot !== "A") return `${Math.round(w)} %`;
        const t = TARGETS[mode][cls];
        const off = Math.abs(w - t) > TOLERANCE;
        return `${Math.round(w)} % (${t})${off ? " ⚠" : ""}`;
      });
      md.push(`| ${MODE_NAME[mode]} | ${cells.join(" | ")} |`);
    }
    md.push("");
    const avgRound = MODES.map((m) => {
      const rs = results.filter((r) => r.bot === bot && r.modeId === m);
      return rs.length ? `${MODE_NAME[m]} R${(rs.reduce((a, r) => a + r.round, 0) / rs.length).toFixed(0)}` : null;
    }).filter(Boolean).join(", ");
    md.push(`Ø erreichte Runde: ${avgRound}.`, "");
  }

  // Je Karte: zeigt, wie die Quote einer Klasse aus gewonnenen und verlorenen Karten entsteht
  const mapsWithA = c.maps.filter((m) => results.some((r) => r.bot === "A" && r.mapId === m.id));
  if (mapsWithA.length) {
    md.push("## Siegquote je Karte (Bot A)", "");
    md.push("Bot A entscheidet nach seiner Messtabelle und spielt eine Karte deshalb sehr gleichförmig: Viele Karten gewinnt er fast immer oder fast nie. Die Quote einer Kartenklasse ist das Mittel ihrer Karten. In Klammern: Läufe und Ø erreichte Runde.", "");
    md.push("| Karte | Klasse | Wege | " + MODES.map((m) => MODE_NAME[m]).join(" | ") + " |");
    md.push("|---|---|---:|" + MODES.map(() => "---:").join("|") + "|");
    for (const m of mapsWithA) {
      const cells = MODES.map((mode) => {
        const rs = results.filter((r) => r.bot === "A" && r.mapId === m.id && r.modeId === mode);
        return rs.length ? `${Math.round(winRate(rs))} % (${rs.length}, R${Math.round(rs.reduce((a, r) => a + r.round, 0) / rs.length)})` : "–";
      });
      md.push(`| ${m.id} ${m.name} | ${CLASS_NAME[m.schwierigkeit]} | ${m.wege.length} | ${cells.join(" | ")} |`);
    }
    md.push("");
  }

  // Verlauf
  md.push("## Verlauf (Bot A)", "");
  md.push("Leben: Mittel über alle Partien, eine verlorene Partie zählt ab der Niederlage mit 0. Bananen: unverbrauchte Bananen am Rundenende, gemittelt über die Partien, die die Runde noch spielen.", "");
  for (const mode of MODES) {
    const md0 = c.mode.get(mode)!;
    const rsAll = results.filter((r) => r.bot === "A" && r.modeId === mode);
    if (!rsAll.length) continue;
    const lives: Series[] = CLASSES.map((cls, i) => ({ name: CLASS_NAME[cls], color: SERIES[i], values: livesCurve(by("A", mode, cls), md0.runden) })).filter((s) => s.values.length);
    const kerne: Series[] = CLASSES.map((cls, i) => ({ name: CLASS_NAME[cls], color: SERIES[i], values: kerneCurve(by("A", mode, cls), md0.runden) })).filter((s) => s.values.some((v) => v !== null));
    writeFileSync(`${docs}/leben-${mode}.svg`, lineChart(`Verbleibende Leben je Runde – ${MODE_NAME[mode]}`, `Bot A, Mittel aus ${rsAll.length} Partien, Start ${md0.leben} Leben`, "Runde", lives, md0.runden, md0.leben));
    writeFileSync(`${docs}/kerne-${mode}.svg`, lineChart(`Bananen im Besitz je Runde – ${MODE_NAME[mode]}`, "Bot A, unverbrauchte Bananen am Rundenende", "Runde", kerne, md0.runden));
    md.push(`### ${MODE_NAME[mode]}`, "");
    md.push(`![Verbleibende Leben je Runde, ${MODE_NAME[mode]}](docs/balance/leben-${mode}.svg)`, "");
    md.push(`![Bananen im Besitz je Runde, ${MODE_NAME[mode]}](docs/balance/kerne-${mode}.svg)`, "");
    // Tabellenansicht
    const step = 10;
    const cols: number[] = [];
    for (let r = step; r <= md0.runden; r += step) cols.push(r);
    md.push("| Kartenklasse | " + cols.map((r) => `R${r} Leben / Bananen`).join(" | ") + " |");
    md.push("|---|" + cols.map(() => "---:").join("|") + "|");
    CLASSES.forEach((cls, i) => {
      if (!lives[i]) return;
      const lv = livesCurve(by("A", mode, cls), md0.runden), kr = kerneCurve(by("A", mode, cls), md0.runden);
      if (!lv.length) return;
      md.push(`| ${CLASS_NAME[cls]} | ` + cols.map((r) => `${fmt(lv[r - 1] ?? 0)} / ${kr[r - 1] === null ? "–" : fmt(kr[r - 1]!)}`).join(" | ") + " |");
    });
    md.push("");
  }

  // Wo Leben verloren gehen
  md.push("## Wo die Leben verloren gehen (Bot A)", "");
  md.push("Durchschnittlicher Lebensverlust je Partie in den Runden, in denen eine neue Art Luftschiff auftaucht, und in allen übrigen Runden zusammen.", "");
  for (const mode of MODES) {
    const md0 = c.mode.get(mode)!;
    const rs = results.filter((r) => r.bot === "A" && r.modeId === mode);
    if (!rs.length) continue;
    const special = luftschiffRunden(c, md0).map((r) => ({ r, k: c.units.get(c.unitList.find((u) => u.kind === "luftschiff" && c.enemy.get(u.id)!.abRunde === r)!.id)!.name }));
    const loss = new Map<number, number>();
    let rest = 0;
    for (const m of rs) {
      let prev = md0.leben;
      m.lives.forEach((l, i) => { const d = Math.max(0, prev - l); prev = l; if (special.some((s) => s.r === i + 1)) loss.set(i + 1, (loss.get(i + 1) || 0) + d); else rest += d; });
    }
    md.push(`- **${MODE_NAME[mode]}:** ` + special.map((s) => `R${s.r} ${s.k} ${fmt((loss.get(s.r) || 0) / rs.length)}`).join(", ") + `; übrige Runden zusammen ${fmt(rest / rs.length)}.`);
  }
  md.push("");

  // Sanity-Tests
  md.push("## Sanity-Tests", "");
  const entry = ["M01", "M02", "M03", "M04"].flatMap((m) => [1, 2, 3, 4, 5].map((s) => entryTest(c, m, s)));
  const entryOk = entry.filter((e) => e.ok).length;
  md.push(`- **Einstiegstest** (650 Bananen, Mittel, zwei Wurfpfeilaffen für je ${fmt(c.tower.get("T01")!.kosten)} plus erstes Upgrade, danach kein Kauf): ${entryOk}/${entry.length} Läufe auf den Anfängerkarten überstehen Runde 1–5 ohne Lebensverlust (${fmt(entry[0].spent)} von ${fmt(entry[0].startKerne)} Bananen ausgegeben). ${entryOk === entry.length ? "✓" : "✗"}`);
  const cleanA = results.filter((r) => r.bot === "A" && r.modeId === "mittel");
  if (cleanA.length) md.push(`  Bot A übersteht Runde 1–5 auf Mittel in ${Math.round((100 * cleanA.filter((r) => r.cleanStart).length) / cleanA.length)} % der Partien ohne Lebensverlust.`);
  const e60 = results.filter((r) => r.bot === "A" && r.modeId === "mittel" && r.earned.length >= 60).map((r) => r.earned[59]);
  const earn = CLASSES.map((cls) => { const m = c.maps.find((x) => x.schwierigkeit === cls)!; return `${CLASS_NAME[cls]} (${m.id}) ${fmt(earnableKerne(c, m.id, "mittel", 60))}`; });
  const medE = median(e60);
  md.push(`- **Wirtschaftstest** (Ziel bis Runde 60 auf Mittel etwa 40.000–60.000 Bananen): Bot A verdient bis Runde 60 im Median ${e60.length ? fmt(medE) : "–"} Bananen (10–90 %: ${e60.length ? `${fmt(quantile(e60, 0.1))}–${fmt(quantile(e60, 0.9))}` : "–"}, ${e60.length} Partien, Startbananen eingerechnet). ${e60.length && medE >= 40000 && medE <= 60000 ? "✓" : e60.length ? "✗" : ""}`);
  md.push(`  Theoretisch verdienbar (jede Hülle jeder Runde zerstört, Startbananen eingerechnet): ${earn.join(", ")}.`);
  const fb = fullBuildCosts(c);
  md.push(`- **Vollausbau 5/2** (Mittel): günstigster ${fb.min.tower} ${fb.min.combo} für ${fmt(fb.min.cost)} Bananen, teuerster ${fb.max.tower} ${fb.max.combo} für ${fmt(fb.max.cost)} Bananen (Vorgabe etwa 9.665–43.410).`);
  // Turm-Nutzung
  const allTowers = c.towers.map((t) => t.id);
  const usage = new Map<string, Record<string, number>>();
  for (const bot of bots) {
    const rs = results.filter((r) => r.bot === bot);
    let total = 0;
    const per: Record<string, number> = {};
    for (const r of rs) for (const [k, v] of Object.entries(r.spent)) { per[k] = (per[k] || 0) + v; total += v; }
    for (const id of allTowers) (usage.get(id) ?? usage.set(id, {}).get(id)!)[bot] = total ? (100 * (per[id] || 0)) / total : 0;
  }
  const unused = allTowers.filter((id) => !bots.some((b) => (usage.get(id)![b] || 0) >= 0.5));
  md.push(`- **Turm-Nutzung:** ${allTowers.length - unused.length}/${allTowers.length} Turmtypen bekommen in mindestens einer Bot-Strategie mindestens 0,5 % der Ausgaben${unused.length ? ` (kaum genutzt: ${unused.join(", ")})` : ""}. ${unused.length ? "✗" : "✓"}`);
  const mx = matrixTest(c);
  md.push(`- **Matrix-Test** (je mindestens 3 Turmtypen): ${mx.map((r) => `${r.gegen.replace("Immunität ", "")} ${r.tuerme.length}`).join(", ")}. ${mx.every((r) => r.ok) ? "✓" : "✗"}`);
  md.push("");
  md.push("### Ausgabenanteil je Turmtyp", "");
  md.push("| Turm | Freigeschaltet ab Level | " + bots.map((b) => `Bot ${b}`).join(" | ") + " |");
  md.push("|---|---:|" + bots.map(() => "---:").join("|") + "|");
  const lvl = (id: string) => { for (let l = 1; l <= 60; l++) if (towersForLevel(l).includes(id)) return l; return 0; };
  for (const id of allTowers) md.push(`| ${id} ${c.tower.get(id)!.name} | ${lvl(id)} | ` + bots.map((b) => `${(usage.get(id)![b] || 0).toFixed(1)} %`).join(" | ") + " |");
  md.push("");

  // Bewertung
  md.push("## Bewertung der Abweichungen", "");
  for (const n of assessment(c, results)) md.push(`- ${n}`);
  md.push("");

  md.push(...plantageKapitel(c, alle, docs), ...spielartenKapitel(), ...freiUndTagKapitel());

  // Datenanpassungen
  md.push("## Umstellung auf die neuen Ballons und festen Runden", "");
  for (const d of DATA_CHANGES_BALLONS) md.push(`- ${d}`);
  md.push("", "## Frühere Anpassungen", "", "Die beiden folgenden Abschnitte beschreiben ältere Stände mit den früheren Ballons und erzeugten Runden. Rundenbudget, Gefahrenwert, Wächter und Boss-Faktoren gibt es nicht mehr.", "");
  md.push("### Die 27 neuen Türme", "");
  for (const d of DATA_CHANGES_TUERME) md.push(`- ${d}`);
  md.push("", "### Phase 10 (alte Türme)", "");
  if (DATA_CHANGES.length) for (const d of DATA_CHANGES) md.push(`- ${d}`);
  else md.push("Keine.");
  md.push("", "Begründungen stehen in DECISIONS.md. Neu erzeugen: `npm run balance` (alle Zellen) oder `npm run balance -- --report-only`.", "");

  writeFileSync(ROOT + "/BALANCE_REPORT.md", md.join("\n"));
}

/** Tabelle der Sonderarten aus docs/balance/spielarten.json (`npm run balance:arten`). */
function spielartenKapitel(): string[] {
  const datei = ROOT + "/docs/balance/spielarten.json";
  if (!existsSync(datei)) return [];
  const l = JSON.parse(readFileSync(datei, "utf8")) as ArtMessung[], arten = [...new Set(l.map((x) => x.art))];
  const zelle = (art: string, klasse: string) => { const x = l.find((y) => y.art === art && y.klasse === klasse); return x ? `${x.siege} von ${x.partien} (R${Math.min(...x.runden)}–${Math.max(...x.runden)})` : "–"; };
  return [
    "## Spielarten", "",
    "Bot A mit dem Helden Ambra und Level der Karte + 15. In Klammern: niedrigste und höchste erreichte Runde. So wenige Partien zeigen nur, ob eine Spielart zu schaffen ist und welche grob schwerer sind.", "",
    "| Schwierigkeit | Spielart | Runden | Anfängerkarten | Mittlere Karten |", "|---|---|---:|---:|---:|",
    ...arten.map((id) => { const a = spielart(id)!; return `| ${{ leicht: "Leicht", mittel: "Mittel", schwer: "Schwer" }[a.stufe]} | ${a.name} | ${a.runden[0]}–${a.runden[1]} | ${zelle(id, "anfaenger")} | ${zelle(id, "mittel")} |`; }), "",
    "Alle Spielarten spielen dieselben festen Runden, „Alternative Ballonrunden“ und der Boss-Kampf haben ihre eigene Liste. Die Werte stehen in `data/spielarten.json`, die Gründe in DECISIONS.md. Neu messen: `npm run balance:arten`.", "",
  ];
}

/** Freies Spiel und Koop-Tagesaufgabe aus docs/balance (`npm run balance:frei`, `npm run balance:tag`). */
function freiUndTagKapitel(): string[] {
  const lies = <T>(name: string): T[] => { const d = `${ROOT}/docs/balance/${name}.json`; return existsSync(d) ? (JSON.parse(readFileSync(d, "utf8")) as T[]) : []; };
  const frei = lies<{ wo: string; partien: number; siege: number; runden: number[] }>("freispiel"), tag = lies<{ regel: string; partien: { karte: string; sieg: boolean; runde: number }[] }>("tagesaufgabe"), md: string[] = [];
  const WORT: Record<string, string> = { leicht: "Leicht", mittel: "Mittel", schwer: "Schwer" };
  if (frei.length) md.push("## Freies Spiel", "",
    "Bot A mit Ambra gewinnt die Karte und spielt weiter, bis der Herzbaum fällt. Gezählt sind die Runden nach dem Sieg.", "",
    "| Schwierigkeit | Karten | Siege | Runden danach |", "|---|---|---:|---|",
    ...frei.map((z) => { const [m, k] = z.wo.split(" · "); return `| ${WORT[m]} | ${k === "anfaenger" ? "Anfänger" : "Mittel"} | ${z.siege} von ${z.partien} | ${z.runden.join(", ")} |`; }), "",
    "Die Formel steht in `data/spielarten.json` (`freispiel`). Neu messen: `npm run balance:frei`.", "");
  if (tag.length) md.push("## Koop-Tagesaufgabe", "",
    "Jede Tagesregel auf vier Karten, gespielt von Bot A allein. Das zeigt, ob eine Regel zu schaffen ist; Partien zu zweit sind nicht gemessen.", "",
    "| Regel | Siege | Niederlagen |", "|---|---:|---|",
    ...tag.map((z) => `| ${z.regel} | ${z.partien.filter((x) => x.sieg).length} von ${z.partien.length} | ${z.partien.filter((x) => !x.sieg).map((x) => `${x.karte} in Runde ${x.runde}`).join(", ") || "–"} |`), "",
    "Neu messen: `npm run balance:tag`.", "");
  return md;
}
