// Browser-Abnahme für Affenwissen und Kräfte: freischalten, abschalten, zurücksetzen, im Laden kaufen und in der Partie einsetzen.
import { cellToClient, kerneRuhig as kerne } from "../../tools/ui/lib.mjs";
import { druck, M01_SPOTS, neueSeite, partie, setze, testprofil, waehle } from "./gemeinsam.mjs";

const WEG = [18.3, 2.2];

export async function wissen(browser, base, vp, log, pruefe) {
  const start = testprofil({ schemaVersion: 4, level: 42, affengeld: 5000, wissen: { an: true, aus: [], bezahlt: [], frei: ["P01"] }, kraefte: { naegel: 2, boost: 1, geld: 1 } });
  const { ctx, page, v } = await neueSeite(browser, vp, "wissen", log, start, 1);
  const ok = (b, t) => pruefe(b, `${vp}: ${t}`), warte = (ms) => page.waitForTimeout(ms);
  const profil = () => page.evaluate(() => JSON.parse(localStorage.getItem("lianenwerk.profil")));
  const text = (sel) => page.locator(sel).first().textContent().then((t) => t.replace(/\s+/g, " ").trim()).catch(() => "");
  const menue = async () => { await page.goto(base); await page.waitForSelector(".main-menu"); await warte(600); };
  const knoten = async (name) => { const k = page.locator(`.ws-knoten[aria-label^="${name}"]`).first(); await k.scrollIntoViewIfNeeded(); await k.click(); await warte(200); };

  // Hauptmenü und Übersicht
  await menue();
  ok(!/Werkbuch/i.test(await page.locator(".main-menu").textContent()) && (await text(".mm-wissen .mm-wort")) === "Wissen", "im Hauptmenü steht „Wissen“, das Werkbuch gibt es nicht mehr");
  ok(await page.locator(".mm-wissen .badge").isVisible(), "ein Abzeichen zeigt freie Wissenspunkte");
  await druck(page, v, ".mm-wissen"); await page.waitForSelector(".ws-podest"); await warte(300);
  const punkte = Number(await text(".ws-pille.punkte b"));
  ok((await page.locator(".ws-podest").count()) === 6 && punkte === 10, `sechs Zweige; Level 42 gibt elf Punkte, einer ist vergeben (${punkte} frei)`);
  await druck(page, v, ".ws-pille.punkte"); await page.waitForSelector(".ws-woher"); await warte(300);
  ok((await page.locator(".ws-erfolge li").count()) >= 10 && /10 von 11/.test(await text(".ws-summe")), "das Punktefenster zeigt Level und Erfolge");
  ok(await page.evaluate(() => { const r = document.querySelector(".ws-woher").getBoundingClientRect(); return r.top >= -30 && r.bottom <= innerHeight + 1; }), "und passt auf den Bildschirm");
  await page.keyboard.press("Escape"); await warte(200);

  // Zweig: kaufen, gesperrt, an und aus
  await druck(page, v, '.ws-podest[data-zweig="primaer"]'); await page.waitForSelector(".ws-knoten"); await warte(300);
  ok((await page.locator(".ws-knoten").count()) === 32, "32 Wissen im Primärzweig");
  await knoten("Fast Glue"); ok(/Fast Glue/i.test(await text(".ws-info h2")) && (await text(".ws-info p")).length > 10, "Antippen erklärt das Wissen");
  await druck(page, v, ".ws-kauf"); await warte(350);
  let p = await profil();
  ok(p.wissen.frei.includes("P06") && Number(await text(".ws-pille.punkte b")) === punkte - 1, "freigeschaltet kostet einen Punkt");
  await druck(page, v, ".ws-anaus"); await warte(200); ok((await profil()).wissen.aus.includes("P06"), "einzelnes Wissen lässt sich abschalten …");
  await druck(page, v, ".ws-anaus"); await warte(200); ok(!(await profil()).wissen.aus.includes("P06"), "… und wieder einschalten");
  await knoten("Crossbow Reach"); await druck(page, v, ".ws-kauf"); await warte(300);
  ok(/Extra Dart Pops/.test(await text(".ws-grund")) && !(await profil()).wissen.frei.includes("P09"), "gesperrtes Wissen nennt das Wissen, das davor kommt");
  await page.keyboard.press("Escape"); await warte(200); await druck(page, v, ".ws-kopf .bm-pfeil.rechts"); await warte(300);
  ok(/Militär/i.test(await text(".ws-banner")), "die Pfeile blättern durch die Zweige");
  await druck(page, v, ".bm-zurueck"); await page.waitForSelector(".ws-podest"); await warte(250);

  // Alles aus, Zurücksetzen gegen Affengeld
  await druck(page, v, ".ws-schalter"); await warte(200); ok(!(await profil()).wissen.an && (await page.locator(".ws-podeste.aus").count()) === 1, "der alte Affe schaltet alles Wissen ab");
  await druck(page, v, ".ws-schalter"); await warte(200);
  await druck(page, v, ".ws-reset"); await page.waitForSelector(".modal .primary"); await page.locator(".modal .primary").click(); await warte(300);
  p = await profil();
  ok(p.wissen.frei.length === 0 && p.affengeld === 3000 && Number(await text(".ws-pille.punkte b")) === 11, "Zurücksetzen kostet 2.000 Affengeld und gibt alle Punkte zurück");
  await druck(page, v, ".bm-zurueck"); await page.waitForSelector(".main-menu"); await warte(300);

  // Laden
  await druck(page, v, ".mm-kraefte"); await page.waitForSelector(".kl-kachel"); await warte(300);
  ok((await page.locator(".kl-kachel").count()) === 13, "13 Kräfte im Laden");
  await page.locator('.kl-kachel[data-kraft="kleber"]').click(); await warte(150); await druck(page, v, ".kl-kauf"); await warte(300);
  p = await profil();
  ok(p.kraefte.kleber === 1 && p.affengeld < 3000 && (await text(".kl-hast b")) === "1", `Klebefalle gekauft (${3000 - p.affengeld} Affengeld)`);
  await page.locator(".kl-tab").first().click(); await warte(200); ok((await page.locator(".kl-kachel").count()) === 3, "„Vorgestellt“ zeigt drei Kräfte des Tages");
  await druck(page, v, ".bm-zurueck"); await page.waitForSelector(".main-menu");

  // Partie: Blitzknopf, Kraft auf den Weg, falscher Platz, Kraft in der Runde
  await partie(page, base);
  ok((await text(".kr-knopf .kr-n")) === "5", "der Blitzknopf zeigt den Vorrat");
  await druck(page, v, ".kr-knopf"); await warte(250);
  ok((await page.locator(".kr-item").count()) === 4 && !(await page.locator(".bb-item").first().isVisible()), "Antippen tauscht die Affen gegen die Kräfte");
  const tippe = async ([x, y]) => { const [a, b] = await cellToClient(page, x, y); if (v.touch) await page.touchscreen.tap(a, b); else await page.mouse.click(a, b); await warte(450); };
  await druck(page, v, '.kr-item[data-kraft="naegel"]'); await warte(250); await tippe(M01_SPOTS[1]);
  ok((await profil()).kraefte.naegel === 2, "neben dem Weg lassen sich Nägel nicht auslegen");
  if (!(await page.locator('.kr-item.an[data-kraft="naegel"]').count())) { await druck(page, v, '.kr-item[data-kraft="naegel"]'); await warte(250); }
  for (const w of [WEG, [10, 11], [16, 11], [20.5, 9], [9, 11]]) { if ((await profil()).kraefte.naegel === 1) break; await tippe(w); }
  ok((await profil()).kraefte.naegel === 1, "auf dem Weg klappt es, eine Packung ist verbraucht");
  if ((await page.locator('.kr-item.an').count())) { await page.keyboard.press("Escape"); await warte(200); }
  if (!(await page.locator(".kr-item").first().isVisible().catch(() => false))) { await druck(page, v, ".kr-knopf"); await warte(200); }
  const k0 = await kerne(page);
  await druck(page, v, '.kr-item[data-kraft="geld"]'); await warte(200); await druck(page, v, ".kr-tat"); await warte(2600);
  ok((await kerne(page)) > k0, `Geldsegen bringt Bananen (${k0} → ${await kerne(page)})`);
  await druck(page, v, '.kr-item[data-kraft="boost"]'); await warte(200);
  ok((await page.locator(".kr-tat.grau").count()) === 1 && /Runde/.test(await text(".kr-karte")), "Affen-Boost wartet auf eine laufende Runde");
  await druck(page, v, ".kr-tat"); await warte(200); await druck(page, v, ".kr-knopf"); await warte(200);
  await waehle(page, await setze(page, "q", M01_SPOTS)); await page.keyboard.press("Escape"); await warte(200);
  await druck(page, v, ".go-btn"); await warte(900); await druck(page, v, ".kr-knopf"); await warte(250);
  await druck(page, v, '.kr-item[data-kraft="boost"]'); await warte(200); await druck(page, v, ".kr-tat"); await warte(500);
  ok((await page.locator(".kr-plakette").count()) >= 1 && !(await profil()).kraefte.boost, "in der Runde wirkt er, die Plakette zählt herunter");

  // Schimpansen: weder Kräfte noch Wissen
  await partie(page, base, { modus: "schwer", extra: "&art=schimpansen" });
  ok((await page.locator(".kr-knopf:visible").count()) === 0, "bei „Schimpansen“ gibt es keinen Blitzknopf");
  await ctx.close();
}
