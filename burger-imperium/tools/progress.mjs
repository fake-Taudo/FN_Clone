// Fortschrittsseite aktualisieren.
// Aufruf: node tools/progress.mjs <phase> <status> "<Protokolltext>"
//   status: open | active | done
//   Bei "done" wird die nächste offene Phase automatisch auf "active" gesetzt.
// Nur Protokolleintrag: node tools/progress.mjs - - "Text"
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(dir, '..', 'progress.json');
const p = JSON.parse(fs.readFileSync(file, 'utf8'));
const [phase, status, text] = process.argv.slice(2);
const now = new Date().toISOString();

if (phase && phase !== '-') {
  const id = Number(phase);
  for (const ph of p.phases) {
    if (ph.id === id) ph.status = status;
  }
  if (status === 'done') {
    const next = p.phases.find(ph => ph.id > id && ph.status === 'open');
    if (next) { next.status = 'active'; p.currentPhase = next.id; }
  } else if (status === 'active') {
    p.currentPhase = id;
  }
}
if (text) p.log.push({ time: now, text });
p.updated = now;
fs.writeFileSync(file, JSON.stringify(p, null, 2) + '\n');
console.log('Fortschritt aktualisiert');
