// Klänge der Bananen-Währung und der Plantage (Teil 3, 6.6): Holz und Marimba statt Metall.
// Alles gerechnet, keine Aufnahmen. Tonhöhen aus einer Dur-Pentatonik, damit eine Ernte-Serie wie eine kleine Melodie klingt.
import { PRIO } from "./mix";
import type { Synth } from "./synth";
import type { SfxDef } from "./sfx";

/** Pentatonische Reihe für Glitzer, Bananen und Fanfaren (Frequenzverhältnisse, nichts Vorgegebenes). */
export const PENTA = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3, 10 / 3, 4];

/** Eine Ernte-Serie steigt höchstens fünf Stufen über den ersten Ton. */
export const SERIE_MAX = 5;
/** So lange Pause (s) darf zwischen zwei Bananen liegen, damit die Serie weiterläuft. */
export const SERIE_PAUSE = 1.2;

/**
 * Marimba-Schlag (Teil 3, Währung Bananen): weicher Grundton, vierter Teilton (Holzstab-Obertöne liegen bei etwa ×4
 * und ×10) und ein kurzer Schlegel-Klick. Klingt hölzern statt metallisch.
 */
export function marimba(s: Synth, o: AudioNode, t: number, f: number, peak: number, len = 0.32): number {
  s.hiss(o, t, { type: "bandpass", f: Math.min(9000, f * 6), q: 2, dur: 0.012, a: 0.001, d: 0.011, peak: peak * 0.35 });
  s.tone(o, t, { wave: "sine", f: f * 3.93, dur: len * 0.25, a: 0.001, d: len * 0.24, peak: peak * 0.3 });
  s.tone(o, t, { wave: "sine", f: f * 9.8, dur: len * 0.08, a: 0.001, d: len * 0.07, peak: peak * 0.1 });
  return s.tone(o, t, { wave: "sine", f, dur: len, a: 0.002, d: len * 0.95, peak });
}

/** Goldglocke: Grundton mit den ungeraden Teiltönen einer kleinen Glocke, klingt lange nach. */
function glocke(s: Synth, o: AudioNode, t: number, f: number, peak: number, len: number): number {
  for (const [k, p, l] of [[2.76, 0.45, 0.6], [5.4, 0.22, 0.35], [8.93, 0.1, 0.18]] as const) s.tone(o, t, { f: f * k, dur: len * l, a: 0.001, d: len * l * 0.95, peak: peak * p });
  return s.tone(o, t, { f, dur: len, a: 0.002, d: len * 0.97, peak });
}

const fx = (dur: number, fn: SfxDef["fn"], more: Partial<SfxDef> = {}): SfxDef => ({ bus: "effekte", prio: PRIO.normal, dur, fn, ...more });

export const BANANEN_SFX: Record<string, SfxDef> = {
  // Abwurf: „Plopp“ auf Holz, wie ein Holzblock; param 1 = goldene Banane (etwas höher, mit Glanz)
  banane_plopp: fx(0.16, (s, o, t, p) => {
    const f = (p.param >= 1 ? 640 : 520) * p.pitch;
    s.tone(o, t, { f: f * 1.9, f2: f, glide: 0.025, dur: 0.12, a: 0.001, d: 0.11, peak: 0.34 });
    s.tone(o, t, { wave: "triangle", f: f * 2.7, dur: 0.035, a: 0.001, d: 0.032, peak: 0.13 });
    s.hiss(o, t, { type: "bandpass", f: 1900, q: 3, dur: 0.02, a: 0.001, d: 0.018, peak: 0.12 });
    return p.param >= 1 ? s.tone(o, t + 0.03, { f: f * 5.3, dur: 0.12, a: 0.001, d: 0.11, peak: 0.05 }) : t + 0.12;
  }, { prio: PRIO.leise, group: "banane_plopp", rate: { max: 4, window: 1 } }),
  // Einsammeln: Marimba, param = Stufe in der Serie (0–5), jede einen Schritt höher
  banane_ernte: fx(0.3, (s, o, t, p) => {
    const i = Math.max(0, Math.min(SERIE_MAX, Math.round(p.param)));
    marimba(s, o, t, 523.25 * PENTA[i] * p.pitch, 0.3, 0.3);
    return marimba(s, o, t + 0.05, 1046.5 * PENTA[i] * p.pitch, 0.12, 0.2);
  }, { prio: PRIO.ui, exact: true, group: "banane_ernte", rate: { max: 14, window: 1 } }),
  // Goldene Banane eingesammelt: Goldglocke
  banane_gold: fx(0.9, (s, o, t, p) => {
    glocke(s, o, t, 1174.66 * p.pitch, 0.2, 0.7);
    return glocke(s, o, t + 0.09, 1567.98 * p.pitch, 0.17, 0.75);
  }, { prio: PRIO.ui, exact: true, group: "banane_gold" }),
  // Überreif: drei leise Ticks, immer enger
  banane_ueberreif: fx(0.4, (s, o, t, p) => {
    let end = t;
    for (const d of [0, 0.15, 0.27]) {
      s.hiss(o, t + d, { type: "bandpass", f: 3200, q: 6, dur: 0.014, a: 0.001, d: 0.012, peak: 0.16 });
      end = s.tone(o, t + d, { wave: "triangle", f: 1650 * p.pitch, dur: 0.03, a: 0.001, d: 0.028, peak: 0.09 });
    }
    return end;
  }, { prio: PRIO.leise, group: "banane_ueberreif", rate: { max: 2, window: 1 } }),
  // Verfault: „Blubb“, zwei träge Blasen in dickem Brei
  banane_faul: fx(0.35, (s, o, t, p) => {
    const lp = s.filter("lowpass", 700, 2.5, o);
    s.tone(lp, t, { f: 105 * p.pitch, f2: 250 * p.pitch, glide: 0.11, dur: 0.14, a: 0.012, d: 0.12, peak: 0.42 });
    s.hiss(lp, t, { type: "lowpass", f: 500, q: 1, dur: 0.12, a: 0.01, d: 0.1, peak: 0.08 });
    return s.tone(lp, t + 0.13, { f: 140 * p.pitch, f2: 330 * p.pitch, glide: 0.09, dur: 0.12, a: 0.008, d: 0.11, peak: 0.3 });
  }, { group: "banane_faul", rate: { max: 3, window: 1 } }),
  // Geldsack liegt bereit: Klimpern im Sack und zwei Marimba-Töne als Frage
  sack_bereit: fx(0.7, (s, o, t, p) => {
    for (let i = 0; i < 6; i++) s.tone(o, t + i * 0.035 + p.r() * 0.012, { f: (2600 + p.r() * 1800) * p.pitch, dur: 0.06, a: 0.001, d: 0.055, peak: 0.055 });
    s.hiss(o, t, { type: "bandpass", f: 900, q: 0.9, dur: 0.14, a: 0.01, d: 0.12, peak: 0.1 });
    marimba(s, o, t + 0.22, 587.33 * p.pitch, 0.24, 0.26);
    return marimba(s, o, t + 0.34, 880 * p.pitch, 0.24, 0.36);
  }, { prio: PRIO.ui, exact: true, group: "sack_bereit" }),
  // Auszahlung: gebrochener Marimba-Akkord mit tiefem Fundament
  bank_auszahlung: fx(0.9, (s, o, t, p) => {
    let end = marimba(s, o, t, 196 * p.pitch, 0.26, 0.6);
    [392, 493.88, 587.33, 783.99].forEach((f, i) => { end = marimba(s, o, t + 0.03 + i * 0.045, f * p.pitch, 0.2, 0.62); });
    return end;
  }, { prio: PRIO.ui, exact: true, group: "bank_auszahlung" }),
  // Markt verkauft: leises Kassen-„Ping“ mit kleiner Schublade
  markt_kasse: fx(0.4, (s, o, t, p) => {
    s.hiss(o, t, { type: "bandpass", f: 1400, q: 1.5, dur: 0.04, a: 0.002, d: 0.036, peak: 0.1 });
    return glocke(s, o, t + 0.03, 2093 * p.pitch, 0.13, 0.32);
  }, { prio: PRIO.leise, group: "markt_kasse", rate: { max: 2, window: 1 } }),
};
