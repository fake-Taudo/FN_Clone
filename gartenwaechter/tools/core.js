// Lädt die DOM-freie Spiellogik (src/core) in Node, z. B. für den Bot-Simulator und Selbsttests.
'use strict';
const { coreSource } = require('./build.js');
const code = '"use strict";\n' + coreSource() + '\nreturn CORE;';
module.exports = new Function(code)();
