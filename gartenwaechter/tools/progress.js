// Fortschritt für die Render-Seite pflegen.
// node tools/progress.js <phase> <status> "<Logtext>"      (status: done | active | open)
// node tools/progress.js shot <datei.png> "<Beschriftung>"  (Screenshot in site/shots/ eintragen)
'use strict';
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'site', 'progress.json');
const p = JSON.parse(fs.readFileSync(file, 'utf8'));
const args = process.argv.slice(2);
const now = new Date().toISOString();
if (args[0] === 'shot') {
  const [, src, caption] = args;
  p.shots = p.shots.filter(s => s.file !== src);
  p.shots.unshift({ file: src, caption: caption || '', time: now });
  p.shots = p.shots.slice(0, 12);
} else {
  const [phase, status, text] = args;
  if (phase && phase !== '-') {
    const id = +phase;
    for (const ph of p.phases) {
      if (ph.id === id) ph.status = status;
      if (status === 'done' && ph.id === id + 1 && ph.status === 'open') { ph.status = 'active'; p.currentPhase = ph.id; }
    }
    if (status === 'active') p.currentPhase = id;
  }
  if (text) p.log.push({ time: now, text });
}
p.updated = now;
fs.writeFileSync(file, JSON.stringify(p, null, 2) + '\n');
console.log('progress updated');
