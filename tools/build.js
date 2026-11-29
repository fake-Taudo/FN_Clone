// Concatenates src/ into the single self-contained index.html deliverable.
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const list = dir => fs.readdirSync(path.join(root, dir)).filter(f => f.endsWith('.js')).sort().map(f => path.join(dir, f));
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const coreFiles = list('src/core');
const appFiles = list('src/app');
const css = read('src/style.css');
let html = read('src/template.html');
const design = read('src/DESIGN.txt').replace(/-->/g, '- ->');
const js = '(function(){\n"use strict";\n' +
  coreFiles.map(f => '// ===== ' + f + ' =====\n' + read(f)).join('\n') + '\n' +
  appFiles.map(f => '// ===== ' + f + ' =====\n' + read(f)).join('\n') + '\n})();\n';
if (js.includes('</script')) throw new Error('Script contains </script');
// legal texts (Impressum, Datenschutz): one source for the in-game dialog and the standalone pages.
// The contact address comes from the environment (AO_CONTACT_EMAIL) or, if unset, from the last built page.
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let contact = (process.env.AO_CONTACT_EMAIL || '').trim();
if (!contact) { try { const m = /data-kontakt="([^"]+)"/.exec(read('impressum.html')); if (m) contact = m[1].replace(/&amp;/g, '&'); } catch (e) { /* first build */ } }
if (!contact) console.warn('Hinweis: keine Kontaktadresse (AO_CONTACT_EMAIL) gesetzt, Impressum zeigt einen Platzhalter.');
const link = contact ? '<a href="mailto:' + esc(contact) + '" data-kontakt="' + esc(contact) + '">' + esc(contact) + '</a>' : '<b>[Kontaktadresse fehlt]</b>';
const legal = read('src/legal.html').split('%%KONTAKT_EMAIL_LINK%%').join(link);
const section = id => { const m = new RegExp('<section data-legal="' + id + '" data-title="([^"]+)">([\\s\\S]*?)</section>').exec(legal); return { title: m[1], body: m[2] }; };
const page = (id, other, otherTitle) => { const s = section(id); return '<!doctype html>\n<html lang="de">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + s.title + ' · Ares Outpost</title>\n<style>\n:root { color-scheme: dark; }\nbody { margin: 0; background: #17111a; color: #f3e9df; font: 16px/1.6 system-ui, -apple-system, "Segoe UI", sans-serif; }\nmain { max-width: 720px; margin: 0 auto; padding: 28px 18px 60px; }\nh1 { font-size: 28px; margin: 8px 0 18px; }\nh3 { font-size: 17px; margin: 26px 0 6px; color: #ffcf9e; }\na { color: #ffb070; }\nnav { display: flex; gap: 18px; flex-wrap: wrap; }\nnav a { display: inline-block; padding: 10px 0; }\n.legal-stand { color: #bfb2a7; font-size: 14px; }\n</style>\n</head>\n<body>\n<main>\n<nav><a href="./">← Zurück zum Spiel</a><a href="' + other + '.html">' + otherTitle + '</a></nav>\n<h1>' + s.title + '</h1>\n' + s.body.trim() + '\n</main>\n</body>\n</html>\n'; };
fs.writeFileSync(path.join(root, 'impressum.html'), page('impressum', 'datenschutz', 'Datenschutzerklärung'));
fs.writeFileSync(path.join(root, 'datenschutz.html'), page('datenschutz', 'impressum', 'Impressum'));
html = html.replace('<!--__LEGAL__-->', () => '<template id="legal-src">' + legal + '</template>');
html = html.replace('/*__DESIGN__*/', () => design).replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('index.html built:', (html.length / 1024).toFixed(1) + ' KB,', html.split('\n').length, 'lines');
