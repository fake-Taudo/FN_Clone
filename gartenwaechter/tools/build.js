// Baut aus src/ die eine, selbstständige site/index.html.
// src/core/*.js  = Spiellogik ohne DOM (läuft auch in Node für den Bot-Simulator)
// src/app/*.js   = Zeichnen, Eingabe, Oberfläche, Audio
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const list = dir => fs.readdirSync(path.join(root, dir)).filter(f => f.endsWith('.js')).sort().map(f => path.join(dir, f));
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

function coreSource() {
  return list('src/core').map(f => '// ===== ' + f + ' =====\n' + read(f)).join('\n');
}
module.exports.coreSource = coreSource;

if (require.main === module) {
  const css = read('src/style.css');
  const design = read('src/DESIGN.txt').replace(/-->/g, '- ->');
  let html = read('src/template.html');
  const js = '(function(){\n"use strict";\n' + coreSource() + '\n' +
    list('src/app').map(f => '// ===== ' + f + ' =====\n' + read(f)).join('\n') + '\n})();\n';
  if (js.includes('</script')) throw new Error('Script enthält </script');
  html = html.replace('/*__DESIGN__*/', () => design).replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
  fs.writeFileSync(path.join(root, 'site', 'index.html'), html);
  console.log('site/index.html gebaut:', (html.length / 1024).toFixed(1) + ' KB,', html.split('\n').length, 'Zeilen');
}
