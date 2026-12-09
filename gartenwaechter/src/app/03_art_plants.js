// Pflanzen-Grafik. Jede Pflanze wird je Variante (n = normal, b = blinzeln, a = Aktion, plus Sonderzustände)
// einmal in einen Sprite gezeichnet: Anker = Bodenmitte (0,0), Pflanze wächst nach oben (negatives y).
const GREEN = '#4CB944', STEM = '#3C9A3A', DGREEN = '#2E8B3A', SOIL = '#A86B3C';

function stem(g, x0, y0, x1, y1, w = 8, col = STEM, bend = 0) {
  const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2;
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1);
  g.lineWidth = w + LW * 2; g.strokeStyle = INK; g.stroke();
  g.lineWidth = w; g.strokeStyle = col; g.stroke();
  g.beginPath(); g.moveTo(x0 - w * 0.18, y0 - 2); g.quadraticCurveTo(mx - w * 0.18, my, x1 - w * 0.18, y1 + 2);
  g.lineWidth = w * 0.3; g.strokeStyle = mix(col, '#fff', 0.35); g.stroke();
}
function leaf(g, x, y, len, ang, col = GREEN, wid = 0.45) {
  g.save(); g.translate(x, y); g.rotate(ang);
  const path = c => { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.45, -len * wid, len, -len * 0.04); c.quadraticCurveTo(len * 0.55, len * wid * 0.9, 0, 0); c.closePath(); };
  shaded(g, path, col, { s: 3, l: 3, sy: -2.5 });
  g.beginPath(); g.moveTo(len * 0.12, 0); g.quadraticCurveTo(len * 0.5, -len * 0.06, len * 0.82, -len * 0.04);
  g.lineWidth = 2; g.strokeStyle = rgba(INK, 0.4); g.stroke();
  g.restore();
}
function mound(g, w = 46) {
  const p = c => { c.beginPath(); c.ellipse(0, 1, w / 2, w * 0.17, 0, Math.PI, 0); c.closePath(); };
  shaded(g, p, '#9B6538', { s: 3, l: 3 });
}
function baseLeaves(g, s = 1, col = GREEN) {
  leaf(g, -2, -3, 34 * s, Math.PI + 0.35, col);
  leaf(g, 2, -3, 34 * s, -0.35, col);
}
function face(g, x, y, s, v, o = {}) {
  eyes(g, x, y, s, Object.assign({ closed: v === 'b' }, o.eyes || {}));
  if (o.cheeks !== false) cheeks(g, x, y + s * 0.62, s * 0.62);
  const m = v === 'a' ? (o.act || 'open') : (o.mouth || 'smile');
  mouth(g, x + (o.mx || 0), y + s * 0.62 + (o.my || 0), s * (o.mw || 0.55), m);
}
const ROUND = (r) => c => { c.beginPath(); c.arc(0, 0, r, 0, TAU); };

// Variante eines Teils: (g, v, P) -> zeichnet
const PLANT_ART = {
  strahlblume(g, v) {
    stem(g, 0, -2, 0, -44, 9);
    baseLeaves(g, 0.95);
    leaf(g, 0, -30, 26, -0.75);
    g.save(); g.translate(0, -64);
    const glow = v === 'a';
    if (glow) glowAt(g, 0, 0, 62, '#FFE45C', 0.9);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU;
      g.save(); g.rotate(a);
      const p = c => { c.beginPath(); c.moveTo(-9, -22); c.quadraticCurveTo(-11, -40, 0, -46); c.quadraticCurveTo(11, -40, 9, -22); c.closePath(); };
      shaded(g, p, i % 2 ? '#FFC21A' : '#FFD60A', { s: 2.5, l: 3, sx: 2, sy: 2 });
      g.restore();
    }
    shaded(g, ROUND(27), '#FF9F1C', { s: 5, l: 6 });
    gloss(g, -12, -14, 12, 6, -0.6, 0.8);
    face(g, 0, -2, 19, v, { act: 'grin', mw: 0.6 });
    g.restore();
  },
  kernspucker(g, v) {
    mound(g); stem(g, 0, -2, -3, -38, 9);
    baseLeaves(g);
    g.save(); g.translate(-4, -62);
    leaf(g, -12, -24, 22, -2.3, '#7ED957');
    // Schnauze
    const sn = v === 'a' ? 1.15 : 1;
    const snout = c => { c.beginPath(); c.moveTo(14, -12 * sn); c.lineTo(40, -15 * sn); c.quadraticCurveTo(46, 0, 40, 15 * sn); c.lineTo(14, 12 * sn); c.closePath(); };
    shaded(g, snout, '#5DC34E', { s: 3, l: 4 });
    ell(g, 41, 0, 6, 13 * sn); g.fillStyle = '#1F5A2A'; g.fill(); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
    // Kopf
    shaded(g, c => ell(c, 0, 0, 30, 28), '#7ED957', { s: 6, l: 6 });
    g.save(); ell(g, 0, 0, 30, 28); g.clip(); g.lineWidth = 3; g.strokeStyle = rgba('#3C9A3A', 0.55);
    for (const k of [-14, 0, 14]) { g.beginPath(); g.moveTo(k, -30); g.quadraticCurveTo(k + 6, 0, k, 30); g.stroke(); }
    g.restore();
    ell(g, 0, 0, 30, 28); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
    gloss(g, -13, -15, 13, 6, -0.6);
    eyes(g, 2, -4, 17, { closed: v === 'b', lx: 0.3 });
    cheeks(g, 2, 8, 11);
    g.restore();
  },
  doppelspucker(g, v) {
    mound(g); stem(g, 0, -2, -2, -30, 9); stem(g, -2, -30, 8, -74, 7, STEM, -8);
    baseLeaves(g);
    const head = (x, y, s, back) => {
      g.save(); g.translate(x, y); g.scale(s, s);
      const sn = v === 'a' ? 1.15 : 1;
      shaded(g, c => { c.beginPath(); c.moveTo(12, -10 * sn); c.lineTo(34, -13 * sn); c.quadraticCurveTo(39, 0, 34, 13 * sn); c.lineTo(12, 10 * sn); c.closePath(); }, back ? '#3FAE5A' : '#4FC062', { s: 3, l: 4 });
      ell(g, 35, 0, 5, 11 * sn); g.fillStyle = '#174A25'; g.fill(); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
      shaded(g, c => ell(c, 0, 0, 25, 23), back ? '#4FC062' : '#6BD66F', { s: 5, l: 5 });
      gloss(g, -11, -12, 11, 5, -0.6);
      eyes(g, 3, -3, 14, { closed: v === 'b', lx: 0.3, angry: !back });
      g.restore();
    };
    leaf(g, -6, -40, 20, -2.4, '#7ED957');
    head(10, -84, 0.85, true);
    head(-2, -46, 1, false);
  },
  eisbeere(g, v) {
    mound(g); stem(g, 0, -2, -2, -36, 8);
    baseLeaves(g, 0.9, '#3FB58C');
    g.save(); g.translate(-3, -60);
    // Eiskrone
    for (const [x, h, a] of [[-14, 22, -0.4], [0, 30, 0], [14, 22, 0.4]]) {
      g.save(); g.translate(x, -22); g.rotate(a);
      shaded(g, c => { c.beginPath(); c.moveTo(-6, 4); c.lineTo(0, -h); c.lineTo(6, 4); c.closePath(); }, '#BFF1FF', { s: 2, l: 3 });
      g.restore();
    }
    const sn = v === 'a' ? 1.15 : 1;
    shaded(g, c => { c.beginPath(); c.moveTo(16, -10 * sn); c.lineTo(38, -12 * sn); c.quadraticCurveTo(43, 0, 38, 12 * sn); c.lineTo(16, 10 * sn); c.closePath(); }, '#4FA8FF', { s: 3, l: 4 });
    ell(g, 39, 0, 5, 10 * sn); g.fillStyle = '#123A70'; g.fill(); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
    shaded(g, c => ell(c, -16, 10, 13, 12), '#3C86E8', { s: 3, l: 3 });
    shaded(g, c => ell(c, 0, 0, 27, 25), '#5DB2FF', { s: 6, l: 6 });
    gloss(g, -12, -13, 12, 6, -0.6);
    dot(g, 14, -14, 2.5, '#fff'); dot(g, -18, 4, 2, '#fff');
    eyes(g, 3, -3, 16, { closed: v === 'b', lx: 0.3 });
    cheeks(g, 3, 9, 10, '#9FD6FF');
    g.restore();
  },
  knollenwall(g, v) {
    const d = v.startsWith('d') ? +v[1] : 0;
    const vv = d ? 'n' : v;
    const body = c => { c.beginPath(); c.moveTo(-38, -4); c.bezierCurveTo(-46, -40, -38, -92, -2, -94); c.bezierCurveTo(36, -95, 46, -52, 40, -6); c.quadraticCurveTo(0, 6, -38, -4); c.closePath(); };
    shaded(g, body, '#D9A15C', { s: 8, l: 8 });
    g.save(); body(g); g.clip();
    for (const [x, y, r] of [[-20, -60, 4], [16, -30, 3.5], [-8, -22, 3], [24, -72, 3]]) { ell(g, x, y, r, r * 0.7); g.fillStyle = '#B77D3E'; g.fill(); }
    g.restore();
    body(g); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
    // Sprossen oben
    leaf(g, -4, -92, 18, -2.0, '#7ED957'); leaf(g, 4, -92, 16, -1.1, '#7ED957');
    gloss(g, -20, -76, 16, 7, -0.9);
    const sad = d >= 2;
    eyes(g, 0, -56, 22, { closed: vv === 'b', sad, angry: d === 0 && vv === 'a', lx: 0.1 });
    mouth(g, 0, -36, 18, d >= 2 ? 'wavy' : d === 1 ? 'flat' : 'smile');
    if (d >= 1) { g.lineWidth = 2.5; g.strokeStyle = INK; g.beginPath(); g.moveTo(22, -86); g.lineTo(14, -74); g.lineTo(22, -66); g.lineTo(16, -58); g.stroke(); }
    if (d >= 2) {
      g.beginPath(); g.moveTo(-30, -40); g.lineTo(-20, -32); g.lineTo(-28, -22); g.stroke();
      g.save(); g.translate(18, -20); g.rotate(-0.4); rr(g, -14, -6, 28, 12, 4); g.fillStyle = '#FFE0B8'; g.fill(); g.lineWidth = 2.5; g.stroke();
      g.beginPath(); g.moveTo(-4, -6); g.lineTo(-4, 6); g.moveTo(4, -6); g.lineTo(4, 6); g.stroke(); g.restore();
    }
  },
  knallknolle(g, v) {
    const armed = v.includes('A');
    const vv = v.replace('A', '');
    mound(g, armed ? 56 : 60);
    g.save(); if (!armed) g.translate(0, 16);
    const body = c => ell(c, 0, -22, 26, 22);
    shaded(g, body, '#B9773E', { s: 5, l: 5 });
    g.save(); body(g); g.clip(); for (const [x, y] of [[-12, -30], [10, -14], [14, -34]]) { ell(g, x, y, 3, 2); g.fillStyle = '#8D5A2B'; g.fill(); } g.restore();
    gloss(g, -11, -34, 10, 5, -0.6);
    stem(g, 0, -42, 4, -54, 4, '#666');
    ell(g, 5, -57, 7, 7); g.fillStyle = armed && vv !== 'b' ? '#FF3B30' : '#8B2B24'; g.fill(); g.lineWidth = LW * 0.8; g.strokeStyle = INK; g.stroke();
    if (armed && vv !== 'b') { dot(g, 3, -59, 2.2, '#fff'); }
    if (armed) eyes(g, 0, -24, 13, { closed: vv === 'b', angry: true });
    else { eyes(g, 0, -24, 13, { closed: true }); txt(g, 'z', 22, -48, 14, '#fff', { lw: 0.25 }); }
    if (armed) mouth(g, 0, -12, 10, 'grin');
    g.restore();
  },
  kirschknaller(g, v) {
    const k = v === 'a' ? 1.12 : 1;
    // Lunte
    g.lineWidth = 5 + LW * 2; g.strokeStyle = INK; g.beginPath(); g.moveTo(0, -62 * k); g.quadraticCurveTo(10, -84, 2, -96); g.stroke();
    g.lineWidth = 5; g.strokeStyle = '#6B4A2B'; g.stroke();
    leaf(g, 2, -78, 24, -0.2, '#7ED957');
    glowAt(g, 2, -98, v === 'a' ? 26 : 18, '#FFB21A');
    dot(g, 2, -98, 5, '#FFE45C');
    g.save(); g.scale(k, k);
    shaded(g, c => ell(c, 0, -32, 34, 31), '#FF3B30', { s: 7, l: 7 });
    gloss(g, -15, -48, 15, 7, -0.6);
    dot(g, 14, -48, 3, rgba('#fff', 0.7));
    face(g, 0, -34, 20, v === 'a' ? 'a' : v, { eyes: { angry: true }, act: 'teeth', mouth: 'grin', mw: 0.6 });
    g.restore();
  },
  dornenteppich(g, v) {
    const k = v === 'a' ? 1 : 0.85;
    const mat = c => { c.beginPath(); c.ellipse(0, -4, 44, 13, 0, 0, TAU); };
    shaded(g, mat, '#7A9A3A', { s: 3, l: 3 });
    for (let i = 0; i < 9; i++) {
      const x = -36 + i * 9, h = (i % 2 ? 16 : 22) * k;
      shaded(g, c => { c.beginPath(); c.moveTo(x - 5, -4); c.lineTo(x + 1, -4 - h); c.lineTo(x + 5, -4); c.closePath(); }, '#D8C49A', { s: 1.5, l: 2, lw: 2.6 });
    }
    eyes(g, 0, -6, 10, { closed: v === 'b', angry: true, gap: 0.9 });
  },
  schnappdistel(g, v) {
    mound(g); stem(g, 0, -2, -6, -40, 9);
    baseLeaves(g);
    const open = v === 'a' || v === 'bite';
    const chew = v === 'chew';
    g.save(); g.translate(-2, -62);
    // Distelkrone
    for (let i = 0; i < 7; i++) {
      const a = -2.6 + i * 0.36;
      g.save(); g.rotate(a); shaded(g, c => { c.beginPath(); c.moveTo(-5, -22); c.lineTo(0, -44); c.lineTo(5, -22); c.closePath(); }, '#C77DEB', { s: 2, l: 2, lw: 2.8 }); g.restore();
    }
    const ja = open ? 0.55 : chew ? 0.12 : 0.05;
    // Unterkiefer
    g.save(); g.rotate(ja * 0.5);
    shaded(g, c => { c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(-24, 26, 8, 26); c.quadraticCurveTo(36, 22, 38, 2); c.closePath(); }, '#5BBE4A', { s: 4, l: 4 });
    if (open) { g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-10 + i * 12, 4); g.lineTo(-5 + i * 12, -6); g.lineTo(0 + i * 12, 4); g.fill(); } }
    g.restore();
    // Oberkiefer
    g.save(); g.rotate(-ja);
    shaded(g, c => { c.beginPath(); c.moveTo(-28, 2); c.quadraticCurveTo(-30, -30, 4, -30); c.quadraticCurveTo(40, -28, 40, 0); c.closePath(); }, '#7ED957', { s: 5, l: 5 });
    if (open) { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-8 + i * 12, -1); g.lineTo(-3 + i * 12, 10); g.lineTo(2 + i * 12, -1); g.fill(); g.stroke(); } }
    gloss(g, -12, -20, 12, 5, -0.4);
    eyes(g, -4, -14, 15, { closed: v === 'b' || chew, angry: open });
    g.restore();
    if (chew) { cheeks(g, 6, 8, 14, '#FF8FA3'); }
    g.restore();
  },
  katapult(g, v) {
    const fire = v === 'a';
    // Feder-Arm
    g.save(); g.translate(14, -34); g.rotate(fire ? -1.2 : -0.25);
    stem(g, 0, 0, -42, -10, 6, '#3C9A3A');
    g.translate(-44, -12);
    shaded(g, c => { c.beginPath(); c.ellipse(0, 0, 13, 8, 0.2, 0, Math.PI); c.closePath(); }, '#2E8B3A', { s: 2, l: 2 });
    if (!fire) { shaded(g, c => ell(c, 0, -7, 9, 8), '#FF9500', { s: 2, l: 2, lw: 2.8 }); }
    g.restore();
    mound(g, 56);
    // Kürbiskörper
    const body = c => ell(c, 0, -28, 34, 27);
    shaded(g, body, '#FF9500', { s: 6, l: 6 });
    g.save(); body(g); g.clip(); g.lineWidth = 3; g.strokeStyle = rgba('#C2560A', 0.7);
    for (const k of [-16, 0, 16]) { g.beginPath(); g.moveTo(k, -56); g.quadraticCurveTo(k * 1.4, -28, k, 0); g.stroke(); }
    g.restore(); body(g); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
    leaf(g, -2, -54, 16, -1.9, '#7ED957');
    gloss(g, -18, -42, 13, 6, -0.7);
    face(g, -4, -30, 17, v, { act: 'open' });
  },
  magnetblume(g, v) {
    mound(g); stem(g, 0, -2, 0, -42, 8); baseLeaves(g);
    g.save(); g.translate(0, -66);
    const holding = v === 'hold';
    // Hufeisen
    g.lineCap = 'butt';
    g.beginPath(); g.arc(0, 2, 26, Math.PI * 0.95, Math.PI * 0.05, true);
    g.lineWidth = 18 + LW * 2; g.strokeStyle = INK; g.stroke();
    g.lineWidth = 18; g.strokeStyle = '#FF3B30'; g.stroke();
    g.beginPath(); g.arc(-2, 0, 26, Math.PI * 1.1, Math.PI * 1.45); g.lineWidth = 5; g.strokeStyle = '#FF8A80'; g.stroke();
    for (const x of [-26, 26]) { rr(g, x - 10, 2, 20, 16, 3); g.fillStyle = '#E8ECF2'; g.fill(); g.lineWidth = LW; g.strokeStyle = INK; g.stroke(); }
    g.lineCap = 'round';
    shaded(g, ROUND(15), '#FFD60A', { s: 3, l: 3 });
    eyes(g, 0, -2, 10, { closed: v === 'b' || holding, gap: 0.8 });
    mouth(g, 0, 6, 9, v === 'a' ? 'o' : 'smile');
    if (v === 'a') for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 2, 36 + i * 8, -2.4, -0.7); g.lineWidth = 2.5; g.strokeStyle = rgba('#1E90FF', 0.6 - i * 0.15); g.stroke(); }
    g.restore();
  },
  rankenwuerger(g, v) {
    mound(g, 52);
    const act = v === 'a';
    // Rankenspirale
    g.lineCap = 'round';
    const path = () => { g.beginPath(); g.moveTo(-14, 0); g.bezierCurveTo(-34, -30, 22, -36, 12, -60); g.bezierCurveTo(4, -78, -24, -70, -14, -86); };
    path(); g.lineWidth = 13 + LW * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 13; g.strokeStyle = '#3FAE4A'; g.stroke();
    path(); g.lineWidth = 4; g.strokeStyle = '#8EE05A'; g.stroke();
    for (const [x, y, a] of [[-20, -18, Math.PI + 0.5], [18, -44, -0.4], [-18, -68, Math.PI + 0.3]]) leaf(g, x, y, 20, a, '#5BBE4A');
    // Ranken-Tentakel
    g.save(); g.translate(10, -40);
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(16, -4, act ? 40 : 22, 6, act ? 52 : 24, -8);
    g.lineWidth = 5 + LW * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#3FAE4A'; g.stroke();
    g.restore();
    g.save(); g.translate(-12, -92);
    shaded(g, c => ell(c, 0, 0, 18, 16), '#7ED957', { s: 4, l: 4 });
    eyes(g, 2, -2, 11, { closed: v === 'b', angry: act });
    mouth(g, 2, 7, 8, act ? 'grin' : 'smile');
    g.restore();
  },
  sporling(g, v) {
    mound(g, 36);
    const k = v === 'a' ? 1.08 : 1;
    shaded(g, c => { rr(c, -12, -26, 24, 26, 9); }, '#F3E6FF', { s: 3, l: 3 });
    g.save(); g.translate(0, -24); g.scale(k, 1 / k);
    const cap = c => { c.beginPath(); c.moveTo(-26, 2); c.quadraticCurveTo(-26, -30, 0, -30); c.quadraticCurveTo(26, -30, 26, 2); c.quadraticCurveTo(0, 8, -26, 2); c.closePath(); };
    shaded(g, cap, '#AF52DE', { s: 4, l: 5 });
    for (const [x, y, r] of [[-12, -16, 5], [8, -20, 4], [16, -6, 3.5], [-4, -6, 3]]) { ell(g, x, y, r, r * 0.8); g.fillStyle = '#F7E8FF'; g.fill(); }
    gloss(g, -12, -22, 9, 4, -0.5);
    g.restore();
    eyes(g, 0, -12, 11, { closed: v === 'b' });
    mouth(g, 0, -4, 7, v === 'a' ? 'o' : 'smile');
  },
  seerose(g, v) {
    const pad = c => { c.beginPath(); c.ellipse(0, -4, 46, 15, 0, 0.25, TAU - 0.15); c.lineTo(0, -4); c.closePath(); };
    shaded(g, pad, '#3FBF5A', { s: 3, l: 4 });
    g.lineWidth = 2; g.strokeStyle = rgba(INK, 0.35);
    for (const a of [0.9, 1.6, 2.4, 3.2, 4.0, 4.8]) { g.beginPath(); g.moveTo(0, -4); g.lineTo(Math.cos(a) * 38, -4 + Math.sin(a) * 12); g.stroke(); }
    if (v !== 'flat') {
      g.save(); g.translate(-22, -8);
      for (let i = 0; i < 5; i++) { g.save(); g.rotate(-1.3 + i * 0.45); shaded(g, c => { c.beginPath(); c.ellipse(0, -9, 5, 10, 0, 0, TAU); }, '#FF8FC8', { s: 1.5, l: 2, lw: 2.5 }); g.restore(); }
      dot(g, 0, -4, 4, '#FFD60A');
      g.restore();
      eyes(g, 14, -8, 9, { closed: v === 'b', gap: 0.9 });
    }
  },
  wirbelwind(g, v) {
    mound(g); stem(g, 0, -2, 0, -40, 8); baseLeaves(g);
    g.save(); g.translate(0, -62);
    // Flügel werden separat gedreht (Teil 'blades')
    shaded(g, ROUND(15), '#FFFFFF', { s: 3, l: 3 });
    eyes(g, 0, -2, 10, { closed: v === 'b', gap: 0.85 });
    mouth(g, 0, 6, 8, v === 'a' ? 'o' : 'smile');
    g.restore();
  },
  wirbelwind_blades(g) {
    const cols = ['#00C7BE', '#1E90FF', '#00C7BE', '#1E90FF'];
    for (let i = 0; i < 4; i++) {
      g.save(); g.rotate(i * TAU / 4);
      shaded(g, c => { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(30, -24, 38, 4); c.quadraticCurveTo(20, 8, 0, 0); c.closePath(); }, cols[i], { s: 2, l: 3 });
      g.restore();
    }
  },
  feuerpfeffer(g, v) {
    const k = v === 'a' ? 1.12 : 1;
    mound(g, 40);
    g.save(); g.scale(k, k);
    const body = c => { c.beginPath(); c.moveTo(-10, -70); c.bezierCurveTo(-30, -60, -26, -12, 0, 0); c.bezierCurveTo(22, -14, 26, -60, 10, -70); c.closePath(); };
    shaded(g, body, '#FF3B30', { s: 6, l: 6 });
    gloss(g, -12, -52, 14, 6, -1.2);
    shaded(g, c => { c.beginPath(); c.ellipse(0, -70, 13, 6, 0, 0, TAU); }, '#3FAE4A', { s: 2, l: 2 });
    stem(g, 0, -74, 6, -86, 5);
    eyes(g, 0, -44, 15, { closed: v === 'b', angry: true });
    mouth(g, 0, -30, 11, v === 'a' ? 'teeth' : 'grin');
    g.restore();
  },
  kuerbisschild(g, v) {
    const d = v.startsWith('d') ? +v[1] : 0;
    const back = v === 'back';
    const shell = c => { c.beginPath(); c.moveTo(-44, -6); c.bezierCurveTo(-56, -54, -30, -84, 0, -84); c.bezierCurveTo(30, -84, 56, -54, 44, -6); c.quadraticCurveTo(0, 6, -44, -6); c.closePath(); };
    if (back) { shaded(g, shell, '#E07A0C', { s: 3, l: 3, noLight: true }); return; }
    // nur der vordere Rand (als „Mantel“ um die Pflanze)
    g.save();
    const front = c => { c.beginPath(); c.moveTo(-46, -4); c.bezierCurveTo(-54, -30, -50, -44, -44, -50); c.quadraticCurveTo(-30, -24, 0, -22); c.quadraticCurveTo(30, -24, 44, -50); c.bezierCurveTo(50, -44, 54, -30, 46, -4); c.quadraticCurveTo(0, 8, -46, -4); c.closePath(); };
    shaded(g, front, '#FF9500', { s: 5, l: 5 });
    g.save(); front(g); g.clip(); g.lineWidth = 3; g.strokeStyle = rgba('#C2560A', 0.7);
    for (const k of [-26, -8, 8, 26]) { g.beginPath(); g.moveTo(k, -40); g.quadraticCurveTo(k * 1.2, -16, k, 4); g.stroke(); }
    g.restore();
    front(g); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
    gloss(g, -32, -30, 12, 5, -1.1);
    // Gesicht vorn
    eyes(g, 0, -10, 9, { closed: v === 'b', gap: 1.1, sad: d >= 2 });
    if (d >= 1) { g.lineWidth = 2.5; g.strokeStyle = INK; g.beginPath(); g.moveTo(30, -36); g.lineTo(24, -26); g.lineTo(30, -18); g.stroke(); }
    if (d >= 2) { g.beginPath(); g.moveTo(-28, -30); g.lineTo(-20, -22); g.lineTo(-26, -12); g.stroke(); }
    g.restore();
  },
  kaktus(g, v) {
    mound(g, 48);
    const k = v === 'a' ? 1.1 : 1;
    const arm = (x, y, dir) => { g.save(); g.translate(x, y); g.scale(dir, 1); shaded(g, c => { c.beginPath(); c.moveTo(0, 6); c.lineTo(14, 6); c.quadraticCurveTo(20, 6, 20, 0); c.lineTo(20, -18); c.quadraticCurveTo(20, -26, 13, -26); c.quadraticCurveTo(6, -26, 6, -18); c.lineTo(6, -6); c.lineTo(0, -6); c.closePath(); }, '#3FAE4A', { s: 3, l: 3 }); g.restore(); };
    arm(-20, -34, -1);
    const body = c => { rr(c, -20, -84, 40, 84, 20); };
    shaded(g, body, '#4FC062', { s: 6, l: 6 });
    g.save(); body(g); g.clip(); g.lineWidth = 2.5; g.strokeStyle = rgba('#2E8B3A', 0.6); for (const x of [-8, 8]) { g.beginPath(); g.moveTo(x, -82); g.lineTo(x, 0); g.stroke(); } g.restore();
    body(g); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
    // Kanonenmund
    g.save(); g.translate(18, -58); g.scale(k, k);
    shaded(g, c => rr(c, -2, -9, 20, 18, 6), '#3FAE4A', { s: 2, l: 2 });
    ell(g, 18, 0, 4, 8); g.fillStyle = '#174A25'; g.fill(); g.lineWidth = LW * 0.9; g.strokeStyle = INK; g.stroke();
    g.restore();
    g.strokeStyle = INK; g.lineWidth = 2;
    for (const [x, y, a] of [[-20, -70, Math.PI], [-20, -20, Math.PI], [20, -24, 0], [0, -86, -Math.PI / 2], [-12, -84, -2], [12, -84, -1.1]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); g.stroke(); }
    // Blüte
    g.save(); g.translate(-6, -86);
    for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * TAU / 5); shaded(g, c => ell(c, 0, -7, 4.5, 7), '#FF6FB5', { s: 1.5, l: 2, lw: 2.4 }); g.restore(); }
    dot(g, 0, 0, 3.5, '#FFD60A');
    g.restore();
    gloss(g, -9, -68, 11, 5, -1.3);
    eyes(g, 0, -56, 13, { closed: v === 'b', angry: v === 'a' });
    mouth(g, 0, -42, 9, 'smile');
  },
  summblume(g, v) {
    mound(g); stem(g, 0, -2, 0, -42, 8); baseLeaves(g);
    g.save(); g.translate(0, -66);
    for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8 + 0.2); shaded(g, c => { c.beginPath(); c.ellipse(0, -30, 11, 15, 0, 0, TAU); }, '#FFFFFF', { s: 2, l: 3 }); g.restore(); }
    shaded(g, ROUND(24), '#FFB21A', { s: 4, l: 5 });
    g.save(); g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.clip(); g.lineWidth = 2; g.strokeStyle = rgba('#B86E00', 0.7);
    for (let y = -24; y < 26; y += 9) for (let x = -24 + ((y / 9) & 1) * 5; x < 26; x += 10) { g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * TAU / 6; g.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5); } g.closePath(); g.stroke(); }
    g.restore();
    ell(g, 0, 0, 24, 24); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
    eyes(g, 0, -4, 14, { closed: v === 'b' });
    mouth(g, 0, 7, 10, v === 'a' ? 'open' : 'smile');
    g.restore();
  },
  gewitter(g, v) {
    mound(g); stem(g, 0, -2, 0, -38, 8); baseLeaves(g, 0.9, '#5BA66A');
    g.save(); g.translate(0, -58);
    // Wolke oben
    g.save(); g.translate(0, -34);
    const cloud = c => { c.beginPath(); c.arc(-14, 2, 12, Math.PI * 0.5, Math.PI * 1.5); c.arc(-2, -8, 14, Math.PI, 0); c.arc(14, 0, 12, Math.PI * 1.3, Math.PI * 0.5); c.closePath(); };
    shaded(g, cloud, v === 'a' ? '#C9D6FF' : '#9AA7D8', { s: 3, l: 3 });
    g.restore();
    for (let i = 0; i < 9; i++) { g.save(); g.rotate(-2.4 + i * 0.6); shaded(g, c => { c.beginPath(); c.moveTo(-5, -14); c.lineTo(0, -30); c.lineTo(5, -14); c.closePath(); }, '#7B5CE0', { s: 2, l: 2, lw: 2.6 }); g.restore(); }
    shaded(g, ROUND(20), '#9F7CF2', { s: 4, l: 4 });
    eyes(g, 0, -3, 13, { closed: v === 'b', angry: true });
    mouth(g, 0, 7, 9, v === 'a' ? 'teeth' : 'grin');
    if (v === 'a') { g.lineWidth = 3 + LW; g.strokeStyle = INK; g.beginPath(); g.moveTo(4, -30); g.lineTo(-4, -16); g.lineTo(4, -16); g.lineTo(-2, -2); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#FFE45C'; g.stroke(); }
    g.restore();
  },
  spiegelblume(g, v) {
    mound(g); stem(g, 0, -2, 0, -40, 8); baseLeaves(g);
    g.save(); g.translate(0, -66);
    for (let i = 0; i < 10; i++) { g.save(); g.rotate(i * TAU / 10); shaded(g, c => { c.beginPath(); c.ellipse(0, -28, 8, 12, 0, 0, TAU); }, '#7FB8FF', { s: 2, l: 2, lw: 2.8 }); g.restore(); }
    const dim = v === 'pause';
    shaded(g, ROUND(24), dim ? '#8E9AAF' : '#DDEBFF', { s: 4, l: 6 });
    g.save(); g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.clip();
    g.globalAlpha = dim ? 0.3 : 0.9; g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(-20, 4); g.lineTo(-2, -24); g.lineTo(8, -24); g.lineTo(-10, 4); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(-2, 14); g.lineTo(14, -12); g.lineTo(18, -12); g.lineTo(2, 14); g.closePath(); g.fill();
    g.restore();
    ell(g, 0, 0, 24, 24); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
    eyes(g, 0, 4, 11, { closed: v === 'b' || dim, gap: 0.9 });
    mouth(g, 0, 13, 7, v === 'a' ? 'o' : 'smile');
    g.restore();
  },
  klebemoos(g, v) {
    const mossP = c => { c.beginPath(); c.moveTo(-44, -2); c.bezierCurveTo(-46, -20, -26, -26, -10, -22); c.bezierCurveTo(4, -32, 30, -28, 40, -16); c.bezierCurveTo(50, -8, 46, 2, 36, 2); c.quadraticCurveTo(0, 8, -44, -2); c.closePath(); };
    shaded(g, mossP, '#7ED957', { s: 4, l: 4 });
    g.save(); mossP(g); g.clip();
    for (const [x, y] of [[-30, -12], [-12, -16], [8, -20], [24, -12], [0, -6], [-22, -2], [32, -4]]) dot(g, x, y, 4, '#5BBE4A');
    g.restore();
    // Honigtropfen
    for (const x of [-26, 6, 30]) { shaded(g, c => { c.beginPath(); c.moveTo(x - 5, 0); c.quadraticCurveTo(x, 14, x + 5, 0); c.closePath(); }, '#FFC21A', { s: 1.5, l: 2, lw: 2.4 }); }
    eyes(g, 0, -14, 10, { closed: v === 'b', gap: 1, lid: 0.35, lidCol: '#7ED957' });
    mouth(g, 0, -6, 8, 'smile');
  },
  gluehpilz(g, v) {
    glowAt(g, 0, -40, 54, '#5CF5E6', v === 'a' ? 0.9 : 0.6);
    mound(g, 40);
    shaded(g, c => rr(c, -12, -34, 24, 34, 10), '#E6FFFB', { s: 3, l: 3 });
    g.save(); g.translate(0, -34);
    const cap = c => { c.beginPath(); c.moveTo(-32, 4); c.quadraticCurveTo(-34, -42, 0, -42); c.quadraticCurveTo(34, -42, 32, 4); c.quadraticCurveTo(0, 12, -32, 4); c.closePath(); };
    shaded(g, cap, '#00C7BE', { s: 5, l: 6 });
    for (const [x, y, r] of [[-14, -24, 6], [10, -28, 5], [20, -10, 4], [-22, -6, 4], [0, -10, 4]]) { ell(g, x, y, r, r * 0.85); g.fillStyle = '#CFFFF9'; g.fill(); }
    gloss(g, -14, -32, 11, 5, -0.5);
    g.restore();
    eyes(g, 0, -18, 12, { closed: v === 'b' });
    mouth(g, 0, -8, 8, v === 'a' ? 'open' : 'smile');
  },
  heilkraut(g, v) {
    mound(g, 40); stem(g, 0, -2, 0, -30, 6, '#5BBE4A');
    leaf(g, 0, -16, 26, Math.PI + 0.6, '#8EE05A'); leaf(g, 0, -16, 26, -0.6, '#8EE05A');
    g.save(); g.translate(0, -48);
    const plus = c => { c.beginPath(); rr(c, -9, -24, 18, 48, 7); };
    shaded(g, c => { rr(c, -24, -9, 48, 18, 7); }, '#7ED957', { s: 3, l: 3 });
    shaded(g, plus, '#7ED957', { s: 3, l: 3 });
    shaded(g, c => rr(c, -14, -6, 28, 12, 4), '#FFE0B8', { s: 1.5, l: 2, lw: 2.5 });
    g.restore();
    eyes(g, 0, -56, 9, { closed: v === 'b', gap: 0.95 });
    mouth(g, 0, -36, 7, v === 'a' ? 'o' : 'smile');
    cheeks(g, 0, -42, 9);
  },
  bumerang(g, v) {
    mound(g, 50);
    leaf(g, -4, -62, 26, -2.1, '#5BBE4A'); leaf(g, 2, -64, 28, -1.3, '#7ED957'); leaf(g, 0, -64, 22, -1.7, '#3FAE4A');
    const body = c => { c.beginPath(); c.moveTo(0, -66); c.bezierCurveTo(34, -64, 34, -18, 0, 0); c.bezierCurveTo(-34, -18, -34, -64, 0, -66); c.closePath(); };
    shaded(g, body, '#C2185B', { s: 6, l: 6 });
    g.save(); body(g); g.clip(); g.lineWidth = 2; g.strokeStyle = rgba('#7A0E3A', 0.55); for (const y of [-44, -28]) { g.beginPath(); g.moveTo(-20, y); g.quadraticCurveTo(0, y + 6, 20, y); g.stroke(); } g.restore();
    gloss(g, -12, -50, 12, 5, -1.0);
    eyes(g, 0, -40, 13, { closed: v === 'b' });
    mouth(g, 0, -26, 9, v === 'a' ? 'grin' : 'smile');
    if (v !== 'a') { // hält einen Bumerang
      g.save(); g.translate(22, -26); g.rotate(0.5); BUMERANG_SHAPE(g, 0.8); g.restore();
    }
  },
  traenenzwiebel(g, v) {
    mound(g, 46);
    leaf(g, -2, -66, 22, -2.0, '#7ED957'); leaf(g, 2, -66, 22, -1.2, '#7ED957');
    const body = c => { c.beginPath(); c.moveTo(0, -70); c.bezierCurveTo(10, -56, 36, -44, 32, -18); c.quadraticCurveTo(26, 0, 0, 0); c.quadraticCurveTo(-26, 0, -32, -18); c.bezierCurveTo(-36, -44, -10, -56, 0, -70); c.closePath(); };
    shaded(g, body, '#E3C2FF', { s: 6, l: 6 });
    g.save(); body(g); g.clip(); g.lineWidth = 2.5; g.strokeStyle = rgba('#A070D0', 0.6); for (const k of [-14, 0, 14]) { g.beginPath(); g.moveTo(k * 0.3, -66); g.quadraticCurveTo(k * 1.6, -30, k, 0); g.stroke(); } g.restore();
    body(g); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
    gloss(g, -14, -38, 10, 5, -1.1);
    eyes(g, 0, -30, 13, { closed: v === 'b', sad: true });
    // Tränen
    for (const x of [-11, 11]) shaded(g, c => { c.beginPath(); c.moveTo(x, -24); c.quadraticCurveTo(x + 5, -14, x, -10); c.quadraticCurveTo(x - 5, -14, x, -24); c.closePath(); }, '#7FD3FF', { s: 1, l: 1, lw: 2.2 });
    mouth(g, 0, -12, 9, v === 'a' ? 'open' : 'wavy');
  },
  sonnenspeicher(g, v) {
    mound(g, 50);
    leaf(g, -18, -8, 22, Math.PI + 0.3); leaf(g, 18, -8, 22, -0.3);
    // Glas (Füllstand wird dynamisch gemalt)
    const jar = c => { rr(c, -24, -66, 48, 64, 16); };
    shaded(g, jar, '#E8F7FF', { s: 4, l: 4 });
    shaded(g, c => rr(c, -18, -76, 36, 12, 5), '#FF9500', { s: 2, l: 2 });
    gloss(g, -14, -46, 6, 22, 0.05, 0.9);
    eyes(g, 0, -48, 12, { closed: v === 'b' });
    mouth(g, 0, -38, 9, v === 'a' ? 'open' : 'smile');
  },
  sanduhr(g, v) {
    mound(g, 46);
    shaded(g, c => rr(c, -26, -12, 52, 12, 5), '#B9773E', { s: 2, l: 2 });
    shaded(g, c => rr(c, -26, -92, 52, 12, 5), '#B9773E', { s: 2, l: 2 });
    const glass = c => { c.beginPath(); c.moveTo(-20, -80); c.lineTo(20, -80); c.quadraticCurveTo(20, -56, 4, -46); c.quadraticCurveTo(20, -36, 20, -12); c.lineTo(-20, -12); c.quadraticCurveTo(-20, -36, -4, -46); c.quadraticCurveTo(-20, -56, -20, -80); c.closePath(); };
    shaded(g, glass, '#E8F7FF', { s: 3, l: 3 });
    g.save(); glass(g); g.clip(); g.fillStyle = '#FFD60A';
    g.beginPath(); g.moveTo(-16, -74); g.lineTo(16, -74); g.lineTo(2, -50); g.lineTo(-2, -50); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(-18, -12); g.quadraticCurveTo(0, -30, 18, -12); g.closePath(); g.fill();
    g.restore();
    glass(g); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
    leaf(g, 24, -88, 18, -0.6, '#7ED957');
    eyes(g, 0, -64, 9, { closed: v === 'b', gap: 1 });
    mouth(g, 0, -28, 8, v === 'a' ? 'o' : 'smile');
  },
  frosch(g, v) {
    const body = c => { c.beginPath(); c.ellipse(0, -18, 26, 18, 0, 0, TAU); };
    shaded(g, body, '#6BD66F', { s: 4, l: 4 });
    for (const x of [-12, 12]) { shaded(g, c => ell(c, x, -36, 9, 9), '#6BD66F', { s: 2, l: 2 }); }
    eyes(g, 0, -37, 14, { gap: 1.7, closed: v === 'b' });
    mouth(g, 0, -18, 20, 'smile');
    cheeks(g, 0, -14, 15);
    shaded(g, c => { c.beginPath(); c.ellipse(-20, -2, 10, 5, 0, 0, TAU); }, '#4FC062', { s: 1, l: 1, lw: 2.5 });
    shaded(g, c => { c.beginPath(); c.ellipse(20, -2, 10, 5, 0, 0, TAU); }, '#4FC062', { s: 1, l: 1, lw: 2.5 });
  },
  topf(g) {
    const pot = c => { c.beginPath(); c.moveTo(-30, -26); c.lineTo(30, -26); c.lineTo(24, 4); c.quadraticCurveTo(0, 10, -24, 4); c.closePath(); };
    shaded(g, pot, '#E2733B', { s: 4, l: 3 });
    shaded(g, c => rr(c, -34, -32, 68, 12, 5), '#F08A4B', { s: 2, l: 2 });
    ell(g, 0, -30, 26, 4); g.fillStyle = '#6B4226'; g.fill();
  },
};
function BUMERANG_SHAPE(g, s = 1) {
  g.save(); g.scale(s, s);
  shaded(g, c => { c.beginPath(); c.moveTo(-18, -10); c.quadraticCurveTo(0, -2, 18, -10); c.quadraticCurveTo(22, -4, 16, 0); c.quadraticCurveTo(0, 8, -16, 0); c.quadraticCurveTo(-22, -4, -18, -10); c.closePath(); }, '#FF9500', { s: 2, l: 2 });
  g.restore();
}

// Sprite einer Pflanze
const PLANT_BOX = { w: 130, h: 138, ax: 65, ay: 122 };
function plantSprite(id, v = 'n') {
  return spr('pl:' + id + ':' + v, PLANT_BOX.w, PLANT_BOX.h, PLANT_BOX.ax, PLANT_BOX.ay, g => PLANT_ART[id](g, v));
}
// Icon für Karten/Menüs (DOM): Pflanze passend skaliert
function plantIcon(id) {
  return iconUrl('pi:' + id, 64, (g, s) => {
    g.translate(s / 2, s * 0.92);
    const k = id === 'knollenwall' || id === 'kaktus' || id === 'doppelspucker' ? 0.52 : 0.58;
    g.scale(k, k);
    if (id === 'wirbelwind') { g.save(); g.translate(0, -62); PLANT_ART.wirbelwind_blades(g); g.restore(); }
    PLANT_ART[id](g, 'n');
  });
}
