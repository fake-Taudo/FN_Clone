// Matschling-Grafik aus Teilen. Alle Teile schauen nach links (Laufrichtung).
// Anker: leg = Hüfte, body = Bodenmitte, head = Halsansatz, arm = Schulter, hat = Kopfmitte.
const MATSCH = '#9D6BD8';
const EP = {
  leg(g, col) {
    const P = pal(col);
    shaded(g, c => rr(c, -7, -2, 14, 20, 6), P.dark, { s: 2, l: 2 });
    shaded(g, c => { c.beginPath(); c.ellipse(-4, 19, 12, 7, 0, 0, TAU); }, '#5A3E8C', { s: 2, l: 3 });
  },
  arm(g, col) {
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-12, 4, -22, 12);
    g.lineWidth = 9 + LW * 2; g.strokeStyle = INK; g.stroke();
    g.lineWidth = 9; g.strokeStyle = pal(col).dark; g.stroke();
    shaded(g, c => ell(c, -23, 13, 7, 7), col, { s: 2, l: 2 });
  },
  body(g, col, v) {
    const P = pal(col);
    const path = c => blob(c, 0, 0, 54, 52, 0.75);
    shaded(g, path, col, { s: 6, l: 5 });
    g.save(); path(g); g.clip();
    ell(g, -4, -18, 16, 17); g.fillStyle = P.light; g.globalAlpha = 0.55; g.fill(); g.globalAlpha = 1;
    if (v === 'mumie') { g.lineWidth = 5; g.strokeStyle = '#D6C7A0'; for (let y = -46; y < 0; y += 11) { g.beginPath(); g.moveTo(-30, y + 6); g.lineTo(30, y - 3); g.stroke(); } g.lineWidth = 1.5; g.strokeStyle = rgba(INK, 0.4); for (let y = -46; y < 0; y += 11) { g.beginPath(); g.moveTo(-30, y + 9); g.lineTo(30, y); g.stroke(); } }
    if (v === 'lava') { g.lineWidth = 3; g.strokeStyle = '#FFE45C'; g.beginPath(); g.moveTo(-14, -40); g.lineTo(-6, -26); g.lineTo(-14, -14); g.moveTo(10, -36); g.lineTo(4, -22); g.lineTo(12, -8); g.stroke(); }
    if (v === 'disco') { for (const [x, y] of [[-10, -30], [8, -20], [-4, -10], [14, -38], [-16, -18]]) { g.save(); g.translate(x, y); g.rotate(0.6); g.fillStyle = '#FFE45C'; g.fillRect(-3, -3, 6, 6); g.restore(); } }
    if (v === 'heiler') { g.fillStyle = '#fff'; rr(g, -16, -34, 30, 22, 5); g.fill(); g.fillStyle = '#FF3B30'; g.fillRect(-4, -31, 6, 16); g.fillRect(-9, -26, 16, 6); }
    if (v === 'sand') { g.fillStyle = '#C9862E'; g.beginPath(); g.moveTo(-30, -44); g.quadraticCurveTo(0, -30, 30, -46); g.lineTo(30, -36); g.quadraticCurveTo(0, -22, -30, -34); g.fill(); }
    if (v === 'taenzer') { g.fillStyle = '#FF6FB5'; g.fillRect(-30, -30, 60, 14); }
    g.restore();
    path(g); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
    // Schleimtropfen unten
    for (const x of [-16, 10]) { shaded(g, c => { c.beginPath(); c.moveTo(x - 5, -2); c.quadraticCurveTo(x, 12, x + 5, -2); c.closePath(); }, col, { s: 1.5, l: 1, lw: 2.5 }); }
  },
  head(g, col, v, kind) {
    const P = pal(col);
    const path = c => { c.beginPath(); c.moveTo(-28, -2); c.bezierCurveTo(-34, -36, -12, -54, 4, -52); c.bezierCurveTo(26, -50, 34, -30, 28, -4); c.quadraticCurveTo(0, 8, -28, -2); c.closePath(); };
    shaded(g, path, col, { s: 6, l: 6 });
    if (kind === 'mumie') {
      g.save(); path(g); g.clip(); g.lineWidth = 6; g.strokeStyle = '#D6C7A0';
      for (let y = -48; y < 0; y += 10) { g.beginPath(); g.moveTo(-34, y + 4); g.lineTo(34, y - 6); g.stroke(); }
      g.restore(); path(g); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
    }
    gloss(g, -14, -36, 13, 6, -0.7);
    // Schleim-Tolle oben
    if (kind !== 'mumie') shaded(g, c => { c.beginPath(); c.moveTo(-4, -50); c.quadraticCurveTo(2, -66, 12, -60); c.quadraticCurveTo(6, -56, 8, -48); c.closePath(); }, col, { s: 1.5, l: 2, lw: 2.8 });
    const blink = v === 'b', hurt = v === 'hurt', eat = v === 'eat', angry = v === 'angry' || kind === 'lava';
    // große, doofe Augen (eins etwas größer)
    if (blink) eyes(g, -6, -26, 22, { closed: true, gap: 0.8 });
    else {
      const lid = kind === 'zauberer' ? 0.35 : 0;
      ell(g, -16, -27, 10, 12); g.fillStyle = '#fff'; g.fill(); g.lineWidth = LW * 0.85; g.strokeStyle = INK; g.stroke();
      ell(g, 4, -29, 12.5, 14); g.fillStyle = '#fff'; g.fill(); g.stroke();
      if (hurt) { eyes(g, 4, -29, 26, { single: true, dizzy: true }); dot(g, -18, -26, 4.5, INK); }
      else {
        dot(g, -19, -25, 5, INK); dot(g, 0, -27, 6, INK);
        dot(g, -20.5, -27, 1.8, '#fff'); dot(g, -2, -29.5, 2.2, '#fff');
      }
      if (angry) { g.lineWidth = LW; g.beginPath(); g.moveTo(-26, -40); g.lineTo(-10, -35); g.moveTo(-4, -38); g.lineTo(16, -46); g.stroke(); }
      if (lid) { g.fillStyle = P.dark; g.beginPath(); g.moveTo(-27, -36); g.lineTo(-5, -36); g.lineTo(-5, -30); g.lineTo(-27, -31); g.fill(); g.beginPath(); g.moveTo(-8, -40); g.lineTo(17, -40); g.lineTo(17, -32); g.lineTo(-8, -32); g.fill(); g.lineWidth = 2.5; g.beginPath(); g.moveTo(-27, -31); g.lineTo(-5, -30); g.moveTo(-8, -32); g.lineTo(17, -32); g.stroke(); }
    }
    // Mund
    if (eat) mouth(g, -10, -12, 20, 'open', { teeth: true });
    else if (hurt) mouth(g, -10, -9, 14, 'wavy');
    else { mouth(g, -10, -11, 18, 'grin', { teeth: true }); }
  },
  cone(g, d) {
    g.save(); if (d >= 2) g.rotate(-0.12);
    const p = c => { c.beginPath(); c.moveTo(-22, 0); c.lineTo(-3, -48 + d * 4); c.quadraticCurveTo(0, -52 + d * 4, 3, -48 + d * 4); c.lineTo(22, 0); c.closePath(); };
    shaded(g, p, '#FF9500', { s: 4, l: 3 });
    g.save(); p(g); g.clip(); g.fillStyle = '#fff'; g.fillRect(-30, -24, 60, 8); g.fillRect(-30, -38, 60, 5); g.restore();
    p(g); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
    shaded(g, c => rr(c, -28, -4, 56, 9, 4), '#E07A0C', { s: 2, l: 2 });
    if (d >= 1) { g.lineWidth = 2.5; g.beginPath(); g.moveTo(8, -30); g.lineTo(2, -22); g.lineTo(9, -16); g.stroke(); }
    if (d >= 2) { g.fillStyle = INK; g.beginPath(); g.moveTo(-14, -10); g.lineTo(-8, -18); g.lineTo(-4, -8); g.fill(); }
    g.restore();
  },
  bucket(g, d) {
    g.save(); if (d >= 2) g.rotate(0.1);
    const p = c => { c.beginPath(); c.moveTo(-24, 0); c.lineTo(-19, -36); c.quadraticCurveTo(0, -40, 19, -36); c.lineTo(24, 0); c.closePath(); };
    shaded(g, p, '#B8C2D1', { s: 5, l: 4 });
    gloss(g, -10, -22, 6, 18, 0.15, 0.85);
    g.save(); p(g); g.clip(); g.lineWidth = 2.5; g.strokeStyle = rgba(INK, 0.35); g.beginPath(); g.moveTo(-24, -10); g.lineTo(24, -10); g.stroke(); g.restore();
    if (d >= 1) { g.fillStyle = rgba(INK, 0.55); ell(g, 10, -20, 5, 4); g.fill(); }
    if (d >= 2) { ell(g, -12, -8, 6, 4); g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.beginPath(); g.moveTo(0, -36); g.lineTo(-4, -26); g.lineTo(2, -20); g.stroke(); }
    g.beginPath(); g.arc(0, -12, 26, Math.PI * 1.05, Math.PI * 1.95, true); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    g.restore();
  },
  paper(g, d) {
    g.save(); g.rotate(-0.08);
    const w = 52 - d * 8;
    shaded(g, c => rr(c, -w / 2, -40, w, 56, 4), '#F4F1E8', { s: 3, l: 2 });
    g.fillStyle = INK; g.font = `700 9px ${FONT}`; g.textAlign = 'center'; g.fillText('MATSCH', 0, -30); g.fillText('POST', 0, -21);
    g.fillStyle = rgba(INK, 0.4); for (let y = -14; y < 12; y += 6) g.fillRect(-w / 2 + 6, y, w - 12, 2.5);
    if (d >= 1) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(w / 2 - 2, -40); g.lineTo(w / 2 - 14, -26); g.lineTo(w / 2 - 4, -12); g.lineTo(w / 2 + 2, -20); g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); }
    g.restore();
  },
  door(g, d) {
    g.save(); if (d >= 2) g.rotate(-0.06);
    shaded(g, c => rr(c, -20, -92, 40, 96, 4), '#8E9AAF', { s: 4, l: 3 });
    rr(g, -13, -84, 26, 38, 2); g.fillStyle = '#D7E3EE'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
    rr(g, -13, -40, 26, 38, 2); g.fill(); g.stroke();
    g.lineWidth = 1; g.strokeStyle = rgba(INK, 0.3);
    for (let x = -12; x < 13; x += 4) { g.beginPath(); g.moveTo(x, -84); g.lineTo(x, -2); g.stroke(); }
    dot(g, 12, -44, 3, '#FFD60A');
    if (d >= 1) { g.lineWidth = 2.5; g.strokeStyle = INK; g.beginPath(); g.moveTo(-6, -70); g.lineTo(2, -60); g.lineTo(-4, -52); g.stroke(); }
    if (d >= 2) { g.fillStyle = rgba(INK, 0.6); g.fillRect(-10, -30, 10, 12); }
    g.restore();
  },
  pole(g) {
    g.lineCap = 'round'; g.beginPath(); g.moveTo(30, 6); g.lineTo(-58, -6);
    g.lineWidth = 5 + LW * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#FFD60A'; g.stroke();
  },
  headband(g) { shaded(g, c => rr(c, -30, -36, 60, 9, 4), '#FF3B30', { s: 1.5, l: 2, lw: 2.8 }); },
  balloon(g) {
    g.lineWidth = 2; g.strokeStyle = INK; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(10, -20, 4, -48); g.stroke();
    shaded(g, c => { c.beginPath(); c.ellipse(4, -72, 22, 26, 0, 0, TAU); }, '#FF3B30', { s: 4, l: 5 });
    gloss(g, -6, -84, 10, 5, -0.8);
    shaded(g, c => { c.beginPath(); c.moveTo(0, -46); c.lineTo(8, -46); c.lineTo(4, -42); c.closePath(); }, '#FF3B30', { s: 1, l: 1, lw: 2 });
  },
  helmet(g) {
    shaded(g, c => { c.beginPath(); c.moveTo(-30, 0); c.quadraticCurveTo(-30, -30, 0, -32); c.quadraticCurveTo(30, -30, 30, 0); c.closePath(); }, '#FFD60A', { s: 4, l: 4 });
    shaded(g, c => rr(c, -34, -4, 68, 8, 4), '#E0B800', { s: 1, l: 1 });
    shaded(g, c => ell(c, -16, -18, 8, 8), '#FFF6A8', { s: 1, l: 1 });
    glowAt(g, -18, -18, 16, '#FFF6A8', 0.8);
  },
  shovel(g) {
    g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-6, -46); g.lineWidth = 4 + LW * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 4; g.strokeStyle = '#A86B3C'; g.stroke();
    shaded(g, c => { c.beginPath(); c.moveTo(-14, 0); c.lineTo(10, 0); c.lineTo(8, 16); c.quadraticCurveTo(-2, 24, -12, 16); c.closePath(); }, '#B8C2D1', { s: 2, l: 2 });
  },
  mask(g) {
    shaded(g, c => rr(c, -34, -40, 46, 20, 9), '#00C7BE', { s: 2, l: 2 });
    rr(g, -30, -37, 38, 14, 6); g.fillStyle = rgba('#BFF1FF', 0.85); g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
    g.lineCap = 'round'; g.beginPath(); g.moveTo(14, -30); g.lineTo(18, -66); g.lineWidth = 5 + LW * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#FF9500'; g.stroke();
  },
  nurse(g) {
    shaded(g, c => { c.beginPath(); c.moveTo(-22, 0); c.lineTo(-18, -20); c.lineTo(18, -20); c.lineTo(22, 0); c.closePath(); }, '#FFFFFF', { s: 2, l: 2 });
    g.fillStyle = '#FF3B30'; g.fillRect(-3, -17, 6, 14); g.fillRect(-7, -13, 14, 6);
  },
  wizhat(g) {
    shaded(g, c => { c.beginPath(); c.moveTo(-28, 0); c.quadraticCurveTo(-8, -40, 14, -70); c.quadraticCurveTo(10, -36, 28, 0); c.closePath(); }, '#1E90FF', { s: 4, l: 4 });
    shaded(g, c => rr(c, -34, -6, 68, 10, 5), '#1570CC', { s: 1, l: 1 });
    for (const [x, y, r] of [[-6, -20, 5], [8, -40, 4], [4, -12, 3]]) { g.save(); g.translate(x, y); g.fillStyle = '#FFE45C'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr2 = i % 2 ? r * 0.45 : r; g.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } g.closePath(); g.fill(); g.restore(); }
  },
  wand(g) {
    g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-26, -20); g.lineWidth = 4 + LW * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 4; g.strokeStyle = '#6B4A2B'; g.stroke();
    g.save(); g.translate(-28, -22); g.fillStyle = '#FFE45C'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 4 : 9; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke(); g.restore();
  },
  afro(g) {
    const p = c => { c.beginPath(); for (let i = 0; i <= 12; i++) { const a = Math.PI + i * Math.PI / 12; const r = 34 + (i % 2) * 5; c.lineTo(Math.cos(a) * r, -8 + Math.sin(a) * r * 0.9); } c.closePath(); };
    shaded(g, p, '#3A2A55', { s: 4, l: 3 });
  },
  turban(g) {
    shaded(g, c => { c.beginPath(); c.ellipse(0, -10, 32, 20, 0, Math.PI, 0); c.lineTo(32, 0); c.lineTo(-32, 0); c.closePath(); }, '#FFFFFF', { s: 3, l: 3 });
    g.lineWidth = 2; g.strokeStyle = rgba(INK, 0.35); for (const y of [-6, -14, -22]) { g.beginPath(); g.moveTo(-28, y + 4); g.quadraticCurveTo(0, y - 6, 28, y); g.stroke(); }
    shaded(g, c => ell(c, 0, -26, 6, 6), '#00C7BE', { s: 1, l: 1, lw: 2.4 });
  },
  flame(g) {
    const p = c => { c.beginPath(); c.moveTo(-18, 0); c.quadraticCurveTo(-22, -24, -8, -30); c.quadraticCurveTo(-6, -18, 0, -40); c.quadraticCurveTo(10, -22, 12, -30); c.quadraticCurveTo(24, -16, 18, 0); c.closePath(); };
    shaded(g, p, '#FF9500', { s: 3, l: 3 });
    g.save(); g.scale(0.55, 0.55); g.translate(0, -4); shaded(g, p, '#FFE45C', { s: 1, l: 1, lw: 2 }); g.restore();
  },
  sling(g) {
    g.lineCap = 'round'; g.lineWidth = 4 + LW * 2; g.strokeStyle = INK;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -18); g.moveTo(0, -18); g.lineTo(-10, -30); g.moveTo(0, -18); g.lineTo(10, -30); g.stroke();
    g.lineWidth = 4; g.strokeStyle = '#A86B3C'; g.stroke();
    g.lineWidth = 2; g.strokeStyle = '#FF3B30'; g.beginPath(); g.moveTo(-10, -30); g.quadraticCurveTo(0, -20, 10, -30); g.stroke();
  },
  bandana(g) { shaded(g, c => { c.beginPath(); c.moveTo(-30, -2); c.quadraticCurveTo(0, -38, 30, -2); c.closePath(); }, '#FF3B30', { s: 2, l: 2 }); for (const [x, y] of [[-10, -12], [8, -16], [0, -6]]) dot(g, x, y, 2.5, '#fff'); },
  flag(g) {
    g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -92); g.lineWidth = 4 + LW * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 4; g.strokeStyle = '#A86B3C'; g.stroke();
    const p = c => { c.beginPath(); c.moveTo(0, -90); c.quadraticCurveTo(18, -96, 36, -88); c.lineTo(34, -62); c.quadraticCurveTo(18, -70, 0, -64); c.closePath(); };
    shaded(g, p, '#FF3B30', { s: 2, l: 3 });
    ell(g, 17, -77, 7, 7); g.fillStyle = MATSCH; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
    dot(g, 15, -78, 1.8, '#fff'); dot(g, 20, -78, 1.8, '#fff');
  },
  club(g) {
    shaded(g, c => { c.beginPath(); c.moveTo(-6, 10); c.lineTo(-14, -60); c.quadraticCurveTo(-4, -76, 12, -64); c.lineTo(8, 10); c.closePath(); }, '#A86B3C', { s: 4, l: 3 });
    g.lineWidth = 2; g.strokeStyle = rgba(INK, 0.4); for (const y of [-50, -34, -18]) { g.beginPath(); g.moveTo(-10, y); g.quadraticCurveTo(0, y + 4, 9, y); g.stroke(); }
    leaf(g, 6, -60, 18, -0.4, '#5BBE4A');
  },
  slime(g, col, v) {
    // Schleimblase: runde, durchscheinende Kugel
    const p = c => { c.beginPath(); c.moveTo(-30, 0); c.bezierCurveTo(-38, -50, 38, -50, 30, 0); c.quadraticCurveTo(0, 8, -30, 0); c.closePath(); };
    g.save(); g.globalAlpha = 0.92; shaded(g, p, col, { s: 6, l: 6 }); g.restore();
    p(g); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
    for (const [x, y, r] of [[12, -18, 5], [-14, -10, 3.5], [16, -34, 3]]) { ell(g, x, y, r, r); g.fillStyle = rgba('#fff', 0.6); g.fill(); g.lineWidth = 1.5; g.strokeStyle = rgba(INK, 0.5); g.stroke(); }
    gloss(g, -14, -30, 12, 6, -0.7);
    if (v === 'b') eyes(g, -6, -18, 16, { closed: true, gap: 0.9 });
    else { eyes(g, -6, -18, 16, { gap: 0.9, lx: -0.3 }); }
    mouth(g, -8, -6, 12, v === 'eat' ? 'open' : 'grin', { teeth: true });
  },
  frog(g) { PLANT_ART.frosch(g, 'n'); },
};

function enemyCol(e) { return e.def.color || MATSCH; }
function ePart(name, col, v = '', extra = '') {
  const key = 'ep:' + name + ':' + col + ':' + v + ':' + extra;
  const box = { leg: [40, 44, 20, 6], arm: [50, 36, 36, 10], body: [80, 76, 40, 64], head: [84, 92, 42, 70], cone: [64, 64, 32, 56], bucket: [64, 50, 32, 42], paper: [64, 64, 32, 44], door: [48, 104, 24, 96], pole: [100, 24, 62, 12], headband: [70, 20, 35, 40],
    balloon: [56, 110, 22, 104], helmet: [76, 44, 38, 38], shovel: [36, 76, 18, 52], mask: [80, 76, 40, 70], nurse: [52, 28, 26, 24], wizhat: [76, 80, 38, 74], wand: [48, 44, 38, 34], afro: [92, 60, 46, 50],
    turban: [72, 40, 36, 36], flame: [48, 46, 24, 42], sling: [32, 40, 16, 34], bandana: [70, 42, 35, 40], flag: [48, 100, 6, 96], club: [40, 92, 12, 80], slime: [84, 64, 42, 54], frog: [70, 56, 35, 50] }[name];
  return spr(key, box[0], box[1], box[2], box[3], g => {
    if (name === 'leg' || name === 'arm') EP[name](g, col);
    else if (name === 'body') EP.body(g, col, v);
    else if (name === 'head') EP.head(g, col, v, extra);
    else if (name === 'slime') EP.slime(g, col, v);
    else EP[name](g, +v || 0);
  });
}

// Eisbahn-Mobil (Fahrzeug)
function vehicleSprite(v = 'n') {
  return spr('veh:' + v, 170, 140, 85, 120, g => {
    // Fahrer
    g.save(); g.translate(16, -70); g.scale(0.7, 0.7); EP.head(g, MATSCH, v === 'b' ? 'b' : 'angry', ''); g.restore();
    const body = c => { c.beginPath(); rr(c, -62, -74, 124, 62, 14); };
    shaded(g, body, '#1E90FF', { s: 6, l: 6 });
    shaded(g, c => rr(c, -54, -68, 46, 26, 8), '#BFF1FF', { s: 2, l: 2 });
    g.fillStyle = '#fff'; g.font = `700 13px ${FONT}`; g.textAlign = 'center'; g.fillText('GLATT', 20, -32);
    // Schieber vorn (links)
    shaded(g, c => rr(c, -78, -30, 22, 26, 5), '#B8C2D1', { s: 2, l: 2 });
    gloss(g, -42, -64, 18, 6, -0.1);
    for (const x of [-34, 36]) { shaded(g, c => ell(c, x, -8, 17, 17), '#3A3D52', { s: 3, l: 3 }); dot(g, x, -8, 6, '#B8C2D1'); }
    // Abgasrohr
    shaded(g, c => rr(c, 40, -98, 10, 28, 4), '#8E9AAF', { s: 1.5, l: 1.5 });
  });
}
