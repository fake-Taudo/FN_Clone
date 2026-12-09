// Spielfeld zeichnen: interpoliert zwischen zwei Logikschritten (alpha), Reihen von hinten nach vorn,
// Figuren aus gecachten Teilen zusammengesetzt und in Echtzeit animiert (Squash & Stretch, Blinzeln, Laufzyklus).
const RT = { now: 0, dt: 0, hover: null, demo: false, timestop: 0, beams: [], flyItems: [] };
const sunY = y => GY + y * CH + 30;
const MOUTH = 64;   // Höhe der Spuckmünder über der Fußlinie

// ---------- Aussehen der Matschlinge ----------
const ENEMY_LOOK = {
  matschling: {}, huetchen: { hat: 'cone' }, eimer: { hat: 'bucket' }, laeufer: { band: 1, pole: 1 },
  zeitung: { shield: 'paper' }, tuer: { shield: 'door' }, disco: { body: 'disco', afro: 1 }, taenzer: { body: 'taenzer' },
  ballon: { balloon: 1 }, maulwurf: { helmet: 1, shovel: 1 }, eisbahn: { vehicle: 1 }, schleuder: { bandana: 1, sling: 1 },
  heiler: { body: 'heiler', nurse: 1 }, taucher: { mask: 1 }, gigant: { scale: 1.6, club: 1 }, schleimblase: { slime: 1 },
  blaeschen: { slime: 1, scale: 0.62 }, mumie: { body: 'mumie', head: 'mumie' }, sandsturm: { body: 'sand', turban: 1 },
  lava: { body: 'lava', head: 'lava', flame: 1 }, zauberer: { head: 'zauberer', wizhat: 1, wand: 1 }, wichtel: { scale: 0.6 }, fahne: { flag: 1 },
};
function hatDmg(o) { if (!o) return 0; const f = o.hp / o.max; return f > 0.66 ? 0 : f > 0.33 ? 1 : 2; }
function rstate(o) { return o._r || (o._r = { born: RT.now, ph: Math.random() * 6, blink: 1 + Math.random() * 3, bl: 0, seed: Math.random() * 100, squash: 0 }); }

// Statusfarbe: stärkster Effekt gewinnt
function statusTint(e) {
  if (e.flash > 0) return ['#FFFFFF', 0.75];
  if (e.freezeT > 0) return ['#8FD8FF', 0.55];
  if (e.stopT > 0) return ['#C9C3E6', 0.5];
  if (e.frogT > 0) return null;
  if (e.burnT > 0) return ['#FF9500', 0.25];
  if (e.slowF < 1) return ['#5DB2FF', 0.32];
  if (e.poisonT > 0) return ['#7ED957', 0.28];
  if (e.angry) return ['#FF3B30', 0.18];
  return null;
}

// Zeichnet einen Matschling mit Fußpunkt (0,0) im aktuellen Koordinatensystem
function drawEnemyFigure(g, e, R, tint) {
  const id = e.id, look = ENEMY_LOOK[id] || {}, col = e.def.color || MATSCH;
  const T = tint ? tint[0] : null, TA = tint ? tint[1] : 0;
  if (e.frogT > 0) { const s = ePart('frog', col); dspr(g, s, 0, 0, 1.1, 1.1 + Math.sin(R.ph * 2) * 0.05, 0, T, TA); return; }
  if (look.vehicle) {
    const s = vehicleSprite(R.bl > 0 ? 'b' : 'n');
    dspr(g, s, 0, Math.sin(R.ph * 3) * 1.2, 1, 1, Math.sin(R.ph * 5) * 0.01, T, TA);
    return;
  }
  if (look.slime) {
    const sq = Math.sin(R.ph * 1.6);
    dspr(g, ePart('slime', col, e.state === 'eat' && Math.sin(RT.now * 12) > 0 ? 'eat' : R.bl > 0 ? 'b' : 'n'), 0, 0, 1 + sq * 0.08, 1 - sq * 0.08, 0, T, TA);
    return;
  }
  const walk = R.walk, ph = R.ph;
  const legA = walk * Math.sin(ph) * 0.45;
  const bob = walk * Math.abs(Math.sin(ph)) * -3;
  const eat = e.state === 'eat';
  const eatK = eat ? Math.sin(RT.now * 13) : 0;
  const lean = R.lean;
  g.rotate(lean);
  // Kopf-Variante
  let hv = 'n';
  if (eat) hv = eatK > 0 ? 'eat' : 'n';
  else if (e.cryT > 0 || e.stunT > 0 || e.bindT > 0 || e.hp < e.maxHp * 0.25) hv = 'hurt';
  else if (e.angry || e.state === 'cast' || look.head === 'lava') hv = 'angry';
  if (R.bl > 0 && hv !== 'eat') hv = 'b';
  const headKind = look.head || '';
  // Ballon & Fahne hinter dem Körper
  if (look.balloon && e.flying) dspr(g, ePart('balloon'), 12, -52 + bob, 1, 1, Math.sin(RT.now * 2 + R.seed) * 0.08, T, TA);
  if (look.flag) dspr(g, ePart('flag'), 16, -40 + bob, 1, 1, -0.06 + Math.sin(RT.now * 3) * 0.05, T, TA);
  if (look.club) {
    const up = e.state === 'smash' && e.smash > 0 ? Ease.outCubic(1 - e.smash) * -1.6 : 0;
    const slam = R.slam > 0 ? -1.6 * (R.slam / 0.25) : 0;
    dspr(g, ePart('club'), 16, -50 + bob, 1, 1, 0.3 + (R.slam > 0 ? slam : up), T, TA);
  }
  // Beine & hinterer Arm
  const leg = ePart('leg', col);
  dspr(g, leg, 7, -24, 1, 1, legA, T, TA);
  const arm = ePart('arm', col);
  dspr(g, arm, 13, -54 + bob, 1, 1, eat ? -0.5 + eatK * 0.25 : 0.2 - walk * Math.sin(ph) * 0.3, T, TA);
  // Körper
  const bodyV = look.body || '';
  dspr(g, ePart('body', col, bodyV), 0, -20 + bob, 1 + Math.sin(ph * 2) * 0.015, 1 - Math.sin(ph * 2) * 0.015, 0, T, TA);
  dspr(g, leg, -7, -24, 1, 1, -legA, T, TA);
  // Schilde vorne
  if (e.shield) {
    const d = hatDmg(e.shield);
    if (e.shield.kind === 'door') dspr(g, ePart('door', null, d), -34, -2 + bob, 1, 1, Math.sin(ph) * 0.03 * walk, T, TA);
    else dspr(g, ePart('paper', null, d), -34, -46 + bob, 1, 1, -0.1 + Math.sin(RT.now * 2) * 0.03, T, TA);
  }
  // Kopf
  const hx = -3 + (eat ? eatK * 3 - 2 : 0), hy = -62 + bob;
  const hrot = (eat ? -0.12 + eatK * 0.1 : Math.sin(ph * 0.5) * 0.06 * walk) + (e.cryT > 0 ? Math.sin(RT.now * 20) * 0.08 : 0);
  g.save(); g.translate(hx, hy); g.rotate(hrot);
  if (look.afro) dspr(g, ePart('afro'), 0, -28, 1, 1, 0, T, TA);
  dspr(g, ePart('head', col, hv, headKind), 0, 0, 1, 1, 0, T, TA);
  if (look.mask) dspr(g, ePart('mask'), 0, 0, 1, 1, 0, T, TA);
  if (look.band && e.pole !== undefined) dspr(g, ePart('headband'), 0, -8, 1, 1, 0, T, TA);
  if (e.hat) dspr(g, ePart(e.hat.kind, null, hatDmg(e.hat)), 2, e.hat.kind === 'cone' ? -42 : -36, 1, 1, -0.08, T, TA);
  if (look.helmet) dspr(g, ePart('helmet'), 0, -38, 1, 1, 0, T, TA);
  if (look.nurse) dspr(g, ePart('nurse'), 0, -46, 1, 1, -0.1, T, TA);
  if (look.wizhat) dspr(g, ePart('wizhat'), 2, -40, 1, 1, -0.1 + Math.sin(RT.now * 2) * 0.04, T, TA);
  if (look.turban) dspr(g, ePart('turban'), 0, -38, 1, 1, 0, T, TA);
  if (look.bandana) dspr(g, ePart('bandana'), 0, -32, 1, 1, 0, T, TA);
  if (look.flame) dspr(g, ePart('flame'), 4, -50, 1 + Math.sin(RT.now * 14) * 0.08, 1 + Math.cos(RT.now * 11) * 0.12, 0, T, TA);
  g.restore();
  // vorderer Arm + Werkzeug
  const farm = eat ? -0.7 + eatK * 0.35 : e.state === 'aim' || e.state === 'cast' ? -0.9 : -0.1 + walk * Math.sin(ph) * 0.3;
  g.save(); g.translate(-12, -50 + bob); g.rotate(farm);
  dspr(g, arm, 0, 0, 1, 1, 0, T, TA);
  if (look.sling) dspr(g, ePart('sling'), -24, 12, 1, 1, -0.3, T, TA);
  if (look.wand) dspr(g, ePart('wand'), -20, 12, 1, 1, 0.2, T, TA);
  if (look.shovel) dspr(g, ePart('shovel'), -22, 14, 1, 1, -0.2, T, TA);
  g.restore();
  if (look.pole && e.pole) dspr(g, ePart('pole'), -4, -40 + bob, 1, 1, e.jumpT > 0 ? -0.9 + (1 - e.jumpT / 0.75) * 1.6 : 0, T, TA);
}

function enemyScreen(e, a) {
  let x = lerp(e.ox, e.x, a);
  let X = fieldX(x), Y = rowBase(e.row);
  if (e.hopT > 0 && e.fromRow != null) { const u = 1 - e.hopT / (e.boss ? 0.5 : 0.45); Y = lerp(rowBase(e.fromRow), rowBase(e.row), Ease.inOutCubic(u)) - Math.sin(u * Math.PI) * 50; }
  if (e.y) Y -= e.y * 60;
  if (e.popT > 0 && e.thrownFrom != null) { const u = 1 - e.popT; X = lerp(fieldX(e.thrownFrom), X, u); Y -= Math.sin(u * Math.PI) * 170; }
  if (e.flying) Y -= 46 + Math.sin(RT.now * 2.4 + (e.phase || 0)) * 6;
  return [X, Y];
}

function drawEnemy(g, e, a) {
  const R = rstate(e);
  const frozen = e.freezeT > 0 || e.stopT > 0;
  const rate = e.def.vehicle ? 1.2 : 6.5 * (e.speed / 0.2) * (e.angry ? 1.8 : 1) * (e.slowF || 1);
  if (!frozen) { R.ph += RT.dt * (e.moving ? rate : 1.2); }
  R.walk = lerp(R.walk || 0, e.moving && !frozen ? 1 : 0, Math.min(1, RT.dt * 10));
  R.lean = lerp(R.lean || 0, e.state === 'eat' ? -0.1 : e.moving ? -0.05 : 0, Math.min(1, RT.dt * 8));
  if (!frozen) { R.blink -= RT.dt; if (R.blink <= 0) { R.bl = 0.13; R.blink = 2.5 + Math.random() * 3.5; } if (R.bl > 0) R.bl -= RT.dt; }
  if (R.slam > 0) R.slam -= RT.dt;
  const [X, Y] = enemyScreen(e, a);
  const look = ENEMY_LOOK[e.id] || {};
  const sc = (look.scale || 1) * (e.def.giant ? 1 : 1);
  // Status-Partikel
  if (e.burnT > 0 && Math.random() < RT.dt * 14) part('flame', X + (Math.random() - 0.5) * 30, Y - 30 - Math.random() * 50, { vy: -60, g: -40, life: 0.5, size: 8, size2: 2, color: '#FF9500' });
  if (e.poisonT > 0 && Math.random() < RT.dt * 6) part('dot', X + (Math.random() - 0.5) * 30, Y - 50 - Math.random() * 40, { vy: -40, g: -20, life: 0.7, size: 4, color: '#7ED957' });
  if (e.healed > 0) { e.healed -= RT.dt; if (Math.random() < RT.dt * 5) floatTextSmall('+', X + (Math.random() - 0.5) * 30, Y - 100, '#7ED957'); }
  if (e.cryT > 0 && Math.random() < RT.dt * 10) part('drop', X - 14 * sc, Y - 88 * sc, { vx: (Math.random() - 0.5) * 120, vy: -120, g: 700, life: 0.6, size: 4, color: '#5DB2FF' });
  // Unterirdisch: nur Erdhügel + Helmspitze
  if (e.underground) {
    const wob = Math.sin(RT.now * 18) * 2;
    shaded(g, c => { c.beginPath(); c.ellipse(X, Y - 2, 34, 13 + wob, 0, Math.PI, 0); c.closePath(); }, '#8A5A30', { s: 3, l: 3 });
    dspr(g, ePart('helmet'), X - 6, Y - 6, 0.8, 0.8, -0.2);
    if (Math.random() < RT.dt * 12) part('chunk', X - 30 + Math.random() * 12, Y - 8, { vx: 60 + Math.random() * 60, vy: -140, life: 0.5, size: 4, color: '#8A5A30', floor: Y });
    return;
  }
  if (e.submerged) {
    dspr(g, ePart('mask'), X - 4, Y + 22, 0.9, 0.9, 0);
    if (Math.random() < RT.dt * 4) part('dot', X - 12, Y - 30, { vy: -50, g: -30, life: 0.6, size: 4, color: '#BFF1FF' });
    g.save(); g.globalAlpha = 0.6; ell(g, X, Y - 10, 30 + Math.sin(RT.now * 4) * 4, 6); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); g.restore();
    return;
  }
  if (!e.flying) shadowAt(g, X, Y, 70 * sc * (e.def.vehicle ? 2 : 1));
  else shadowAt(g, X, rowBase(e.row), 50, 0.5);
  const tint = statusTint(e);
  g.save();
  g.translate(X, Y);
  // Auftauchen aus dem Boden (Gräber, Tänzer, Maulwurf)
  if (e.popT > 0 && e.rise) {
    const u = e.popT / e.rise;
    g.beginPath(); g.rect(-120, -260, 240, 262); g.clip();
    g.translate(0, u * 110);
  } else if (e.popT > 0 && e.def.digger) {
    g.beginPath(); g.rect(-120, -260, 240, 262); g.clip();
    g.translate(0, (e.popT / 0.8) * 90);
  }
  if (e.swim) { g.beginPath(); g.rect(-140, -300, 280, 280); g.clip(); g.translate(0, 18); }
  if (e.cryT > 0) g.scale(-1, 1);
  const sq = R.squash > 0 ? (R.squash -= RT.dt, R.squash / 0.18) : 0;
  g.scale(sc * (1 + sq * 0.12), sc * (1 - sq * 0.1));
  drawEnemyFigure(g, e, R, tint);
  g.restore();
  if (e.swim) { g.save(); g.globalAlpha = 0.7; ell(g, X, Y - 2, 36 + Math.sin(RT.now * 3 + R.seed) * 3, 7); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); g.restore(); }
  // Eisblock / Ranken / Sterne / Uhr
  if (e.freezeT > 0) {
    g.save(); g.globalAlpha = 0.55; rr(g, X - 34 * sc, Y - 112 * sc, 68 * sc, 112 * sc, 12); g.fillStyle = '#BFF1FF'; g.fill(); g.globalAlpha = 1; g.lineWidth = 3; g.strokeStyle = rgba(INK, 0.6); g.stroke();
    gloss(g, X - 16 * sc, Y - 80 * sc, 8, 30 * sc, 0.2, 0.8); g.restore();
  }
  if (e.bindT > 0) drawVines(g, X, Y, sc);
  if (e.stunT > 0 || e.cryT > 0) drawDizzy(g, X - 4 * sc, Y - 126 * sc, R);
  if (e.stopT > 0) { g.save(); g.globalAlpha = 0.85; drawClock(g, X, Y - 130 * sc, 13); g.restore(); }
  if (e.def.healer) {
    g.save(); g.globalAlpha = 0.35 + Math.sin(RT.now * 3) * 0.1; g.setLineDash([10, 8]); g.lineDashOffset = -RT.now * 30;
    ell(g, X, Y - 20, 1.6 * CW, 1.6 * CH * 0.6); g.lineWidth = 4; g.strokeStyle = '#7ED957'; g.stroke(); g.setLineDash([]); g.restore();
  }
}
function drawVines(g, X, Y, s) {
  g.save(); g.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    g.beginPath();
    for (let i = 0; i <= 12; i++) { const u = i / 12; g.lineTo(X + Math.sin(u * 9 + k * 2) * 24 * s, Y - u * 70 * s - k * 6); }
    g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#4CB944'; g.stroke();
  }
  leaf(g, X - 20 * s, Y - 50 * s, 14, -2.4, '#7ED957'); leaf(g, X + 18 * s, Y - 30 * s, 12, -0.6, '#7ED957');
  g.restore();
}
function drawDizzy(g, x, y, R) {
  for (let i = 0; i < 3; i++) {
    const an = RT.now * 5 + i * TAU / 3;
    g.save(); g.translate(x + Math.cos(an) * 22, y + Math.sin(an) * 6); g.rotate(an);
    g.beginPath(); for (let k = 0; k < 10; k++) { const a2 = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 3 : 7; g.lineTo(Math.cos(a2) * r, Math.sin(a2) * r); }
    g.closePath(); g.fillStyle = '#FFD60A'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); g.restore();
  }
}
function drawClock(g, x, y, r) {
  ell(g, x, y, r, r); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - r * 0.7); g.moveTo(x, y); g.lineTo(x + r * 0.5, y); g.lineWidth = 2.5; g.stroke();
}
function floatTextSmall(t, x, y, col) { part('zzz', x, y, { text: t, vy: -50, g: 0, life: 0.7, size: 22, color: col, top: true }); }

function drawBoss(g, e, a) {
  const R = rstate(e);
  if (R.bl > 0) R.bl -= RT.dt; else { R.blink -= RT.dt; if (R.blink <= 0) { R.bl = 0.14; R.blink = 2 + Math.random() * 3; } }
  const [X, Y0] = enemyScreen(e, a);
  const Y = Y0 + 12;
  const sub = e.submerged;
  let v = e.act > 0 ? 'a' : R.bl > 0 ? 'b' : 'n';
  if (e.ai && e.ai.shieldT > 0 && e.id === 'pharao') v = 'shield';
  if (e.act > 0) e.act -= RT.dt;
  const breath = Math.sin(RT.now * 2.2) * 0.025;
  const tint = statusTint(e) || (e.ai && e.ai.phase === 3 ? ['#FF3B30', 0.12 + Math.sin(RT.now * 6) * 0.08] : null);
  // Telegraph: Schatten auf der Zielreihe
  if (e.ai && e.ai.moveTo != null) {
    const ty = rowBase(e.ai.moveTo), pul = 0.5 + Math.sin(RT.now * 14) * 0.25;
    g.save(); g.globalAlpha = pul; ell(g, X, ty, 120, 26); g.fillStyle = 'rgba(43,45,66,0.55)'; g.fill(); g.setLineDash([12, 8]); g.lineWidth = 4; g.strokeStyle = '#FF3B30'; g.stroke(); g.setLineDash([]); g.restore();
  }
  if (sub) {
    g.save(); g.beginPath(); g.rect(X - 200, Y - 400, 400, 400 - 50); g.clip();
    g.globalAlpha = 0.85; dspr(g, bossSprite(e.id, 'n'), X, Y + 150, 1, 1, 0); g.restore();
    for (let i = 0; i < 2; i++) { g.save(); g.globalAlpha = 0.6; ell(g, X, Y - 50, 80 + Math.sin(RT.now * 3 + i) * 12 + i * 30, 16 + i * 5); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); g.restore(); }
    return;
  }
  shadowAt(g, X, Y - 8, 230);
  const sq = R.squash > 0 ? (R.squash -= RT.dt, R.squash / 0.2) : 0;
  dspr(g, bossSprite(e.id, v), X, Y, 1 - breath + sq * 0.08, 1 + breath - sq * 0.08, Math.sin(RT.now * 1.3) * 0.02, tint && tint[0], tint && tint[1]);
  if (e.freezeT > 0) { g.save(); g.globalAlpha = 0.45; rr(g, X - 110, Y - 250, 220, 250, 20); g.fillStyle = '#BFF1FF'; g.fill(); g.restore(); }
  if (e.stunT > 0) drawDizzy(g, X, Y - 270, R);
  if (e.state === 'repair') { if (Math.random() < RT.dt * 20) part('spark', X + (Math.random() - 0.5) * 120, Y - 80 - Math.random() * 140, { vx: (Math.random() - 0.5) * 300, vy: -200, life: 0.4, size: 3, color: '#FFD60A' }); drawClock(g, X, Y - 290, 16); }
}

// ---------- Pflanzen ----------
function plantVariant(p, R) {
  const blink = R.bl > 0 ? 'b' : 'n';
  if (p.kind === 'chomper') return p.state === 'bite' ? 'bite' : p.state === 'chew' ? 'chew' : p.act > 0 ? 'a' : blink;
  if (p.id === 'knallknolle') return p.armT > 0 ? blink : (Math.sin(RT.now * 5 + R.seed) > 0 ? 'aA' : blink + 'A');
  if (p.id === 'knollenwall') { const f = p.hp / p.maxHp; if (f < 0.34) return 'd2'; if (f < 0.67) return 'd1'; return p.act > 0 ? 'a' : blink; }
  if (p.id === 'kuerbisschild') { const f = p.hp / p.maxHp; return f < 0.34 ? 'd2' : f < 0.67 ? 'd1' : blink; }
  if (p.kind === 'magnet' && p.recharge > 0) return 'hold';
  if (p.kind === 'mirror' && p.pauseT > 0) return 'pause';
  if (p.act > 0 || (p.kind === 'producer' && p.glow)) return 'a';
  return blink;
}
function drawPlant(g, p, X, Y, inst) {
  const R = rstate(p);
  R.blink -= RT.dt; if (R.blink <= 0) { R.bl = 0.12; R.blink = 2 + Math.random() * 4; } if (R.bl > 0) R.bl -= RT.dt;
  const age = RT.now - R.born;
  let sx = 1, sy = 1, rot = 0, dy = 0;
  if (age < 0.5) { const u = age / 0.5; sy = Ease.outElastic(u); sx = 1 + (1 - sy) * 0.5; if (u < 0.08) sy = 0.2; }
  // atmen / wiegen
  const k = RT.now * 2.2 + R.seed;
  const frozen = p.iceT > 0;
  if (!frozen) { sy *= 1 + Math.sin(k) * 0.025; sx *= 1 - Math.sin(k) * 0.02; rot = Math.sin(k * 0.6) * 0.03; }
  // Angriff: Rückstoß
  if (p.act > 0 && !frozen) {
    const u = p.act / 0.25;
    if (p.kind === 'shooter' || p.kind === 'lobber' || p.kind === 'boomer') { sx *= 1 + u * 0.1; sy *= 1 - u * 0.1; rot -= u * 0.06; }
    else { sx *= 1 + u * 0.06; sy *= 1 + u * 0.06; }
  }
  if (R.squash > 0) { R.squash -= RT.dt; const u = R.squash / 0.2; sx *= 1 + u * 0.15; sy *= 1 - u * 0.15; }
  if (inst) { // Sofort-Pflanzen schwellen vor dem Zünden an
    const u = 1 - Math.max(0, p.fuse) / (p.def.p.delay || 0.5);
    const s = 1 + u * 0.35 + Math.sin(RT.now * 45) * 0.04 * u;
    sx = s; sy = s;
  }
  // Treffer-Blitz: höchstens alle 0,3 s kurz aufleuchten, statt bei Dauerfressen dauerhaft weiß zu sein
  if (R.hpSeen != null && p.hp < R.hpSeen - 0.01 && !(R.hurtCd > 0)) { R.hurt = 0.09; R.hurtCd = 0.3; R.squash = Math.max(R.squash || 0, 0.12); }
  R.hpSeen = p.hp; if (R.hurt > 0) R.hurt -= RT.dt; if (R.hurtCd > 0) R.hurtCd -= RT.dt;
  const tint = R.hurt > 0 ? ['#FFFFFF', 0.5] : frozen ? ['#8FD8FF', 0.55] : inst && Math.sin(RT.now * 30) > 0 ? ['#FF3B30', 0.35] : null;
  if (p.frogT > 0) {
    dspr(g, plantSprite('frosch', R.bl > 0 ? 'b' : 'n'), X, Y + dy, 1 + Math.sin(k * 3) * 0.05, 1 - Math.sin(k * 3) * 0.05, 0, tint && tint[0], tint && tint[1]);
    return;
  }
  // Leuchtende Pflanzen
  if (p.kind === 'glow') glowAt(g, X, Y - 40, 120 + Math.sin(k) * 10, '#C77DEB', 0.55);
  else if (p.kind === 'producer' && p.glow) glowAt(g, X, Y - 50, 70 + Math.sin(RT.now * 12) * 6, '#FFE45C', 0.7);
  else if (p.kind === 'bank' && p.fill > 0.5) glowAt(g, X, Y - 45, 40 + p.fill * 30, '#FFE45C', p.fill * 0.6);
  if (p.kind === 'healer') glowAt(g, X, Y - 30, 70, '#7ED957', 0.25 + Math.sin(k * 2) * 0.1);
  const v = plantVariant(p, R);
  if (p.id === 'kuerbisschild') {
    dspr(g, plantSprite('kuerbisschild', v), X, Y + dy, sx, sy, 0, tint && tint[0], tint && tint[1]);
    return;
  }
  dspr(g, plantSprite(p.id, v), X, Y + dy, sx, sy, rot, tint && tint[0], tint && tint[1]);
  if (p.id === 'wirbelwind') {
    R.spin = (R.spin || 0) + RT.dt * (p.act > 0 ? 30 : p.recharge > 0 ? 1 : 5);
    g.save(); g.translate(X, Y + dy - 62 * sy); g.rotate(R.spin); g.scale(sx * (0.9 + Math.cos(R.spin * 0.5) * 0.1), sy);
    const bs = spr('wwblades', 90, 90, 45, 45, c => PLANT_ART.wirbelwind_blades(c));
    g.drawImage(bs.cv, -45, -45, 90, 90); g.restore();
    dspr(g, plantSprite('wirbelwind', v), X, Y + dy, sx, sy, rot); // Gesicht über den Flügeln
  }
  if (p.kind === 'bank') { // Füllstand
    const f = clamp(p.fill || 0, 0, 1);
    g.save(); rr(g, X - 14, Y - 30 - f * 28, 28, f * 28 + 2, 5); g.globalAlpha = 0.55; g.fillStyle = '#FFD60A'; g.fill(); g.restore();
  }
  if (p.kind === 'magnet' && p.holding && p.holding.length && p.recharge > 0) {
    const it = p.holding[p.holding.length - 1];
    dspr(g, ePart(it, null, 0), X + 2, Y - 82 + Math.sin(k * 2) * 3, 0.55, 0.55, 0.3);
  }
  if (frozen) { g.save(); g.globalAlpha = 0.5; rr(g, X - 38, Y - 96, 76, 98, 14); g.fillStyle = '#BFF1FF'; g.fill(); g.restore(); gloss(g, X - 20, Y - 70, 7, 26, 0.2, 0.7); }
  // Lebensbalken für Abwehrpflanzen
  if ((p.kind === 'wall' || p.kind === 'pad') && p.hp < p.maxHp * 0.999) hpBar(g, X, Y + 8, 56, p.hp / p.maxHp, '#7ED957');
}
function hpBar(g, x, y, w, f, col) {
  rr(g, x - w / 2, y, w, 9, 4); g.fillStyle = INK; g.fill();
  if (f > 0) { rr(g, x - w / 2 + 2, y + 2, (w - 4) * clamp(f, 0, 1), 5, 2.5); g.fillStyle = f < 0.3 ? '#FF3B30' : col; g.fill(); }
}

// ---------- Kacheln & Weltereignisse ----------
function drawTiles(g, game) {
  const t = RT.now;
  for (let r = 0; r < ROWS; r++) {
    if (!game.active[r]) continue;
    for (let c = 0; c < COLS; c++) {
      const T = game.tiles[r][c], x = fieldX(c), y = rowTop(r) + 2, w = CW, h = CH - 16;
      if (T.trail > 0) { g.save(); g.globalAlpha = Math.min(0.75, T.trail / 3); rr(g, x + 2, y + h * 0.45, w - 4, h * 0.38, 10); g.fillStyle = '#DDF6FF'; g.fill(); gloss(g, x + 30, y + h * 0.6, 30, 5, -0.05, 0.8); g.restore(); }
      if (T.sticky > 0) {
        g.save(); g.globalAlpha = 0.85;
        const rng = makeRng(r * 31 + c);
        for (let i = 0; i < 4; i++) { const bx = x + 14 + rng() * (w - 28), by = y + h * 0.55 + rng() * 22; ell(g, bx, by, 18 + Math.sin(t * 2 + i) * 2, 9); g.fillStyle = i % 2 ? '#7BC043' : '#5FA832'; g.fill(); }
        g.globalAlpha = 1; g.restore();
      }
      if (T.lavaWarn > 0) {
        const pul = 0.35 + Math.sin(t * 16) * 0.2;
        g.save(); g.globalAlpha = pul; rr(g, x + 6, y + 6, w - 12, h - 12, 14); g.fillStyle = '#FF9500'; g.fill(); g.restore();
        if (Math.random() < RT.dt * 8) part('flame', x + Math.random() * w, y + h * 0.7, { vy: -50, g: -20, life: 0.5, size: 6, color: '#FF6A1A' });
      }
      if (T.lava > 0) {
        g.save(); rr(g, x + 4, y + 4, w - 8, h - 6, 16); g.fillStyle = '#FF6A1A'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.clip();
        for (let i = 0; i < 3; i++) { const bx = x + 20 + ((t * 18 + i * 31) % (w - 30)), by = y + 20 + i * 22; ell(g, bx, by, 12, 6); g.fillStyle = '#FFD60A'; g.fill(); }
        g.restore();
        glowAt(g, x + w / 2, y + h / 2, 60, '#FF9500', 0.5);
        if (Math.random() < RT.dt * 3) part('dot', x + 20 + Math.random() * (w - 40), y + h * 0.6, { vy: -80, g: 100, life: 0.6, size: 4, color: '#FFD60A' });
      }
      if (T.warn > 0) {
        const cx = x + w / 2, cy = y + h * 0.62, pul = (t * 3) % 1;
        g.save(); g.globalAlpha = 0.85;
        ell(g, cx, cy, 34, 14); g.lineWidth = 5; g.strokeStyle = '#FF3B30'; g.stroke();
        g.globalAlpha = 1 - pul; ell(g, cx, cy, 34 + pul * 18, 14 + pul * 7); g.lineWidth = 3; g.stroke();
        g.restore();
      }
      if (T.grave) dspr(g, graveSprite(), x + w / 2, y + h * 0.82);
    }
  }
  for (const m of game.mounds) {
    const x = fieldX(m.c + 0.5), y = rowBase(m.row) - 4, wob = Math.sin(t * 20) * 2;
    shaded(g, c => { c.beginPath(); c.ellipse(x, y, 30, 14 + wob, 0, Math.PI, 0); c.closePath(); }, '#8A5A30', { s: 3, l: 3 });
    txt(g, '!', x, y - 34 + Math.sin(t * 6) * 4, 30, '#FF3B30');
  }
}

function drawRowOverlays(g, game) {
  const x0 = VIEW.ox + GX - 8, w = COLS * CW + 16;
  for (let r = 0; r < ROWS; r++) {
    const f = game.rowFx[r], y = rowTop(r);
    if (f.dark > 0) {
      g.save(); g.globalAlpha = Math.min(1, f.dark) * 0.6; rr(g, x0, y, w, CH, 14); g.fillStyle = '#140A2E'; g.fill(); g.restore();
      for (const p of game.plants) if (p.row === r && p.lit) glowAt(g, fieldX(p.col + 0.5), rowBase(r) - 40, 80, '#C77DEB', 0.35);
    }
    if (f.blizzard > 0) {
      g.save(); g.globalAlpha = Math.min(1, f.blizzard) * 0.35; rr(g, x0, y, w, CH, 14); g.fillStyle = '#EAF7FF'; g.fill(); g.restore();
      if (Math.random() < RT.dt * 30) part('snow', x0 + Math.random() * w, y, { vx: -60, vy: 120, g: 0, life: 0.9, size: 3 + Math.random() * 3 });
    }
    if (f.gust > 0) {
      g.save(); g.globalAlpha = Math.min(1, f.gust) * 0.55; g.lineCap = 'round';
      for (let i = 0; i < 6; i++) { const xx = x0 + ((RT.now * 520 + i * 197) % w), yy = y + 18 + i * 13; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + 70, yy); g.lineWidth = 4; g.strokeStyle = '#F7E2A8'; g.stroke(); }
      g.restore();
    }
    if (f.laserWarn > 0) {
      const pul = 0.5 + Math.sin(RT.now * 22) * 0.4;
      g.save(); g.globalAlpha = pul; g.setLineDash([22, 14]); g.lineDashOffset = RT.now * 160;
      g.beginPath(); g.moveTo(x0, rowBase(r) - 50); g.lineTo(x0 + w, rowBase(r) - 50); g.lineWidth = 8; g.strokeStyle = '#FF3B30'; g.stroke(); g.setLineDash([]); g.restore();
    }
  }
  // Nebel (Bonus-Level)
  if (game.rules.fog) {
    const glows = game.plants.filter(p => p.kind === 'glow' && p.frogT <= 0);
    const sp = puffSprite();
    for (let r = 0; r < ROWS; r++) for (let c = 4; c < COLS; c++) {
      let clear = 0;
      for (const q of glows) { const d = Math.hypot(q.col - c, (q.row - r) * 1.2); if (d < 2.6) clear = Math.max(clear, 1 - d / 2.6 + 0.35); }
      const a = clamp(1 - clear, 0, 1) * Math.min(1, (c - 3.4) / 1.2);
      if (a <= 0.02) continue;
      g.save(); g.globalAlpha = a * 0.92;
      for (let k = 0; k < 2; k++) { const ox = Math.sin(RT.now * 0.4 + r * 2 + c + k * 3) * 14; g.drawImage(tinted(sp, '#D9DDEA'), fieldX(c) - 30 + ox + k * 40, rowTop(r) - 20 + k * 30, 120, 110); }
      g.restore();
    }
  }
}

function drawZones(g, game) {
  for (const z of game.zones) {
    if (z.kind === 'gas') {
      const u = z.t / z.dur, a = u < 0.15 ? u / 0.15 : u > 0.75 ? (1 - u) / 0.25 : 1;
      const sp = puffSprite();
      g.save(); g.globalAlpha = a * 0.75;
      for (let i = 0; i < 9; i++) {
        const an = i * 0.7 + RT.now * 0.6, rx = (z.cr + 0.6) * CW, ry = (z.rr + 0.5) * CH * 0.8;
        const x = fieldX(z.c + 0.5) + Math.cos(an) * rx * 0.6, y = rowBase(z.r) - 40 + Math.sin(an * 1.3) * ry * 0.6;
        g.drawImage(tinted(sp, '#C77DEB'), x - 60, y - 50, 120, 100);
      }
      g.restore();
    } else if (z.kind === 'ember') {
      if (Math.random() < RT.dt * 40) part('flame', fieldX(Math.random() * COLS), rowBase(z.r) - 10, { vy: -90, g: -40, life: 0.5, size: 10, size2: 2, color: '#FF9500' });
    } else if (z.kind === 'strike' && !z.done) {
      const x = fieldX(z.c + 0.5), y = rowBase(z.r);
      g.save(); g.globalAlpha = 0.6 + Math.sin(RT.now * 30) * 0.3; ell(g, x, y - 6, 34, 12); g.lineWidth = 5; g.strokeStyle = '#FFE45C'; g.stroke(); g.restore();
      cloudShape(g, x - 40, y - 230, 0.55, '#6B6F8E');
    }
  }
  // Laserstrahlen & Lichtsäulen
  compact(RT.beams, b => (b.t += RT.dt) < b.max);
  for (const b of RT.beams) {
    const u = b.t / b.max, a = 1 - u;
    const y = rowBase(b.r) - 50, x0 = b.x0 != null ? b.x0 : VIEW.ox + GX - 20, x1 = b.x1 != null ? b.x1 : VIEW.ox + GX + COLS * CW + 20;
    g.save(); g.globalAlpha = a; g.lineCap = 'round';
    for (const [w, c] of [[40, INK], [32, b.color], [12, '#fff']]) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.lineWidth = w * (0.6 + 0.4 * a); g.strokeStyle = c; g.stroke(); }
    g.restore();
  }
}

// ---------- Projektile ----------
function drawProjectiles(g, game, a, row) {
  for (const p of game.projs) {
    if (row != null && (p.row !== row || p.kind === 'lob' || p.kind === 'bee' || p.kind === 'boom')) continue;
    if (row == null && !(p.kind === 'lob' || p.kind === 'bee' || p.kind === 'boom')) continue;
    if (p.wait > 0) continue;
    const x = lerp(p.ox, p.x, a);
    if (p.kind === 'lob') {
      const h = lerp(p.oh || 0, p.h, a);
      const X = fieldX(x), Y = rowBase(p.row) - 66 - h * 95;
      shadowAt(g, X, rowBase(p.row), 36, 0.5);
      dspr(g, projSprite('lob'), X, Y + 10, 1, 1, RT.now * 6);
    } else if (p.kind === 'bee') {
      const ry = p.ory != null ? lerp(p.ory, p.ry, a) : p.ry;
      const X = fieldX(x), Y = rowBase(ry) - 70;
      dspr(g, projSprite('bee'), X, Y, p.vx < 0 ? -1 : 1, 1 + Math.sin(RT.now * 40) * 0.08, Math.atan2(p.vy, Math.abs(p.vx) + 0.01) * 0.3);
    } else if (p.kind === 'boom') {
      dspr(g, projSprite('boom'), fieldX(x), rowBase(p.row) - 56, 1.1, 1.1, p.spin);
    } else {
      const X = fieldX(x), Y = rowBase(p.row) - MOUTH;
      if (p.kind === 'eis' && Math.random() < RT.dt * 20) part('snow', X, Y, { vx: -40, vy: (Math.random() - 0.5) * 40, g: 0, life: 0.35, size: 3 });
      dspr(g, projSprite(p.kind), X, Y + 10, p.crit ? 1.5 : 1, p.crit ? 1.5 : 1, p.kind === 'stachel' ? 0 : RT.now * 8);
      if (p.crit) glowAt(g, X, Y, 26, '#FFD60A', 0.7);
    }
  }
}
function drawEnemyProjectiles(g, game) {
  for (const q of game.eprojs) {
    const u = clamp(q.t / q.dur, 0, 1);
    let x0, r0, x1, r1;
    if (q.back) {
      const src = game.enemies.find(e => e.uid === q.from);
      x0 = q.bx; r0 = q.br; x1 = src ? src.x : q.sx; r1 = src ? src.row : q.sr;
    } else { x0 = q.sx - 0.3; r0 = q.sr; x1 = q.col + 0.5; r1 = q.row; }
    const X = lerp(fieldX(x0), fieldX(x1), u), Yb = lerp(rowBase(r0), rowBase(r1), u);
    if (q.kind === 'beam') {
      const X0 = fieldX(x0), Y0 = rowBase(r0) - 70;
      g.save(); g.lineCap = 'round';
      for (const [w, c] of [[14, INK], [9, '#C77DEB'], [3, '#fff']]) { g.beginPath(); g.moveTo(X0, Y0); g.lineTo(X, Yb - 50); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
      g.restore();
      dspr(g, projSprite('beam'), X, Yb - 40);
      continue;
    }
    if (q.kind === 'tentacle') {
      const tx = fieldX(x1), ty = rowBase(r1);
      g.save(); g.globalAlpha = 0.3 + u * 0.4; ell(g, tx, ty - 6, 20 + u * 20, 8 + u * 6); g.fillStyle = '#2B2D42'; g.fill(); g.restore();
      if (u > 0.75) { const k = (u - 0.75) / 0.25; g.save(); g.beginPath(); g.rect(tx - 60, ty - 200, 120, 196); g.clip(); dspr(g, projSprite('tentacle'), tx, ty + 60 - k * 70, 1.2, 1.2, 0); g.restore(); }
      continue;
    }
    const arc = q.kind === 'rocket' ? 90 : 150;
    const Y = Yb - 60 - Math.sin(u * Math.PI) * arc;
    shadowAt(g, X, Yb, 34, 0.45);
    const ang = q.kind === 'rocket' ? Math.atan2(-Math.cos(u * Math.PI) * arc * Math.PI, fieldX(x1) - fieldX(x0)) + Math.PI : RT.now * 7;
    dspr(g, projSprite(q.kind), X, Y + 10, 1.1, 1.1, ang);
    if (q.kind === 'fireball' && Math.random() < RT.dt * 30) part('flame', X, Y, { vx: 0, vy: -30, g: 0, life: 0.35, size: 9, size2: 2, color: '#FF9500' });
  }
}

// ---------- Sonne & Rasenflitzer ----------
function sunScreen(s, a) {
  if (s.state === 'fly') {
    const u = Ease.inOutCubic(Math.min(1, s.t / 0.6));
    const tx = HUD_SUN.x, ty = HUD_SUN.y;
    const fx = s._fx != null ? s._fx : fieldX(s.x), fy = s._fy != null ? s._fy : sunY(s.y);
    return [lerp(fx, tx, u), lerp(fy, ty, u) - Math.sin(u * Math.PI) * 60, 1 - u * 0.45];
  }
  return [fieldX(lerp(s.ox, s.x, a)), sunY(lerp(s.oy, s.y, a)), 1];
}
function drawSuns(g, game, a) {
  const rays = sunRays();
  for (const s of game.suns) {
    const [X, Y, sc0] = sunScreen(s, a);
    const R = rstate(s);
    const age = RT.now - R.born;
    let sc = sc0 * (age < 0.3 ? Ease.outBack(age / 0.3) : 1);
    if (s.state === 'rest' && s.t > s.life - 2.2 && Math.sin(RT.now * 20) > 0.3) continue; // blinkt vor dem Verschwinden
    const bob = s.state === 'rest' ? Math.sin(RT.now * 3 + R.seed) * 3 : 0;
    g.save(); g.translate(X, Y + bob); g.scale(sc, sc);
    g.save(); g.rotate(RT.now * 0.8 + R.seed); g.drawImage(rays.cv, -60 * (s.big ? 1.2 : 1), -60 * (s.big ? 1.2 : 1), 120 * (s.big ? 1.2 : 1), 120 * (s.big ? 1.2 : 1)); g.restore();
    glowAt(g, 0, 0, 52, '#FFE45C', 0.55);
    const sp = sunSprite(s.big);
    const sq = Math.sin(RT.now * 5 + R.seed) * 0.04;
    g.drawImage(sp.cv, -sp.ax * (1 + sq), -sp.ay * (1 - sq) + 10, sp.w * (1 + sq), sp.h * (1 - sq));
    g.restore();
  }
}
function drawMowers(g, game, a, r) {
  const m = game.mowers[r];
  if (m.state === 'none' || m.state === 'gone') return;
  const R = rstate(m);
  const water = game.tiles[r][0].type === 'water';
  const x = lerp(m.ox, m.x, a);
  const X = fieldX(x) - 6, Y = rowBase(r) + 4;
  const run = m.state === 'run';
  if (run && Math.random() < RT.dt * 40) part(water ? 'drop' : 'puff', X - 40, Y - 8, { vx: -100 - Math.random() * 80, vy: -40, g: water ? 600 : -10, life: 0.5, size: water ? 4 : 14, size2: water ? 4 : 26, color: water ? '#BFF1FF' : '#fff', a: 0.8 });
  if (run && Math.random() < RT.dt * 30) part('leaf', X + 30, Y - 4, { vx: -60 + Math.random() * 120, vy: -200, life: 0.7, size: 6, color: '#7ED957', vr: 20 });
  let rot = run ? Math.sin(RT.now * 40) * 0.04 : Math.sin(RT.now * 2 + r) * 0.015;
  let al = 1;
  if (m.state === 'wreck') { rot = 0.4; al = 1 - (m.wreckT || 0) / 1.2; if (Math.random() < RT.dt * 20) part('puff', X, Y - 40, { vy: -80, g: -20, life: 0.7, size: 10, size2: 26, color: '#8E9AAF' }); }
  shadowAt(g, X, Y - 2, 90, al);
  g.save(); g.globalAlpha = al;
  dspr(g, mowerSprite(water ? 'water' : 'land', SAVE && SAVE.cosm.mower), X, Y + (run ? Math.abs(Math.sin(RT.now * 30)) * -3 : 0), 1, 1, rot);
  g.restore();
}

// ---------- Hauptfunktion ----------
const _rowEnemies = [[], [], [], [], []];
function renderGame(g, game, a, o = {}) {
  RT.timestop = Math.max(0, RT.timestop - RT.dt);
  const W = game.W, T = themeOf(W);
  g.setTransform(VIEW.px, 0, 0, VIEW.px, 0, 0);
  g.fillStyle = T.sky[1]; g.fillRect(0, 0, VIEW.w, VIEW.h);
  const [shx, shy] = shakeOffset(RT.now);
  g.setTransform(VIEW.px, 0, 0, VIEW.px, shx * VIEW.px, shy * VIEW.px);
  const bg = buildBackground(game);
  g.drawImage(bg, 0, 0, VIEW.w, VIEW.h);
  g.lineJoin = 'round'; g.lineCap = 'round';
  drawTiles(g, game);
  if (o.hover) drawHover(g, game, o.hover);
  // Gegner pro Reihe sortieren (von rechts nach links -> vordere liegen oben)
  for (let r = 0; r < ROWS; r++) _rowEnemies[r].length = 0;
  const fliers = [];
  for (const e of game.enemies) { if (e.dead) continue; if (e.flying) fliers.push(e); else _rowEnemies[e.row].push(e); }
  for (let r = 0; r < ROWS; r++) {
    drawMowers(g, game, a, r);
    const cells = game.cells[r];
    // Bodenpflanzen, Seerosen, Kürbis-Rückseiten
    for (let c = 0; c < COLS; c++) {
      const cell = cells[c], X = fieldX(c + 0.5), Y = rowBase(r);
      if (cell.main && cell.main.def.layer === 'ground') drawPlant(g, cell.main, X, Y);
      if (cell.pad) drawPlant(g, cell.pad, X, Y + 4);
      if (cell.shield && cell.shield.frogT <= 0) dspr(g, plantSprite('kuerbisschild', 'back'), X, Y - (cell.pad ? 6 : 0) - (cell.main && cell.main.pot ? 18 : 0));
    }
    for (let c = 0; c < COLS; c++) {
      const cell = cells[c], X = fieldX(c + 0.5);
      let Y = rowBase(r) - (cell.pad ? 8 : 0);
      const p = cell.main;
      if (p && p.def.layer !== 'ground') {
        if (p.pot) { dspr(g, plantSprite('topf', 'n'), X, Y + 2); Y -= 20; }
        else shadowAt(g, X, Y, 70, 0.7);
        drawPlant(g, p, X, Y);
      }
      if (cell.shield) drawPlant(g, cell.shield, X, rowBase(r) - (cell.pad ? 6 : 0) - (p && p.pot ? 18 : 0));
    }
    for (const p of game.instants) if (p.row === r) drawPlant(g, p, fieldX(p.col + 0.5), rowBase(r), true);
    const list = _rowEnemies[r];
    list.sort((p, q) => q.x - p.x);
    for (const e of list) { if (e.boss) drawBoss(g, e, a); else drawEnemy(g, e, a); }
    for (const c of FX.corpses) if (c.row === r) drawCorpse(g, c);
    drawProjectiles(g, game, a, r);
  }
  fliers.sort((p, q) => p.row - q.row || q.x - p.x);
  for (const e of fliers) drawEnemy(g, e, a);
  drawProjectiles(g, game, a, null);
  drawEnemyProjectiles(g, game);
  drawZones(g, game);
  drawRowOverlays(g, game);
  drawRings(g);
  drawParticles(g, false);
  drawBolts(g);
  drawFlyItems(g);
  if (RT.timestop > 0) { g.save(); g.globalAlpha = Math.min(0.25, RT.timestop * 0.3); g.fillStyle = '#AF52DE'; g.fillRect(0, 0, VIEW.w, VIEW.h); g.restore(); }
  drawSuns(g, game, a);
  drawParticles(g, true);
  drawTexts(g);
  g.setTransform(VIEW.px, 0, 0, VIEW.px, 0, 0);
}

function drawHover(g, game, h) {
  if (h.r < 0 || h.r >= ROWS || h.c < 0 || h.c >= COLS || !game.active[h.r]) return;
  const x = fieldX(h.c), y = rowTop(h.r) + 2;
  const pul = 0.5 + Math.sin(RT.now * 6) * 0.15;
  g.save();
  if (h.mode === 'row') { g.globalAlpha = pul * 0.6; rr(g, VIEW.ox + GX - 8, y, COLS * CW + 16, CH - 16, 14); g.fillStyle = '#FF3B30'; g.fill(); g.restore(); return; }
  g.globalAlpha = pul * 0.55;
  rr(g, x + 3, y + 3, CW - 6, CH - 22, 14); g.fillStyle = h.ok ? '#FFFFFF' : '#FF3B30'; g.fill();
  g.globalAlpha = 1; g.lineWidth = 4; g.strokeStyle = h.ok ? '#FFFFFF' : '#FF3B30'; g.setLineDash([12, 8]); g.lineDashOffset = -RT.now * 30; g.stroke(); g.setLineDash([]);
  g.restore();
  if (h.id && h.ok) {
    g.save(); g.globalAlpha = 0.5;
    const cell = game.cells[h.r][h.c];
    const lift = (cell.pad && PLANTS[h.id].layer !== 'pad' ? 8 : 0) + (game.W.roof && PLANTS[h.id].layer === 'main' && !game.isInstant(h.id) ? 20 : 0);
    dspr(g, plantSprite(h.id, 'n'), x + CW / 2, rowBase(h.r) - lift);
    g.restore();
  }
}

// ---------- Leichen & fliegende Teile ----------
function drawCorpse(g, c) {
  const u = c.t / c.max, e = c.e;
  g.save();
  const sc = (ENEMY_LOOK[e.id] && ENEMY_LOOK[e.id].scale) || 1;
  if (c.kind === 'fly') {
    g.translate(c.X + u * 420, c.Y - Math.sin(u * Math.PI * 0.8) * 260 - u * 80); g.rotate(u * 14); g.globalAlpha = 1 - u * 0.5;
    g.scale(sc, sc); drawEnemyFigure(g, e, rstate(e), null);
  } else if (c.kind === 'ash') {
    g.translate(c.X, c.Y); g.globalAlpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3; g.scale(sc, sc * (u < 0.5 ? 1 : 1 - (u - 0.5) * 0.6));
    drawEnemyFigure(g, e, rstate(e), [INK, 0.85]);
  } else if (c.kind === 'boss') {
    const k = Math.min(1, u * 1.4);
    g.translate(c.X, c.Y + 12 + k * 30); g.globalAlpha = u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25;
    dspr(g, bossSprite(e.id, 'b'), 0, 0, 1 + k * 0.1, 1 - k * 0.35, Math.sin(RT.now * 30) * 0.03 * (1 - k), '#FFFFFF', Math.sin(RT.now * 25) > 0 ? 0.5 : 0);
  } else {
    // umkippen nach hinten
    const k = Ease.outBack(Math.min(1, u / 0.45), 1.2);
    g.translate(c.X, c.Y); g.globalAlpha = u < 0.65 ? 1 : 1 - (u - 0.65) / 0.35;
    g.rotate(k * 1.45); g.scale(sc, sc);
    const R = rstate(e); R.walk = 0;
    drawEnemyFigure(g, e, R, ['#FFFFFF', Math.max(0, 0.5 - u * 2)]);
  }
  g.restore();
}
function drawFlyItems(g) {
  compact(RT.flyItems, f => (f.t += RT.dt) < f.max);
  for (const f of RT.flyItems) {
    const u = Ease.inOutCubic(f.t / f.max);
    const x = lerp(f.x0, f.x1, u), y = lerp(f.y0, f.y1, u) - Math.sin(u * Math.PI) * 80;
    dspr(g, f.spr, x, y, 1 - u * 0.4, 1 - u * 0.4, u * 6);
  }
}

// ---------- Ereignisse -> Effekte & Klänge ----------
function plantXY(p) { return [fieldX(p.col + 0.5), rowBase(p.row)]; }
function eXY(e) { return enemyScreen(e, 1); }
const EV = {
  plant(ev, game) {
    const p = ev.p, [X, Y] = plantXY(p);
    burst('chunk', X, Y - 4, 10, { speed: 240, angle: -Math.PI / 2, spread: 2.2, life: 0.5, size: 5, color: [themeOf(game.W).soil, themeOf(game.W).soilD], floor: Y + 6 });
    burst('puff', X, Y - 6, 5, { speed: 90, life: 0.5, size: 12, size2: 26, g: -30, color: '#fff', a: 0.7 });
    ring(X, Y - 6, 10, 60, '#fff', 0.35, 5);
    sfx(game.isInstant(p.id) ? 'fuse' : 'plant');
  },
  plantDie(ev, game) {
    const p = ev.p, [X, Y] = plantXY(p), cause = ev.cause;
    if (cause === 'shovel') { burst('chunk', X, Y - 6, 12, { speed: 260, life: 0.6, size: 5, color: themeOf(game.W).soil, floor: Y + 6 }); sfx('dig'); }
    else if (cause === 'used') burst('puff', X, Y - 20, 6, { speed: 80, life: 0.5, size: 12, size2: 24, g: -20 });
    else {
      burst('leaf', X, Y - 40, 10, { speed: 260, life: 0.8, size: 8, color: [p.def.color, '#4CB944', '#7ED957'], vr: 14 });
      burst('puff', X, Y - 30, 5, { speed: 80, life: 0.5, size: 14, size2: 26, g: -20 });
      sfx(cause === 'eaten' ? 'gulp' : 'squash');
      if (cause === 'smash' || cause === 'crushed') shake(5);
    }
  },
  shoot(ev) {
    const p = ev.p, [X, Y] = plantXY(p);
    const col = p.def.p.proj === 'eis' ? '#BFF1FF' : p.def.p.proj === 'spore' ? '#E6C8F5' : '#fff';
    burst('puff', X + 26, Y - MOUTH, 2, { speed: 60, angle: 0, spread: 1, life: 0.25, size: 6, size2: 14, g: 0, color: col });
    sfx(p.def.p.proj === 'eis' ? 'shootIce' : p.def.p.proj === 'spore' ? 'spore' : p.def.p.proj === 'stachel' ? 'needle' : 'shoot');
  },
  lob(ev) { sfx('lob'); },
  throw(ev) { sfx('throw'); },
  hit(ev) {
    const e = ev.e, [X, Y] = eXY(e);
    const metal = (e.hat && e.hat.metal) || (e.shield && e.shield.metal && ev.kind === 'straight') || (e.ai && e.ai.metal);
    const R = rstate(e); R.squash = e.boss ? 0.12 : 0.18;
    const hy = e.boss ? Y - 120 : Y - 60 * ((ENEMY_LOOK[e.id] && ENEMY_LOOK[e.id].scale) || 1);
    if (ev.kind === 'straight' || ev.kind === 'arc' || ev.kind === 'back' || ev.kind === 'homing') {
      burst(metal ? 'spark' : 'dot', X - 20, hy, metal ? 4 : 5, { speed: 200, angle: 0, spread: 2.6, life: 0.35, size: metal ? 3 : 4, color: metal ? '#FFE45C' : (e.def.color || MATSCH) });
      sfx(metal ? 'hitMetal' : 'hit');
    }
    if (ev.crit) { floatText('KRIT!', X, hy - 40, '#FFD60A', 26); ring(X - 10, hy, 6, 40, '#FFD60A', 0.3, 5); }
  },
  hatOff(ev) {
    const e = ev.e, [X, Y] = eXY(e);
    part('spr', X - 4, Y - 110, { spr: ePart(ev.kind, null, 2), vx: 160 + Math.random() * 80, vy: -380, g: 1200, life: 0.9, size: 1, rot: 0, vr: 9, floor: Y + 10 });
    sfx(ev.kind === 'bucket' ? 'clang' : 'pop');
  },
  shieldOff(ev) {
    const e = ev.e, [X, Y] = eXY(e);
    if (ev.kind === 'paper') { burst('confetti', X - 30, Y - 60, 14, { speed: 240, life: 0.9, size: 5, color: ['#F4F1E8', '#fff', '#D8D2C2'], g: 300 }); sfx('rip'); }
    else { part('spr', X - 30, Y - 40, { spr: ePart(ev.kind, null, 2), vx: 120, vy: -300, g: 1200, life: 0.9, size: 1, vr: 6, floor: Y + 10 }); sfx('clang'); }
  },
  angry(ev) { const [X, Y] = eXY(ev.e); floatText('!!', X, Y - 140, '#FF3B30', 34); burst('puff', X, Y - 120, 4, { speed: 80, life: 0.5, size: 10, size2: 20, g: -40, color: '#fff' }); sfx('angry'); },
  die(ev, game) {
    const e = ev.e, [X, Y] = eXY(e), cause = ev.cause;
    if (e.boss) {
      FX.corpses.push({ e, t: 0, max: 2.6, kind: 'boss', X, Y, row: e.row });
      shake(16, 1.2); flash(0.5); FX.slowmo = 1.4; sfx('bossDie');
      for (let i = 0; i < 8; i++) setTimeout(() => { burst('star', X + (Math.random() - 0.5) * 200, Y - 100 - Math.random() * 120, 6, { speed: 300, life: 0.8, size: 10, color: ['#FFD60A', '#FF9500', '#fff'] }); sfx('pop'); }, i * 180);
      return;
    }
    if (cause === 'chomp') return;
    const kind = cause === 'mower' || cause === 'blow' ? 'fly' : (cause === 'explosion' || cause === 'fire' || cause === 'lightning') ? 'ash' : 'fall';
    FX.corpses.push({ e, t: 0, max: kind === 'fly' ? 1.1 : kind === 'ash' ? 1.1 : 1.0, kind, X, Y, row: e.row });
    if (kind === 'fall' && !ENEMY_LOOK[e.id].slime && !e.def.vehicle) {
      burst('dot', X, Y - 60, 8, { speed: 220, life: 0.5, size: 5, color: e.def.color || MATSCH });
    }
    if (ENEMY_LOOK[e.id] && ENEMY_LOOK[e.id].slime) { burst('drop', X, Y - 30, 14, { speed: 300, life: 0.7, size: 6, color: e.def.color }); sfx('splat'); }
    else if (e.def.vehicle) { burst('chunk', X, Y - 50, 16, { speed: 380, life: 0.9, size: 8, color: ['#1E90FF', '#3A3D52', '#B8C2D1'], floor: Y + 6 }); shake(6); sfx('crash'); }
    else if (kind === 'fly') sfx('boing');
    else sfx('die');
    if (e.flying && cause !== 'blow') sfx('pop');
    if (kind === 'ash') setTimeout(() => burst('dot', X, Y - 50, 10, { speed: 120, life: 0.8, size: 4, color: INK, g: 200 }), 700);
  },
  poof(ev) { const [X, Y] = eXY(ev.e); burst('puff', X, Y - 50, 8, { speed: 160, life: 0.6, size: 16, size2: 32, g: -20 }); },
  coin(ev) {
    const [X, Y] = eXY(ev.e);
    for (let i = 0; i < (ev.v >= 25 ? 5 : 1); i++) part('coin', X, Y - 60, { vx: (Math.random() - 0.5) * 200, vy: -420, g: 1100, life: 1.4, size: ev.v >= 25 ? 14 : 11, color: ev.v >= 25 ? '#FFD60A' : '#E8C15A', floor: Y + 4, top: true });
    floatText('+' + ev.v, X, Y - 110, '#FFD60A', 28); sfx('coin');
  },
  explode(ev, game) {
    const X = fieldX(ev.c + 0.5), Y = rowBase(ev.r) - 30;
    const big = !!ev.big;
    shake(big ? 12 : 7, big ? 0.5 : 0.35); flash(big ? 0.35 : 0.15, '#FFE45C'); FX.hitstop = big ? 0.06 : 0.03;
    ring(X, Y, 20, big ? 230 : 120, '#FFD60A', 0.45, 14); ring(X, Y, 10, big ? 170 : 90, '#FF3B30', 0.35, 10);
    burst('puff', X, Y, big ? 16 : 9, { speed: big ? 420 : 260, life: 0.8, size: 22, size2: 46, g: -60, color: ['#FFD60A', '#FF9500', '#FFFFFF'] });
    burst('chunk', X, Y, big ? 18 : 10, { speed: 520, life: 0.9, size: 6, color: [themeOf(game.W).soil, INK], floor: Y + 40 });
    burst('star', X, Y - 20, big ? 10 : 5, { speed: 380, life: 0.6, size: 9, color: ['#FFD60A', '#fff'] });
    sfx(big ? 'explode' : 'explodeSmall');
  },
  rowFire(ev, game) {
    const y = rowBase(ev.r) - 20;
    for (let c = 0; c <= COLS; c++) burst('flame', fieldX(c), y, 6, { speed: 160, angle: -Math.PI / 2, spread: 1.4, life: 0.8, size: 22, size2: 4, g: -100, color: ['#FF3B30', '#FF9500', '#FFD60A'] });
    shake(9, 0.5); flash(0.2, '#FF9500'); bgKey = ''; sfx('fire');
  },
  gas(ev) { sfx('gas'); },
  timestop(ev) { RT.timestop = ev.dur; sfx('timestop'); ring(VIEW.w / 2, 380, 40, 900, '#C77DEB', 0.8, 18); },
  lobHit(ev) {
    const X = fieldX(ev.x), Y = rowBase(ev.row) - 30;
    burst('drop', X, Y, 9, { speed: 260, life: 0.6, size: 6, color: '#FF9500' }); ring(X, Y + 20, 10, 60, '#FF9500', 0.3, 5); sfx('squash');
  },
  sting(ev) { const X = fieldX(ev.x), Y = rowBase(ev.ry) - 70; burst('spark', X, Y, 4, { speed: 160, life: 0.25, size: 3, color: '#FFD60A' }); sfx('sting'); },
  lightning(ev) {
    const p = ev.p, [X, Y] = plantXY(p);
    const pts = [[X, Y - 100]];
    for (const q of ev.path) pts.push([fieldX(q.x), rowBase(q.r) - 60]);
    bolt(pts, '#FFE45C', 0.35, 6);
    for (const q of ev.path) burst('spark', fieldX(q.x), rowBase(q.r) - 60, 6, { speed: 260, life: 0.3, size: 3, color: '#FFE45C' });
    flash(0.12, '#FFF6A8'); sfx('zap');
  },
  magnet(ev) {
    const [X, Y] = plantXY(ev.p), [EX, EY] = eXY(ev.e);
    RT.flyItems.push({ spr: ePart(ev.kind, null, 0), x0: EX, y0: EY - 110, x1: X, y1: Y - 82, t: 0, max: 0.55 });
    sfx('magnet');
  },
  bind(ev) { const [X, Y] = eXY(ev.e); burst('leaf', X, Y - 20, 8, { speed: 200, angle: -Math.PI / 2, spread: 1.6, life: 0.6, size: 7, color: '#7ED957' }); sfx('vine'); },
  blow(ev) {
    const p = ev.p, y = rowBase(p.row) - 50;
    for (let i = 0; i < 18; i++) part('puff', fieldX(p.col + 1 + Math.random() * 8), y + (Math.random() - 0.5) * 40, { vx: 600, vy: 0, g: 0, drag: 0.4, life: 0.6, size: 10, size2: 22, color: '#E6FAFF', a: 0.8 });
    sfx('whoosh');
  },
  biteStart(ev) { const p = ev.p; rstate(p).squash = 0.2; },
  chomp(ev) { const [X, Y] = plantXY(ev.p); burst('dot', X + 30, Y - 50, 8, { speed: 200, life: 0.4, size: 5, color: MATSCH }); shake(3); sfx('chomp'); },
  eat(ev) { const p = ev.p; if (!p) return; const [X, Y] = plantXY(p); part('leaf', X + 20, Y - 40, { vx: 100 + Math.random() * 80, vy: -200, life: 0.5, size: 5, color: p.def.color || '#7ED957', vr: 12 }); sfx('munch'); },
  spike(ev) { const [X, Y] = eXY(ev.e); burst('spark', X, Y - 6, 3, { speed: 140, life: 0.25, size: 3, color: '#fff' }); },
  armed(ev) { const [X, Y] = plantXY(ev.p); burst('chunk', X, Y - 6, 8, { speed: 200, life: 0.5, size: 4, color: '#8A5A30', floor: Y + 6 }); rstate(ev.p).squash = 0.25; sfx('armed'); },
  bankPop(ev) { const [X, Y] = plantXY(ev.p); burst('star', X, Y - 60, 6, { speed: 200, life: 0.5, size: 8, color: '#FFD60A' }); sfx('sunSpawn'); },
  reflect(ev) { const [X, Y] = plantXY(ev.p); ring(X, Y - 50, 10, 60, '#BFF1FF', 0.3, 6); burst('spark', X, Y - 50, 6, { speed: 220, life: 0.3, size: 3, color: '#fff' }); sfx('ping'); },
  frog(ev) { const [X, Y] = plantXY(ev.p); burst('puff', X, Y - 40, 10, { speed: 180, life: 0.6, size: 14, size2: 28, g: -20, color: '#C77DEB' }); sfx('frog'); },
  unfrog(ev) { const [X, Y] = plantXY(ev.p); burst('puff', X, Y - 40, 8, { speed: 160, life: 0.5, size: 12, size2: 24, g: -20, color: '#fff' }); rstate(ev.p).born = RT.now; sfx('poof'); },
  frogEnemy(ev) { const [X, Y] = eXY(ev.e); burst('puff', X, Y - 40, 10, { speed: 180, life: 0.6, size: 14, size2: 28, g: -20, color: '#C77DEB' }); floatText('Quak!', X, Y - 100, '#7ED957', 28); sfx('frog'); },
  castStart(ev) { const [X, Y] = eXY(ev.e); burst('star', X - 30, Y - 60, 6, { speed: 120, life: 0.6, size: 7, color: ['#C77DEB', '#FFE45C'] }); sfx('magic'); },
  sling(ev) { sfx('throw'); },
  impact(ev, game) {
    const X = fieldX(ev.c + 0.5), Y = rowBase(ev.r) - 20;
    const col = { mud: '#8A5A30', ball: '#9AA3B5', fireball: '#FF6A1A', ice: '#BFF1FF', scarab: '#00C7BE', rocket: '#FF3B30' }[ev.kind] || '#8A5A30';
    burst('dot', X, Y, 10, { speed: 260, life: 0.5, size: 6, color: col }); ring(X, Y + 14, 10, 70, col, 0.35, 6);
    shake(ev.kind === 'rocket' || ev.kind === 'fireball' ? 6 : 3); sfx(ev.kind === 'rocket' || ev.kind === 'fireball' ? 'explodeSmall' : 'thud');
  },
  tentacle(ev) { const X = fieldX(ev.c + 0.5), Y = rowBase(ev.r); burst('drop', X, Y - 10, 12, { speed: 300, life: 0.6, size: 6, color: '#BFF1FF' }); shake(6); sfx('splash'); },
  mound(ev) { sfx('dig'); },
  surface(ev) { const [X, Y] = eXY(ev.e); const water = ev.e.def.diver; burst(water ? 'drop' : 'chunk', X, Y - 10, 12, { speed: 280, life: 0.6, size: 6, color: water ? '#BFF1FF' : '#8A5A30', floor: Y + 6 }); sfx(water ? 'splash' : 'pop'); },
  dive(ev) { const [X, Y] = eXY(ev.e); burst('drop', X, Y - 10, 10, { speed: 220, life: 0.5, size: 5, color: '#BFF1FF' }); sfx('splash'); },
  vault(ev) { sfx('boing'); },
  land(ev) { const [X, Y] = eXY(ev.e); burst('puff', X, Y - 4, 5, { speed: 100, life: 0.4, size: 10, size2: 20, g: -10 }); },
  tirePop(ev) { const [X, Y] = eXY(ev.e); burst('chunk', X, Y - 20, 10, { speed: 300, life: 0.6, size: 6, color: '#3A3D52', floor: Y + 6 }); shake(6); sfx('pop'); },
  skid(ev) { sfx('skid'); },
  windup(ev) { sfx('whoosh'); },
  smash(ev) { const e = ev.e, [X, Y] = eXY(e); rstate(e).slam = 0.25; burst('chunk', X - 60, Y - 4, 14, { speed: 320, life: 0.6, size: 6, color: '#8A5A30', floor: Y + 6 }); ring(X - 60, Y, 10, 100, '#fff', 0.35, 8); shake(10, 0.4); sfx('smash'); },
  throwImp(ev) { sfx('yeet'); },
  disco(ev) { const [X, Y] = eXY(ev.e); burst('star', X, Y - 100, 10, { speed: 260, life: 0.8, size: 8, color: ['#FF6FB5', '#FFD60A', '#00C7BE', '#AF52DE'] }); sfx('disco'); },
  gust(ev) { sfx('gust'); },
  lavaWarn(ev) { sfx('rumble'); },
  lavaOn(ev) { const X = fieldX(ev.c + 0.5), Y = rowBase(ev.r) - 30; burst('flame', X, Y, 10, { speed: 160, life: 0.6, size: 12, size2: 3, g: -60, color: ['#FF6A1A', '#FFD60A'] }); sfx('sizzle'); },
  strike(ev) {
    const X = fieldX(ev.c + 0.5), Y = rowBase(ev.r) - 20;
    bolt([[X + 30, 0], [X - 20, Y * 0.5], [X, Y]], '#FFE45C', 0.4, 8); flash(0.3, '#FFF6A8'); shake(7); ring(X, Y, 10, 90, '#FFE45C', 0.35, 8); sfx('thunder');
  },
  mower(ev) { sfx('mower'); },
  mowerWreck(ev) { const m = ev.m, X = fieldX(m.x), Y = rowBase(m.row) - 30; burst('chunk', X, Y, 14, { speed: 380, life: 0.8, size: 7, color: ['#FF3B30', '#3A3D52'], floor: Y + 30 }); shake(8); sfx('crash'); },
  wave(ev, game) { if (ev.idx === 0) { banner('Die Matschlinge kommen!', { color: '#FFD60A', size: 54, dur: 2.4 }); sfx('horn'); } },
  hugeWave(ev) { banner(ev.final ? 'Letzte Welle!' : 'Riesige Welle!', { color: ev.final ? '#FF3B30' : '#FF9500', size: 66, dur: 3, sub: ev.final ? 'Jetzt gilt’s!' : 'Haltet die Reihen!' }); sfx('alarm'); musicBoost(0.35); },
  sunCollect(ev) { const s = ev.s, R = rstate(s); const [X, Y] = sunScreen(Object.assign({}, s, { state: 'rest' }), 1); s._fx = X; s._fy = Y; burst('star', X, Y, 5, { speed: 160, life: 0.4, size: 6, color: '#FFE45C', top: true }); sfx('sun'); },
  sunGain(ev) { HUD.sunBump = 0.3; },
  sunSpawn(ev) { if (ev.s.from === 'plant' || ev.s.from === 'bank') sfx('sunSpawn'); },
  sunExpire(ev) { const [X, Y] = sunScreen(ev.s, 1); burst('puff', X, Y, 4, { speed: 60, life: 0.4, size: 10, size2: 20, g: -20, color: '#FFE45C' }); },
  beltCard() { sfx('tick'); },
  itemFrost(ev) { flash(0.5, '#BFF1FF'); for (let i = 0; i < 60; i++) part('snow', Math.random() * VIEW.w, -10 - Math.random() * 200, { vx: -40, vy: 260 + Math.random() * 200, g: 0, life: 2, size: 3 + Math.random() * 4 }); sfx('freeze'); shake(4); },
  itemBomb(ev) { const y = rowBase(ev.row) - 30; for (let c = 0; c < COLS; c += 1.5) EV.explode({ r: ev.row, c, big: c % 3 === 0 }, S.game); },
  itemMower(ev) { const X = fieldX(-0.55), Y = rowBase(ev.row); burst('star', X, Y - 40, 8, { speed: 200, life: 0.6, size: 8, color: '#FFD60A' }); sfx('unlock'); },
  freeze(ev) { const [X, Y] = eXY(ev.e); burst('snow', X, Y - 50, 6, { speed: 140, life: 0.5, size: 4 }); sfx('freeze'); },
  plantFreeze(ev) { const [X, Y] = plantXY(ev.p); burst('snow', X, Y - 40, 8, { speed: 140, life: 0.5, size: 4 }); sfx('freeze'); },
  thaw(ev) { const [X, Y] = plantXY(ev.p); burst('puff', X, Y - 40, 6, { speed: 100, life: 0.5, size: 10, size2: 22, g: -40 }); },
  immune(ev) { const [X, Y] = eXY(ev.e); if (!ev.e._imT || RT.now - ev.e._imT > 1) { ev.e._imT = RT.now; floatText('Immun!', X, Y - 140, '#FF9500', 22); } },
  blocked(ev) { const [X, Y] = eXY(ev.e); if (!ev.e._blT || RT.now - ev.e._blT > 1.2) { ev.e._blT = RT.now; floatText('Geblockt!', X, Y - (ev.e.boss ? 280 : 140), '#B8C2D1', 24); sfx('clang'); } },
  fizzle(ev) { const p = ev.p; burst('puff', fieldX(p.x), rowBase(p.row) - MOUTH, 2, { speed: 40, life: 0.3, size: 6, size2: 12, g: -20 }); },
  bounce(ev) { const p = ev.p; burst('spark', fieldX(p.x), rowBase(p.row) - MOUTH, 3, { speed: 160, angle: Math.PI, spread: 1.6, life: 0.25, size: 3, color: '#fff' }); },
  graveBreak(ev) { const X = fieldX(ev.c + 0.5), Y = rowBase(ev.r); burst('chunk', X, Y - 30, 12, { speed: 300, life: 0.7, size: 7, color: '#A8A3C8', floor: Y + 6 }); },
  graveRise(ev) { const X = fieldX(ev.c + 0.5), Y = rowBase(ev.r); burst('chunk', X, Y - 10, 10, { speed: 260, life: 0.6, size: 6, color: '#5A4470', floor: Y + 6 }); sfx('rumble'); },
  hop(ev) { const [X, Y] = eXY(ev.e); burst('puff', X, Y, 3, { speed: 60, life: 0.3, size: 8, size2: 14, g: -10 }); },
  stuck(ev) { sfx('squash'); },
  glowUp() {}, chewDone() {}, catch() {}, magnetReady() {}, blowerReady() {}, mirrorReady() {},
  // Bosse
  bossSoon(ev) { banner('Der Boss naht!', { color: '#AF52DE', size: 62, dur: 2.6, sub: BOSSES[ev.boss].name + ' ist gleich da – bau schnell aus!' }); sfx('alarm'); shake(4, 0.6); },
  bossIntro(ev) { const e = ev.e; banner(BOSSES[e.id].name, { color: '#FF3B30', size: 70, dur: 3.2, sub: 'Bossgegner!' }); shake(10, 0.8); sfx('boss'); musicBoss(true); },
  bossPhase(ev) { banner('Phase ' + ev.phase + '!', { color: '#FF9500', size: 60, dur: 2 }); flash(0.3, '#FF3B30'); shake(10, 0.5); sfx('roar'); musicBoost(0.3); },
  bossMove(ev) { const [X, Y] = eXY(ev.e); burst('puff', X, Y, 10, { speed: 200, life: 0.6, size: 18, size2: 36, g: -20 }); shake(8); sfx('thud'); },
  bossMoveWarn(ev) { sfx('warn'); },
  bossThrow(ev) { ev.e.act = 0.6; sfx('throw'); },
  bossSummon(ev) { ev.e.act = 0.8; sfx('roar'); },
  bossDive(ev) { const [X, Y] = eXY(ev.e); burst('drop', X, Y - 30, 24, { speed: 360, life: 0.7, size: 7, color: '#BFF1FF' }); sfx('splash'); },
  bossEmerge(ev) { const [X, Y] = eXY(ev.e); burst('drop', X, Y - 30, 24, { speed: 360, life: 0.7, size: 7, color: '#BFF1FF' }); shake(8); sfx('splash'); },
  darkness(ev) { banner('Finsternis!', { color: '#C77DEB', size: 48, dur: 1.6 }); sfx('magic'); },
  blizzard(ev) { banner('Schneesturm!', { color: '#9FE3FF', size: 48, dur: 1.6 }); sfx('gust'); },
  sandstorm(ev) { banner('Sandsturm!', { color: '#F7CD7A', size: 48, dur: 1.6 }); sfx('gust'); },
  laserWarn(ev) { sfx('charge'); },
  laser(ev) { RT.beams.push({ r: ev.r, t: 0, max: 0.5, color: '#FF3B30' }); shake(10, 0.4); flash(0.2, '#FF3B30'); sfx('laser'); },
  rockets(ev) { ev.e.act = 0.6; sfx('rocket'); },
  repair(ev) { sfx('repair'); },
  repairBreak(ev) { const [X, Y] = eXY(ev.e); burst('spark', X, Y - 120, 16, { speed: 380, life: 0.5, size: 4, color: '#FFD60A' }); floatText('Unterbrochen!', X, Y - 300, '#FFD60A', 28); sfx('clang'); },
  shieldUp(ev) { sfx('clang'); }, shieldDown(ev) { sfx('rip'); },
  win(ev) { FX.slowmo = 1.2; sfx('winHit'); },
  lose(ev) { shake(12, 0.8); sfx('lose'); },
};
function processEvents(game) {
  const evs = game.events;
  if (!evs.length) return;
  game.events = [];
  for (const ev of evs) {
    const h = EV[ev.type];
    if (h) { try { h(ev, game); } catch (err) { if (!processEvents.warned) { processEvents.warned = true; console.warn('FX-Fehler', ev.type, err); } } }
    if (S.onEvent) S.onEvent(ev, game);
  }
}
