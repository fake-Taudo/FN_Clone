// Aktive Fähigkeiten (5.8 und 9.2): freigeschaltet ab Stufe 4, Hauptpfad färbt sie (B: Abklingzeit −20 %, C: Dauer bzw. Radius +25 %).
import { erstschlag, nagelsturm, turmWerte, vernichtung, verwandle } from "./besonderes";
import { applyStatuses, strike, type HitSrc } from "./combat";
import { feuere, kopfgeld, schiesse } from "./waffen";
import { applyMapBonus } from "./mapFx";
import { PK, type Enemy, type Tower } from "./entities";
import { rufe } from "./begleiter";
import type { Game } from "./game";
import { harpune, nachschub } from "./militaer";
import { faehigkeitVon } from "./helden";
import { kredit } from "./plantage";
import { turmBei, uebertakte } from "./hilfe";
import { ruelpse, schmelzkugel } from "./sauger";
import { riesenbiss } from "./tiere";
import { explode, sparks } from "./projectiles";
import { capFor, pathPointsInRange, pickTarget, placeMine, ring, srcFor } from "./towerAI";
import { computeStats, type TowerStats } from "./towerStats";
import { welle } from "./zauber";
import { rankenPlatzen } from "./wissenWirkung";
import type { DamageType, EffectDef, StatusId, StatusParams } from "./types";

type W = Record<string, unknown>;

/** Ist die Wirkung zielgerichtet (Zielpunkt wählen)? */
export function needsPoint(t: Tower): boolean { return !!faehigkeitVon(t, 0)?.zielpunkt; }

/** Der Hauptpfad färbt nur Fähigkeiten, die nicht selbst zu einem Pfad gehören. */
const haupt = (t: Tower) => (t.def.faehigkeiten.some((f) => f.pfad) ? null : t.mainPath);
export function abilityDuration(t: Tower): number { return (faehigkeitVon(t, 0)?.dauer ?? 0) * (haupt(t) === "C" ? 1.25 : 1); }
export function abilityCooldown(t: Tower): number { return (faehigkeitVon(t, 0)?.abklingzeit ?? 0) * (haupt(t) === "B" ? 0.8 : 1); }
const radiusF = (t: Tower) => (haupt(t) === "C" ? 1.25 : 1);

function statusMap(w: W): Map<StatusId, StatusParams> {
  return new Map(Object.entries((w.status as Record<string, StatusParams>) || {}) as [StatusId, StatusParams][]);
}

/** Löst die Fähigkeit aus. Prüfungen (Besitz, Freischaltung, Abklingzeit) macht Game.command. */
export function activate(g: Game, t: Tower, x?: number, y?: number, nr = 0): void {
  const a = faehigkeitVon(t, nr);
  if (!a) return;
  const w = a.wirkung as W & { typ: string };
  // Die zweite Fähigkeit eines Helden wirkt sofort und braucht nur ihre eigene Abklingzeit
  if (nr) t.abilityCd2 = a.abklingzeit;
  else { t.abilityT = abilityDuration(t); t.abilityCd = abilityCooldown(t); }
  const src = srcFor(t);
  let px = x ?? t.x, py = y ?? t.y;
  if (a.zielpunkt && w.typ !== "wechsel" && w.typ !== "uebertakten") {
    const d = Math.hypot(px - t.x, py - t.y);
    if (d > t.range && t.range < 900) { px = t.x + ((px - t.x) / d) * t.range; py = t.y + ((py - t.y) / d) * t.range; }
  }
  g.events.push({ k: "ability", tower: t.id, name: a.name, x: px, y: py, ...(nr ? { nr } : {}) });
  switch (w.typ) {
    case "statsWaehrend":
      t.abilityStats = turmWerte(t, (w.effekte as EffectDef[]) || []);
      g.buffDirty = true;
      break;
    case "auraWaehrend":
      g.buffDirty = true;
      if (w.global) g.revealAllT = Math.max(g.revealAllT, t.abilityT);
      break;
    case "flaeche": {
      const r = Number(w.radius ?? t.range) * radiusF(t);
      const cx = a.zielpunkt ? px : t.x, cy = a.zielpunkt ? py : t.y;
      const st = statusMap(w);
      const dmg = Number(w.schaden ?? 0);
      const art = (w.art as DamageType) || t.s.art;
      // Mit „wellen“ rollt die Wirkung mehrmals über das Feld
      for (let k = 0; k < Number(w.wellen ?? 1); k++) g.schedule(k * Number(w.abstand ?? 1), () => {
        if (k && g.phase !== "kampf") return;
        g.events.push({ k: "blast", tower: t.id, x: cx, y: cy, r, art });
        for (const e of g.queryCircle(cx, cy, r, [])) {
          if (w.nurBoden && e.offGround) continue;
          if (dmg > 0) strike(g, e, dmg, art, src, { area: true, noStatus: true, alles: !!w.alles });
          if (e.alive && st.size) applyStatuses(g, e, st, src);
        }
      });
      break;
    }
    case "einschlaege": {
      const n = Math.max(1, Number(w.anzahl ?? 1));
      const dur = Number(w.dauer ?? 0);
      for (let i = 0; i < n; i++) {
        const delay = n > 1 ? (dur * i) / n : 0;
        g.schedule(delay, () => impactAt(g, t.id, w, px, py));
      }
      break;
    }
    case "zonen": {
      const n = Math.max(1, Number(w.anzahl ?? 1));
      const zs = zoneStats(t, w);
      for (let i = 0; i < n; i++) {
        let zx = px, zy = py, path = "", dist = 0;
        if (w.ziel === "weg" || !a.zielpunkt) {
          const pts = pathPointsInRange(g, t);
          if (!pts.length) break;
          const p = pts[Math.floor(((i + g.rng.next()) / n) * pts.length) % pts.length];
          zx = p.x; zy = p.y; path = p.path; dist = p.dist;
        }
        const z = g.addZone({
          kind: Number(w.optik ?? 0), x: zx, y: zy, r: Number(w.radius ?? 1) * (a.zielpunkt ? radiusF(t) : 1), dur: Number(w.dauerZone ?? w.zoneDauer ?? 5),
          interval: Number(w.intervall ?? 0.5), damage: Number(w.schaden ?? 0), art: (w.art as DamageType) || zs.zoneArt,
          owner: t.owner, tower: t.id, stats: zs, hitAir: !!w.luft,
        });
        z.path = path; z.dist = dist;
      }
      break;
    }
    case "heilen":
      g.heal(Number(w.leben ?? 10));
      break;
    case "naechsterSchuss":
      t.nextShot = Number(w.schaden ?? 1);
      break;
    case "kopfgeld": kopfgeld(g, t, w); break;
    case "kranz": {
      const n = Number(w.anzahl ?? 12), salven = Math.max(1, Number(w.salven ?? 1)), dur = Number(w.dauer ?? 0);
      for (let i = 0; i < salven; i++) g.schedule(salven > 1 ? (dur * i) / salven : 0, () => { const tt = g.towerById(t.id); if (!tt) return; if (w.kegel) kegelsalve(g, tt, w, n); else if (w.waffe) feuere(g, tt, { typ: "rundum", anzahl: n, immer: true, ...(w.waffe as W) }); else ring(g, tt, n, PK.gerade); });
      break;
    }
    case "kreisel": {
      const n = Number(w.anzahl ?? 6), r = Number(w.radius ?? 3), dur = t.abilityT, dmg = Number(w.schaden ?? 1);
      const steps = Math.ceil(dur / 0.2);
      const lastHit = new Map<number, number>();
      for (let k = 0; k < steps; k++) {
        g.schedule(k * 0.2, () => {
          const tt = g.towerById(t.id);
          if (!tt) return;
          const ang = g.tickCount * 0.08;
          for (let b = 0; b < n; b++) {
            const bx = tt.x + Math.cos(ang + (b / n) * Math.PI * 2) * r, by = tt.y + Math.sin(ang + (b / n) * Math.PI * 2) * r;
            for (const e of g.queryCircle(bx, by, 0.6, [])) {
              const last = lastHit.get(e.id) ?? -99;
              if (g.tickCount - last < 15) continue;
              lastHit.set(e.id, g.tickCount);
              strike(g, e, dmg, tt.s.art, srcFor(tt), { area: true, noStatus: true });
            }
          }
        });
      }
      g.events.push({ k: "kreisel", tower: t.id, n, r, dauer: dur });
      break;
    }
    case "minen": {
      const n = Number(w.anzahl ?? 8);
      const pts = pathPointsInRange(g, t);
      for (let i = 0; i < n && pts.length; i++) {
        const p = pts[Math.floor(g.rng.next() * pts.length)];
        placeMine(g, t, p.x, p.y);
      }
      break;
    }
    case "verwandeln": verwandle(g, t, w, t.abilityT); break;
    case "erstschlag": erstschlag(g, t, w); break;
    case "vernichtung": vernichtung(g, t, w); break;
    case "nagelsturm": nagelsturm(g, t, w); break;
    case "wechsel": {
      const x0 = t.x, y0 = t.y;
      t.x = px; t.y = py; t.aimX = px; t.aimY = py;
      t.pathPts = null; t.pathPtsRange = 0; t.beam.length = 0;
      applyMapBonus(g, t);
      g.buffDirty = true;
      g.events.push({ k: "wechsel", tower: t.id, x: x0, y: y0, x2: px, y2: py });
      break;
    }
    case "begleiter": {
      const n = Number(w.anzahl ?? 1);
      for (let i = 0; i < n; i++) rufe(g, t, "faehigkeit", w, i, Number(w.dauer ?? 20), px + (i - (n - 1) / 2) * 0.9, py);
      if (w.geld || w.leben) nachschub(g, t, w);
      break;
    }
    case "nachschub": nachschub(g, t, w); break;
    case "harpune": harpune(g, t, w); break;
    case "welle": welle(g, t, w); break;
    case "kredit": kredit(g, t, w); break;
    case "uebertakten": { const o = turmBei(g, px, py); if (o) uebertakte(g, t, o, w); break; }
    case "biss": riesenbiss(g, t, w); break;
    case "ruelpser":
      t.abilityStats = turmWerte(t, (w.effekte as EffectDef[]) || []);
      ruelpse(g, t, w);
      break;
    case "schmelzkugel": schmelzkugel(g, t, w); break;
  }
  if (w.ranken) rankenPlatzen(g, t, w.ranken as W);
  g.towerVersion++;
}

/** Raketensturm: ein breiter Kegel in Laufrichtung. */
function kegelsalve(g: Game, t: Tower, w: W, n: number): void {
  const fan = (Number(w.kegel) * Math.PI) / 180;
  t.lastShot = g.tickCount;
  for (let i = 0; i < n; i++) schiesse(g, t, w.waffe as W, t.aim - fan / 2 + (fan * (i + g.rng.next())) / n);
}

/** Zonen-Werte für Fähigkeiten-Zonen: Turmwerte mit eigenem Zonen-Status. */
function zoneStats(t: Tower, w: W): TowerStats {
  const s = computeStats(t.def, t.levels);
  s.zoneStatus = statusMap(w);
  if (w.art) s.zoneArt = w.art as DamageType;
  return s;
}

/** Ein geplanter Einschlag (Raketenschauer, Granaten, Blitze, Tiefenbomben). */
function impactAt(g: Game, towerId: number, w: W, px: number, py: number): void {
  const t = g.towerById(towerId);
  if (!t || g.phase !== "kampf") return;
  const src: HitSrc = srcFor(t);
  const r = Number(w.radius ?? 1) * radiusF(t);
  const dmg = Number(w.schaden ?? t.s.schaden);
  const art = (w.art as DamageType) || t.s.art;
  let x = px, y = py;
  switch (w.ziel) {
    case "zufall": {
      const list = g.queryCircle(t.x, t.y, t.range, []).filter((e) => !e.offGround || t.s.trifftLuft);
      if (!list.length) return;
      const e = list[Math.floor(g.rng.next() * list.length)];
      x = e.x; y = e.y;
      g.events.push({ k: "zap", tower: t.id, art, pts: [t.x, t.y - 0.2, x, y] });
      break;
    }
    case "weg": {
      const pts = pathPointsInRange(g, t);
      if (!pts.length) return;
      const p = pts[Math.floor(g.rng.next() * pts.length)];
      x = p.x; y = p.y;
      break;
    }
    case "ziel": {
      if (t.target === "manuell" && t.s.flags.has("manuell")) {
        const ang = g.rng.next() * Math.PI * 2, rr = Math.sqrt(g.rng.next()) * 0.6;
        x = t.aimX + Math.cos(ang) * rr; y = t.aimY + Math.sin(ang) * rr;
        break;
      }
      const e: Enemy | null = pickTarget(g, t);
      if (!e) return;
      x = e.x; y = e.y;
      break;
    }
    default: {
      const ang = g.rng.next() * Math.PI * 2, rr = Math.sqrt(g.rng.next()) * Number(w.streuung ?? 1.2);
      x += Math.cos(ang) * rr; y += Math.sin(ang) * rr;
    }
  }
  const st = statusMap(w);
  const air = w.luft !== undefined ? !!w.luft : t.s.trifftLuft;
  explode(g, x, y, r, dmg, art, src, null, air, true);
  if (st.size) for (const e of g.queryCircle(x, y, r, [])) if (e.alive && (!e.offGround || air)) applyStatuses(g, e, st, src);
  const n = Math.round(Number(w.funken ?? 0));
  if (n > 0) sparks(g, x, y, n, r + 0.8, Math.max(1, Math.round(dmg / 2)), art, src, null, air);
}

export { capFor };
