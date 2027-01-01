// Spielarten im Browser: Held kaufen, Sandkasten, Sieg mit Affengeld und freiem Spiel, Niederlage mit „Letzte Runde“, Sonderregeln.
import { dbg, druck, neueSeite, partie, schliesse, setze, testprofil, waehle, VIEWPORTS, waehleAffen } from "./gemeinsam.mjs";

/** Seite mit einem Profil, das die Karte 1 auf Leicht gewonnen hat und 600 Affengeld besitzt, dazu kurze Helfer. */
async function werkzeug(browser, base, vp, name, log, pruefe, bilder) {
  const profil = testprofil({ schemaVersion: 3, level: 6, siegel: { M01: ["leicht"] }, affengeld: 600, helden: [], kartenFrei: [] });
  const { ctx, page, v } = await neueSeite(browser, vp, name, log, profil, bilder ? 2 : 1);
  const ok = (b, t) => pruefe(b, `${vp}: ${t}`), warte = (ms) => page.waitForTimeout(ms), tipp = (s) => druck(page, v, s);
  const stand = () => page.evaluate(() => JSON.parse(localStorage.getItem("lianenwerk.profil")));
  const text = (s) => page.locator(s).first().textContent(), runde = async () => Number(await text(".rundenband .num"));
  const bild = async (n) => { if (bilder) { await warte(500); await page.screenshot({ path: `${bilder}/${vp}-${n}.png` }); } };
  const start = async (karte, art, extra = "") => { await partie(page, base, { karte, modus: art, extra: `&art=${art}${extra}`, intro: false }); };
  return { ctx, page, ok, warte, tipp, stand, text, runde, bild, start };
}

/** Held kaufen, Sonderregel mit nur einer Gruppe, Sandkasten. @param bilder Ordner für Bilder der wichtigen Momente (fehlt = ohne). */
export async function spielarten(browser, base, vp, log, pruefe, bilder = null) {
  const { ctx, page, ok, warte, tipp, stand, text, runde, bild, start } = await werkzeug(browser, base, vp, "spielarten", log, pruefe, bilder);
  // Helden kosten Affengeld
  await page.goto(base); await page.waitForSelector(".main-menu", { timeout: 20000 }); await warte(1400); await schliesse(page);
  ok(/600/.test(await text(".hm-oben")), "Hauptmenü zeigt das Affengeld");
  await tipp(".mm-helden"); await page.waitForSelector(".helden-screen"); await warte(400);
  await page.keyboard.press("ArrowRight"); await page.waitForSelector(".hd-kauf"); await bild("1-held");
  await tipp(".hd-kauf"); await page.waitForSelector(".hd-frage"); await warte(300); await bild("2-frage");
  await tipp(".hd-frage .big-btn.primary, .hd-frage .primary"); await warte(500);
  let p = await stand();
  ok(p.affengeld === 100 && p.helden.join() === "H02" && p.held === "H02", `Held gekauft und gewählt (${p.affengeld} übrig)`);
  await page.keyboard.press("ArrowRight"); await warte(300); await tipp(".hd-kauf"); await warte(300);
  ok(!(await page.locator(".hd-frage").count()) && /900/.test(await text(".hd-fehlt")), "zu wenig Affengeld: kein Kauf, der Fehlbetrag steht da");

  // Nur Militär: andere Gruppen fehlen in der Leiste
  await start("M01", "militaer"); await bild("3-regel");
  ok(/Nur Militär/.test(await text(".rules-art")), "Startfenster nennt die Sonderregel"); await schliesse(page);
  const gruppen = await page.evaluate(() => [...document.querySelectorAll(".buildbar .bb-item")].map((e) => e.getAttribute("aria-label")).join(" "));
  ok(/Scharfschützenaffe/.test(gruppen) && !/Wurfpfeilaffe|Zaubereraffe|Bananenplantage/.test(gruppen), "nur Militär und der Held in der Leiste");

  // Sandkasten
  await start("M01", "sandkastenLeicht"); await schliesse(page);
  ok(/∞/.test(await text(".pill-lives")) && /∞/.test(await text(".pill-kerne")), "Sandkasten: Leben und Bananen endlos");
  await tipp(".sk-auf"); await warte(300); await tipp(".sk-ballon >> nth=2"); await warte(1800);
  ok((await page.locator(".go-btn.fight").count()) === 1, "ein Tipp auf den Ballon schickt ihn los"); await bild("4-sandkasten");
  await tipp(".sk-leeren"); await page.waitForSelector(".go-btn:not(.fight)", { timeout: 8000 }); await warte(300);
  ok((await runde()) === 1, "Feld leeren beendet den Kampf, die Runde bleibt");
  await tipp(".sk-runde .sk-wahl >> nth=3"); await warte(500);
  ok((await runde()) === 11, "Runde lässt sich wählen");

  await ctx.close();
}

/** Sieg mit Medaille und freiem Spiel, Niederlage mit „Letzte Runde“. */
export async function spielende(browser, base, vp, log, pruefe, bilder = null) {
  const { ctx, page, ok, warte, tipp, stand, text, runde, bild, start } = await werkzeug(browser, base, vp, "spielende", log, pruefe, bilder);
  let p;
  /** Runde starten, auf dreifaches Tempo stellen und einen Boss schicken, den niemand aufhält. */
  const schnellKampf = async (boss) => { for (let i = 0; i < 3; i++) { await page.keyboard.press("Space"); await warte(300); } await dbg(page, "Boss sofort", boss); };
  // Sieg auf „Nur Primär“: Medaille, Affengeld, freies Spiel
  await start("M01", "primaer"); await schliesse(page);
  await dbg(page, "Runde überspringen", 39); await page.keyboard.press("Space"); await warte(500); await dbg(page, "Runde überspringen");
  await page.waitForSelector(".results", { timeout: 15000 }); await warte(3000); await bild("5a-sieg-karte");
  ok(/Star der Partie|Affen gebaut/.test(await text(".es-teil1")), "Sieg, Teil 1: Statistikkarte");
  await page.locator(".es-weiter").click(); await page.waitForSelector(".es-fenster"); await warte(2600);
  for (let i = 0; i < 4 && await page.locator(".lu-weiter, .levelup button").count(); i++) { await page.locator(".lu-weiter, .levelup button").first().click(); await warte(500); }
  p = await stand();
  ok(p.siegel.M01.includes("primaer") && p.affengeld === 675, `Sieg: Medaille für die Spielart und 75 Affengeld (${p.affengeld})`); await bild("5-sieg");
  await page.locator('.rs-actions button:has-text("Freies Spiel")').click(); await page.waitForSelector(".frei-card", { timeout: 8000 }).catch(() => null); await warte(500);
  ok(/FREIES SPIEL|Freies Spiel/i.test(await text(".frei-card")), "Hinweisfenster zum freien Spiel"); await bild("5b-freies-spiel");
  await page.locator(".frei-card .btn").first().click(); await warte(900);
  ok(!(await page.locator(".results").count()) && (await runde()) === 41 && !/\//.test(await text(".rundenband")), "freies Spiel: weiter mit Runde 41, ohne letzte Runde"); await bild("6-freispiel");
  await warte(400); const frei = await page.evaluate(() => JSON.parse(localStorage.getItem("lianenwerk.spielstand:M01:primaer") ?? "null"));
  ok(frei?.frei === true && frei.runde === 41, "freies Spiel wird gespeichert");
  await schnellKampf(4);
  await page.waitForSelector(".results", { timeout: 60000 }).catch(() => null); await warte(1500);
  p = await stand();
  if (await page.locator(".results").count()) ok(p.stats.partien === 1 && p.affengeld === 675 && /Freies Spiel vorbei/.test(await text(".results")) && p.rekorde?.M01 >= 41, `Ende des freien Spiels: nichts doppelt, Rekord Runde ${p.rekorde?.M01}`);
  else ok(false, "freies Spiel endet nicht");

  // Ein Leben: Niederlage, letzte Runde wiederholen, kein Verkaufen
  await start("M02", "schimpansen"); await schliesse(page);
  const zelle = await setze(page, "q", [[4, 14], [27, 14], [16, 15], [27, 4]]);
  if (zelle) { await waehle(page, zelle); ok((await page.locator(".tp-sell").count()) === 0 && (await page.locator(".tp-ohne").count()) === 1, "Schimpansen: kein Verkaufen"); await bild("7-schimpansen"); await page.keyboard.press("Escape"); await warte(300); }
  else ok(false, "Schimpansen: Turm ließ sich nicht setzen");
  await schnellKampf(3);
  await page.waitForSelector(".results", { timeout: 60000 }); await warte(1800); await bild("8-niederlage");
  await page.locator('.rs-actions button:has-text("Letzte Runde")').click(); await page.waitForSelector(".results", { state: "detached" }); await page.waitForSelector(".stage canvas"); await warte(1500); await schliesse(page);
  ok((await runde()) === 6 && (await page.locator(".go-btn:not(.fight)").count()) === 1, "Letzte Runde wiederholen: zurück am Anfang von Runde 6");
  // Neuer Affe im Ergebnis: Seine Upgrade-Seite liegt über dem Fenster, die Level-Up-Bühne wartet so lange, „Zurück“ führt zum Ergebnis
  await page.evaluate(() => { const k = "lianenwerk.profil"; localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), level: 6, tuerme: [] })); });
  await page.goto(base + "?ui-katalog=sieg"); await page.locator(".es-weiter").click(); await page.waitForSelector(".es-teil2"); await warte(4000);
  for (let i = 0; i < 12 && !(await page.locator(".es-kachel.in").count()); i++) { await page.evaluate(() => document.querySelector(".lu-weiter")?.click()); await waehleAffen(page, VIEWPORTS[vp]); await warte(400); }
  await tipp(".es-kachel.in"); await page.waitForSelector(".results > .baum-screen"); await warte(2500);
  const tote = await page.evaluate(() => [...document.querySelectorAll(".baum-screen button")].filter((b) => { const r = b.getBoundingClientRect(); return !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }).map((b) => b.className));
  ok(tote.length === 0, `Ergebnis → neuer Affe: jeder Knopf seiner Upgrade-Seite ist antippbar${tote.length ? ` (nicht: ${tote.join(", ")})` : ""}`);
  await tipp(".baum-screen .bm-zurueck"); await warte(500);
  ok(!(await page.locator(".baum-screen").count()) && await page.locator(".es-teil2").isVisible(), "Ergebnis → neuer Affe: „Zurück“ führt zum Ergebnis");
  await ctx.close();
}
