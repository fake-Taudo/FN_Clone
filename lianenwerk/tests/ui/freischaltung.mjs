// Browser-Abnahme der Turmfreischaltung: Auswahl mit Karten beim Aufstieg (alte Profile, Endbildschirm), Affenmenü, Bauleiste,
// gesperrte Spielarten und die Geschenkbox auf dem Homescreen.
import { affenBis, druck, neueSeite, partie, testprofil, waehleAffen } from "./gemeinsam.mjs";

export async function freischaltung(browser, base, vp, log, pruefe) {
  const alt = testprofil({ schemaVersion: 5, level: 8, tuerme: undefined, affengeld: 2600, turmStufen: { T02: [3, 2, 1] } });
  const { ctx, page, v } = await neueSeite(browser, vp, "freischaltung", log, alt, 1);
  const ok = (b, t) => pruefe(b, `${vp}: ${t}`), warte = (ms) => page.waitForTimeout(ms);
  const stand = () => page.evaluate(() => ({ tuerme: [], ...JSON.parse(localStorage.getItem("lianenwerk.profil")) }));
  const setzeStand = (o) => page.evaluate((o) => { const k = "lianenwerk.profil"; localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), ...o })); }, o);
  const text = (sel) => page.locator(sel).first().textContent().then((t) => t.replace(/\s+/g, " ").trim()).catch(() => "");
  const ids = (sel) => page.$$eval(sel + " .af-karte", (l) => l.map((e) => e.dataset.turm).join(" "));
  const menue = async () => { await page.goto(base); await page.waitForSelector(".main-menu"); await warte(700); };

  // Altes Profil: Level 8 heißt sieben Wahlen, erst wird erklärt, warum
  await page.goto(base); await page.waitForSelector(".wa-erklaerung"); await warte(400);
  ok(/7 Affen/.test(await text(".wa-erklaerung")), "altes Profil: Das Spiel erklärt, dass man sieben Affen neu aussucht");
  await druck(page, v, ".wa-erklaerung .primary"); await page.waitForSelector(".wa-karten"); await warte(700);
  ok((await ids(".wa-karten")) === "T03 T21 T02 T15 T18" && /Level 2 · Wahl 1 von 5/.test(await text(".wa-kopf")), "erste Wahl: fünf Primär-Karten, der Wurfpfeilaffe steht nicht dabei");
  const mitte = await page.$$eval(".wa-karten .af-karte", (l) => l.every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }));
  ok(mitte, "alle Karten sind ganz zu sehen und antippbar");
  await page.keyboard.press("Escape"); await warte(200);
  ok((await page.locator(".wa-karten").count()) === 1, "die Wahl ist Pflicht: Esc schließt sie nicht");

  // Infos, zurück, bestätigen, Enthüllung
  await druck(page, v, '.wa-karten [data-turm="T02"]'); await page.waitForSelector(".wa-blatt"); await warte(400);
  const blatt = await text(".wa-blatt");
  ok(/Reißnagelwerfer.*260.*Hitze.*Klingen.*Mehr Nägel.*3 freigeschalteten Upgrades/.test(blatt) && (await stand()).tuerme.length === 0, "Antippen zeigt erst, was der Affe kann; die gekauften Upgrades sind noch da");
  await druck(page, v, ".wa-zurueck"); await warte(400);
  ok((await page.locator(".wa-karten .af-karte").count()) === 5, "„Andere ansehen“ führt zu den Karten zurück");
  await druck(page, v, '.wa-karten [data-turm="T15"]'); await warte(450); await druck(page, v, ".wa-nimm"); await page.waitForSelector(".wa-neu"); await warte(450);
  ok(/Neuer Affe!.*Eisaffe/.test(await text(".wa-neu")) && (await stand()).tuerme.join() === "T15", "„Freischalten“ nimmt den Eisaffen und zeigt ihn groß");
  await druck(page, v, ".wa-weiter"); await page.waitForSelector(".wa-karten"); await warte(450);
  ok((await ids(".wa-karten")) === "T03 T21 T02 T18" && /Wahl 2 von 5/.test(await text(".wa-kopf")), "die nächste Wahl zeigt nur die vier Affen, die noch fehlen");
  await page.reload(); await page.waitForSelector(".wa-karten"); await warte(450);
  ok(/Wahl 2 von 5/.test(await text(".wa-kopf")) && (await page.locator(".wa-erklaerung").count()) === 0, "nach dem Neuladen geht es bei derselben Wahl weiter, ohne zweite Erklärung");
  await druck(page, v, ".wa-alle"); await page.waitForSelector(".wa-neu"); await warte(450);
  ok((await page.locator(".wa-figuren figure").count()) === 4 && (await stand()).tuerme.length === 5, "sind alle übrigen dran, lassen sie sich zusammen freischalten");
  await druck(page, v, ".wa-weiter"); await page.waitForSelector(".wa-karten"); await warte(450);
  ok((await page.locator(".wa-karten .af-karte").count()) === 6 && (await page.locator(".wahl-seite.gr-militaer").count()) === 1 && (await page.locator(".wa-alle").count()) === 0, "dann sechs Militär-Karten in Grün");
  const rest = await waehleAffen(page, v); await page.waitForSelector(".main-menu"); await warte(700);
  ok(rest.length === 2 && (await stand()).tuerme.length === 7 && (await page.locator(".wahl-seite").count()) === 0, "nach sieben Wahlen ist das Menü frei");

  // Affenmenü und Bauleiste nennen das Level der nächsten Wahl
  ok((await page.locator(".mm-box.zu").count()) === 1 && /Level 30/.test(await text(".mm-box")), "Homescreen: Die Geschenkbox ist bis Level 30 zu");
  await druck(page, v, ".mm-affen"); await page.waitForSelector(".af-karte"); await warte(400); await druck(page, v, ".af-gruppe >> nth=1"); await warte(450);
  ok((await page.locator(".af-karte:not(.zu)").count()) === 2 && /Level 9/.test(await text(".af-karte.zu")), "Affenmenü: gesperrte Militär-Karten nennen Level 9");
  await partie(page, base, { frei: false });
  ok((await page.locator(".bb-item:not(.held):not([data-turm^=H])").count()) === 7 && (await page.locator(".bb-locked .bb-schloss").count()) === 18, "Bauleiste: sieben Affen, dahinter jeder fehlende Affe mit Schloss (Wasseraffen fehlen auf einer Karte ohne Wasser)");
  ok(/Level 9/.test(await page.evaluate(() => document.querySelector(".bb-list").textContent)) && (await page.locator(".bb-locked:has-text('Box')").count()) === 6 && (await page.locator(".bb-list > :last-child.bb-locked").count()) === 1, "Kacheln mit Schloss nennen das Level oder die Geschenkbox und stehen hinter den freien");
  await druck(page, v, ".bb-locked >> nth=0"); await warte(300);
  ok(/Level \d+|Geschenkbox/.test(await text(".toast")) && (await page.evaluate(() => !document.querySelector(".bb-item.active"))), "Tipp auf ein Schloss erklärt den Weg und baut nichts");

  // Spielart ohne passenden Affen: Das Schloss sagt, wann man einen wählen darf
  await setzeStand({ tuerme: affenBis(6), level: 6, xp: 0 });
  await menue(); await druck(page, v, ".mm-play"); await page.waitForSelector(".ms-card"); await warte(500); await druck(page, v, ".ms-card"); await page.waitForSelector(".md-stufe"); await warte(400);
  await druck(page, v, '.md-stufe[data-stufe="mittel"]'); await page.waitForSelector(".mode-card"); await warte(500); await druck(page, v, '.mode-card[data-art="militaer"]'); await warte(300);
  ok((await page.locator('.mode-card[data-art="militaer"].locked').count()) === 1 && /Level 7.*Militär/.test(await text(".ms-note")), "„Nur Militär“ ohne Militär-Affen: gesperrt, mit Grund");

  // Endbildschirm: nach dem Level-Up kommt die Wahl, der neue Affe liegt danach bei den Belohnungen
  await setzeStand({ tuerme: [], level: 4, xp: 0 });
  await page.goto(base + "?ui-katalog=sieg"); await page.locator(".es-weiter").click(); await page.waitForSelector(".es-teil2"); await warte(600);
  for (let i = 0; i < 40 && !(await page.locator(".results .wahl-seite").count()); i++) { await page.evaluate(() => document.querySelector(".lu-weiter")?.click()); await warte(250); }
  ok(/Wähle einen Primär-Affen/.test(await text(".results .wahl-seite")), "Sieg: Nach dem Level-Up erscheint die Auswahl im Endbildschirm");
  const neu = await waehleAffen(page, v); await warte(600);
  ok(neu.length >= 1 && (await page.locator(".es-kachel.in").count()) === neu.length, `der neue Affe liegt bei den Belohnungen (${neu.join(", ")})`);

  // Geschenkbox ab Level 30
  await setzeStand({ tuerme: affenBis(30), level: 30, xp: 0, affengeld: 2600, box: { wahl: "", ballons: { T20: 120000 }, auspacken: [] } });
  await menue();
  ok((await page.locator(".mm-box .badge").count()) === 1 && /Wählen/.test(await text(".mm-box")), "ab Level 30 ist die Geschenkbox offen und bittet um eine Wahl");
  await druck(page, v, ".mm-box"); await page.waitForSelector(".box-screen .af-karte"); await warte(600);
  ok((await ids(".gb-karten")) === "T20 T11 T23 T07 T04 T09" && /120\.000 \/ 350\.000/.test(await text(".gb-fach")) && /0 \/ 300\.000/.test(await text(".gb-fach:nth-child(2)")), "sechs Karten mit Balken: 300.000 oder 350.000 Ballons, alter Stand bleibt");
  await druck(page, v, ".gb-fach:nth-child(1) .gb-wahl"); await warte(300); const erste = (await stand()).box.wahl; await druck(page, v, '.gb-karten [data-turm="T11"]'); await warte(300);
  ok(erste === "T20" && (await stand()).box.wahl === "T11" && (await page.locator(".gb-fach.an").count()) === 1 && (await stand()).box.ballons.T20 === 120000, "auswählen und wechseln: Der Stand des ersten bleibt");
  await druck(page, v, ".gb-fach:nth-child(3) .gb-kauf"); await page.waitForSelector(".hd-frage"); await warte(300);
  ok((await stand()).affengeld === 2600 && /2\.000 Affengeld.*600/.test(await text(".hd-frage")), "Kaufen fragt erst nach und sagt, was übrig bleibt");
  await druck(page, v, ".hd-frage .primary"); await page.waitForSelector(".wa-neu"); await warte(450); await druck(page, v, ".wa-weiter"); await warte(400);
  const p = await stand();
  ok(p.tuerme.includes("T23") && p.affengeld === 600 && /Gehört dir/.test(await text(".gb-fach:nth-child(3)")), "gekauft: 2.000 Affengeld weg, der Meeraffe gehört dir");
  await druck(page, v, ".gb-fach:nth-child(4) .gb-kauf"); await page.waitForSelector(".hd-frage"); await warte(300);
  ok(/1\.400/.test(await text(".hd-frage")) && (await page.locator(".hd-frage .primary").count()) === 0, "zu wenig Affengeld: Das Fenster sagt, wie viel fehlt");
  await page.keyboard.press("Escape"); await warte(250); await page.keyboard.press("Escape"); await page.waitForSelector(".main-menu"); await warte(600);
  ok((await page.locator(".mm-box-stand .balken").count()) === 1 && (await page.locator(".mm-box .badge").count()) === 0, "zurück auf dem Homescreen zeigt der Knopf den Balken des ausgewählten Affen");
  // Voll: Der Affe wird beim nächsten Besuch ausgepackt
  await setzeStand({ tuerme: [...p.tuerme, "T11"], box: { wahl: "", ballons: { T11: 300000 }, auspacken: ["T11"] } });
  await page.goto(base); await page.waitForSelector(".wa-neu"); await warte(450);
  ok(/Pfeilschussschütze/.test(await text(".wa-neu")), "ein voller Affe springt beim nächsten Besuch aus dem Geschenk");
  await druck(page, v, ".wa-weiter"); await warte(500);
  ok((await stand()).box.auspacken.length === 0 && (await page.locator(".wahl-seite").count()) === 0, "und das nur einmal");
  await ctx.close();
}
