// =============================================================================
// cutscene.js – Etappen-Übergänge (max. 6 Sekunden, nach 1 Sekunde per Tippen
// überspringbar): alter Standort fährt/blendet weg, Überblendung in
// Markenfarbe, neuer Standort baut sich aus Einzelteilen auf (Overshoot),
// Schild wird mit Glanz enthüllt, Name groß, Konfetti.
// =============================================================================
import { ANIM, PALETTE, VIEW } from './config.js';
import { STAGES, BRAND } from './stages.js';
import { Ease, clamp, rand } from './anim.js';
import { FONT, outlinedText, roundRectPath } from './render.js';

const P = PALETTE;
const T = VIEW.TILE;

export function startStageMove(g, toId, opts = {}) {
  const from = g.stage;
  const isVan = from.id === 'van';
  const cs = {
    t: 0, dur: 6, loaded: false, hideChars: true, cam: null, toId,
    driveStart: 0.5, driveEnd: 2.4, fadeAt: 2.3, buildFrom: 3.0, revealAt: 4.4,
  };
  // Kamera auf das alte Gebäude
  const sign = g.world.statics.find(s => s.type === 'sign');
  cs.cam = sign ? { x: sign.r.x + sign.r.w / 2, y: sign.r.y + 3 * T } : { x: g.player.x, y: g.player.y };
  g.ui.el.hud.classList.add('cut');
  g.ui.closeAll();
  g.world.driveX = 0; g.world.driveBob = 0;
  if (isVan) g.ui.toast('Der Van kommt in die Garage. Er wartet dort auf Sonderevents.', 'info', null, 2.4);
  g.audio.whoosh();

  const load = () => {
    if (cs.loaded) return;
    cs.loaded = true;
    if (isVan) g.state.garage.van = true;
    g.loadLocation(toId);
    g.save();
    // Bauteile verstecken, damit sie einzeln einfallen
    const parts = [];
    for (const s of g.world.statics) if (s.structure) { s.appear = 0; parts.push(s); }
    for (const st of g.stations.values()) if (st.built) { st.popT = 0; st.popHold = true; parts.push(st); }
    parts.sort((a, b) => (a.r.y + a.r.d) - (b.r.y + b.r.d));
    cs.parts = parts.map((p, i) => ({ p, at: cs.buildFrom + 0.15 + i * Math.min(0.09, 1.1 / parts.length) }));
    const sg = g.world.statics.find(s => s.type === 'sign');
    g.world.signFx = { reveal: 0, shine: 0 };
    cs.cam = sg ? { x: sg.r.x + sg.r.w / 2, y: sg.r.y + 4 * T } : { x: g.player.x, y: g.player.y };
    g.camX.snap(cs.cam.x); g.camY.snap(cs.cam.y);
  };
  cs.update = (dt, t) => {
    // 1) alter Standort fährt weg (Van) bzw. bleibt stehen
    if (!cs.loaded) {
      if (isVan && t > cs.driveStart) {
        const p = clamp((t - cs.driveStart) / (cs.driveEnd - cs.driveStart), 0, 1);
        g.world.driveX = Ease.inCubic(p) * 900;
        g.world.driveBob = Math.sin(t * 22) * 1.5 * p;
        if (Math.random() < dt * 30 * p) g.fx.dust(16.5 * T + g.world.driveX * 0.2, 11.4 * T, 2, 1);
      }
      if (t >= cs.fadeAt && !cs.fading) {
        cs.fading = true;
        g.ui.fadeTo(BRAND.main, 0.8, () => load());
      }
      return;
    }
    // 2) neuer Standort baut sich auf
    for (const e of cs.parts) {
      if (t < e.at) continue;
      if (e.p.structure) { if (e.p.appear < 1) { if (e.p.appear === 0) g.audio.pop(0.8 + Math.random() * 0.5); e.p.appear = Math.min(1, e.p.appear + dt / 0.45); } }
      else if (e.p.popHold) { e.p.popHold = false; e.p.popT = 0; g.audio.pop(1 + Math.random() * 0.4); g.fx.dust(e.p.cx, e.p.cy + e.p.r.d / 2, 4); }
    }
    // 3) Schild enthüllen, Name groß, Konfetti
    if (t >= cs.revealAt && !cs.revealed) {
      cs.revealed = true;
      const fx = g.world.signFx;
      g.tweens.to(fx, { reveal: 1 }, 0.5, Ease.outCubic);
      g.tweens.to(fx, { shine: 1 }, 0.8, Ease.inOutCubic, { delay: 0.3, onDone: () => { g.world.signFx = {}; } });
      g.ui.banner(g.state.name, STAGES[toId] ? STAGES[toId].name : '', { name: true, dur: 2.2 });
      g.screenFx.screenConfetti(g.rd.w, g.rd.h, g.mobile ? 60 : 110, [P.rot, P.gelb, P.tuerkis, P.lila, P.gruen, P.orange]);
      g.audio.levelup();
      g.zoomPulse(0.05);
    }
  };
  cs.draw = (rd, t) => {
    const c = rd.ctx;
    if (t > ANIM.cutsceneSkipAfter) {
      c.save();
      c.globalAlpha = 0.85 * clamp((t - ANIM.cutsceneSkipAfter) * 3, 0, 1);
      c.font = `600 14px ${FONT}`;
      const txt = 'Tippen zum Überspringen';
      const w = c.measureText(txt).width + 24;
      roundRectPath(c, rd.w / 2 - w / 2, rd.h - 54, w, 30, 15);
      c.fillStyle = 'rgba(43,45,66,0.75)'; c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, rd.w / 2, rd.h - 39);
      c.restore();
    }
  };
  cs.finish = () => {
    if (!cs.loaded) load();
    for (const s of g.world.statics) s.appear = 1;
    for (const st of g.stations.values()) { st.popHold = false; if (st.popT < 1) st.popT = Math.max(st.popT, 0.6); }
    if (!cs.revealed) {
      g.world.signFx = {};
      g.ui.banner(g.state.name, STAGES[toId] ? STAGES[toId].name : '', { name: true, dur: 2 });
      g.screenFx.screenConfetti(g.rd.w, g.rd.h, 60, [P.rot, P.gelb, P.tuerkis, P.lila]);
    }
  };
  cs.onEnd = () => {
    cs.finish();
    g.world.driveX = 0;
    g.ui.el.hud.classList.remove('cut');
    g.ui.toast('Willkommen in deiner ' + (STAGES[toId] ? STAGES[toId].name : 'neuen Filiale') + '!', 'good');
    g.checkAchievements();
    g.save();
    if (opts.onEnd) opts.onEnd();
  };
  g.cutscene = cs;
}
