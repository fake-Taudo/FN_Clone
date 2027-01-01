// Datenvalidierung (19.1 Nr. 3): JSON-Schemas, eindeutige IDs, gültige Referenzen,
// kein Upgrade ohne Text/Icon/Sound, nur bekannte Spezialverhalten.
// Aufruf: npm run validate
import Ajv, { type ErrorObject } from "ajv";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { KNOWN_ABILITY_EFFECTS, KNOWN_BONUS, KNOWN_BUFF, KNOWN_FELD, KNOWN_FLAGS, KNOWN_SPEZIAL, KNOWN_STATUS } from "../packages/sim/src/towerStats";
import type { AttackDef, EffectDef } from "../packages/sim/src/types";
import { hatSymbol } from "../packages/client/src/kunst/symbole";
import { buildAbilities } from "./lib/abilities";
import { readAll, readJson, type RawData } from "./lib/dataFiles";
import { checkMusic } from "./lib/music";
import { checkTexts } from "./lib/texts";
import { upgradeTextMismatches } from "./upgrade-texts";
import { upgradeSound } from "../packages/client/src/audio/sfx";

export interface Report { errors: string[]; checked: string[] }

function fmt(file: string, errs: ErrorObject[] | null | undefined): string[] {
  return (errs || []).map((e) => `${file}: ${e.instancePath || "/"} ${e.message}${e.params && "additionalProperty" in e.params ? ` (${String(e.params.additionalProperty)})` : ""}`);
}

export function validateData(d: RawData = readAll()): Report {
  const errors: string[] = [];
  const checked: string[] = [];
  const ajv = new Ajv({ allErrors: true, strict: true, strictRequired: false, allowUnionTypes: true });
  const schema = (name: string) => ajv.compile(readJson(join("schemas", name)));

  const files: [string, unknown, string][] = [
    ["towers.json", d.towers, "towers.schema.json"],
    ["heroes.json", d.heroes, "heroes.schema.json"],
    ["enemies.json", d.enemies, "enemies.schema.json"],
    ["runden.json", d.runden, "runden.schema.json"],
    ["modes.json", d.modes, "modes.schema.json"],
    ["spielarten.json", d.spielarten, "spielarten.schema.json"],
    ["balance.json", d.balance, "balance.schema.json"],
    ["bananen.json", d.bananen, "bananen.schema.json"],
    ["texts.de.json", d.texts, "texts.schema.json"],
    ["progression.json", d.progression, "progression.schema.json"],
    ["blocklist.json", d.blocklist, "blocklist.schema.json"],
    ["music.json", d.music, "music.schema.json"],
    ["wissen.json", d.wissen, "wissen.schema.json"],
    ["kraefte.json", d.kraefte, "kraefte.schema.json"],
    ["belohnungen.json", d.belohnungen, "belohnungen.schema.json"],
  ];
  // abilities.json: gültig und auf dem Stand von towers.json (npm run abilities)
  if (d.abilities === undefined) errors.push("abilities.json fehlt (npm run abilities)");
  else {
    const v = schema("abilities.schema.json");
    if (!v(d.abilities)) errors.push(...fmt("abilities.json", v.errors));
    else if (JSON.stringify(d.abilities) !== JSON.stringify(buildAbilities(d.towers))) errors.push("abilities.json passt nicht zu towers.json (npm run abilities)");
    checked.push("abilities.json");
  }
  const mapSchema = schema("map.schema.json");
  for (const [file, data, sch] of files) {
    const v = schema(sch);
    if (!v(data)) errors.push(...fmt(file, v.errors));
    checked.push(file);
  }
  for (const m of d.maps) {
    const file = `maps/${m.id}.json`;
    if (!mapSchema(m)) errors.push(...fmt(file, mapSchema.errors));
    checked.push(file);
  }
  if (errors.length) return { errors, checked };

  /** Prüft, ob die Simulation ein Upgrade-Element kennt. */
  function checkEffect(where: string, e: EffectDef): void {
    if (e.modus === "spezial" && !KNOWN_SPEZIAL.includes(e.spezial!)) errors.push(`${where}: unbekanntes Spezialverhalten „${e.spezial}“`);
    if (e.modus === "flag" && !KNOWN_FLAGS.includes(e.flag!)) errors.push(`${where}: unbekanntes Flag „${e.flag}“`);
    if (e.modus === "status" && !KNOWN_STATUS.includes(e.status!)) errors.push(`${where}: unbekannter Status „${e.status}“`);
    if (e.modus === "buff") for (const k of Object.keys(e.param || {})) if (!KNOWN_BUFF.includes(k)) errors.push(`${where}: unbekannter Buff „${k}“`);
    if (e.modus === "feld") for (const k of Object.keys(e.param || {})) if (!KNOWN_FELD.includes(k) && k !== "radius") errors.push(`${where}: unbekanntes Feld „${k}“`);
    if (e.modus === "bonus" && !KNOWN_BONUS.includes(String(e.param?.ziel))) errors.push(`${where}: unbekanntes Bonus-Ziel „${e.param?.ziel}“`);
  }

  /** Kennt die Simulation Wirkung, Status und Buffs dieser Fähigkeit? */
  function checkAbility(besitzer: string, a: { id: string; icon?: string; wirkung: Record<string, unknown> & { typ: string } }, w = a.wirkung): void {
    if (!a.icon || !hatSymbol(a.icon)) errors.push(`${a.id}: unbekanntes Icon „${a.icon}“ (kein Symbol)`);
    if (!KNOWN_ABILITY_EFFECTS.includes(w.typ)) errors.push(`${a.id}: unbekannte Fähigkeits-Wirkung „${w.typ}“`);
    if (w.typ === "statsWaehrend") for (const e of (w.effekte as EffectDef[]) || []) checkEffect(a.id, e);
    if (w.status) for (const k of Object.keys(w.status as object)) if (!KNOWN_STATUS.includes(k as never)) errors.push(`${a.id}: unbekannter Status „${k}“`);
    if (w.buff) for (const k of Object.keys(w.buff as object)) if (!KNOWN_BUFF.includes(k)) errors.push(`${a.id}: unbekannter Buff „${k}“`);
    if (w.feld) for (const k of Object.keys(w.feld as object)) if (!KNOWN_FELD.includes(k) && k !== "radius") errors.push(`${a.id}: unbekanntes Feld „${k}“`);
    if (!a.id.startsWith(besitzer + "_")) errors.push(`${a.id}: Fähigkeits-ID muss mit ${besitzer}_ beginnen`);
  }
  function checkAttack(id: string, a: AttackDef): void {
    for (const k of Object.keys(a.status || {})) if (!KNOWN_STATUS.includes(k as never)) errors.push(`${id}: unbekannter Status „${k}“`);
    for (const k of Object.keys(a.zoneStatus || {})) if (!KNOWN_STATUS.includes(k as never)) errors.push(`${id}: unbekannter Zonen-Status „${k}“`);
    for (const k of Object.keys(a.buff || {})) if (!KNOWN_BUFF.includes(k)) errors.push(`${id}: unbekannter Buff „${k}“`);
    for (const k of Object.keys(a.feld || {})) if (!KNOWN_FELD.includes(k)) errors.push(`${id}: unbekanntes Feld „${k}“`);
    for (const f of a.flags || []) if (!KNOWN_FLAGS.includes(f)) errors.push(`${id}: unbekanntes Flag „${f}“`);
    for (const k of Object.keys(a.spezial || {})) if (!KNOWN_SPEZIAL.includes(k)) errors.push(`${id}: unbekanntes Spezialverhalten „${k}“`);
  }

  // ---------- Eindeutige IDs ----------
  const seen = new Map<string, string>();
  const unique = (id: string, where: string) => {
    if (seen.has(id)) errors.push(`Doppelte ID ${id} (${where} und ${seen.get(id)})`);
    else seen.set(id, where);
  };
  for (const t of d.towers.tuerme) {
    unique(t.id, "Turm");
    for (const f of t.faehigkeiten) unique(f.id, `Fähigkeit von ${t.id}`);
    for (const p of ["A", "B", "C"] as const) t.pfade[p].forEach((u, i) => {
      unique(u.id, `Upgrade von ${t.id}`);
      const want = `${t.id}${p}${i + 1}`;
      if (u.id !== want) errors.push(`${t.id}: Upgrade ${u.id} steht an Stelle ${want}`);
      if (!u.text.trim() || !u.icon.trim() || !u.sound.trim()) errors.push(`${u.id}: Text, Icon oder Sound fehlt`);
      else if (!upgradeSound(u.sound)) errors.push(`${u.id}: Sound „${u.sound}“ ist kein bekannter Upgrade-Klang`);
      if (!hatSymbol(u.icon)) errors.push(`${u.id}: unbekanntes Icon „${u.icon}“ (kein Symbol)`);
      if (u.optik && !hatSymbol(u.optik)) errors.push(`${u.id}: unbekannte Optik „${u.optik}“ (kein Symbol)`);
      for (const e of u.effekte) checkEffect(u.id, e);
    });
    for (const f of t.faehigkeiten) checkAbility(t.id, f);
    checkAttack(t.id, t.angriff);
  }
  // Spielarten: Die Kette bleibt in ihrer Schwierigkeit, gesperrte Türme gibt es wirklich
  for (const a of d.spielarten.arten) {
    unique("art:" + a.id, "Spielart");
    const vor = a.braucht ? d.spielarten.arten.find((x) => x.id === a.braucht) : null;
    if (a.braucht && vor?.stufe !== a.stufe) errors.push(`Spielart ${a.id}: „${a.braucht}“ gibt es in „${a.stufe}“ nicht`);
    if (a.runden[0] >= a.runden[1]) errors.push(`Spielart ${a.id}: Runden ${a.runden.join(" bis ")}`);
    const m = d.modes.modi.find((x) => x.id === a.id);
    if (m && ((m.startRunde ?? 1) !== a.runden[0] || m.runden !== a.runden[1])) errors.push(`Spielart ${a.id}: Runden passen nicht zu modes.json`);
    for (const t of a.regeln?.gesperrt ?? []) if (!d.towers.tuerme.some((x) => x.id === t)) errors.push(`Spielart ${a.id}: Turm ${t} unbekannt`);
  }
  for (const id of d.spielarten.tagesaufgabe.karten) if (!d.maps.some((x) => x.id === id)) errors.push(`Tagesaufgabe: Karte ${id} unbekannt`);
  for (const r of d.spielarten.tagesaufgabe.regeln) if (r.runden[0] >= r.runden[1]) errors.push(`Tagesaufgabe „${r.name}“: Runden ${r.runden.join(" bis ")}`);
  // Helden: Stufen 2 bis 10, zwei Fähigkeiten, die zweite kommt später
  for (const x of d.heroes.helden) {
    unique(x.id, "Held");
    checkAttack(x.id, x.angriff);
    for (const st of x.stufen) {
      if (!hatSymbol(st.icon)) errors.push(`${x.id}: unbekanntes Icon „${st.icon}“ (kein Symbol)`);
      for (const e of st.effekte) checkEffect(`${x.id} „${st.name}“`, e);
    }
    for (const f of x.faehigkeiten) {
      unique(f.id, `Fähigkeit von ${x.id}`);
      checkAbility(x.id, f);
      if (f.verstaerkt) checkAbility(x.id, f, { ...f.wirkung, ...f.verstaerkt.wirkung });
    }
    if (x.faehigkeiten[0].ab >= x.faehigkeiten[1].ab) errors.push(`${x.id}: die zweite Fähigkeit muss nach der ersten kommen`);
    // Nur die erste Fähigkeit eines Helden kann über Zeit wirken (abilityT)
    if (["statsWaehrend", "auraWaehrend", "kreisel"].includes(x.faehigkeiten[1].wirkung.typ)) errors.push(`${x.id}: die zweite Fähigkeit muss sofort wirken`);
  }
  const nums = d.towers.tuerme.map((t) => t.id);
  if (nums.join() !== [...nums].sort().join()) errors.push("Türme sind nicht nach ID sortiert");

  const byId = new Map(d.enemies.ballons.map((r) => [r.id, r]));
  for (const r of d.enemies.ballons) unique(r.id, "Ballon");
  for (const b of d.enemies.bosse) unique(b.id, "Boss");
  for (const m of d.enemies.zusaetze) unique(m.id, "Zusatz");
  for (const m of d.maps) unique(m.id, "Karte");
  for (const m of d.modes.modi) unique("modus:" + m.id, "Modus");

  // ---------- Ballons: Kinder gibt es wirklich, Ketten enden, Fortified nur mit eigener Hülle ----------
  const depth = (id: string, path: string[]): void => {
    if (path.includes(id)) { errors.push(`Zyklus in Kinder-Kette: ${[...path, id].join(" → ")}`); return; }
    for (const k of byId.get(id)?.kinder ?? []) depth(k.id, [...path, id]);
  };
  for (const r of d.enemies.ballons) {
    for (const k of r.kinder) if (!byId.has(k.id)) errors.push(`${r.id}: Kind ${k.id} gibt es nicht`);
    if (r.varianten.includes("fortified") !== (r.fortHp !== undefined)) { if (r.klasse !== "sonder") errors.push(`${r.id}: Fortified und fortHp passen nicht zusammen`); }
    if ((r.klasse === "luftschiff") !== (r.nummer !== undefined)) errors.push(`${r.id}: nur Luftschiffe haben eine Nummer`);
    depth(r.id, []);
  }
  for (const b of d.enemies.bosse) {
    for (const [k, l] of Object.entries({ huelle: b.huelle, huelleElite: b.huelleElite })) for (let i = 1; i < l.length; i++) if (l[i] <= l[i - 1]) errors.push(`${b.id}: ${k} muss mit jeder Stufe wachsen`);
    if (b.huelle.some((x, i) => b.huelleElite[i] <= x)) errors.push(`${b.id}: Elite muss mehr aushalten als normal`);
  }
  // ---------- Feste Runden: nur bekannte Ballons, Zusätze nur, wo es sie gibt; erste Runde wie in der Ballonkunde ----------
  const MOD: Record<string, "camo" | "regrow" | "fortified"> = { c: "camo", r: "regrow", f: "fortified" };
  for (const [satz, feld] of [["normal", "abRunde"], ["alternativ", "abRundeAlt"]] as const) {
    const zuerst = new Map<string, number>();
    d.runden[satz].forEach((gruppen, i) => gruppen.forEach(([id, n, von, bis, mods]) => {
      const wo = `runden.json ${satz} ${i + 1}: ${id}`, b = byId.get(String(id));
      if (!b || b.klasse === "sonder") { errors.push(`${wo}: kein Ballon für Runden`); return; }
      if (!(Number(n) >= 1) || Number(bis) < Number(von)) errors.push(`${wo}: Anzahl oder Zeiten stimmen nicht`);
      for (const m of String(mods ?? "")) if (!b.varianten.includes(MOD[m]) && !(m === "c" && b.immerCamo)) errors.push(`${wo}: Zusatz „${m}“ gibt es nicht`);
      if (!zuerst.has(b.id)) zuerst.set(b.id, i + 1);
    }));
    for (const b of d.enemies.ballons) if (b.klasse !== "sonder" && (zuerst.get(b.id) ?? null) !== b[feld]) errors.push(`${b.id}: ${feld} ist ${b[feld]}, kommt aber zuerst in Runde ${zuerst.get(b.id)}`);
  }
  // Karten: Weg-Referenzen
  for (const m of d.maps) {
    const ids = new Set(m.wege.map((w) => w.id));
    for (const w of m.wege) {
      if (w.muendetIn && !ids.has(w.muendetIn.weg)) errors.push(`${m.id}/${w.id}: mündet in unbekannten Weg ${w.muendetIn.weg}`);
      for (const s of w.weichen || []) for (const z of s.ziele) if (!ids.has(z)) errors.push(`${m.id}/${w.id}: Weiche zeigt auf unbekannten Weg ${z}`);
    }
    const hs = new Set<string>();
    for (const o of m.hindernisse) { if (hs.has(o.id)) errors.push(`${m.id}: Hindernis-ID ${o.id} doppelt`); hs.add(o.id); }
  }
  // Fortschritt: jeder Turm genau einmal (Start, Wahl oder Geschenkbox), je Wahl-Level genau ein Turm der Gruppe, alle Level im Rahmen
  const pr = d.progression, frei = pr.tuerme;
  const plan = [...frei.start, ...frei.wahlen.flatMap((w) => w.tuerme), ...Object.keys(frei.box.ballons)];
  for (const t of d.towers.tuerme) { const n = plan.filter((id) => id === t.id).length; if (n !== 1) errors.push(`progression.json: Turm ${t.id} kommt ${n}-mal in der Freischaltung vor, erwartet: einmal`); }
  for (const id of plan) if (!d.towers.tuerme.some((t) => t.id === id)) errors.push(`progression.json: Turm ${id} gibt es nicht`);
  const wahlLevel = frei.wahlen.flatMap((w) => w.level);
  if (wahlLevel.some((l, i) => i > 0 && l <= wahlLevel[i - 1])) errors.push("progression.json: Die Wahl-Level müssen aufsteigen, jedes kommt nur einmal vor");
  for (const w of frei.wahlen) {
    if (w.level.length !== w.tuerme.length) errors.push(`progression.json: ${w.gruppe} hat ${w.level.length} Wahlen für ${w.tuerme.length} Türme`);
    for (const id of w.tuerme) if (d.towers.tuerme.find((t) => t.id === id)?.kategorie !== w.gruppe) errors.push(`progression.json: ${id} gehört nicht zu ${w.gruppe}`);
  }
  if (Math.max(...wahlLevel, frei.box.abLevel) > pr.maxLevel) errors.push(`progression.json: Freischaltung über dem höchsten Level ${pr.maxLevel}`);
  if (!frei.start.includes("T01")) errors.push("progression.json: T01 muss von Anfang an dabei sein");
  for (const h of d.heroes.helden) if (!(h.id in pr.heldenPreis)) errors.push(`progression.json: Held ${h.id} hat keinen Preis`);
  for (const id of Object.keys(pr.heldenPreis)) if (!d.heroes.helden.some((h) => h.id === id)) errors.push(`progression.json: Held ${id} gibt es nicht`);
  if (pr.heldenPreis.H01 !== 0) errors.push("progression.json: Held H01 muss von Anfang an dabei sein");
  for (const m of d.maps) if (m.level > pr.maxLevel) errors.push(`${m.id}: Level ${m.level} liegt über dem höchsten Level ${pr.maxLevel}`);
  if (!d.maps.some((m) => m.level === 1)) errors.push("Mindestens eine Karte muss ab Level 1 spielbar sein");
  // Kräfte: Icons gibt es, Ziel passt zur Art
  const kraefte = new Set(d.kraefte.kraefte.map((k) => k.id));
  for (const k of d.kraefte.kraefte) {
    unique("kraft:" + k.id, "Kraft");
    if (!hatSymbol(k.icon)) errors.push(`Kraft ${k.id}: unbekanntes Icon „${k.icon}“ (kein Symbol)`);
    if ((k.art === "sofort") !== (k.ziel === "keins") || (k.art === "weg") !== (k.ziel === "weg")) errors.push(`Kraft ${k.id}: Art „${k.art}“ und Ziel „${k.ziel}“ passen nicht zusammen`);
  }
  // Affenwissen: Voraussetzungen im selben Zweig und nicht weiter unten, alles Genannte gibt es wirklich
  const allefaehig = new Set([...d.towers.tuerme, ...d.heroes.helden].flatMap((t) => t.faehigkeiten.map((f) => f.id))), alleTuerme = new Set([...d.towers.tuerme, ...d.heroes.helden].map((t) => t.id));
  for (const a of d.wissen.aktionen) { unique("aktion:" + a.id, "gemeinsame Fähigkeit"); if (!alleTuerme.has(a.turm)) errors.push(`Aktion ${a.id}: Turm ${a.turm} unbekannt`); if (!hatSymbol(a.icon)) errors.push(`Aktion ${a.id}: unbekanntes Icon „${a.icon}“`); }
  for (const e of d.wissen.erfolge) unique("erfolg:" + e.id, "Erfolg");
  // Belohnungen: Jede Kraft kommt vor, keine Kennung doppelt, die Post steht nach Datum, und alle Pokale zusammen reichen für alle Bilder
  const B = d.belohnungen, bilder = [...B.avatare, ...B.banner];
  if (B.kraefte.length !== kraefte.size || B.kraefte.some((k) => !kraefte.has(k))) errors.push("belohnungen.json: „kraefte“ muss jede Kraft genau einmal nennen");
  for (const x of [...bilder, ...B.post]) unique("belohnung:" + x.id, "Kennung");
  B.post.forEach((p, i) => { if (i && p.datum > B.post[i - 1].datum) errors.push(`belohnungen.json: Post ${p.id} ist neuer als die Nachricht darüber`); });
  if (bilder.reduce((n, b) => n + b.preis, 0) > d.wissen.erfolge.reduce((n, e) => n + e.pokale, 0)) errors.push("belohnungen.json: Es gibt nicht genug Pokale für alle Bilder und Banner");
  for (const l of [B.avatare, B.banner]) if (l[0].preis) errors.push(`belohnungen.json: ${l[0].id} muss frei sein`);
  for (const z of d.wissen.zweige) {
    const hier = new Map(z.wissen.map((w) => [w.id, w])), plaetze = new Set<string>();
    for (const w of z.wissen) {
      unique("wissen:" + w.id, "Wissen");
      if (!hatSymbol(w.icon)) errors.push(`${w.id}: unbekanntes Icon „${w.icon}“ (kein Symbol)`);
      if (w.zeile > z.zeilen.length || w.spalte > z.spalten + 0.5) errors.push(`${w.id}: Platz ${w.zeile}/${w.spalte} liegt außerhalb des Zweigs`);
      if (plaetze.has(w.zeile + "/" + w.spalte)) errors.push(`${w.id}: Platz ${w.zeile}/${w.spalte} ist doppelt belegt`);
      plaetze.add(w.zeile + "/" + w.spalte);
      for (const v of w.vor ?? []) if (!hier.has(v) || hier.get(v)!.zeile > w.zeile || v === w.id) errors.push(`${w.id}: Voraussetzung ${v} passt nicht`);
      for (const x of w.wirkt) {
        for (const t of [...(x.turm ?? []), ...(x.gratis ? [x.gratis] : []), ...(x.frei ? [x.frei] : [])]) if (!alleTuerme.has(t)) errors.push(`${w.id}: Turm ${t} unbekannt`);
        if (Array.isArray(x.faehigkeit)) for (const f of x.faehigkeit) if (!allefaehig.has(f)) errors.push(`${w.id}: Fähigkeit ${f} unbekannt`);
        if (x.kraft && x.kraft !== "alle" && !kraefte.has(x.kraft)) errors.push(`${w.id}: Kraft ${x.kraft} unbekannt`);
        if (x.aktion && !d.wissen.aktionen.some((a) => a.id === x.aktion)) errors.push(`${w.id}: Aktion ${x.aktion} unbekannt`);
        for (const e of [...(x.effekte ?? []), ...(x.dazu ?? [])]) checkEffect(w.id, e);
      }
    }
  }
  // Musik (14.4): ein Stück je Karte plus Menü, passend zur Karte, nur bekannte Instrumente
  errors.push(...checkMusic(d.music as never, d.maps));
  // Texte (17.2/17.3): Abdeckung und Mindestmengen; Upgrade-Texte mit Zahlenänderung in Klammern
  errors.push(...checkTexts(d));
  for (const m of upgradeTextMismatches(d.towers)) errors.push(`${m.id}: Upgrade-Text ohne passende Zahlenänderung (npm run upgrade-texte -- --write)`);
  return { errors, checked };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const r = validateData();
  if (r.errors.length) {
    console.error(`Datenvalidierung: ${r.errors.length} Fehler`);
    for (const e of r.errors) console.error("  ✗ " + e);
    process.exit(1);
  }
  console.log(`Datenvalidierung: alles gültig (${r.checked.length} Dateien: ${r.checked.join(", ")})`);
}
