// Browser-Abnahme für die tägliche Belohnung, Helden und Turm-XP: alles über die Oberfläche, mit einem Profil, das noch lernen muss.
import { cellToClient, kerneRuhig as kerne } from "../../tools/ui/lib.mjs";
import { affenBis, dbg, druck, M01_SPOTS, neueSeite, partie, setze, testprofil, waehle, waehleAffen, weiterspielen } from "./gemeinsam.mjs";

export async function neues(browser, base, vp, log, pruefe) {
  const start = testprofil({ schemaVersion: 2, level: 11, xp: 1690, turmXp: { T01: 260 }, turmStufen: { T01: [1, 0, 0] }, geschenk: { nr: 2, letztes: "2026-01-01" } });
  const { ctx, page, v } = await neueSeite(browser, vp, "neues", log, start, 1);
  const ok = (b, t) => pruefe(b, `${vp}: ${t}`), warte = (ms) => page.waitForTimeout(ms);
  const profil = () => page.evaluate(() => JSON.parse(localStorage.getItem("lianenwerk.profil")));
  const text = (sel) => page.locator(sel).first().textContent().then((t) => t.replace(/\s+/g, " ").trim()).catch(() => "");
  const menue = async () => { await page.goto(base); await page.waitForSelector(".main-menu"); await warte(700); };

  // Tägliche Belohnung: öffnet sich nie von selbst; Abzeichen, Abholen, Enthüllung, Level-Up, nur einmal am Tag
  await menue();
  ok((await page.locator(".tb-fenster").count()) === 0 && await page.locator(".mm-truhe .badge").isVisible(), "die Truhe öffnet sich nicht von selbst, trägt aber ein Abzeichen");
  await druck(page, v, ".mm-truhe"); await page.waitForSelector(".tb-fenster");
  ok((await page.locator(".tb-tag").count()) === 5 && (await page.locator(".tb-tag.heute").count()) === 1 && /Tag 4.*Tag 7/i.test(await text(".tb-reihe")), "heute und die vier nächsten Tage");
  await druck(page, v, ".tb-holen");
  ok(/XP/.test(await page.waitForSelector(".et-seite", { timeout: 3000 }).then((e) => e.getAttribute("aria-label"), () => "")), "Tag 3 enthüllt XP");
  await warte(450); await druck(page, v, ".et-seite .lu-weiter");
  ok(await page.waitForSelector(".lu-buehne", { timeout: 3000 }).then(() => true, () => false), "reicht die XP für ein Level, folgt die Level-Up-Bühne");
  for (let i = 0; i < 8 && !(await page.locator(".wa-karten").count()); i++) { await page.keyboard.press("Escape"); await warte(250); }
  ok(/letzte Affe dieser Gruppe/.test(await text(".wa-kopf")) && (await waehleAffen(page, v)).join() === "T13", "danach sucht man sich den neuen Affen aus: den letzten der Militär-Gruppe");
  await page.waitForSelector(".tb-morgen");
  let p = await profil();
  ok(p.level === 12 && p.geschenk.nr === 3, `Level ${p.level}, Tag ${p.geschenk?.nr} geholt`);
  ok(/Tag 4/.test(await text(".tb-morgen")) && (await page.locator(".tb-holen").count()) === 0, "danach ist die Truhe bis morgen leer");
  await druck(page, v, ".tb-zu"); await warte(200);
  ok((await page.locator(".mm-truhe .badge").count()) === 0 && /12/.test(await text(".lv-leiste, .level-leiste, .hm-level")), "Abzeichen weg, der Level-Stern zeigt das neue Level");

  // Helden: gesperrte bleiben zu, ein freier lässt sich auswählen
  await druck(page, v, ".mm-helden"); await page.waitForSelector(".helden-screen"); await warte(300);
  ok((await text(".hd-banner h1")) === "Ambra" && (await page.locator(".hd-gewaehlt").count()) === 1, "Ambra ist von Anfang an dabei");
  await druck(page, v, ".hd-bildnis.H03"); await warte(200);
  ok(/1\.000/.test(await text(".hd-kauf")) && (await page.locator(".bm-frei:not(.hd-kauf)").count()) === 0 && (await page.locator(".hd-fehlt").count()) === 1, "Lunis kostet 1.000 Affengeld und lässt sich ohne nicht wählen");
  await druck(page, v, ".hd-bildnis.H02"); await warte(200); await druck(page, v, ".hd-auf"); await warte(400);
  ok((await page.locator(".hd-blatt .bm-knoten").count()) === 10 && (await page.locator(".hd-blatt .hd-kann").count()) === 2, "Blatt mit zehn Stufen und zwei Fähigkeiten");
  await druck(page, v, ".hd-zuklappen"); await warte(200); await druck(page, v, ".bm-frei"); await warte(300);
  ok((await text(".hd-banner h1")) === "Bronja" && (await profil()).held === "H02", "Bronja ausgewählt");

  // Partie: Startbananen, Held in der Leiste, höchstens einer, Stufen und Fähigkeiten
  await partie(page, base, { frei: false });
  const grund = 650, k0 = await kerne(page);
  ok(k0 === grund, `die Partie beginnt mit den üblichen ${k0} Bananen, ohne Bonus aus der Truhe`);
  ok((await page.locator(".bb-item").first().getAttribute("data-turm")) === "H02", "der gewählte Held steht vorn in der Leiste");
  await dbg(page, "1000", 8);
  const ort = await setze(page, "g", M01_SPOTS); await waehle(page, ort);
  ok((await page.locator(".tp-held").count()) === 1 && (await page.locator(".tp-path").count()) === 0 && (await page.locator(".tp-abil.locked").count()) === 2, "Helden-Panel: Stufe statt Pfade, beide Fähigkeiten noch zu");
  let k = await kerne(page);
  await druck(page, v, ".th-kauf"); await warte(250); await page.keyboard.press("z"); await warte(400);
  ok((await kerne(page)) < k && (await text(".th-stand .stern b")) === "3" && (await page.locator(".tp-abil.locked").count()) === 1, "zwei Stufen gekauft, die erste Fähigkeit ist frei");
  await page.keyboard.press("Escape"); await warte(200);
  ok((await page.locator(".abil.held").count()) === 1, "Fähigkeit steht in der Leiste unten");
  k = await kerne(page);
  await druck(page, v, '.bb-item[data-turm="H02"]'); await warte(350);
  ok((await page.locator(".tpanel .tp-held").count()) === 1 && (await kerne(page)) === k, "Tippen auf die Heldenkachel wählt den Helden auf dem Feld aus");
  await page.keyboard.press("Escape"); await warte(200);

  // Turm-XP: Stufe 1 frei, Stufe 2 erst nach dem Freischalten kaufbar
  const turm = await setze(page, "q", M01_SPOTS.slice(1)); await waehle(page, turm);
  await page.keyboard.press("z"); await warte(350); k = await kerne(page);
  ok((await page.locator('.tp-path[data-p="A"] .tp-up.lernen.reif').count()) === 1, "Stufe 2 von Pfad A wartet auf Turm-XP");
  await druck(page, v, '.tp-path[data-p="A"] .tp-up'); await warte(400);
  p = await profil();
  ok(p.turmStufen.T01[0] === 2 && p.turmXp.T01 < 260 && (await kerne(page)) === k, `mit Turm-XP freigeschaltet, ohne Bananen (Rest ${p.turmXp.T01} XP)`);
  await druck(page, v, '.tp-path[data-p="A"] .tp-up'); await warte(400);
  ok((await kerne(page)) < k, "danach kostet die Stufe wie gewohnt Bananen");
  await page.keyboard.press("Escape"); await warte(200);

  // Eine echte Runde: Held und Turm lernen dazu; Fortsetzen behält alles
  const xpVor = (await profil()).turmXp.T01;
  await druck(page, v, ".go-btn");
  for (let i = 0; i < 2; i++) { await warte(250); await druck(page, v, ".go-btn").catch(() => {}); }
  await warte(1500); if (await page.locator(".abil.held.ready").count()) await druck(page, v, ".abil.held"); await warte(500);
  ok((await page.locator(".abil.held.ready").count()) === 0, "Bebenschlag eingesetzt, er lädt jetzt");
  for (let t = 0; t < 45000 && !((await profil()).turmXp.T01 > xpVor); t += 500) await warte(500);
  ok((await profil()).turmXp.T01 > xpVor, "nach der Runde hat der Spähaffe XP gesammelt");
  await warte(900); await waehle(page, ort);
  const stand = await text(".th-stand");
  ok(!/ 0 von/.test(" " + stand.replace(/^\d+\s*Stufe \d+\s*/, "")), `der Held hat dazugelernt (${stand})`);
  await menue(); await weiterspielen(page, v); await page.waitForSelector(".game"); await warte(1500);
  for (let i = 0; i < 3 && await page.locator(".modal .big-btn, .modal .m-los").count(); i++) { await page.locator(".modal .big-btn, .modal .m-los").first().click(); await warte(300); }
  await waehle(page, ort);
  ok((await text(".th-stand")) === stand, "Fortsetzen: Stufe und XP des Helden sind geblieben");
  await ctx.close();
}

/** Leistungsanzeige: Schalter unter „Grafik“ wirkt mitten in der Partie, verdeckt nichts und bleibt gespeichert; ?perf=1 lässt sich damit auch ausschalten. */
export async function anzeige(browser, base, vp, log, pruefe, bilder = null) {
  const { ctx, page, v } = await neueSeite(browser, vp, "anzeige", log, testprofil(), bilder ? 2 : 1);
  const ok = (b, t) => pruefe(b, `${vp}: ${t}`), warte = (ms) => page.waitForTimeout(ms);
  const da = () => page.locator(".perf-overlay").count(), schalter = page.locator('[role="switch"][aria-labelledby="st-grafik-leistungsanzeige"]');
  const auf = async () => {
    await page.keyboard.press("p"); await page.waitForSelector(".pause-card"); await warte(300);
    await page.locator('.pause-card button:has-text("Einstellungen")').click(); await page.waitForSelector('.st-tab'); await warte(300);
    await page.locator('.st-tab:has-text("Grafik")').click(); await schalter.scrollIntoViewIfNeeded(); await warte(200);
  };
  const zu = async () => { for (let i = 0; i < 5 && await page.locator(".pause-card, .settings-card").count(); i++) { await page.keyboard.press("Escape"); await warte(350); } };
  await partie(page, base);
  ok((await da()) === 0, "Leistungsanzeige ist anfangs aus");
  await auf(); ok((await schalter.getAttribute("aria-checked")) === "false", "Schalter steht unter Grafik auf aus");
  await (v.touch ? schalter.tap() : schalter.click()); await warte(200);
  ok((await schalter.getAttribute("aria-checked")) === "true" && (await da()) === 1, "Einschalten wirkt sofort, auch in der laufenden Partie");
  if (bilder) await page.screenshot({ path: `${bilder}/anzeige-${vp}-1.png` });
  await zu(); await warte(900);
  const t = await page.textContent(".perf-overlay");
  ok(/FPS \d+/.test(t) && /Frame Ø [\d,]+ ms/.test(t) && /Ballons \d+/.test(t), `zeigt Bildrate, Rechenzeit und Ballons (${t.split("\n")[0]})`);
  const stoert = () => page.evaluate(() => {
    const r = (e) => e.getBoundingClientRect(), a = r(document.querySelector(".perf-overlay")), aus = [];
    if (a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight) aus.push("ragt hinaus");
    for (const sel of [".pill-lives", ".pill-kerne", ".rundenband", ".hud-mitte button", ".buildbar", ".go-btn", ".abil", ".tpanel:not([hidden])", ".ranka-say:not([hidden]) .rs-bubble"]) for (const e of document.querySelectorAll(sel)) {
      const b = r(e); if (b.width && b.height && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) aus.push(sel);
    }
    return aus;
  });
  ok(!(await page.locator(".settings-card, .pause-card").count()), "Fenster wieder zu, die Partie läuft weiter");
  ok(!(await stoert()).length, `verdeckt weder Anzeigen noch Tasten (${(await stoert()).join(", ") || "frei"})`);
  if (bilder) await page.screenshot({ path: `${bilder}/anzeige-${vp}-2.png` });
  if (vp.startsWith("handy")) { // Auf dem Handy rückt die Ecke neben das Turm-Panel; am iPad liegt ein linkes Panel darüber
    await waehle(page, await setze(page, "q", M01_SPOTS)); await warte(600);
    ok(!(await stoert()).length, `auch neben dem offenen Turm-Panel frei (${(await stoert()).join(", ") || "frei"})`);
    if (bilder) await page.screenshot({ path: `${bilder}/anzeige-${vp}-3.png` });
  }
  await partie(page, base); await warte(300);
  ok((await da()) === 1, "bleibt in der nächsten Partie an");
  await auf(); await (v.touch ? schalter.tap() : schalter.click()); await warte(200); await zu();
  ok((await da()) === 0, "Ausschalten wirkt sofort");
  await partie(page, base, { karte: "M01", modus: "leicht", extra: "&perf=1" }); await warte(300);
  const vorher = await da(); await auf(); const an = await schalter.getAttribute("aria-checked");
  await (v.touch ? schalter.tap() : schalter.click()); await warte(200); await zu();
  ok(vorher === 1 && an === "true" && (await da()) === 0, "mit ?perf=1 steht der Schalter auf an und schaltet auch dann aus");
  await ctx.close();
}

/** Namens-Vorspann: erst der Name, dann das Claude-Logo mit Text, danach der Flieger. Er läuft bei jedem Öffnen ganz durch. */
export async function namen(browser, base, vp, log, pruefe) {
  const { ctx, page } = await neueSeite(browser, vp, "namen", log, null, 1), ok = (b, t) => pruefe(b, `${vp}: ${t}`);
  await page.addInitScript(() => { window.lwNamenZeigen = window.lwStartbild = true; });
  /** Schaut in jedem Bild nach, was zu sehen ist; `stoeren` tippt und drückt dabei Tasten. */
  const schau = (stoeren) => page.evaluate(async (stoeren) => {
    const n = document.getElementById("namen"), wer = n.querySelector(".nv-wer"), cl = n.querySelector(".nv-claude"), an = (e) => +getComputedStyle(e).opacity > 0.02, r = { name: [], logo: [], beide: 0, raus: 0, start: 0, kleinster: 9, groesster: 0, glanz: false, flieger: 0, texte: [n.querySelector(".nv-name").textContent, n.querySelector(".nv-mit").textContent] };
    while (!n.classList.contains("an")) await new Promise(requestAnimationFrame);
    const t0 = performance.now();
    for (let i = 0; !n.classList.contains("out"); i++) {
      const t = performance.now() - t0, a = an(wer), b = an(cl);
      if (a) r.name.push(t); if (b) r.logo.push(t); if (a && b) r.beide++;
      if (b) { const m = getComputedStyle(cl).transform, k = m === "none" ? 1 : +m.split("(")[1].split(",")[0]; r.kleinster = Math.min(r.kleinster, k); r.groesster = Math.max(r.groesster, k); }
      if (n.getAnimations({ subtree: true }).some((x) => x.animationName === "nv-glanz" && x.effect.getComputedTiming().progress > 0)) r.glanz = true;
      for (const e of n.querySelectorAll("p, .nv-stern")) if (an(e.parentElement)) { const q = e.getBoundingClientRect(); if (q.left < 0 || q.top < 0 || q.right > innerWidth || q.bottom > innerHeight) r.raus++; }
      // Bei langsamer Verbindung kommt der Flieger-Teil der Seite erst nach dem Start der Namen an
      const boot = document.getElementById("boot"); if (boot ? +getComputedStyle(boot).opacity > 0 : document.readyState !== "loading") r.flieger++;
      if (stoeren) { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); e?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); e?.click?.(); window.dispatchEvent(new KeyboardEvent("keydown", { key: ["Enter", " ", "Escape"][i % 3], bubbles: true, cancelable: true })); }
      await new Promise(requestAnimationFrame);
    }
    return { ...r, dauer: performance.now() - t0, name: [r.name[0], r.name.at(-1)], logo: [r.logo[0], r.logo.at(-1)] };
  }, stoeren);
  await page.goto(base, { waitUntil: "commit" }); await page.waitForSelector("#namen .nv-mit", { state: "attached" });
  const a = await schau(true);
  ok(a.texte.join("|") === "Claude Master 123|Claude Opus 5.5 ; 5.6", `Namen: „${a.texte.join(" ")}“`);
  ok(a.name[0] < a.logo[0] && a.beide === 0 && a.name[1] - a.name[0] > 1800 && a.logo[1] - a.logo[0] > 2100, `Namen: erst der Name (${Math.round(a.name[1] - a.name[0])} ms), dann das Logo (${Math.round(a.logo[1] - a.logo[0])} ms), nie beides`);
  ok(a.dauer > 5400 && a.dauer < 7100, `Namen: Tippen und Tasten kürzen nichts ab (${Math.round(a.dauer)} ms)`);
  ok(a.glanz && a.groesster > 1.02 && a.kleinster < 0.6, "Namen: Das Logo springt herein, der Lichtstreifen läuft, es schrumpft weg");
  ok(a.raus === 0 && a.flieger === 0, "Namen: alles passt auf den Bildschirm, der Flieger wartet");
  const schritt = await page.waitForFunction(() => { const s = document.querySelector("#boot .vs-schritt"); return s && +getComputedStyle(s).opacity > 0.5 ? s.textContent : null; }, null, { polling: 20 }).then((x) => x.jsonValue());
  ok(/^(Lädt…|Schritt 1 von 10 …)/.test(schritt) && await page.waitForSelector(".start-screen.da", { timeout: 20000 }).then(() => true), `danach zählt der Flieger ab „${schritt.trim()}“, dann kommt das Titelbild`);
  // „Bewegungen reduzieren“ im Spiel und ein Freundschaftslink: Die Namen kommen auch, nur ohne Sprung und Lichtstreifen
  await page.evaluate(() => { const k = "lianenwerk.einstellungen", e = JSON.parse(localStorage.getItem(k) || "{}"); localStorage.setItem(k, JSON.stringify({ ...e, schemaVersion: 2, grafik: { ...e.grafik, bewegungReduzieren: true } })); });
  await page.goto(base + "?freund=ABCDEFGH23", { waitUntil: "commit" }); await page.waitForSelector("#namen .nv-mit", { state: "attached" });
  const b = await schau(false);
  ok(b.dauer > 5400 && !b.glanz && b.kleinster === 1 && b.groesster === 1 && b.logo[1] - b.logo[0] > 1500, "Namen: auch über einen Link; mit „Bewegungen reduzieren“ blenden sie nur ein und aus");
  await ctx.close();
}

/** Laden → Startbild → Hauptmenü bei jedem Öffnen; Affenmenü mit vier Gruppen, gesperrten Karten und dem Weg in den Baum und zurück. */
export async function affen(browser, base, vp, log, pruefe) {
  const { ctx, page, v } = await neueSeite(browser, vp, "affen", log, testprofil({ schemaVersion: 2, tuerme: affenBis(9), level: 9, turmXp: { T01: 340, T05: 20 }, turmStufen: { T01: [1, 0, 0] } }), 1);
  await page.addInitScript(() => { window.lwStartbild = true; });
  const ok = (b, t) => pruefe(b, `${vp}: ${t}`), warte = (ms) => page.waitForTimeout(ms);
  const text = (sel) => page.locator(sel).first().textContent().then((t) => t.replace(/\s+/g, " ").trim()).catch(() => "");

  // Laden und Startbild
  await page.goto(base, { waitUntil: "commit" }); await page.waitForSelector("#boot .vs-flieger img");
  ok(/^(Lädt…|Schritt 1 von 10 …)/.test(await text("#boot")), "Vorspann: Der Doppeldecker und „Lädt…“ stehen sofort im Himmel");
  // Zehn Schritte werden der Reihe nach gezählt
  const [gesehen, zuFrueh] = await page.evaluate(async () => {
    const n = new Set(); let boot;
    while ((boot = document.getElementById("boot"))) { const z = /Schritt (\d+) von 10/.exec(boot.textContent)?.[1]; if (z) n.add(+z); await new Promise((r) => setTimeout(r, 40)); }
    return [[...n], getComputedStyle(document.querySelector(".start-knopf")).visibility !== "hidden"];
  });
  ok(gesehen.length >= 8 && Math.max(...gesehen) === 10, `Schritte gezählt: ${gesehen.join(" ")}`);
  ok(!zuFrueh, "während des Sturzflugs ist START noch nicht zu sehen");
  await page.waitForSelector(".start-screen.da"); const voll = await page.evaluate(() => performance.now());
  // Fertig ist das Startbild erst, wenn Titel und START eingeblendet sind
  await warte(300); await page.waitForFunction(() => !document.querySelector(".start-screen").getAnimations({ subtree: true }).some((a) => a.playState === "running" && Number.isFinite(a.effect.getComputedTiming().endTime)), null, { timeout: 10000 });
  ok((await page.locator(".vs-himmel").count()) === 0 && (await page.locator(".main-menu").count()) === 0, "danach wartet der Startbildschirm, das Hauptmenü noch nicht");
  const leer = await page.evaluate(() => [...document.querySelectorAll(".start-screen img")].filter((i) => !i.complete || !i.naturalWidth).length);
  const titel = await page.evaluate(() => document.querySelector(".start-screen").stand());
  ok(leer === 0 && titel.figuren >= 19 && titel.vorn >= 16, `alle Helden und ausgebauten Affen (${titel.figuren}) und ${titel.vorn} Ballons sind gezeichnet`);
  // Antippen lässt einen vorderen Ballon platzen, und gleich steigt ein neuer auf
  const ballon = await page.evaluate(() => { const l = document.querySelector(".start-screen").kaesten().filter((k) => k.name === "ballon"), k = l.at(-3); return { x: Math.max(4, Math.min(innerWidth - 4, k.x + k.b / 2)), y: Math.max(4, Math.min(innerHeight - 4, k.y + k.h / 2)) }; });
  await page.mouse.click(ballon.x, ballon.y); const geplatzt = await page.evaluate(() => document.querySelector(".start-screen").stand().geplatzt);
  await page.waitForFunction(() => document.querySelector(".start-screen").stand().geplatzt === 0, null, { timeout: 5000 });
  ok(geplatzt === 1 && await page.locator(".start-screen").count() === 1, "ein angetippter Ballon platzt, danach kommt ein neuer");
  const frei = () => page.evaluate(() => {
    const r = (s) => document.querySelector(s).getBoundingClientRect(), k = r(".start-knopf"), u = r(".sb-unter");
    const drunter = document.querySelector(".start-screen").kaesten().filter((b) => b.x < k.right && b.x + b.b > k.left && b.y < k.bottom && b.y + b.h > k.top).map((b) => b.name);
    if (k.top < u.bottom - 1) drunter.push("Unterzeile"); if (k.bottom > innerHeight || k.height < 48) drunter.push("Rand"); return drunter.join(", ");
  });
  const unten = await frei(); ok(!unten, "START überdeckt nichts" + (unten && ": " + unten));
  // 2,5D: Bilder in verschiedenen Tiefen, und wenn der Wächter fertig gemessen hat, bewegt sich alles ohne den Hauptfaden
  const tiefen = await page.evaluate(() => new Set([...document.querySelectorAll(".sb-bild")].map((b) => Math.round(new DOMMatrix(getComputedStyle(b).transform).m43))).size);
  await page.waitForFunction(() => !document.querySelector(".start-screen").stand().misst, null, { timeout: 15000 }); await page.evaluate(() => document.querySelector(".sb-raum").classList.remove("sparsam", "steht"));
  // Die Bilder beginnen versetzt über 3 s, jeder Start kostet eine Neuberechnung: erst messen, wenn alle laufen
  await page.waitForFunction(() => document.querySelector(".start-screen").getAnimations({ subtree: true }).every((a) => a.effect.getComputedTiming().progress !== null), null, { timeout: 8000 }); await warte(300);
  const cdp = await page.context().newCDPSession(page); await cdp.send("Performance.enable"); const stile = async () => (await cdp.send("Performance.getMetrics")).metrics.find((m) => m.name === "RecalcStyleCount").value;
  // Der Winkel wird außerhalb der Messfenster gelesen, denn das Lesen löst selbst Neuberechnungen aus. Ein Dauerläufer zeigt sich in jedem der drei Fenster (10 bis 29), einmaliges Umschalten nur im ersten
  const winkel = () => page.evaluate(() => getComputedStyle(document.querySelector(".sb-pendel")).transform), w1 = await winkel(), fenster = []; await warte(200);
  for (let i = 0; i < 3; i++) { const vorher = await stile(); await warte(700); fenster.push((await stile()) - vorher); }
  const w2 = await winkel(); await cdp.detach();
  ok(tiefen >= 20 && w1 !== w2 && Math.min(...fenster) <= 1, `Titelbild in 2,5D: ${tiefen} Tiefen, die Kamera pendelt, der Hauptfaden ruht (${fenster.join(", ")} Neuberechnungen je 0,7 s)`);
  const url = page.url(); await page.evaluate(() => history.back()); await warte(300);
  ok(page.url() === url && await page.locator(".start-knopf").isVisible(), "„Zurück“ lässt den Startbildschirm stehen");
  // Der Ring dreht sich in Rucken weiter, das Gesicht steht still (schon vor dem Tipp mitschreiben, damit nichts verpasst wird)
  await page.evaluate(() => {
    const w = (s) => { const m = new DOMMatrix(getComputedStyle(document.querySelector(s)).transform); return Math.round((Math.atan2(m.b, m.a) * 180) / Math.PI); }, alle = (window.__lagen = []);
    const uhr = setInterval(() => { if (document.querySelector(".laden .lade-ritzel")) alle.push([(w(".lade-ritzel") + w(".lade-ritzel img") + 720) % 360, w(".lade-gesicht")]); else if (alle.length) clearInterval(uhr); }, 70);
  });
  await druck(page, v, ".start-knopf"); await page.waitForSelector(".main-menu"); await page.waitForFunction(() => !document.querySelector(".laden")); await warte(300);
  const lagen = await page.evaluate(() => window.__lagen);
  ok(new Set(lagen.map((l) => l[0])).size > 1 && lagen.every((l) => l[1] === 0), `das goldene Ritzel dreht sich (${lagen.map((l) => l[0] + "°").join(" ")}), das Gesicht nicht`);
  ok((await page.locator(".start-screen").count()) === 0, "START führt ins Hauptmenü");
  // „Bewegung reduzieren“ am Gerät ändert nichts: Der Flieger fliegt, das Titelbild bewegt sich
  const flug = () => page.evaluate(async () => { let f = false; while (!document.querySelector(".start-screen.da")) { f ||= !document.getElementById("boot") && !!document.querySelector(".vs-himmel"); await new Promise((r) => setTimeout(r, 60)); } return f; });
  const steht = async () => { await warte(900); const s1 = await page.screenshot(); await warte(400); return s1.equals(await page.screenshot()); };
  await page.emulateMedia({ reducedMotion: "reduce" }); await page.goto(base);
  const dreht = await page.evaluate(() => getComputedStyle(document.querySelector("#boot .vs-schraube")).animationDuration);
  ok(dreht === "0.13s" && await flug() && !(await steht()), "„Bewegung reduzieren“ am Gerät: alle Animationen laufen trotzdem");
  await page.emulateMedia({ reducedMotion: null });
  // Der Schalter im Spiel dagegen: kein Flug, das Titelbild ist gleich vollständig und steht still
  const schalter = (an) => page.evaluate((an) => { const k = "lianenwerk.einstellungen", e = JSON.parse(localStorage.getItem(k) || "{}"); localStorage.setItem(k, JSON.stringify({ ...e, schemaVersion: 2, grafik: { ...e.grafik, bewegungReduzieren: an } })); }, an);
  await schalter(true); await page.goto(base);
  const ohne = !(await flug()), still = await steht(), ruhig = await page.evaluate(() => document.querySelector(".start-screen").stand());
  ok(ohne && still && ruhig.figuren >= 19 && ruhig.vorn >= 16, `„Bewegungen reduzieren“ im Spiel: Titelbild steht still und vollständig da (${ruhig.figuren} Figuren)`);
  await schalter(false);
  // Der Vorspann läuft immer ganz durch: Tippen und Tasten ändern nichts, auch nicht im Sturzflug
  await page.goto(base); await page.waitForSelector("#boot .vs-flieger"); await warte(900);
  const gesehenFlug = await page.evaluate(async () => {
    let flug = false;
    for (let i = 0; !document.querySelector(".start-screen.da"); i++) {
      const oben = document.elementFromPoint(innerWidth / 2, innerHeight / 3); oben?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: innerWidth / 2, clientY: innerHeight / 3 })); oben?.click?.();
      window.dispatchEvent(new KeyboardEvent("keydown", { key: ["Enter", " ", "Escape"][i % 3], bubbles: true, cancelable: true }));
      flug ||= !document.getElementById("boot") && !!document.querySelector(".vs-himmel"); await new Promise((r) => setTimeout(r, 120));
    }
    return flug;
  });
  const kurz = await page.evaluate(() => performance.now()); ok(gesehenFlug && kurz > 5500 && await page.locator(".main-menu").count() === 0, `Tippen und Tasten kürzen den Vorspann nicht ab (${Math.round(voll)} → ${Math.round(kurz)} ms)`); await warte(900);
  await page.keyboard.press("Enter"); await page.waitForSelector(".main-menu"); await warte(500);
  ok(true, "Startbild kommt bei jedem Öffnen, Enter genügt");

  // Affenmenü
  await druck(page, v, ".mm-affen"); await page.waitForSelector(".affen-screen"); await warte(500);
  const an = () => text(".af-gruppe.an b"), ids = () => page.$$eval(".af-karte", (l) => l.map((e) => e.dataset.turm).join(" "));
  ok((await an()) === "Primär" && (await page.locator(".af-karte").count()) === 7, "öffnet mit der Gruppe, die etwas lernen kann: Primär, sieben Karten");
  ok((await page.locator('.af-karte[data-turm="T01"] > .badge').count()) === 1 && /XP: 340/.test(await text('.af-karte[data-turm="T01"]')), "Wurfpfeilaffe zeigt XP und das Abzeichen");
  const alle = [await ids()];
  for (let i = 0; i < 3; i++) { await druck(page, v, ".bm-pfeil.rechts"); await warte(420); alle.push(await ids()); }
  ok(new Set(alle.join(" ").split(" ")).size === 27 && (await an()) === "Unterstützung", "Pfeile führen durch alle vier Gruppen mit zusammen 27 Türmen");
  await page.keyboard.press("ArrowRight"); await warte(300); ok((await an()) === "Primär", "Pfeiltaste geht weiter, nach der letzten kommt die erste");
  await druck(page, v, ".af-gruppe >> nth=1"); await warte(450);
  ok((await an()) === "Militär", "Gruppenknopf wechselt die Gruppe");
  await druck(page, v, '.af-karte[data-turm="T08"]'); await warte(350);
  ok(/Level 10/.test(await text('.af-karte[data-turm="T08"]')) && /Level 10/.test(await text(".af-blase")) && (await page.locator(".baum-screen").count()) === 0, "gesperrte Karte: Schloss, „Level 10“ und Erklärung statt Baum");
  await druck(page, v, '.af-karte[data-turm="T19"]'); await page.waitForSelector(".baum-screen"); await warte(300);
  ok((await text(".bm-schild h1")) === "Scharfschützenaffe", "freie Karte öffnet den Upgrade-Baum dieses Affen");
  await druck(page, v, ".bm-zurueck"); await page.waitForSelector(".affen-screen"); await warte(300);
  ok((await an()) === "Militär", "Zurück führt in dieselbe Gruppe");
  await page.keyboard.press("Escape"); await page.waitForSelector(".main-menu");
  ok(true, "Esc führt ins Hauptmenü");

  // „Upgrades“ in der Partie: Die Seite liegt über dem Spiel und muss jeden Tipp annehmen (`druck` tippt nur, was wirklich oben liegt)
  await partie(page, base);
  await druck(page, v, ".bb-upgrades"); await page.waitForSelector(".baum-screen"); await warte(400);
  const tote = await page.evaluate(() => [...document.querySelectorAll(".baum-screen button")].filter((b) => { const r = b.getBoundingClientRect(); return !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }).map((b) => b.className));
  ok(tote.length === 0 && (await page.locator(".baum-screen button").count()) >= 18, `Upgrades in der Partie: jeder Knopf ist antippbar${tote.length ? ` (nicht: ${tote.join(", ")})` : ""}`);
  const wer = await text(".bm-schild h1"); await druck(page, v, ".bm-pfeil.rechts"); await druck(page, v, ".bm-knoten >> nth=8"); await warte(150);
  ok((await text(".bm-schild h1")) !== wer && (await page.locator(".bm-knoten").nth(8).getAttribute("aria-pressed")) === "true", "Upgrades in der Partie: Pfeil und Scheibe reagieren");
  await druck(page, v, ".bm-zurueck"); await warte(300);
  ok((await page.locator(".baum-screen").count()) === 0 && (await page.locator(".hud").isVisible()), "Upgrades in der Partie: „Zurück“ führt ins Spiel");
  await ctx.close();
}

/** Homescreen: alle Knöpfe, die Fenster „Spielhilfe“, „Erfolge“ und „Tägliche Belohnung“, der Posteingang, antippbare Orte und die Tiefe der Szene. */
export async function heim(browser, base, vp, log, pruefe) {
  const { ctx, page, v } = await neueSeite(browser, vp, "heim", log, testprofil({ schemaVersion: 4, level: 40, affengeld: 1234 }), 1);
  const ok = (b, t) => pruefe(b, `${vp}: ${t}`), warte = (ms) => page.waitForTimeout(ms), da = (sel) => page.waitForSelector(sel, { timeout: 15000 }).then(() => true, () => false);
  const zurueck = async () => { for (let i = 0; i < 4 && !(await page.locator(".main-menu").count()); i++) { await page.keyboard.press("Escape"); await warte(300); } await page.waitForSelector(".main-menu"); await warte(250); };
  await page.goto(base); await page.waitForSelector(".main-menu"); await warte(900);
  const kaputt = await page.evaluate(() => [...document.querySelectorAll(".main-menu img")].filter((i) => !i.closest("[hidden]") && i.src && (!i.complete || !i.naturalWidth)).length);
  ok((await page.locator(".heim .hs-ebene").count()) >= 28 && kaputt === 0, "das Dorf steht in seinen Ebenen, alle Bilder sind da");
  const wege = [[".mm-affen", ".affen-screen"], [".mm-helden", ".helden-screen"], [".mm-bosse", ".map-select .kw-boss"], [".mm-coop", ".coop-screen"], [".mm-kraefte", ".kl-kachel"], [".mm-wissen", ".ws-podest"], [".mm-freunde", ".freunde-screen"], [".hm-bild", ".profil-screen"], [".mm-profile", ".profil-screen"], [".mm-pokal", ".ws-erfolge li"], [".hm-brief", ".post-screen"], [".mm-truhe", ".tb-fenster"]], falsch = [];
  for (const [taste, ziel] of wege) {
    await druck(page, v, taste); const t0 = Date.now(); if (!(await da(ziel))) falsch.push(`${taste} → ${ziel}`); else if (process.env.ZEITEN && Date.now() - t0 > 1500) console.log(vp, taste, Date.now() - t0, "ms");
    if (await page.locator(".main-menu .modal, .main-menu .tb-seite").count()) { await page.keyboard.press("Escape"); await warte(200); } else await zurueck();
  }
  ok(!falsch.length, `alle ${wege.length} Knöpfe führen ans Ziel` + (falsch.length ? `: ${falsch.join(", ")}` : ""));
  ok((await page.locator(".mm-resume, .mm-laden, button.mm-geld, .mm-plus, .hm-tafel").count()) === 0, "Weiterspielen, Laden und der Plus-Knopf sind weg");
  await druck(page, v, ".mm-hilfe"); await druck(page, v, ".hm-z-info"); ok(await da(".info-screen"), "Spielhilfe führt zu „Info“"); await zurueck();
  await druck(page, v, ".mm-bosse"); await page.waitForSelector(".map-select"); await warte(500); await druck(page, v, ".ms-card:not(.locked) >> nth=0"); ok(await da(".md-bosse"), "„Bosse“ führt nach der Karte gleich zu den Boss-Kämpfen"); await zurueck();
  // Tiefe: Vorn bewegt sich mehr als hinten
  const lage = () => page.evaluate(() => { const x = (n) => new DOMMatrix(getComputedStyle(document.querySelectorAll(".heim .hs-ebene")[n]).transform).e; const l = document.querySelectorAll(".heim .hs-ebene").length; return [x(1), x(l - 1)]; });
  if (!v.touch) { await page.mouse.move(10, 300); } else await page.evaluate(() => { const h = document.querySelector(".heim .hs-buehne"), f = (t, x) => h.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 5, pointerType: "touch", clientX: x, clientY: 300 })); f("pointerdown", 400); f("pointermove", 200); });
  await warte(900); const [hinten, vorn] = await lage(); ok(Math.abs(vorn) > Math.abs(hinten) * 4 && Math.abs(vorn) > 8, `Ziehen schwenkt das Dorf: vorn ${vorn.toFixed(0)} px, hinten ${hinten.toFixed(1)} px`);
  await ctx.close();
}
