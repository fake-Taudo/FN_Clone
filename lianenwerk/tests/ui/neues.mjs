// Browser-Abnahme für Tagesgeschenk, Helden und Turm-XP: alles über die Oberfläche, mit einem Profil, das noch lernen muss.
import { cellToClient, kerneRuhig as kerne } from "../../tools/ui/lib.mjs";
import { dbg, druck, M01_SPOTS, neueSeite, partie, setze, testprofil, waehle } from "./gemeinsam.mjs";

export async function neues(browser, base, vp, log, pruefe) {
  const start = testprofil({ schemaVersion: 2, level: 11, xp: 1690, turmXp: { T01: 260 }, turmStufen: { T01: [1, 0, 0] } });
  const { ctx, page, v } = await neueSeite(browser, vp, "neues", log, start, 1);
  const ok = (b, t) => pruefe(b, `${vp}: ${t}`), warte = (ms) => page.waitForTimeout(ms);
  const profil = () => page.evaluate(() => JSON.parse(localStorage.getItem("lianenwerk.profil")));
  const text = (sel) => page.locator(sel).first().textContent().then((t) => t.replace(/\s+/g, " ").trim()).catch(() => "");
  const menue = async () => { await page.goto(base); await page.waitForSelector(".main-menu"); await warte(700); };

  // Tagesgeschenk: Abzeichen, Abholen, Level-Up, nur einmal am Tag
  await menue();
  ok(await page.locator(".mm-truhe .badge").isVisible(), "Truhe trägt ein Abzeichen, solange ein Geschenk wartet");
  await druck(page, v, ".mm-truhe"); await page.waitForSelector(".tg-karte");
  ok((await page.locator(".tg-tag").count()) === 5 && (await page.locator(".tg-tag.heute").count()) === 1, "fünf Tage, einer davon heute");
  await druck(page, v, ".tg-karte .big-btn");
  ok(await page.waitForSelector(".lu-buehne", { timeout: 3000 }).then(() => true, () => false), "reicht die XP für ein Level, folgt die Level-Up-Bühne");
  for (let i = 0; i < 8 && !(await page.locator(".tg-karte").count()); i++) { await page.keyboard.press("Escape"); await warte(250); }
  let p = await profil();
  ok(p.level === 12 && p.geschenk.bananen === 75 && p.geschenk.nr === 1, `Level ${p.level}, ${p.geschenk?.bananen} Startbananen gutgeschrieben`);
  ok(/Morgen wartet Tag 2/.test(await text(".tg-karte")) && (await page.locator(".tg-tag.heute").count()) === 0, "danach ist die Truhe bis morgen leer");
  await druck(page, v, ".tg-karte .big-btn"); await warte(200);
  ok((await page.locator(".mm-truhe .badge").count()) === 0 && (await text(".mm-profile .stern b")) === "12", "Abzeichen weg, Level-Stern zeigt das neue Level");

  // Helden: gesperrte bleiben zu, ein freier lässt sich auswählen
  await druck(page, v, ".mm-helden"); await page.waitForSelector(".helden-screen"); await warte(300);
  ok((await text(".bm-schild h1")) === "Ambra" && (await page.locator(".bm-hat").count()) === 1, "Ambra ist von Anfang an dabei");
  await druck(page, v, ".bm-pfeil.links"); await warte(200);
  ok(/Level 18/.test(await text(".bm-erst")) && (await page.locator(".bm-frei").count()) === 0, "Lunis ist bis Level 18 gesperrt");
  await druck(page, v, ".bm-pfeil.links"); await warte(200); await druck(page, v, ".bm-frei"); await warte(300);
  ok((await text(".bm-schild h1")) === "Bronja" && (await profil()).held === "H02", "Bronja ausgewählt");

  // Partie: Startbananen, Held in der Leiste, höchstens einer, Stufen und Fähigkeiten
  await partie(page, base, { frei: false });
  const grund = 650, k0 = await kerne(page);
  ok(k0 > grund && (k0 - 75) % 25 === 0, `Partie beginnt mit 75 Bananen extra (${k0})`);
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
  await menue(); await druck(page, v, ".mm-resume"); await page.waitForSelector(".game"); await warte(1500);
  for (let i = 0; i < 3 && await page.locator(".modal .big-btn, .modal .m-los").count(); i++) { await page.locator(".modal .big-btn, .modal .m-los").first().click(); await warte(300); }
  await waehle(page, ort);
  ok((await text(".th-stand")) === stand, "Fortsetzen: Stufe und XP des Helden sind geblieben");
  ok((await profil()).geschenk.bananen === 0, "die Startbananen gab es nur einmal");
  await ctx.close();
}
