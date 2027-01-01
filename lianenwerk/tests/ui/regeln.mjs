// Messungen im Browser für die automatischen UI-Prüfungen (Teil 4, Kapitel 12, Punkte 1 bis 4).
// Zu Punkt 2 gehört auch: Kein Knopf liegt unter etwas anderem.
// `messen(page)` liefert je Regel die Verstöße des gerade sichtbaren Bildschirms.
//
// Ausgenommen sind: das Entwicklermenü, Links im Fließtext (WCAG 2.5.8 „inline“), deaktivierte Elemente beim Kontrast
// (WCAG 1.4.3 „inaktiv“) und Text mit dunkler Kontur (gemessen wird dann gegen die Kontur).
export async function messen(page) {
  return page.evaluate(async () => {
    const anims = document.getAnimations().filter((a) => a.effect && a.effect.getComputedTiming().iterations !== Infinity);
    await Promise.race([Promise.allSettled(anims.map((a) => a.finished)), new Promise((r) => setTimeout(r, 1500))]);
    const kurz = (el) => { const c = typeof el.className === "string" ? el.className.split(" ").filter(Boolean).slice(0, 2).join(".") : el.tagName; return `${el.tagName.toLowerCase()}.${c} „${(el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 26)}“`; };
    const W = innerWidth, H = innerHeight;
    /** Sichtbar heißt: im Fenster, nicht verdeckt, nicht ausgeblendet. */
    const sichtbar = (el, r) => {
      if (!r.width || !r.height || r.bottom <= 1 || r.right <= 1 || r.top >= H - 1 || r.left >= W - 1) return false;
      for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) < 0.05) return false; }
      const x = Math.min(W - 2, Math.max(1, r.left + r.width / 2)), y = Math.min(H - 2, Math.max(1, r.top + r.height / 2));
      const oben = document.elementsFromPoint(x, y)[0];
      return !oben || el.contains(oben) || oben.contains(el) || !oben.closest(".modal, .overlay, .app-modal, .wahl-seite, .tpanel, .lu-buehne, .results, .rotate-hint, .buildbar") || oben.closest(".modal, .overlay, .app-modal, .wahl-seite, .tpanel, .lu-buehne, .results, .rotate-hint, .buildbar").contains(el);
    };
    const farbe = (s) => { const m = /rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[,/ ]+([\d.]+))?\)/.exec(s); return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null; };
    const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const kontrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const misch = (o, u) => [0, 1, 2].map((i) => o[i] * o[3] + u[i] * (1 - o[3])).concat(1);
    /** Hintergründe hinter einem Element: alle Farben eines Verlaufs zählen, der schlechteste Wert gilt. */
    const hinten = (el) => {
      let ueber = [];
      for (let e = el; e; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (e.tagName === "CANVAS" || e.classList.contains("stage")) return null;
        const g = cs.backgroundImage;
        if (g.includes("gradient")) {
          const fs = [...g.matchAll(/rgba?\([^)]+\)/g)].map((m) => farbe(m[0])).filter((f) => f && f[3] > 0.6);
          if (fs.length) return fs.map((f) => ueber.reduceRight((u, o) => misch(o, u), f));
        }
        const b = farbe(cs.backgroundColor);
        if (b && b[3] > 0.98) return [ueber.reduceRight((u, o) => misch(o, u), b)];
        if (b && b[3] > 0.02) ueber = [...ueber, b];
      }
      return null; // liegt frei über dem Spielfeld
    };
    const absolut = (k, bis) => { for (; k && k !== bis; k = k.parentElement) if (getComputedStyle(k).position === "absolute") return true; return false; };
    const aus = { ueberlauf: [], tippflaeche: [], schrift: [], kontrast: [], bilder: [] };
    // 1. Überlauf
    if (document.documentElement.scrollWidth > W + 1) aus.ueberlauf.push(`Seite ${document.documentElement.scrollWidth} > ${W}`);
    for (const el of document.querySelectorAll("#app *, .modal *, .tpanel *, .app-modal *")) {
      if (el.closest(".dbg, svg, canvas, .sr-only") || !(el instanceof HTMLElement)) continue;
      const cs = getComputedStyle(el);
      if (el.scrollWidth <= el.clientWidth + 1 || el.clientWidth <= 1 || cs.display === "inline") continue;
      if (/auto|scroll/.test(cs.overflowX)) continue; // seitlich scrollen ist erlaubt
      if (cs.overflowX === "visible" && !/BUTTON|A/.test(el.tagName)) continue;
      const r = el.getBoundingClientRect();
      if (!sichtbar(el, r)) continue;
      // Reiner Hintergrund ohne Inhalt (z. B. die Sonnenstrahlen am Endbildschirm) wird mit Absicht beschnitten.
      if (el.getAttribute("aria-hidden") === "true" && !el.querySelector("button, a") && !el.textContent.trim()) continue;
      // Siegkarte: Die Banderolen stehen mit Absicht über den Rand, und das Affenbild ist größer als sein Rahmen.
      if (el.matches(".stk, .stk-bild")) continue;
      // Affenwissen: Die runde Scheibe am Zurücksetzen-Knopf steht wie in der Vorlage über den Rand.
      if (el.matches(".ws-reset")) continue;
      // Homescreen: Das Dorf ist breiter als das Fenster, damit beim Schwenken nie ein Rand zu sehen ist.
      if (el.matches(".heim")) continue;
      // Hinter der Truhe ist das Dorf unscharf und deshalb etwas größer, sonst bliebe am Rand ein heller Saum.
      if (el.matches(".main-menu.belohnt")) continue;
      // Zierrat (Abzeichen, Schein, Ranken) darf absichtlich über den Rand stehen; Text und Bilder im Fluss nicht.
      if (cs.overflowX === "visible") {
        const innen = [...el.querySelectorAll("*")].filter((k) => k instanceof HTMLElement && !k.closest(".mm-frucht") && !absolut(k, el) && k.getClientRects().length) /* Die runden Bilder des Homescreens stehen wie in der Vorlage über die Tippfläche. */;
        if (!innen.some((k) => k.getBoundingClientRect().right > r.right - el.clientLeft + 1)) continue;
      }
      aus.ueberlauf.push(`${kurz(el)} ${el.scrollWidth} > ${el.clientWidth}`);
    }
    for (const el of document.querySelectorAll("button, .pill, .toast, h1, h2")) {
      const r = el.getBoundingClientRect();
      if (el.closest(".dbg, .sr-only, .es-strahlen, .mm-ort, [data-scroll], .bb-list, .ms-grid, .mode-grid, .wb-list, .wb-detail, .st-tabs, .rs-body, .pr-werte .pr-feld, .wb-tabs, .ms-filter, .bb-tabs, .bb-chips, .wb-karussell") || !sichtbar(el, r)) continue;
      if (r.left < -1 || r.right > W + 1) aus.ueberlauf.push(`${kurz(el)} ragt seitlich hinaus (${Math.round(r.left)} bis ${Math.round(r.right)})`);
    }
    // 2. Tippflächen
    const ebene = (el) => el.closest(".modal, .overlay, .app-modal, .wahl-seite, .tpanel, .lu-buehne, .results, .laden, .rotate-hint, .fr-hinweise, .tutorial, .ranka-say, .hint-card, .hd-blatt, .rs-stat, .aw-liste, .ws-info, .kr-karte, .tb-seite, .et-seite, .bw-seite, .pr-freund");
    const weggerollt = (el, x, y) => { for (let e = el.parentElement; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.overflowY === "visible" && cs.overflowX === "visible") continue; const k = e.getBoundingClientRect(); if (x < k.left || x > k.right || y < k.top || y > k.bottom) return true; } return false; };
    for (const el of document.querySelectorAll("button, summary, [role=button], a[href], input, select, [tabindex]:not([tabindex='-1'])")) {
      const r = el.getBoundingClientRect();
      if (el.closest(".dbg") || el.matches(".wb-detail, [data-scroll], canvas") || (el.tagName === "A" && el.closest("p, li")) || !sichtbar(el, r)) continue;
      const bb = el.closest("label")?.getBoundingClientRect();
      const w = Math.max(r.width, bb?.width ?? 0), h = Math.max(r.height, bb?.height ?? 0);
      if (Math.min(w, h) < 47.5) aus.tippflaeche.push(`${kurz(el)} ${Math.round(w)}×${Math.round(h)}`);
      // Kein Knopf darf unter etwas anderem derselben Ebene liegen (Fenster und kurze Meldungen verdecken mit Absicht).
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      // Und keiner darf leer sein: Zeichen, Bild oder Wort muss zu sehen sein (Schalter und Pfeile zeichnet das CSS).
      if (el.tagName === "BUTTON" && !el.matches(".st-switch, .mm-ort, .mmr-face, .bm-pfeil, .pw-pfeil, .pr-haken") && ![el, ...el.querySelectorAll("*")].some((k) => { const b = k.getBoundingClientRect(); return b.width > 6 && b.height > 6 && getComputedStyle(k).visibility !== "hidden" && +getComputedStyle(k).opacity > 0 && (/^(svg|img|canvas)$/i.test(k.tagName) || getComputedStyle(k).backgroundImage.includes("url(") || [...k.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())); })) aus.tippflaeche.push(`${kurz(el)} ist leer`);
      if (x < 0 || y < 0 || x > W || y > H || el.disabled || getComputedStyle(el).pointerEvents === "none" || weggerollt(el, x, y)) continue;
      const da = document.elementFromPoint(x, y), feld = el.closest("label") ?? el;
      if (da && !feld.contains(da) && !da.contains(el) && !da.closest(".toast, .meldungen, .dbg") && ebene(da) === ebene(el)) aus.tippflaeche.push(`${kurz(el)} ist verdeckt von ${kurz(da)}`);
    }
    // 3. Schrift und 4. Kontrast: je Textknoten
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const gesehen = new Set();
    for (let n; (n = tw.nextNode());) {
      if (!n.textContent.trim()) continue;
      const el = n.parentElement;
      if (!el || gesehen.has(el) || el.closest(".dbg, script, style, .sr-only, noscript, svg, .perf, option")) continue;
      gesehen.add(el);
      const rg = document.createRange(); rg.selectNodeContents(n);
      const r = rg.getBoundingClientRect();
      if (!sichtbar(el, r)) continue;
      const cs = getComputedStyle(el), px = parseFloat(cs.fontSize);
      if (px < 13.95) aus.schrift.push(`${kurz(el)} ${px.toFixed(1)} px`);
      const c = farbe(cs.color);
      const inaktiv = el.closest("[disabled], [aria-disabled=true], .locked, .unknown, .off");
      if (!c || inaktiv) continue;
      const strich = parseFloat(cs.webkitTextStrokeWidth) > 0 ? farbe(cs.webkitTextStrokeColor) : null;
      const schatten = !strich && cs.textShadow !== "none" && (cs.textShadow.match(/rgba?\(/g) || []).length >= 4 ? farbe(cs.textShadow) : null;
      const bgs = strich || schatten ? [strich || schatten] : hinten(el);
      if (!bgs) { aus.kontrast.push(`${kurz(el)} liegt ohne Fläche und Kontur auf dem Spielfeld`); continue; }
      const k = Math.min(...bgs.map((b) => kontrast(c, b)));
      const gross = px >= 24 || (px >= 18.66 && Number(cs.fontWeight) >= 600);
      if (k < (gross ? 3 : 4.5) - 0.02) aus.kontrast.push(`${kurz(el)} ${k.toFixed(2)}:1 (${px.toFixed(0)} px)`);
    }
    // 5. Fehlende Bilder: geladen, aber leer, oder ohne Adresse
    for (const el of document.querySelectorAll("img")) if (el.getAttribute("src") && el.complete && !el.naturalWidth) aus.bilder.push(`${kurz(el)} ${el.getAttribute("src").slice(0, 60)}`);
    for (const k of Object.keys(aus)) aus[k] = [...new Set(aus[k])];
    return aus;
  });
}
