// Hilfen für die Ballon-Skripte: Texte in JSON-Dateien ändern, ohne die Formatierung anzufassen.

/** Wendet fn auf jeden String-Wert (nicht auf Schlüssel) der rohen JSON-Datei an; alles andere bleibt Byte für Byte. */
export function rewriteStrings(raw, fn) {
  return raw.replace(/"((?:[^"\\]|\\.)*)"(\s*:)?/g, (m, body, colon) => {
    if (colon) return m;
    const s = JSON.parse('"' + body + '"');
    const t = fn(s);
    return t === s ? m : JSON.stringify(t);
  });
}

/** Einrückung der Datei (Leerzeichen der zweiten Zeile), damit neu geschriebene Dateien gleich aussehen. */
export function indentOf(raw) {
  const m = raw.split("\n")[1]?.match(/^( +)/);
  return m ? m[1].length : 2;
}

/** Interne IDs und Kennungen (ein Wort ohne Leerzeichen, beginnt klein, z. B. „ignoriertAblenker“) werden nie umbenannt. */
export const isIdent = (s) => /^[a-z0-9][A-Za-z0-9_.:\-/]*$/.test(s);
