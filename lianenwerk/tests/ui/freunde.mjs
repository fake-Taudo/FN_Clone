// Browser-Abnahme für Freunde, Koop-Seite, Schnelles Spiel und Tagesaufgabe: ein Gerät in der gewünschten Größe und zwei Freunde.
import { druck, neueSeite, testprofil } from "./gemeinsam.mjs";

/** Offene Räume gelten für alle auf dem Server: Damit sich gleichzeitig geprüfte Geräte nicht zusammenfinden, sucht eines nach dem anderen. */
let anstehen = Promise.resolve();

/** `bild(page, name)` darf Bilder machen (für die Durchsicht). */
export async function freunde(browser, base, vp, log, pruefe, bild = async () => {}) {
  const ok = (b, t) => pruefe(b, `${vp}: ${t}`), offen = [];
  let frei = () => {};
  const seite = async (tag, profil, art = vp) => { const s = await neueSeite(browser, art, tag, log, profil, 1); s.page.setDefaultTimeout(10_000); offen.push(s.ctx); return s; };
  const text = (p, sel) => p.locator(sel).first().textContent().then((t) => t.replace(/\s+/g, " ").trim()).catch(() => "");
  const bis = (p, fn, arg) => p.waitForFunction(fn, arg, { timeout: 8000 }).then(() => true, () => false);
  /** Ragt etwas heraus, ist etwas zu klein? Nur was sich nicht rollen lässt, muss ins Fenster passen. */
  const passt = async (p, wo) => {
    const funde = await p.evaluate(() => {
      const s = document.querySelector(".sozial-screen"), W = innerWidth, H = innerHeight, rollt = (e) => { for (let x = e.parentElement; x && x !== s; x = x.parentElement) if (/auto|scroll/.test(getComputedStyle(x).overflowY)) return true; return false; };
      const alle = [...s.querySelectorAll("button, h1, h2, h3, p, b, small, img")].filter((e) => !e.closest(".af-hinten, .sr-only") && e.getClientRects().length), r = (e) => e.getBoundingClientRect();
      return [...alle.filter((e) => !rollt(e) && (r(e).left < -1 || r(e).top < -1 || r(e).right > W + 1 || r(e).bottom > H + 1)).map((e) => "ragt heraus: " + (e.className || e.textContent.slice(0, 20))),
        ...alle.filter((e) => e.tagName === "BUTTON" && (r(e).width < 47.5 || r(e).height < 47.5)).map((e) => "zu klein: " + e.className),
        ...alle.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14).map((e) => "Schrift: " + e.className),
        ...[...s.querySelectorAll(".sz-feld, .sz-tag, .sz-tag-text, .lb-tafel, .lb-felder, .lb-codefeld, .lb-lohn, .lb-p, .lb-name")].filter((e) => e.scrollWidth > e.clientWidth + 2).map((e) => "zu breit: " + e.className)];
    });
    ok(!funde.length, `${wo} passt auf den Bildschirm${funde.length ? ": " + funde.slice(0, 4).join(" · ") : ""}`);
  };
  try {
    const { page, v } = await seite("freunde", testprofil({ affengeld: 400 })), tippe = (sel) => druck(page, v, sel);
    await page.goto(base); await page.waitForSelector(".mm-coop");
    ok((await page.evaluate(() => localStorage.getItem("lianenwerk.freunde"))) === null, "vor dem ersten Öffnen gibt es weder Code noch Verbindung");
    await tippe(".mm-coop"); await page.waitForSelector(".coop-screen"); await page.waitForTimeout(400);
    ok((await page.locator(".co-kachel").count()) === 3 && /noch \d+ (Std|Min)\./.test(await text(page, ".sz-rest")) && /Affengeld/.test(await text(page, ".sz-tag-lohn")), "drei Wege und die Tagesaufgabe mit Restzeit und Belohnung");
    await tippe(".kw-koop .ecktaste"); await page.waitForSelector(".freunde-screen");
    ok(await bis(page, () => document.querySelector(".fr-lage").hidden), "Verbindung zum Freunde-Server steht");
    const code = (await text(page, ".fr-code-txt")).replace("-", "");
    ok(/^[A-Z2-9]{10}$/.test(code), `eigener Freundschaftscode ${code}`);
    await bild(page, "1-freunde-leer");

    // Zwei Freunde schicken ihre Anfrage über den Link
    const gaeste = await Promise.all([["Kiwi", "H02"], ["Papaya-Paul", "H03"]].map(async ([name, held]) => {
      const g = await seite("gast-" + name, testprofil({ name, held, helden: [held], stats: { partien: 1234, siege: 600 }, ...(name === "Kiwi" ? {} : { teilen: { an: false, werte: ["partien"] } }) }), "desktop-1440");
      await g.page.goto(`${base}?freund=${code}`, { waitUntil: "commit" });
      // Auch über einen Link läuft erst der Vorspann ganz durch
      const schritte = await g.page.waitForFunction(() => document.querySelector("#boot .vs-schritt")?.textContent.match(/Schritt (\d+) von \1 /)?.[0], null, { polling: 30, timeout: 20000 }).then((x) => x.jsonValue());
      ok(!!schritte && !(await g.page.locator(".fr-senden").count()), `${name}: Vorspann läuft auch beim Freundschaftslink (${schritte.trim()} …)`);
      await g.page.waitForSelector(".fr-senden:not([disabled])"); await g.page.click(".fr-senden");
      return g.page;
    }));
    ok(await bis(page, () => document.querySelector(".sz-tab .badge")?.textContent === "2"), "zwei Anfragen, der Reiter trägt die Zahl");
    await tippe(".sz-tab >> nth=1"); await page.waitForTimeout(250); await bild(page, "2-anfragen"); await passt(page, "Anfragen");
    await tippe(".fr-zeile .gruen"); await page.waitForTimeout(200); await tippe(".fr-zeile .gruen");
    await gaeste[0].click(".sz-tab >> nth=0");
    ok(await bis(gaeste[0], () => document.querySelectorAll(".fr-zeile").length === 1 && !document.querySelector(".gesendet")), "angenommen: Der Freund erscheint auch auf dem anderen Gerät");

    // Freund hinzufügen: falscher Code, eigener Code, echter Code
    await tippe(".fr-neu"); await page.waitForSelector(".co-fenster");
    ok(await page.locator(".fr-senden").isDisabled(), "ohne vollen Code bleibt „Anfrage senden“ zu");
    await page.fill(".co-code", code); await tippe(".fr-senden"); ok(/eigener Code/.test(await text(page, ".fr-sag")), "der eigene Code wird freundlich abgelehnt");
    await page.fill(".co-code", "abcde-fgh23"); await page.waitForTimeout(150); await bild(page, "3-hinzufuegen"); await tippe(".fr-senden");
    ok((await page.locator(".gesendet").count()) === 1, "die Anfrage steht unter „Gesendet“");
    await tippe(".gesendet .fr-tat"); await page.waitForTimeout(150); ok((await page.locator(".gesendet").count()) === 0, "und lässt sich zurückziehen");

    // Schalter: Anfragen aus, Code verdeckt; Status der Freunde
    await tippe('[data-fokus="auge"]'); await page.waitForTimeout(100); ok(/•/.test(await text(page, ".fr-code-txt")), "das Auge verdeckt den Code"); await tippe('[data-fokus="auge"]');
    await tippe('[data-fokus="anfragen"]'); await page.waitForTimeout(100); ok(/ausgeschaltet/.test(await text(page, ".fr-blase")), "Anfragen ausschalten sagt eine Sprechblase an");
    await gaeste[1].click('[data-fokus="sichtbar"]');
    await gaeste[0].keyboard.press("Escape"); await gaeste[0].click(".co-erstellen"); await gaeste[0].waitForSelector(".lobby-screen");
    await tippe(".sz-tab >> nth=0");
    ok(await bis(page, () => document.querySelector(".fr-status.raum") && document.querySelector(".fr-status.versteckt")), "„Wartet im Raum“ und „Nicht sichtbar“ kommen an");
    await page.waitForTimeout(300); await bild(page, "4-freunde"); await passt(page, "Freunde");
    // Profil eines Freundes: Bild, Banner, Medaillen, Top-Affen und die angehakten Werte; ohne Freigabe nur das Nötigste
    await tippe('[data-fokus^="info-"]'); await page.waitForSelector(".pr-freund"); await page.waitForTimeout(350); await bild(page, "5-profil");
    const profilText = await text(page, ".pr-freund");
    ok(/Kiwi/.test(profilText) && /1\.234/.test(profilText) && /Partien gespielt/.test(profilText) && (await page.locator(".pr-freund .pr-medaillen li").count()) > 0, "das Profil des Freundes zeigt Name, Medaillen und geteilte Werte");
    ok(!/Partien verloren/.test(profilText), "nicht angehakte Werte bleiben privat");
    await page.keyboard.press("Escape"); ok((await page.locator(".pr-freund").count()) === 0 && (await page.locator(".freunde-screen").count()) === 1, "Escape führt zurück zur Freundesliste");
    await tippe('.fr-wen >> nth=1'); await page.waitForSelector(".pr-freund"); await page.waitForTimeout(250); await bild(page, "5b-privat");
    ok(/Papaya-Paul/.test(await text(page, ".pr-freund")) && (await page.locator(".pr-freund.privat").count()) === 1 && (await page.locator(".pr-freund .pr-medaillen li").count()) === 0, "wer nicht teilt, zeigt nur Name, Level und Siege"); await page.keyboard.press("Escape");

    // Koop-Seite: Freund im Raum, Beitreten, wieder hinaus
    await tippe(".ecktaste.oben-links"); await page.waitForSelector(".coop-screen .fr-kurz"); await page.waitForTimeout(400); await bild(page, "6-koop"); await passt(page, "Koop-Seite");
    await tippe(".co-schnell"); await page.waitForSelector(".schnell-screen"); await page.waitForTimeout(300); await bild(page, "7-schnell"); ok((await page.locator(".ss-sorte").count()) === 3 && /Jede Karte.*Jede Schwierigkeit.*Jeder Modus/.test(await text(page, ".ss-tafel")), "Schnelles Spiel zeigt drei Sorten"); await passt(page, "Schnelles Spiel");
    await tippe('[data-wahl="lang"]'); await page.waitForTimeout(200); ok(/Mittel \/ Fortgeschritten.*Schwer.*Schimpansen/.test(await text(page, ".ss-tafel")), "Langes Spiel nennt seine Karten und Spielarten"); await passt(page, "Langes Spiel"); await tippe('[data-wahl="egal"]'); await page.keyboard.press("Escape"); await page.waitForSelector(".coop-screen");
    await tippe(".co-beitreten"); await page.fill(".co-code", "ZZZZZZ"); await bild(page, "8-beitreten"); await tippe(".co-los");
    ok(await page.waitForSelector(".co-fenster .fr-sag.fehler:not([hidden])").then(() => true, () => false), "ein falscher Raumcode öffnet das Fenster wieder und sagt, was los ist"); await page.keyboard.press("Escape");
    await tippe(".fr-kurz .gruen"); await page.waitForSelector(".lobby-screen .lb-ready"); ok((await page.locator(".lb-p:not(.empty)").count()) === 2, "„Beitreten“ führt in den Raum des Freundes");
    await tippe(".ecktaste.oben-links"); await tippe(".fenster .danger"); await page.waitForSelector(".main-menu");

    // Eigener Raum: einladen, der Gast sieht die Leiste oben und kommt
    await gaeste[1].click('[data-fokus="sichtbar"]');
    await tippe(".mm-coop"); await tippe(".co-erstellen"); await page.waitForSelector(".lb-ready"); await page.waitForTimeout(300); await bild(page, "9-lobby"); await passt(page, "Lobby");
    ok((await page.locator(".lb-ready").getAttribute("aria-disabled")) === "true" && (await page.locator(".lb-p.empty .lb-dazu").count()) === 3, "allein ist „Bereit!“ zu, drei Plätze sind offen");
    await tippe(".lb-platz"); ok(await bis(page, () => document.querySelectorAll(".lb-p.geschlossen").length === 1 && document.querySelectorAll(".lb-platz").length === 2), "„Slot schließen“ schließt den letzten Platz"); await tippe(".geschlossen .lb-platz"); ok(await bis(page, () => !document.querySelector(".lb-p.geschlossen")), "„Slot öffnen“ macht ihn wieder auf");
    await tippe('[data-f="stufe"]'); await page.waitForSelector(".aw-liste"); await tippe(".aw-zeile >> nth=2"); ok(await bis(page, () => /Schwer/.test(document.querySelector('[data-f="stufe"]').textContent)), "die Liste stellt die Schwierigkeit um");
    await tippe('[data-f="band"]'); await page.waitForSelector(".aw-liste"); await tippe(".aw-zeile >> nth=1"); ok(await bis(page, () => /Bloonarius/.test(document.querySelector('[data-f="stufe"]').textContent)), "das Band wechselt zum Boss-Kampf"); await page.waitForTimeout(200); await passt(page, "Lobby mit Boss");
    await tippe('[data-f="band"]'); await page.waitForSelector(".aw-liste"); await page.keyboard.press("ArrowUp"); await page.keyboard.press("Enter"); ok(await bis(page, () => /Leicht/.test(document.querySelector('[data-f="stufe"]').textContent)), "und mit der Tastatur zurück zu Standard");
    await tippe(".lb-bild"); await page.waitForSelector(".map-select.nur-karte .kk"); ok((await page.locator(".kw-koop, .kw-buch, .kw-held").count()) === 0, "die Kartenwahl zeigt nur Karten"); await tippe(".map-select .kk >> nth=1"); await page.waitForSelector(".lobby-screen"); ok(await bis(page, () => /Riesenstumpf/.test(document.querySelector(".lb-ort")?.textContent)), "die gewählte Karte steht in der Lobby");
    await tippe(".kw-held"); await page.waitForSelector(".helden-screen"); await page.keyboard.press("Escape"); await page.waitForSelector(".lobby-screen"); await page.waitForTimeout(200);
    await tippe(".lb-dazu"); await page.waitForSelector('.fenster [aria-label="Einladen: Papaya-Paul"]'); await bild(page, "10-einladen"); await tippe('.fenster [aria-label="Einladen: Papaya-Paul"]');
    await page.waitForSelector(".lb-meldung .toast", { timeout: 5000 });
    ok(await page.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), m = r(".lb-meldung .toast"), k = r(".lb-code"); return m.left >= 0 && m.right <= innerWidth && m.bottom <= innerHeight && m.top >= k.bottom; }), "Meldung „Einladung ist raus“ steht ganz im Bild und verdeckt den Raumcode nicht");
    ok(await gaeste[1].waitForSelector(".fr-hinweis .gruen").then(() => true, () => false), "die Einladung erscheint oben beim Freund"); await bild(gaeste[1], "11-einladung-gast");
    await gaeste[1].click(".fr-hinweis .gruen"); await gaeste[1].waitForSelector(".lobby-screen .lb-ready");
    await page.keyboard.press("Escape"); ok((await page.locator(".lb-p:not(.empty)").count()) === 2, "und „Beitreten“ bringt ihn in den Raum");
    await tippe('[data-f="pfeil1"]'); ok(await bis(gaeste[1], () => /Quer geteilt/.test(document.querySelector(".lb-teilung").textContent) && document.querySelectorAll(".lb-linien circle").length === 2), "die geteilte Karte erscheint bei beiden mit zwei Marken");
    ok((await gaeste[1].locator('.lb-pfeil, [data-f="pfeil1"], button.aw-feld, .lb-offen, .lb-platz').count()) === 0, "der Gast kann nichts verstellen");
    await tippe(".lb-ready"); ok(await bis(gaeste[1], () => /Alle warten auf dich/.test(document.querySelector(".lb-lage").textContent)), "der Letzte erfährt, dass alle auf ihn warten"); await tippe(".lb-ready");
    await tippe(".lb-offen"); ok(await bis(gaeste[1], () => document.querySelector(".lobby-screen.oeffentlich")), "„Öffentlich“ öffnet den Raum"); await tippe(".lb-privat"); ok(await bis(gaeste[1], () => !document.querySelector(".lobby-screen.oeffentlich")), "„Privat“ schließt ihn wieder");
    await tippe(".lb-info >> nth=1"); await page.waitForSelector(".lb-karteikarte"); ok(/Papaya-Paul/.test(await text(page, ".lb-karteikarte .bl-text")) && (await page.locator(".lb-karteikarte .danger").count()) === 1, "„i“ zeigt den Mitspieler, der Host kann ihn entfernen"); await page.keyboard.press("Escape"); await page.waitForTimeout(150);
    await gaeste[1].keyboard.press("Escape"); await gaeste[1].click(".fenster .danger"); await tippe(".ecktaste.oben-links"); await tippe(".fenster .danger");

    // Tagesaufgabe: beide suchen, landen im selben Raum, der Zähler läuft, die Partie startet mit den Regeln des Tages
    const vorher = anstehen; let fertig; anstehen = new Promise((ja) => (fertig = ja)); await vorher; frei = fertig;
    await page.waitForSelector(".main-menu"); await tippe(".mm-coop"); await tippe(".co-tag-suchen"); await page.waitForSelector(".lobby-screen.oeffentlich .lb-ready");
    ok((await page.locator(".lb-ready").getAttribute("aria-disabled")) === "true" && /Tagesaufgabe/i.test(await text(page, ".lb-band")), "allein startet die Tagesaufgabe nicht");
    await gaeste[1].click(".mm-coop"); await gaeste[1].click(".co-tag-suchen");
    ok(await bis(page, () => /in \d+ Sekunden/.test(document.querySelector(".lb-lage")?.textContent)), "zu zweit läuft der Zähler"); await page.waitForTimeout(200); await bild(page, "12-tagesaufgabe"); await passt(page, "Offener Raum");
    await gaeste[1].click(".lb-ready"); await tippe(".lb-ready"); ok(await bis(page, () => /Alle bereit/.test(document.querySelector(".lb-lage")?.textContent)), "sind alle bereit, zählt es kurz herunter");
    ok(await page.waitForSelector(".game.coop").then(() => true, () => false), "die Partie startet"); frei();
    await page.waitForSelector(".rules-art"); await page.waitForTimeout(400); await bild(page, "13-regeln"); ok(/Tagesaufgabe/.test(await text(page, ".rules-art")), "das Regelfenster nennt die Tagesaufgabe");
  } finally { frei(); for (const c of offen) await c.close().catch(() => {}); }
}
