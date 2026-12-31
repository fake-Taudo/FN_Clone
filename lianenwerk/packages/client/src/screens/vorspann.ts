// Vorspann beim Öffnen: Solange geladen wird, fliegt der Doppeldecker durch den Himmel (#boot in index.html) und zählt zehn
// echte Schritte; danach stürzt er über Hügel und Ballons davon, und der Startbildschirm springt auf. Antippen kürzt alles ab.
import type { Content } from "@sim/content";
import { TEXTS, fill } from "@sim/texts";
import { PENGSTERN, buschreihe, huegelkette, schraubeHinten, sturzHinten, sturzNah, sturzOben } from "../kunst/flieger";
import { bildAdresse } from "../kunst/stil";
import { titelBallon } from "../render/titelBallon";
import { h } from "../ui/dom";

const T = TEXTS.ui.start, ZEILEN = Object.values(T.schritte);
/** So lange dauern alle Schritte zusammen mindestens (ms), damit man die Zeilen lesen kann. */
const DAUER_MIN = 3400;
const warte = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Führt die Schritte nacheinander aus und zählt sie im Himmel mit. Bricht ab, sobald `weg()` stimmt. Ergebnis: Hat jemand getippt? */
export async function ladeschritte(boot: HTMLElement, schritte: (() => unknown)[], weg: () => boolean): Promise<boolean> {
  const wort = boot.querySelector(".vs-schritt"), zeile = boot.querySelector(".vs-zeile"), balken = boot.querySelector<HTMLElement>(".vs-balken"), an = Math.max(performance.now(), 900);
  let eilig = false, wecke = () => {};
  const tippen = () => { eilig = true; wecke(); }, taste = (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " " || e.key === "Escape") tippen(); };
  boot.addEventListener("pointerdown", tippen); window.addEventListener("keydown", taste);
  for (let i = 0; i < schritte.length && !weg(); i++) {
    if (wort) wort.textContent = fill(T.schritt, { n: i + 1, von: schritte.length });
    if (zeile) zeile.textContent = ZEILEN[i % ZEILEN.length];
    if (balken) { balken.classList.add("an"); balken.querySelector("i")!.style.transform = `scaleX(${(i + 1) / schritte.length})`; }
    await warte(0);
    // Ein hängendes Bild darf das Spiel nicht aufhalten
    await Promise.race([schritte[i](), warte(3000)]);
    const rest = an + (DAUER_MIN * (i + 1)) / schritte.length - performance.now();
    if (rest > 0 && !eilig && !weg()) await Promise.race([warte(rest), new Promise<void>((r) => { wecke = r; })]);
  }
  boot.removeEventListener("pointerdown", tippen); window.removeEventListener("keydown", taste);
  return eilig;
}

const bild = (name: string, svg: () => string, cls: string) => h("img", { class: cls, attrs: { src: bildAdresse("vorspann:" + name, svg), alt: "", draggable: "false" } });
/** Kleine Ballons: x in %, Endhöhe in % von unten, Größe in vmin, Art; die ersten beiden platzen am Flieger. */
const BALLONS: [number, number, number, string][] = [[36, 29, 14, "gruen"], [47, 46, 14, "rot"], [63, 15, 9, "blau"]];
/** Bahn des Sturzflugs: Zeit 0–1, x und y der Mitte in % des Bildschirms, Spannweite in % der Bildschirmbreite, Drehung, Ansicht. */
const BAHN: [t: number, x: number, y: number, b: number, dreh: number, ansicht: 0 | 1 | 2][] = [
  [0, 47, -42, 74, -3, 0], [0.12, 51, 4, 56, -5, 0], [0.23, 52, 25, 39, -8, 0], [0.33, 51, 38, 26, -6, 1], [0.44, 50.5, 49, 17.5, 0, 1], [0.55, 50, 57, 12.5, 6, 1], [0.66, 50, 57, 9.5, 8, 1], [0.76, 50.3, 48, 8, 4, 2], [0.88, 50.2, 34, 7, 2, 2], [1, 50, -10, 7.5, 0, 2],
];

/** Sturzflug über Hügel und Ballons. `fertig` ist erfüllt, wenn der Flieger oben hinaus ist. */
export function sturzflug(content: Content): { el: HTMLElement; bilder: Promise<unknown>; los: () => Promise<void> } {
  const ansichten = ([["nah", sturzNah], ["hinten", sturzHinten], ["oben", sturzOben]] as const).map(([n, f], i) => { const el = bild(n, f, "vs-ansicht"); if (i) el.style.opacity = "0"; return el; });
  const schraube = bild("schraube", schraubeHinten, "vs-blatt"), flieger = h("div", { class: "vs-sturz" }, schraube, ...ansichten);
  const ballons = BALLONS.map(([x, , g, art]) => { const px = Math.min(260, Math.round(g * Math.min(innerWidth, innerHeight) * 0.02)), el = h("span", { class: "vs-ballon" }, h("img", { attrs: { src: titelBallon(content, art, px)?.cv.toDataURL() ?? "", alt: "", draggable: "false" } })); el.style.left = x + "%"; el.style.width = g + "vmin"; return el; });
  const land = h("div", { class: "vs-land" }, bild("huegel0", () => huegelkette(false), "vs-huegel fern"), bild("huegel1", () => huegelkette(true), "vs-huegel"), bild("busch", buschreihe, "vs-huegel vs-busch"));
  const el = h("div", { class: "vs-himmel", attrs: { "aria-hidden": "true" } }, land, ...ballons, flieger);
  const los = async () => {
    if (!flieger.animate) return;
    const b = el.clientWidth, hoch = el.clientHeight, auf = { fill: "both" as const }, einheit = Math.min(b, hoch * 2.17);
    [...land.children].forEach((x, i) => x.animate([{ transform: "translateY(105%)" }, { transform: "none" }], { ...auf, duration: 1500, delay: i * 90, easing: "cubic-bezier(.2,.7,.3,1)" }));
    ballons.forEach((x, i) => {
      const ziel = -(BALLONS[i][1] / 100) * hoch, platzt = i < 2 ? 0.62 - i * 0.02 : 1;
      x.animate([{ transform: "translate(0, 20vmin)" }, { transform: `translate(${i === 1 ? -2 : 1}vmin, ${ziel - (platzt < 1 ? 0 : hoch * 0.12)}px)` }], { ...auf, duration: 2300 * platzt - i * 40, easing: "cubic-bezier(.2,.6,.5,1)" }).finished.then(() => {
        if (platzt === 1) return;
        const s = x.firstElementChild as HTMLImageElement; s.src = bildAdresse("vorspann:peng", () => PENGSTERN);
        s.animate([{ transform: "scale(.5)", opacity: 1 }, { transform: "scale(1.25) rotate(20deg)", opacity: 1, offset: 0.6 }, { transform: "scale(1.3) rotate(24deg)", opacity: 0 }], { ...auf, duration: 230 });
      }, () => {});
    });
    await warte(820);
    if (!el.isConnected) return;
    const zeit = { ...auf, duration: 1850 };
    ansichten.forEach((a, n) => a.animate(BAHN.map(([t, , , , , v]) => ({ offset: t, opacity: v === n ? 1 : 0, easing: "steps(1)" })), zeit));
    schraube.animate([{ transform: "rotate(0)" }, { transform: "rotate(1turn)" }], { duration: 330, iterations: Infinity });
    await flieger.animate(BAHN.map(([t, x, y, br, dreh]) => ({ offset: t, transform: `translate(${(x / 100) * b}px,${(y / 100) * hoch}px) rotate(${dreh}deg) scale(${((br / 100) * einheit) / 760})` })), zeit).finished.catch(() => {});
  };
  return { el, bilder: Promise.all([...el.querySelectorAll("img")].map((i) => i.decode().catch(() => {}))), los };
}
