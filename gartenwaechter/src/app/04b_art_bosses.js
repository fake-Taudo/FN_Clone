// Boss-Grafik: große, eigenständige Figuren. Anker = Bodenmitte.
const BOSS_ART = {
  matschkoenig(g, v) {
    // Umhang
    shaded(g, c => { c.beginPath(); c.moveTo(-40, -170); c.quadraticCurveTo(-120, -80, -96, 0); c.lineTo(96, 0); c.quadraticCurveTo(120, -80, 40, -170); c.closePath(); }, '#FF3B30', { s: 8, l: 6 });
    shaded(g, c => rr(c, -100, -16, 200, 20, 8), '#FFFFFF', { s: 2, l: 2 });
    for (let x = -88; x < 96; x += 22) dot(g, x, -6, 3, INK);
    const body = c => blob(c, 0, -6, 160, 170, 0.7);
    shaded(g, body, MATSCH, { s: 12, l: 10 });
    g.save(); body(g); g.clip(); ell(g, -10, -60, 50, 46); g.fillStyle = rgba('#C49BF0', 0.6); g.fill(); g.restore();
    gloss(g, -46, -130, 30, 12, -0.8);
    // Augen & Mund
    ell(g, -36, -118, 22, 26); g.fillStyle = '#fff'; g.fill(); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
    ell(g, 14, -122, 26, 30); g.fill(); g.stroke();
    if (v === 'b') { g.fillStyle = MATSCH; ell(g, -36, -118, 22, 26); g.fill(); ell(g, 14, -122, 26, 30); g.fill(); g.lineWidth = LW; g.beginPath(); g.moveTo(-54, -116); g.lineTo(-18, -116); g.moveTo(-8, -120); g.lineTo(36, -120); g.stroke(); }
    else { dot(g, -42, -114, 10, INK); dot(g, 6, -118, 12, INK); dot(g, -45, -118, 3.5, '#fff'); dot(g, 2, -122, 4, '#fff'); g.lineWidth = LW * 1.2; g.beginPath(); g.moveTo(-60, -150); g.lineTo(-20, -138); g.moveTo(-4, -142); g.lineTo(40, -158); g.stroke(); }
    mouth(g, -14, -78, 52, v === 'a' ? 'open' : 'grin', { teeth: true });
    // Krone (Kronkorken)
    g.save(); g.translate(-4, -176);
    shaded(g, c => { c.beginPath(); for (let i = 0; i <= 14; i++) { const a = Math.PI + i * Math.PI / 14; const r = i % 2 ? 40 : 50; c.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.75); } c.closePath(); }, '#FFD60A', { s: 4, l: 4 });
    shaded(g, c => ell(c, 0, -14, 10, 10), '#FF3B30', { s: 2, l: 2 });
    g.restore();
    // Zepter
    g.lineCap = 'round'; g.beginPath(); g.moveTo(-70, -40); g.lineTo(-112, -150); g.lineWidth = 8 + LW * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 8; g.strokeStyle = '#FFD60A'; g.stroke();
    shaded(g, c => ell(c, -114, -158, 16, 16), '#8A5A30', { s: 3, l: 3 });
  },
  hexe(g, v) {
    // Besen
    g.lineCap = 'round'; g.beginPath(); g.moveTo(-110, -20); g.lineTo(110, -60); g.lineWidth = 8 + LW * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 8; g.strokeStyle = '#A86B3C'; g.stroke();
    shaded(g, c => { c.beginPath(); c.moveTo(100, -76); c.lineTo(150, -90); c.lineTo(156, -34); c.lineTo(104, -46); c.closePath(); }, '#E0B860', { s: 3, l: 3 });
    // Kleid
    shaded(g, c => { c.beginPath(); c.moveTo(-30, -150); c.quadraticCurveTo(-90, -60, -80, 0); c.lineTo(80, 0); c.quadraticCurveTo(90, -60, 30, -150); c.closePath(); }, '#5B3FA8', { s: 8, l: 6 });
    for (const [x, y] of [[-30, -60], [20, -90], [40, -30], [-50, -24]]) { g.save(); g.translate(x, y); g.fillStyle = '#FFE45C'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 3 : 7; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore(); }
    // Kopf
    shaded(g, c => ell(c, 0, -176, 44, 42), '#9FE07A', { s: 6, l: 6 });
    shaded(g, c => { c.beginPath(); c.moveTo(-24, -174); c.quadraticCurveTo(-52, -162, -40, -146); c.quadraticCurveTo(-30, -160, -18, -164); c.closePath(); }, '#9FE07A', { s: 2, l: 2 });
    eyes(g, 4, -184, 26, { closed: v === 'b', angry: true, pupilCol: '#5B3FA8' });
    mouth(g, 4, -156, 26, v === 'a' ? 'open' : 'grin', { teeth: true });
    // Hut
    shaded(g, c => { c.beginPath(); c.moveTo(-60, -206); c.quadraticCurveTo(-10, -230, 20, -300); c.quadraticCurveTo(24, -240, 60, -206); c.closePath(); }, '#3A2A55', { s: 5, l: 4 });
    shaded(g, c => rr(c, -72, -214, 144, 16, 8), '#3A2A55', { s: 2, l: 2 });
    shaded(g, c => rr(c, -36, -230, 72, 12, 4), '#AF52DE', { s: 1.5, l: 1.5 });
  },
  krake(g, v) {
    for (const [x, a] of [[-90, -0.4], [-50, -0.2], [50, 0.2], [90, 0.4]]) {
      g.save(); g.translate(x, -10); g.rotate(a);
      shaded(g, c => { c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(-26, -60, 0, -96); c.quadraticCurveTo(14, -60, 16, 0); c.closePath(); }, '#FF6FB5', { s: 4, l: 3 });
      for (let y = -80; y < -6; y += 16) dot(g, -2, y, 5, '#FFD1E8');
      g.restore();
    }
    const head = c => { c.beginPath(); c.moveTo(-90, -20); c.bezierCurveTo(-110, -170, 110, -170, 90, -20); c.quadraticCurveTo(0, 4, -90, -20); c.closePath(); };
    shaded(g, head, '#FF6FB5', { s: 12, l: 10 });
    for (const [x, y, r] of [[-40, -130, 10], [30, -140, 8], [56, -100, 7], [-60, -80, 6]]) { ell(g, x, y, r, r); g.fillStyle = '#FFD1E8'; g.fill(); }
    gloss(g, -42, -130, 28, 10, -0.7);
    eyes(g, -8, -76, 50, { closed: v === 'b', angry: v === 'a', gap: 0.75 });
    mouth(g, -8, -38, 30, v === 'a' ? 'open' : 'wavy');
  },
  titan(g, v) {
    for (const x of [-46, 46]) shaded(g, c => rr(c, x - 22, -60, 44, 62, 8), '#6B7486', { s: 4, l: 3 });
    for (const x of [-46, 46]) { shaded(g, c => rr(c, x - 30, -12, 60, 14, 5), '#3A3D52', { s: 2, l: 2 }); }
    const body = c => rr(c, -84, -190, 168, 136, 18);
    shaded(g, body, '#8E9AAF', { s: 10, l: 8 });
    for (const [x, y] of [[-70, -176], [70, -176], [-70, -70], [70, -70]]) dot(g, x, y, 4, '#4C566A');
    shaded(g, c => rr(c, -40, -150, 80, 50, 10), '#3A3D52', { s: 3, l: 3 });
    glowAt(g, 0, -126, 40, v === 'a' ? '#FF3B30' : '#FFD60A', 0.9);
    dot(g, 0, -126, 12, v === 'a' ? '#FF3B30' : '#FFE45C');
    // Toaster-Kopf
    shaded(g, c => rr(c, -50, -250, 100, 66, 16), '#C9D1DE', { s: 6, l: 5 });
    rr(g, -30, -248, 18, 8, 3); g.fillStyle = INK; g.fill(); rr(g, 10, -248, 18, 8, 3); g.fill();
    eyes(g, 0, -218, 26, { closed: v === 'b', angry: true });
    // Schulterkanone
    shaded(g, c => rr(c, 50, -224, 70, 32, 10), '#6B7486', { s: 3, l: 3 });
    ell(g, 50, -208, 8, 14); g.fillStyle = INK; g.fill();
    // Mäherklingen-Arme
    for (const s of [-1, 1]) { g.save(); g.translate(s * 92, -150); g.rotate(s * 0.5); shaded(g, c => rr(c, -14, 0, 28, 80, 10), '#6B7486', { s: 3, l: 3 }); shaded(g, c => ell(c, 0, 90, 26, 10), '#B8C2D1', { s: 2, l: 2 }); g.restore(); }
  },
  frostkaiser(g, v) {
    shaded(g, c => { c.beginPath(); c.moveTo(-40, -170); c.quadraticCurveTo(-110, -80, -90, 0); c.lineTo(90, 0); c.quadraticCurveTo(110, -80, 40, -170); c.closePath(); }, '#1E90FF', { s: 8, l: 6 });
    shaded(g, c => rr(c, -94, -14, 188, 18, 8), '#FFFFFF', { s: 2, l: 2 });
    shaded(g, c => blob(c, 0, -10, 140, 170, 0.75), '#9FE3FF', { s: 10, l: 8 });
    gloss(g, -40, -130, 24, 10, -0.8);
    // Eiszapfen-Bart
    for (let i = 0; i < 7; i++) { const x = -36 + i * 12; shaded(g, c => { c.beginPath(); c.moveTo(x - 6, -96); c.lineTo(x, -60 + (i % 2) * 10); c.lineTo(x + 6, -96); c.closePath(); }, '#FFFFFF', { s: 1.5, l: 1.5, lw: 2.6 }); }
    eyes(g, -4, -128, 34, { closed: v === 'b', angry: true, pupilCol: '#1E90FF' });
    mouth(g, -4, -100, 22, v === 'a' ? 'o' : 'flat');
    g.save(); g.translate(-2, -172);
    for (let i = 0; i < 5; i++) { const x = -40 + i * 20; shaded(g, c => { c.beginPath(); c.moveTo(x - 9, 0); c.lineTo(x, -40 - (i === 2 ? 16 : 0)); c.lineTo(x + 9, 0); c.closePath(); }, '#BFF1FF', { s: 2, l: 2 }); }
    shaded(g, c => rr(c, -50, -6, 100, 14, 6), '#5DB2FF', { s: 2, l: 2 });
    g.restore();
  },
  pharao(g, v) {
    if (v === 'shield') {
      // Sarkophag-Schild
      shaded(g, c => { c.beginPath(); c.moveTo(-70, 0); c.lineTo(-80, -150); c.quadraticCurveTo(0, -250, 80, -150); c.lineTo(70, 0); c.closePath(); }, '#FFD60A', { s: 10, l: 8 });
      g.save(); g.beginPath(); g.moveTo(-70, 0); g.lineTo(-80, -150); g.quadraticCurveTo(0, -250, 80, -150); g.lineTo(70, 0); g.closePath(); g.clip();
      g.fillStyle = '#1E90FF'; for (let y = -180; y < 0; y += 30) g.fillRect(-90, y, 180, 12);
      g.restore();
      shaded(g, c => ell(c, 0, -150, 30, 36), '#E9B862', { s: 3, l: 3 });
      eyes(g, 0, -156, 20, { closed: true, gap: 0.9 });
      return;
    }
    shaded(g, c => { c.beginPath(); c.moveTo(-50, -150); c.quadraticCurveTo(-96, -70, -80, 0); c.lineTo(80, 0); c.quadraticCurveTo(96, -70, 50, -150); c.closePath(); }, '#E9DDBF', { s: 8, l: 6 });
    g.lineWidth = 5; g.strokeStyle = '#D6C7A0'; for (let y = -130; y < 0; y += 18) { g.beginPath(); g.moveTo(-80, y + 6); g.lineTo(80, y - 6); g.stroke(); }
    // Nemes-Kopftuch
    shaded(g, c => { c.beginPath(); c.moveTo(-80, -120); c.quadraticCurveTo(-80, -250, 0, -250); c.quadraticCurveTo(80, -250, 80, -120); c.lineTo(50, -140); c.lineTo(-50, -140); c.closePath(); }, '#FFD60A', { s: 8, l: 6 });
    g.save(); g.beginPath(); g.moveTo(-80, -120); g.quadraticCurveTo(-80, -250, 0, -250); g.quadraticCurveTo(80, -250, 80, -120); g.closePath(); g.clip();
    g.fillStyle = '#1E90FF'; for (let x = -80; x < 80; x += 24) g.fillRect(x, -260, 10, 140);
    g.restore();
    shaded(g, c => ell(c, 0, -176, 44, 46), '#9D6BD8', { s: 6, l: 6 });
    eyes(g, 0, -184, 26, { closed: v === 'b', angry: true });
    g.lineWidth = 3; g.strokeStyle = INK; g.beginPath(); g.moveTo(-36, -184); g.lineTo(-48, -180); g.moveTo(36, -184); g.lineTo(48, -180); g.stroke();
    mouth(g, 0, -154, 24, v === 'a' ? 'open' : 'grin', { teeth: true });
    shaded(g, c => rr(c, -8, -150, 16, 40, 6), '#1E90FF', { s: 2, l: 2 });
  },
  glutzahn(g, v) {
    glowAt(g, 0, -120, 150, '#FF6A1A', 0.55);
    const body = c => { c.beginPath(); c.moveTo(-100, 0); c.bezierCurveTo(-130, -140, -70, -240, 0, -240); c.bezierCurveTo(70, -240, 130, -140, 100, 0); c.closePath(); };
    shaded(g, body, '#4A2A2A', { s: 12, l: 8 });
    g.save(); body(g); g.clip(); g.lineWidth = 6; g.strokeStyle = '#FF9500';
    for (const pts of [[[-70, -200], [-40, -150], [-70, -90]], [[60, -210], [30, -160], [70, -110], [40, -40]], [[-20, -60], [10, -30], [-10, 0]]]) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.stroke(); }
    g.lineWidth = 2.5; g.strokeStyle = '#FFE45C'; g.stroke();
    g.restore();
    body(g); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
    // Flammenkrone
    for (let i = 0; i < 5; i++) { g.save(); g.translate(-50 + i * 25, -236); g.scale(0.9, 1.2); EP.flame(g); g.restore(); }
    ell(g, -36, -160, 22, 18); g.fillStyle = '#FFE45C'; g.fill(); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
    ell(g, 30, -164, 22, 18); g.fill(); g.stroke();
    if (v !== 'b') { dot(g, -40, -158, 8, '#FF3B30'); dot(g, 26, -162, 8, '#FF3B30'); } else { g.fillStyle = '#4A2A2A'; ell(g, -36, -160, 22, 18); g.fill(); ell(g, 30, -164, 22, 18); g.fill(); }
    g.lineWidth = LW * 1.3; g.strokeStyle = INK; g.beginPath(); g.moveTo(-62, -190); g.lineTo(-18, -172); g.moveTo(8, -176); g.lineTo(54, -196); g.stroke();
    // großer Glutzahn
    const mo = v === 'a' ? 1.3 : 1;
    g.beginPath(); g.moveTo(-50, -110); g.quadraticCurveTo(0, -96 + 30 * mo, 50, -112); g.quadraticCurveTo(0, -60 - 10 * mo, -50, -110); g.closePath(); g.fillStyle = '#7A1E14'; g.fill(); g.lineWidth = LW; g.stroke();
    shaded(g, c => { c.beginPath(); c.moveTo(-10, -108); c.lineTo(0, -70); c.lineTo(12, -108); c.closePath(); }, '#FFFFFF', { s: 1.5, l: 1.5 });
  },
};
function bossSprite(id, v = 'n') { return spr('boss:' + id + ':' + v, 340, 340, 170, 312, g => BOSS_ART[id](g, v)); }
function bossIcon(id) { return iconUrl('bi:' + id, 96, (g, s) => { g.translate(s / 2, s * 0.98); g.scale(0.3, 0.3); BOSS_ART[id](g, 'n'); }); }
