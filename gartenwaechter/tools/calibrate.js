// Balancing: sucht für jedes Level den Schwierigkeits-Multiplikator, bei dem der Standard-Bot
// die Ziel-Gewinnquote erreicht (Welt 1: L1 ≈ 95 %, Welt 2–7: L1 ≈ 85 %, L9 ≈ 55 %, Boss ≈ 40 %, Bonus ≈ 60 %).
// Schreibt src/core/05_calib.js und BALANCING.md.
//   node tools/calibrate.js              alle Level
//   node tools/calibrate.js 4-10 7-10    nur diese Level (übrige Werte bleiben)
//   N=16 STEPS=6 node tools/calibrate.js Simulationen je Schritt / Bisektionsschritte
//   node tools/calibrate.js --refine      Ausreißer aus BALANCING.md per Rastersuche (je 40 Partien) nachschärfen
'use strict';
const { Worker, isMainThread, parentPort } = require('worker_threads');
const path = require('path');
const fs = require('fs');
const os = require('os');

const N = +(process.env.N || 16);
const STEPS = +(process.env.STEPS || 6);
const VERIFY = +(process.env.VERIFY || 32);
const LO = 0.06;
const HI = L => (L.variant === 'conveyor' ? 5 : L.world === 1 ? 2.4 : 3.5); // Welt 1 etwas begrenzt: Einsteiger-Level sollen nicht künstlich schwer werden
const FIXED = { '1-1': 1, '1-2': 1, '1-3': 1 }; // Tutorial-Level bleiben unverändert

if (!isMainThread) {
  const C = require('./core.js');
  parentPort.on('message', msg => {
    const id = msg.id, L = C.LEVEL_BY_ID[id];
    const target = C.targetWinRate(L);
    const rate = (diff, n, seed0) => C.simulateBatch(L, n, { diff, seed0 });
    if (FIXED[id] != null) { const v = rate(FIXED[id], VERIFY, 50000); parentPort.postMessage({ id, target, diff: FIXED[id], win: v.win, avgT: v.avgT, mowers: v.mowers, trail: [] }); return; }
    if (msg.refine) {
      // Rastersuche um den bisherigen Wert, mit mehr Partien je Punkt
      const base = C.CALIB[id] || 1;
      const cands = [0.7, 0.82, 0.92, 1, 1.08, 1.2, 1.4].map(f => Math.min(HI(L), Math.max(LO, base * f)));
      let best = null;
      const trail = [];
      for (const d of cands) {
        const r = rate(d, 40, 1000);
        trail.push([+d.toFixed(3), +r.win.toFixed(2)]);
        if (!best || Math.abs(r.win - target) < Math.abs(best.win - target)) best = { d, win: r.win };
      }
      const diff = +best.d.toFixed(3);
      const v = rate(diff, VERIFY, 50000);
      parentPort.postMessage({ id, target, diff, win: (v.win + best.win) / 2, avgT: v.avgT, mowers: v.mowers, trail });
      return;
    }
    let lo = LO, hi = HI(L), mid = 1;
    const trail = [];
    for (let s = 0; s < STEPS; s++) {
      mid = Math.sqrt(lo * hi);
      const r = rate(mid, N, 1000);
      trail.push([+mid.toFixed(3), +r.win.toFixed(2)]);
      if (r.win > target) lo = mid; else hi = mid;
    }
    const diff = +Math.sqrt(lo * hi).toFixed(3);
    const v = rate(diff, VERIFY, 50000); // andere Seeds zur Kontrolle
    parentPort.postMessage({ id, target, diff, win: v.win, avgT: v.avgT, mowers: v.mowers, trail });
  });
  return;
}

const C = require('./core.js');
const args = process.argv.slice(2);
const all = C.LEVELS.filter(L => !L.endless).map(L => L.id);
const refine = args[0] === '--refine';
const mdPath = path.join(__dirname, '..', 'BALANCING.md');
const oldRows = {};
if (fs.existsSync(mdPath)) for (const line of fs.readFileSync(mdPath, 'utf8').split('\n')) { const m = line.match(/^\| ([0-9B][-0-9]*) \|/); if (m) oldRows[m[1]] = line; }
const ids = refine ? Object.keys(oldRows).filter(id => oldRows[id].includes('⚠') && FIXED[id] == null && C.LEVEL_BY_ID[id].world > 1)
  : args.length ? args : all;
// lange Level zuerst, damit die Kerne gleichmäßig ausgelastet sind
ids.sort((a, b) => C.LEVEL_BY_ID[b].world - C.LEVEL_BY_ID[a].world || C.LEVEL_BY_ID[b].num - C.LEVEL_BY_ID[a].num);
const nW = Math.max(1, Math.min(os.cpus().length, ids.length));
const queue = ids.slice();
const results = {};
const t0 = Date.now();
let running = 0;
console.log(`Kalibriere ${ids.length} Level mit ${nW} Workern (N=${N}, Schritte=${STEPS}, Kontrolle=${VERIFY}) …`);

function finish() {
  const calib = Object.assign({}, C.CALIB);
  for (const id in results) calib[id] = results[id].diff;
  const order = C.LEVELS.map(L => L.id).filter(id => calib[id] != null);
  const body = order.map(id => `  '${id}': ${calib[id]},`).join('\n');
  fs.writeFileSync(path.join(__dirname, '..', 'src', 'core', '05_calib.js'),
    `// Schwierigkeits-Multiplikatoren je Level. Erzeugt von tools/calibrate.js mit dem Bot-Simulator – nicht von Hand ändern.\nconst CALIB = {\n${body}\n};\n`);
  // Bericht
  const rows = order.map(id => {
    const r = results[id];
    if (!r) return oldRows[id] || null;
    const off = r.win - r.target;
    const flag = Math.abs(off) > 0.15 ? ' ⚠' : '';
    return `| ${id} | ${C.LEVEL_BY_ID[id].variant} | ${(r.target * 100).toFixed(0)} % | ${(r.win * 100).toFixed(0)} %${flag} | ${r.diff} | ${r.avgT.toFixed(0)} s | ${r.mowers.toFixed(1)} |`;
  }).filter(Boolean);
  const out = rows.filter(r => r.includes('⚠'));
  const md = `# Balancing-Bericht\n\nErzeugt am ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC mit \`node tools/calibrate.js\`.\n\n` +
    `Methode: Für jedes Level sucht eine Bisektion (${STEPS} Schritte à ${N} Bot-Partien) den Schwierigkeits-Multiplikator, ` +
    `bei dem der Standard-Bot die Ziel-Gewinnquote erreicht. Danach wird mit ${VERIFY} neuen Partien (andere Zufallszahlen) nachgemessen. ` +
    `Ausreißer werden anschließend mit \`--refine\` per Rastersuche (7 Werte à 40 Partien) nachgeschärft.\n` +
    `Welt 1 ist bewusst nach oben begrenzt (Multiplikator ≤ 2,4): Der Bot spielt dort klar besser als Einsteiger, ` +
    `deshalb gewinnt er die Lernwelt häufiger als die Zielquote vorsieht. 1-1 bis 1-3 (Tutorial) bleiben fest auf 1.\n` +
    `Der Bot spielt mit typischem Fortschritt (Upgrades und Samenplätze je Welt, siehe botProfile).\n\n` +
    `Ausreißer (Abweichung > 15 Prozentpunkte): ${out.length ? out.length : 'keine'}\n\n` +
    `| Level | Variante | Ziel | Bot (Kontrolle) | Multiplikator | Ø Dauer | Ø Rasenflitzer verbraucht |\n|---|---|---|---|---|---|---|\n` + rows.join('\n') + '\n';
  fs.writeFileSync(path.join(__dirname, '..', 'BALANCING.md'), md);
  console.log(`Fertig in ${((Date.now() - t0) / 1000).toFixed(0)} s. Ausreißer: ${out.length}`);
  for (const r of out) console.log(r);
}

for (let i = 0; i < nW; i++) {
  const w = new Worker(__filename);
  const next = () => { if (queue.length) { running++; w.postMessage({ id: queue.shift(), refine }); } else w.terminate(); };
  w.on('message', r => {
    running--;
    results[r.id] = r;
    console.log(`${r.id.padEnd(6)} Ziel ${(r.target * 100).toFixed(0).padStart(3)} %  Bot ${(r.win * 100).toFixed(0).padStart(3)} %  diff ${String(r.diff).padEnd(5)}  Ø ${r.avgT.toFixed(0)} s  [${r.trail.map(t => t.join('→')).join(' ')}]`);
    next();
  });
  w.on('exit', () => { if (!queue.length && running === 0 && Object.keys(results).length === ids.length && !finish.done) { finish.done = true; finish(); } });
  w.on('error', e => { console.error('Worker-Fehler', e); process.exitCode = 1; });
  next();
}
