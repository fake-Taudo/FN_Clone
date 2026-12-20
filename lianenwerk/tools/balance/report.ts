// Schreibt BALANCE_REPORT.md und die Verlaufskurven (docs/balance/*.svg) aus den Simulator-Ergebnissen (8.6).
import { mkdirSync, writeFileSync } from "node:fs";
import type { Content } from "../../packages/sim/src/content";
import { BOT_NAMES, type BotKind } from "./bots";
import { entryTest, earnableKerne, fullBuildCosts, matrixTest } from "./checks";
import { towersForLevel, type MatchResult } from "./match";
import { ROOT } from "./powerTable";
import { currentOverride } from "./content";

export const CLASSES = ["anfaenger", "mittel", "fortgeschritten", "experte"] as const;
export const MODES = ["leicht", "mittel", "schwer"] as const;
const CLASS_NAME: Record<string, string> = { anfaenger: "Anfänger", mittel: "Mittel", fortgeschritten: "Fortgeschritten", experte: "Experte" };
const MODE_NAME: Record<string, string> = { leicht: "Leicht", mittel: "Mittel", schwer: "Schwer" };

/** Zielwerte Bot A aus 8.6 (Siegquote in Prozent). */
export const TARGETS: Record<string, Record<string, number>> = {
  leicht: { anfaenger: 90, mittel: 85, fortgeschritten: 75, experte: 55 },
  mittel: { anfaenger: 75, mittel: 65, fortgeschritten: 50, experte: 30 },
  schwer: { anfaenger: 45, mittel: 35, fortgeschritten: 25, experte: 10 },
};
/** Ab dieser Abweichung (Prozentpunkte) werden Daten angepasst. */
export const TOLERANCE = 15;

/** Datenanpassungen aus Phase 10 (für den Bericht; Begründungen in DECISIONS.md). */
export const DATA_CHANGES: string[] = [];

const fmt = (n: number) => Math.round(n).toLocaleString("de-DE");

function cellOf(c: Content, r: MatchResult): string { return c.map.get(r.mapId)!.schwierigkeit; }

export function winRate(rs: MatchResult[]): number { return rs.length ? (100 * rs.filter((r) => r.win).length) / rs.length : NaN; }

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

/** Unverbrauchte Kerne am Ende jeder Runde, gemittelt über die Partien, die diese Runde erreicht haben (mind. 3). */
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

export function writeReport(c: Content, results: MatchResult[]): void {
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
  md.push("Der Simulator (`tools/balance`) spielt komplette Partien headless mit der echten Spiel-Simulation (60 Ticks/s, gleiche Wellen, gleiche Regeln).");
  md.push("");
  md.push("- **Bot A „Allrounder“** bewertet jeden Kauf nach Nutzen pro Kern. Grundlage ist eine Messtabelle mit dem Schaden je Turm und Ausbaustand in zwei Szenarien: dichter Strom und einzelnes zähes Ziel. Jeder Turm bekommt beim Bau einen Ausbauplan (ein Pfad bis 5, einer bis 2). Den Standort wählt der Bot nach Wegabdeckung. Er reagiert auf Tarnung, Flieger und Immunitäten der nächsten Runden. Vor Wächtern und Bossen schätzt er seine Bereitschaft Phase für Phase und stärkt gezielt den Einzelschaden. Fähigkeiten setzt er bei großen Pulks und Bossen ein.");
  md.push("- **Bot B „Spezialist“** spielt genauso, nutzt pro Partie aber nur 3–4 Turmtypen (mindestens einer gegen Flieger) und holt sich Radar oder ein Erkennungs-Upgrade erst, wenn Tarnung droht.");
  md.push("- **Bot C „Schwach“** baut nur zwischen den Runden. Er setzt zufällige Türme auf mittelmäßige Plätze und kauft Upgrades ohne Plan bis höchstens Stufe 3. Fähigkeiten nutzt er nicht, und er hält immer Kerne zurück.");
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

  // Verlauf
  md.push("## Verlauf (Bot A)", "");
  md.push("Leben: Mittel über alle Partien, eine verlorene Partie zählt ab der Niederlage mit 0. Kerne: unverbrauchte Kerne am Rundenende, gemittelt über die Partien, die die Runde noch spielen.", "");
  for (const mode of MODES) {
    const md0 = c.mode.get(mode)!;
    const rsAll = results.filter((r) => r.bot === "A" && r.modeId === mode);
    if (!rsAll.length) continue;
    const lives: Series[] = CLASSES.map((cls, i) => ({ name: CLASS_NAME[cls], color: SERIES[i], values: livesCurve(by("A", mode, cls), md0.runden) })).filter((s) => s.values.length);
    const kerne: Series[] = CLASSES.map((cls, i) => ({ name: CLASS_NAME[cls], color: SERIES[i], values: kerneCurve(by("A", mode, cls), md0.runden) })).filter((s) => s.values.some((v) => v !== null));
    writeFileSync(`${docs}/leben-${mode}.svg`, lineChart(`Verbleibende Leben je Runde – ${MODE_NAME[mode]}`, `Bot A, Mittel aus ${rsAll.length} Partien, Start ${md0.leben} Leben`, "Runde", lives, md0.runden, md0.leben));
    writeFileSync(`${docs}/kerne-${mode}.svg`, lineChart(`Kerne im Besitz je Runde – ${MODE_NAME[mode]}`, "Bot A, unverbrauchte Kerne am Rundenende", "Runde", kerne, md0.runden));
    md.push(`### ${MODE_NAME[mode]}`, "");
    md.push(`![Verbleibende Leben je Runde, ${MODE_NAME[mode]}](docs/balance/leben-${mode}.svg)`, "");
    md.push(`![Kerne im Besitz je Runde, ${MODE_NAME[mode]}](docs/balance/kerne-${mode}.svg)`, "");
    // Tabellenansicht
    const step = 10;
    const cols: number[] = [];
    for (let r = step; r <= md0.runden; r += step) cols.push(r);
    md.push("| Kartenklasse | " + cols.map((r) => `R${r} Leben / Kerne`).join(" | ") + " |");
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
  md.push("Durchschnittlicher Lebensverlust je Partie in Wächter- und Bossrunden und in allen übrigen Runden zusammen.", "");
  for (const mode of MODES) {
    const md0 = c.mode.get(mode)!;
    const rs = results.filter((r) => r.bot === "A" && r.modeId === mode);
    if (!rs.length) continue;
    const special = [...md0.waechter.map((r) => ({ r, k: "Wächter" })), ...md0.bosse.map((r) => ({ r, k: "Boss" }))].sort((a, b) => a.r - b.r);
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
  md.push(`- **Einstiegstest** (650 Kerne, Mittel, zwei Schleuder-Späher für je ${fmt(c.tower.get("T01")!.kosten)} plus erstes Upgrade, danach kein Kauf): ${entryOk}/${entry.length} Läufe auf den Anfängerkarten überstehen Runde 1–5 ohne Lebensverlust (${fmt(entry[0].spent)} von ${fmt(entry[0].startKerne)} Kernen ausgegeben). ${entryOk === entry.length ? "✓" : "✗"}`);
  const cleanA = results.filter((r) => r.bot === "A" && r.modeId === "mittel");
  if (cleanA.length) md.push(`  Bot A übersteht Runde 1–5 auf Mittel in ${Math.round((100 * cleanA.filter((r) => r.cleanStart).length) / cleanA.length)} % der Partien ohne Lebensverlust.`);
  const e60 = results.filter((r) => r.bot === "A" && r.modeId === "mittel" && r.earned.length >= 60).map((r) => r.earned[59]);
  const earn = CLASSES.map((cls) => { const m = c.maps.find((x) => x.schwierigkeit === cls)!; return `${CLASS_NAME[cls]} (${m.id}) ${fmt(earnableKerne(c, m.id, "mittel", 60))}`; });
  const medE = median(e60);
  md.push(`- **Wirtschaftstest** (Ziel bis Runde 60 auf Mittel etwa 40.000–60.000 Kerne): Bot A verdient bis Runde 60 im Median ${e60.length ? fmt(medE) : "–"} Kerne (10–90 %: ${e60.length ? `${fmt(quantile(e60, 0.1))}–${fmt(quantile(e60, 0.9))}` : "–"}, ${e60.length} Partien, Startkerne eingerechnet). ${e60.length && medE >= 40000 && medE <= 60000 ? "✓" : e60.length ? "✗" : ""}`);
  md.push(`  Theoretisch verdienbar (jede Hülle jeder Runde zerstört, Startkerne eingerechnet): ${earn.join(", ")}.`);
  const fb = fullBuildCosts(c);
  md.push(`- **Vollausbau 5/2** (Mittel): günstigster ${fb.min.tower} ${fb.min.combo} für ${fmt(fb.min.cost)} Kerne, teuerster ${fb.max.tower} ${fb.max.combo} für ${fmt(fb.max.cost)} Kerne (Vorgabe etwa 9.665–43.410).`);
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

  // Datenanpassungen
  md.push("## Datenanpassungen in Phase 10", "");
  if (DATA_CHANGES.length) for (const d of DATA_CHANGES) md.push(`- ${d}`);
  else md.push("Keine.");
  md.push("", "Begründungen stehen in DECISIONS.md. Neu erzeugen: `npm run balance` (alle Zellen) oder `npm run balance -- --report-only`.", "");

  writeFileSync(ROOT + "/BALANCE_REPORT.md", md.join("\n"));
}
