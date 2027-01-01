// Prüfung von data/texts.de.json über das Schema hinaus (17.2/17.3):
// Mindestmengen und Abdeckung – jede Schadensart, Kartenregel, Abschnittsart, Platte, jeder Boss und Wächter,
// jeder Platzierungsgrund und Zielmodus hat seinen Text; jede Hinweis-Karte nutzt ein vorhandenes Icon.
import { hasIcon } from "../../packages/client/src/ui/icons";
import { TARGET_NAME } from "../../packages/sim/src/entities";
import { KNOWN_MAP_EFFECTS, PLACE_REASONS } from "../../packages/sim/src/map";
import { KNOWN_BONUS, KNOWN_BUFF, KNOWN_FELD, KNOWN_FLAGS, KNOWN_SPEZIAL, KNOWN_STATUS, NUMERIC, TYPE_KEYS } from "../../packages/sim/src/towerStats";
import { DAMAGE_TYPES, type EffectDef, type MapDef } from "../../packages/sim/src/types";
import type { TextsFile } from "../../packages/sim/src/texts";
import type { RawData } from "./dataFiles";

/** Abschnittsarten mit eigener Wirkung auf die Bewegung (bekommen eine Hinweis-Karte). */
export const HINT_SECTIONS = ["laufband", "eis", "treibsand", "stroemung", "seilbahn", "tunnel"];
/** Mindestzahl der Ranka-Sprüche (17.3 verlangt 80; seit den eigenen Sieg-Sprüchen je Modus, Teil 4, 7.9, sind es mehr). */
export const MIN_SPRUECHE = 110;

/** Alle Ranka-Sprüche (situativ, Spezialrunden, Boss-/Wächter-Ansagen). */
export function allSprueche(t: TextsFile): string[] {
  const r = t.ranka;
  return [
    ...Object.values(r.sprueche).flat(),
    ...Object.values(r.bossRunde),
    ...Object.values(r.bossAuftritt),
    ...Object.values(r.luftschiffAuftritt),
  ];
}

export function checkTexts(d: RawData): string[] {
  const t = d.texts as TextsFile;
  const errors: string[] = [];
  const F = "texts.de.json";
  const need = (ok: boolean, msg: string) => { if (!ok) errors.push(`${F}: ${msg}`); };
  const hints = t.hinweise as Record<string, { titel: string; text: string; icon: string; art?: string }>;

  const n = allSprueche(t).length;
  need(n >= MIN_SPRUECHE, `nur ${n} Ranka-Sprüche, mindestens ${MIN_SPRUECHE}`);
  need(new Set(allSprueche(t)).size === n, "Ranka-Sprüche doppelt");

  for (const k of ["camo", "regrow", "fortified", "luftschiff", "boss", "gold", "nagelhaufen"]) need(k in hints, `Hinweis ${k} fehlt`);
  for (const b of d.enemies.ballons) if (b.klasse === "ballon" && b.immun.length) need(b.id in hints, `Hinweis für ${b.id} fehlt (Schadensart prallt ab)`);
  for (const e of KNOWN_MAP_EFFECTS) need(`karte_${e}` in hints, `Hinweis karte_${e} fehlt`);
  for (const p of ["", "_wischen", "_ueberreif", "_faul", "_bank", "_tempo"]) need(`plantage${p}` in hints, `Hinweis plantage${p} fehlt`);
  const maps = d.maps as MapDef[];
  const sections = new Set(maps.flatMap((m) => m.wege.flatMap((w) => (w.abschnitte || []).map((s) => s.art))));
  for (const s of HINT_SECTIONS) if (sections.has(s as never)) need(`karte_${s}` in hints, `Hinweis karte_${s} fehlt (Abschnitt kommt vor)`);
  for (const p of new Set(maps.flatMap((m) => (m.sonderplatten || []).map((s) => s.art)))) need(`karte_${p}` in hints, `Hinweis karte_${p} fehlt (Platte kommt vor)`);
  if (maps.some((m) => m.wege.some((w) => w.muendetIn?.portal))) need("karte_portal" in hints, "Hinweis karte_portal fehlt");
  if (maps.some((m) => m.wege.some((w) => (w.weichen || []).length))) need("karte_weiche" in hints, "Hinweis karte_weiche fehlt");
  for (const [k, h] of Object.entries(hints)) {
    need(hasIcon(h.icon), `Hinweis ${k}: unbekanntes Icon „${h.icon}“`);
    if (h.art) need((DAMAGE_TYPES as readonly string[]).includes(h.art), `Hinweis ${k}: unbekannte Schadensart „${h.art}“`);
  }

  for (const b of d.enemies.bosse) need(b.id in t.ranka.bossAuftritt, `Boss-Auftritt für ${b.id} fehlt`);
  for (const b of d.enemies.ballons) if (b.klasse === "luftschiff") need(b.id in t.ranka.luftschiffAuftritt, `Luftschiff-Auftritt für ${b.id} fehlt`);
  for (const r of PLACE_REASONS) {
    need(r in t.platzieren.kurz, `platzieren.kurz.${r} fehlt`);
    need(r in t.platzieren.lang, `platzieren.lang.${r} fehlt`);
  }
  for (const m of Object.keys(TARGET_NAME)) need(`ziel_${m}` in t.tooltips, `Tooltip ziel_${m} fehlt`);

  // Werte-Beschriftungen: alles, was die Upgrade-Klammern und die Vorschau anzeigen können
  const W = t.werte as unknown as Record<string, Record<string, string>>;
  for (const k of [...NUMERIC, ...TYPE_KEYS]) need(k in W.stat, `werte.stat.${k} fehlt`);
  const groups: [string, readonly string[]][] = [["status", KNOWN_STATUS], ["spezial", KNOWN_SPEZIAL], ["buff", KNOWN_BUFF], ["feld", KNOWN_FELD], ["bonus", KNOWN_BONUS], ["flag", KNOWN_FLAGS]];
  for (const [g, keys] of groups) for (const k of keys) need(k in W[g], `werte.${g}.${k} fehlt`);
  const params = new Set<string>();
  const add = (o?: Record<string, unknown>) => Object.keys(o || {}).forEach((k) => params.add(k));
  for (const tw of d.towers.tuerme) {
    for (const s of [tw.angriff.status, tw.angriff.zoneStatus, tw.angriff.spezial]) for (const v of Object.values(s || {})) add(v as Record<string, unknown>);
    for (const p of ["A", "B", "C"] as const) for (const u of tw.pfade[p]) for (const e of u.effekte as EffectDef[]) if (e.modus === "status" || e.modus === "spezial") add(e.param);
  }
  for (const k of params) need(k in W.param, `werte.param.${k} fehlt`);
  return errors;
}
